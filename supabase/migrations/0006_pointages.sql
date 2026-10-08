-- Module Pointage.
--
-- Décision technique (non couverte explicitement en Phase 2) : pour que
-- l'écran "Pointage rapide" puisse proposer une liste d'ouvriers à cocher
-- (cf. wireframe_pointage_rapide déjà validé), il faut savoir quels
-- ouvriers sont affectés à quel chantier — une information distincte du
-- pointage lui-même (l'affectation ne dit pas qui est présent un jour
-- donné, juste qui est susceptible de l'être). D'où cette table légère
-- chantier_ouvriers, complémentaire à pointages.

create table if not exists public.chantier_ouvriers (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id),
  ouvrier_id uuid not null references public.ouvriers(id),
  unique (chantier_id, ouvrier_id)
);

alter table public.chantier_ouvriers enable row level security;

create policy "Utilisateur authentifié peut tout faire sur chantier_ouvriers"
  on public.chantier_ouvriers
  for all
  to authenticated
  using (true)
  with check (true);

-- Table Pointages.
create table if not exists public.pointages (
  id uuid primary key default gen_random_uuid(),
  ouvrier_id uuid not null references public.ouvriers(id),
  chantier_id uuid not null references public.chantiers(id),
  date date not null,
  archive boolean not null default false
);

-- Règle métier (Phase 1, règle 5) : un seul pointage actif possible pour
-- la combinaison (ouvrier, chantier, date). Index unique partiel plutôt
-- qu'une contrainte unique classique : si un pointage est annulé (archivé,
-- D6), on doit pouvoir re-pointer le même jour sans être bloqué par
-- l'ancien enregistrement archivé.
create unique index if not exists pointages_unique_actif
  on public.pointages (ouvrier_id, chantier_id, date)
  where archive = false;

alter table public.pointages enable row level security;

create policy "Utilisateur authentifié peut tout faire sur pointages"
  on public.pointages
  for all
  to authenticated
  using (true)
  with check (true);