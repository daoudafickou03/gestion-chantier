-- Correctif : rien n'empêchait de verser plusieurs fois la même paie
-- (même ouvrier, même chantier, même période) en cliquant plusieurs fois
-- sur "Marquer comme versé" — chaque clic créait une nouvelle ligne Paie
-- ET une nouvelle Dépense. Corrigé à deux niveaux : l'interface désactive
-- maintenant le bouton après succès, et la base de données refuse
-- désormais explicitement un doublon (garde-fou de dernier recours, utile
-- même en cas de double-appui trop rapide pour que l'interface réagisse).

create unique index if not exists paies_unique_periode_active
  on public.paies (ouvrier_id, chantier_id, periode_debut, periode_fin)
  where archive = false;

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
  v_deja_existant uuid;
begin
  -- Garde-fou : refuse explicitement un second versement pour la même
  -- combinaison (ouvrier, chantier, période), avec un message clair
  -- plutôt qu'une erreur technique de contrainte.
  select id into v_deja_existant
  from public.paies
  where ouvrier_id = p_ouvrier_id
    and chantier_id = p_chantier_id
    and periode_debut = p_periode_debut
    and periode_fin = p_periode_fin
    and archive = false;

  if v_deja_existant is not null then
    raise exception 'Cette paie a déjà été versée pour cette période.';
  end if;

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

  update public.avances_ouvriers
  set paie_id = v_paie_id
  where ouvrier_id = p_ouvrier_id
    and paie_id is null
    and archive = false;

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