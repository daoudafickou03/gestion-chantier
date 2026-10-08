-- Module Ouvriers.

create table if not exists public.ouvriers (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  prenom text,
  telephone text,
  fonction text not null
    check (fonction in (
      'MACON', 'FERRAILLEUR', 'COFFREUR', 'MANOEUVRE', 'CARRELEUR', 'PEINTRE', 'AUTRE'
    )),
  tarif_journalier numeric not null check (tarif_journalier > 0),
  statut text not null default 'ACTIF' check (statut in ('ACTIF', 'INACTIF')),
  archive boolean not null default false
);

create index if not exists ouvriers_nom_idx
  on public.ouvriers using gin (to_tsvector('simple', coalesce(nom, '') || ' ' || coalesce(prenom, '')));

alter table public.ouvriers enable row level security;

create policy "Utilisateur authentifié peut tout faire sur ouvriers"
  on public.ouvriers
  for all
  to authenticated
  using (true)
  with check (true);