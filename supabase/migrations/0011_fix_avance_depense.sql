-- Correctif logique de paie : une avance versée est de l'argent réellement
-- dépensé, mais n'était jusqu'ici jamais enregistrée comme dépense (seul
-- le NET était comptabilisé au moment du versement de la paie). Résultat :
-- le total des dépenses du chantier sous-évaluait la réalité.
--
-- Correctif : une avance est maintenant rattachée à un chantier (comme
-- toute dépense) et génère immédiatement une dépense à son montant. Au
-- versement de la paie, seul le NET (déjà réduit de l'avance) est ajouté
-- en dépense — l'avance et le net s'additionnent donc pour représenter
-- le coût réel total, éventuellement réparti sur deux chantiers différents
-- si l'ouvrier a changé de chantier entre-temps (comportement voulu : le
-- solde de chaque chantier reflète ce qui a réellement été payé pour lui).

alter table public.avances_ouvriers
  add column if not exists chantier_id uuid references public.chantiers(id);

-- Remplace la fonction : nécessite un chantier, crée la dépense en plus
-- de l'avance, dans la même transaction (tout ou rien).
drop function if exists public.enregistrer_avance_ouvrier(uuid, numeric, date);

create or replace function public.enregistrer_avance_ouvrier(
  p_ouvrier_id uuid,
  p_chantier_id uuid,
  p_montant numeric,
  p_date date
)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
  v_nom_ouvrier text;
begin
  select nom into v_nom_ouvrier from public.ouvriers where id = p_ouvrier_id;

  insert into public.avances_ouvriers (ouvrier_id, chantier_id, montant, date)
  values (p_ouvrier_id, p_chantier_id, p_montant, p_date)
  returning id into v_id;

  insert into public.depenses (chantier_id, categorie, description, montant, date)
  values (
    p_chantier_id, 'MAIN_OEUVRE',
    'Avance versée à ' || coalesce(v_nom_ouvrier, 'ouvrier'),
    p_montant, p_date
  );

  return v_id;
end;
$$;

grant execute on function public.enregistrer_avance_ouvrier(uuid, uuid, numeric, date) to authenticated;