-- Module Clients — création de la table et de sa politique de sécurité.
-- À exécuter dans Supabase > SQL Editor (ou via la CLI Supabase si utilisée).

create extension if not exists pgcrypto;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  prenom text,
  telephone text not null,
  whatsapp text,
  adresse text,
  notes text,
  archive boolean not null default false,
  date_creation timestamptz not null default now()
);

-- Recherche rapide par nom/prénom (écran Liste Clients).
create index if not exists clients_nom_prenom_idx
  on public.clients using gin (to_tsvector('simple', coalesce(nom, '') || ' ' || coalesce(prenom, '')));

-- Sécurité : MVP mono-utilisateur, donc tout utilisateur authentifié
-- (= le maçon lui-même) peut tout faire. À affiner en V3 (multi-utilisateurs)
-- avec une vraie colonne utilisateur_id et des politiques par propriétaire.
alter table public.clients enable row level security;

create policy "Utilisateur authentifié peut tout faire sur clients"
  on public.clients
  for all
  to authenticated
  using (true)
  with check (true);