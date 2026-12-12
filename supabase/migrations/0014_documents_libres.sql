-- Documents libres : documents saisis à la main, façon traitement de texte
-- (ex. métré des semelles et poteaux d'un chantier), rattachés à un chantier.
--
-- Table distincte de `documents` volontairement : les documents générés
-- (décharge, reçu, facture) sont FIGÉS dès leur génération (snapshot), alors
-- qu'un document libre doit rester modifiable après coup.
--
-- Le contenu est une liste de blocs au format JSON :
--   [{ "type": "titre" | "texte" | "gras", "texte": "..." }, ...]

create table if not exists public.documents_libres (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id),
  nom text not null,
  blocs jsonb not null default '[]'::jsonb,
  date_creation timestamptz not null default now(),
  date_modification timestamptz not null default now(),
  archive boolean not null default false
);

create index if not exists documents_libres_chantier_id_idx
  on public.documents_libres (chantier_id);

alter table public.documents_libres enable row level security;

create policy "Utilisateur authentifié peut tout faire sur documents_libres"
  on public.documents_libres
  for all
  to authenticated
  using (true)
  with check (true);

-- Met à jour automatiquement la date de dernière modification.
create or replace function public.touch_date_modification()
returns trigger
language plpgsql
as $$
begin
  new.date_modification := now();
  return new;
end;
$$;

create trigger trg_documents_libres_touch
before update on public.documents_libres
for each row execute function public.touch_date_modification();