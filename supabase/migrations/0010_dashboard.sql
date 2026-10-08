-- Module Tableau de bord (Accueil).

-- Hypothèse retenue en l'absence de définition précise en Phase 1/2 :
-- "chantiers actifs" = chantiers au statut EN_COURS (pas À venir/Suspendu/
-- Terminé). Les totaux (paiements, dépenses, reste à recevoir) portent
-- sur TOUS les chantiers non archivés, tous statuts confondus, cumul
-- depuis toujours (pas de filtre de période pour ce MVP).
create or replace function public.get_dashboard_stats()
returns json
language plpgsql
stable
as $$
declare
  v_chantiers_actifs integer;
  v_total_paiements_recus numeric;
  v_total_depenses numeric;
  v_montant_prevu_total numeric;
  v_reste_a_recevoir numeric;
begin
  select count(*) into v_chantiers_actifs
  from public.chantiers c
  where c.statut = 'EN_COURS' and c.archive = false;

  select coalesce(sum(p.montant), 0) into v_total_paiements_recus
  from public.paiements p
  join public.chantiers c on c.id = p.chantier_id
  where p.archive = false and c.archive = false;

  select coalesce(sum(d.montant), 0) into v_total_depenses
  from public.depenses d
  join public.chantiers c on c.id = d.chantier_id
  where d.archive = false and c.archive = false;

  select coalesce(sum(c.montant_prevu), 0) into v_montant_prevu_total
  from public.chantiers c
  where c.archive = false;

  v_reste_a_recevoir := v_montant_prevu_total - v_total_paiements_recus;

  return json_build_object(
    'chantiersActifs', v_chantiers_actifs,
    'totalPaiementsRecus', v_total_paiements_recus,
    'totalDepenses', v_total_depenses,
    'resteARecevoirGlobal', v_reste_a_recevoir
  );
end;
$$;

grant execute on function public.get_dashboard_stats() to authenticated;