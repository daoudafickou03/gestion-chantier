-- Module Chantiers.
-- Crée aussi les tables depenses et paiements en schéma minimal : elles
-- sont nécessaires au calcul du solde d'un chantier (get_chantier_solde),
-- mais leurs écrans applicatifs viendront dans leurs propres modules.
-- La colonne depenses.origine_paie_id (lien vers une paie versée, cf.
-- phase2-modele-donnees.md) sera ajoutée par ALTER TABLE lors du module Paie.

create table if not exists public.chantiers (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id),
  nom text not null,
  type_travaux text,
  montant_prevu numeric not null default 0,
  adresse text,
  latitude numeric,
  longitude numeric,
  date_debut date,
  date_fin_prevue date,
  description text,
  statut text not null default 'A_VENIR'
    check (statut in ('A_VENIR', 'EN_COURS', 'SUSPENDU', 'TERMINE')),
  archive boolean not null default false,
  date_creation timestamptz not null default now()
);

create index if not exists chantiers_client_id_idx on public.chantiers (client_id);
create index if not exists chantiers_nom_idx
  on public.chantiers using gin (to_tsvector('simple', nom));

alter table public.chantiers enable row level security;

create policy "Utilisateur authentifié peut tout faire sur chantiers"
  on public.chantiers
  for all
  to authenticated
  using (true)
  with check (true);

-- Règle métier (décision Phase 2) : le client d'un chantier est figé
-- dès la création, pour garantir la cohérence avec les paiements liés.
create or replace function public.protect_chantier_client_id()
returns trigger
language plpgsql
as $$
begin
  if new.client_id is distinct from old.client_id then
    raise exception 'Le client d''un chantier ne peut pas être modifié après sa création.';
  end if;
  return new;
end;
$$;

create trigger trg_chantier_client_immutable
before update on public.chantiers
for each row execute function public.protect_chantier_client_id();

-- Table Dépenses (schéma minimal, cf. remarque en tête de fichier).
create table if not exists public.depenses (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id),
  categorie text not null
    check (categorie in ('MATERIAUX', 'TRANSPORT', 'MAIN_OEUVRE', 'MATERIEL', 'AUTRE')),
  description text not null,
  quantite numeric,
  prix_unitaire numeric,
  montant numeric not null default 0,
  date date not null default current_date,
  fournisseur text,
  commentaire text,
  archive boolean not null default false
);

alter table public.depenses enable row level security;

create policy "Utilisateur authentifié peut tout faire sur depenses"
  on public.depenses
  for all
  to authenticated
  using (true)
  with check (true);

-- Calcul automatique du montant (règle métier, anticipée pour le futur
-- module Dépenses, cf. phase2-api-rpc.md section 4).
create or replace function public.calc_depense_montant()
returns trigger
language plpgsql
as $$
begin
  if new.quantite is not null and new.prix_unitaire is not null then
    new.montant := new.quantite * new.prix_unitaire;
  end if;
  return new;
end;
$$;

create trigger trg_depense_calc_montant
before insert or update on public.depenses
for each row execute function public.calc_depense_montant();

-- Table Paiements (schéma minimal, cf. remarque en tête de fichier).
create table if not exists public.paiements (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id),
  client_id uuid not null references public.clients(id),
  montant numeric not null check (montant > 0),
  type text not null check (type in ('AVANCE', 'PAIEMENT', 'REGLEMENT_FINAL')),
  mode text not null
    check (mode in ('ESPECES', 'WAVE', 'ORANGE_MONEY', 'VIREMENT', 'AUTRE')),
  date date not null default current_date,
  motif text,
  reference text,
  commentaire text,
  archive boolean not null default false
);

alter table public.paiements enable row level security;

create policy "Utilisateur authentifié peut tout faire sur paiements"
  on public.paiements
  for all
  to authenticated
  using (true)
  with check (true);

-- Vérifie que le client du paiement correspond bien au client du chantier
-- (cohérence attendue par la décision "client figé").
create or replace function public.check_paiement_client_coherent()
returns trigger
language plpgsql
as $$
declare
  v_client_id uuid;
begin
  select client_id into v_client_id
  from public.chantiers
  where id = new.chantier_id;

  if v_client_id is distinct from new.client_id then
    raise exception 'Le client du paiement doit correspondre au client du chantier.';
  end if;
  return new;
end;
$$;

create trigger trg_paiement_client_coherent
before insert or update on public.paiements
for each row execute function public.check_paiement_client_coherent();

-- Fonction RPC : solde d'un chantier (phase2-api-rpc.md section 3.2).
create or replace function public.get_chantier_solde(chantier_id uuid)
returns json
language plpgsql
stable
as $$
declare
  v_montant_prevu numeric;
  v_total_recu numeric;
  v_total_depenses numeric;
begin
  select montant_prevu into v_montant_prevu
  from public.chantiers
  where id = get_chantier_solde.chantier_id;

  select coalesce(sum(montant), 0) into v_total_recu
  from public.paiements
  where chantier_id = get_chantier_solde.chantier_id and archive = false;

  select coalesce(sum(montant), 0) into v_total_depenses
  from public.depenses
  where chantier_id = get_chantier_solde.chantier_id and archive = false;

  return json_build_object(
    'montantPrevu', v_montant_prevu,
    'totalRecu', v_total_recu,
    'resteARecevoir', v_montant_prevu - v_total_recu,
    'totalDepenses', v_total_depenses,
    'soldeOperationnel', v_total_recu - v_total_depenses
  );
end;
$$;

grant execute on function public.get_chantier_solde(uuid) to authenticated;