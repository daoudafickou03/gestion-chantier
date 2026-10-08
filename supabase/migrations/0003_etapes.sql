-- Module Chantiers (finalisation) — table des étapes de travaux
-- (Fondation, Dallage, Élévation...), cf. phase1-analyse.md section 5.5.
-- Contrairement à Dépenses/Paiements, cette table n'a pas d'écran propre :
-- elle n'existe qu'au sein de l'onglet "Travaux" d'un chantier.

create table if not exists public.etapes (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id),
  nom text not null,
  description text,
  montant_prevu numeric,
  date_debut date,
  date_fin date,
  statut text not null default 'A_FAIRE'
    check (statut in ('A_FAIRE', 'EN_COURS', 'TERMINE')),
  observations text,
  archive boolean not null default false,
  ordre integer not null default 0
);

create index if not exists etapes_chantier_id_idx on public.etapes (chantier_id);

alter table public.etapes enable row level security;

create policy "Utilisateur authentifié peut tout faire sur etapes"
  on public.etapes
  for all
  to authenticated
  using (true)
  with check (true);