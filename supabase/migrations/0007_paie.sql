-- Module Paie.

-- Table Paie créée avant avances_ouvriers, car cette dernière la référence.
create table if not exists public.paies (
  id uuid primary key default gen_random_uuid(),
  ouvrier_id uuid not null references public.ouvriers(id),
  chantier_id uuid not null references public.chantiers(id),
  periode_debut date not null,
  periode_fin date not null,
  jours_travailles integer not null default 0,
  montant_du numeric not null default 0,
  avances_deduites numeric not null default 0,
  montant_net numeric not null default 0,
  statut text not null default 'A_PAYER'
    check (statut in ('A_PAYER', 'PAYE', 'PARTIELLEMENT_PAYE', 'NON_PAYE', 'AVANCE')),
  date_versement date,
  archive boolean not null default false
);

alter table public.paies enable row level security;

create policy "Utilisateur authentifié peut tout faire sur paies"
  on public.paies
  for all
  to authenticated
  using (true)
  with check (true);

-- Table AvanceOuvrier. paie_id reste NULL tant que l'avance n'a pas été
-- déduite d'un versement de paie (cf. règle métier D5, Phase 1).
create table if not exists public.avances_ouvriers (
  id uuid primary key default gen_random_uuid(),
  ouvrier_id uuid not null references public.ouvriers(id),
  montant numeric not null check (montant > 0),
  date date not null,
  paie_id uuid references public.paies(id),
  archive boolean not null default false
);

alter table public.avances_ouvriers enable row level security;

create policy "Utilisateur authentifié peut tout faire sur avances_ouvriers"
  on public.avances_ouvriers
  for all
  to authenticated
  using (true)
  with check (true);

-- Lien annoncé dès 0002_chantiers.sql : une dépense peut provenir d'un
-- versement de paie (règle métier 8, Phase 1).
alter table public.depenses
  add column if not exists origine_paie_id uuid references public.paies(id);

-- Aperçu du calcul de paie, sans écriture (phase2-api-rpc.md 3.7).
create or replace function public.calculer_paie(
  p_ouvrier_id uuid,
  p_chantier_id uuid,
  p_periode_debut date,
  p_periode_fin date
)
returns json
language plpgsql
stable
as $$
declare
  v_jours_travailles integer;
  v_tarif_journalier numeric;
  v_montant_du numeric;
  v_avances_non_compensees numeric;
  v_montant_net numeric;
begin
  select count(*) into v_jours_travailles
  from public.pointages pt
  where pt.ouvrier_id = p_ouvrier_id
    and pt.chantier_id = p_chantier_id
    and pt.archive = false
    and pt.date between p_periode_debut and p_periode_fin;

  select o.tarif_journalier into v_tarif_journalier
  from public.ouvriers o
  where o.id = p_ouvrier_id;

  v_montant_du := v_jours_travailles * v_tarif_journalier;

  select coalesce(sum(a.montant), 0) into v_avances_non_compensees
  from public.avances_ouvriers a
  where a.ouvrier_id = p_ouvrier_id
    and a.paie_id is null
    and a.archive = false;

  -- Simplification MVP : si les avances dépassent le montant dû, le net
  -- à verser est ramené à 0 plutôt que négatif (aucune règle métier
  -- précise n'a été définie pour ce cas de figure rare).
  v_montant_net := greatest(v_montant_du - v_avances_non_compensees, 0);

  return json_build_object(
    'joursTravailles', v_jours_travailles,
    'montantDu', v_montant_du,
    'avancesDeduites', v_avances_non_compensees,
    'montantNet', v_montant_net
  );
end;
$$;

grant execute on function public.calculer_paie(uuid, uuid, date, date) to authenticated;

-- Versement d'une paie (phase2-api-rpc.md 3.8) : transactionnel de bout
-- en bout puisqu'exécuté comme une seule fonction PL/pgSQL — si une étape
-- échoue, tout est annulé automatiquement (pas de code applicatif à écrire
-- pour gérer le "tout ou rien").
create or replace function public.verser_paie(
  p_ouvrier_id uuid,
  p_chantier_id uuid,
  p_periode_debut date,
  p_periode_fin date,
  p_date_versement date
)
returns json
language plpgsql
as $$
declare
  v_jours_travailles integer;
  v_tarif_journalier numeric;
  v_montant_du numeric;
  v_avances_non_compensees numeric;
  v_montant_net numeric;
  v_paie_id uuid;
  v_nom_ouvrier text;
begin
  select count(*) into v_jours_travailles
  from public.pointages pt
  where pt.ouvrier_id = p_ouvrier_id
    and pt.chantier_id = p_chantier_id
    and pt.archive = false
    and pt.date between p_periode_debut and p_periode_fin;

  select o.tarif_journalier, o.nom into v_tarif_journalier, v_nom_ouvrier
  from public.ouvriers o
  where o.id = p_ouvrier_id;

  v_montant_du := v_jours_travailles * v_tarif_journalier;

  select coalesce(sum(a.montant), 0) into v_avances_non_compensees
  from public.avances_ouvriers a
  where a.ouvrier_id = p_ouvrier_id
    and a.paie_id is null
    and a.archive = false;

  v_montant_net := greatest(v_montant_du - v_avances_non_compensees, 0);

  insert into public.paies (
    ouvrier_id, chantier_id, periode_debut, periode_fin,
    jours_travailles, montant_du, avances_deduites, montant_net,
    statut, date_versement
  ) values (
    p_ouvrier_id, p_chantier_id, p_periode_debut, p_periode_fin,
    v_jours_travailles, v_montant_du, v_avances_non_compensees, v_montant_net,
    'PAYE', p_date_versement
  )
  returning id into v_paie_id;

  -- Rattache les avances non encore compensées à cette paie (règle métier 8).
  update public.avances_ouvriers
  set paie_id = v_paie_id
  where ouvrier_id = p_ouvrier_id
    and paie_id is null
    and archive = false;

  -- Une paie versée devient une dépense du chantier (règle métier 8, Phase 1).
  insert into public.depenses (
    chantier_id, categorie, description, montant, date, origine_paie_id
  ) values (
    p_chantier_id, 'MAIN_OEUVRE',
    'Paie ' || coalesce(v_nom_ouvrier, 'ouvrier') || ' (' || p_periode_debut || ' au ' || p_periode_fin || ')',
    v_montant_net, p_date_versement, v_paie_id
  );

  return json_build_object(
    'id', v_paie_id,
    'joursTravailles', v_jours_travailles,
    'montantDu', v_montant_du,
    'avancesDeduites', v_avances_non_compensees,
    'montantNet', v_montant_net
  );
end;
$$;

grant execute on function public.verser_paie(uuid, uuid, date, date, date) to authenticated;

-- Avance sur salaire (phase2-api-rpc.md 3.9).
create or replace function public.enregistrer_avance_ouvrier(
  p_ouvrier_id uuid,
  p_montant numeric,
  p_date date
)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
begin
  insert into public.avances_ouvriers (ouvrier_id, montant, date)
  values (p_ouvrier_id, p_montant, p_date)
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.enregistrer_avance_ouvrier(uuid, numeric, date) to authenticated;