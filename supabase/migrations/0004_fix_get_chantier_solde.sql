-- Correctif : la fonction get_chantier_solde (0002_chantiers.sql) utilisait
-- un paramètre nommé "chantier_id", identique aux colonnes chantier_id des
-- tables paiements/depenses. PostgreSQL ne pouvait plus distinguer colonne
-- et paramètre ("column reference chantier_id is ambiguous"). On renomme
-- le paramètre en p_chantier_id et on qualifie chaque colonne par un alias
-- de table, pour éliminer toute ambiguïté possible.

-- Postgres refuse de renommer un paramètre via CREATE OR REPLACE
-- ("cannot change name of input parameter") : il faut d'abord supprimer
-- l'ancienne version de la fonction.
drop function if exists public.get_chantier_solde(uuid);

create or replace function public.get_chantier_solde(p_chantier_id uuid)
returns json
language plpgsql
stable
as $$
declare
  v_montant_prevu numeric;
  v_total_recu numeric;
  v_total_depenses numeric;
begin
  select c.montant_prevu into v_montant_prevu
  from public.chantiers c
  where c.id = p_chantier_id;

  select coalesce(sum(p.montant), 0) into v_total_recu
  from public.paiements p
  where p.chantier_id = p_chantier_id and p.archive = false;

  select coalesce(sum(d.montant), 0) into v_total_depenses
  from public.depenses d
  where d.chantier_id = p_chantier_id and d.archive = false;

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