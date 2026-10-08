-- Module Médias.

create table if not exists public.medias (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid not null references public.chantiers(id),
  etape_id uuid references public.etapes(id),
  type text not null check (type in ('PHOTO', 'VIDEO')),
  url text not null,
  duree_secondes integer,
  date date not null default current_date,
  archive boolean not null default false
);

create index if not exists medias_chantier_id_idx on public.medias (chantier_id);

alter table public.medias enable row level security;

create policy "Utilisateur authentifié peut tout faire sur medias"
  on public.medias
  for all
  to authenticated
  using (true)
  with check (true);

-- Bucket de stockage pour les fichiers médias. Public en lecture pour
-- simplifier l'affichage (URL directe, pas de signature à gérer côté app)
-- — acceptable pour un MVP mono-utilisateur ; à revoir si besoin de
-- confidentialité plus strict en V2/V3.
insert into storage.buckets (id, name, public)
values ('medias', 'medias', true)
on conflict (id) do nothing;

-- Sur le bucket "medias" : l'utilisateur authentifié peut uploader,
-- lister et supprimer ses fichiers ; la lecture publique passe par l'URL
-- publique du bucket (flag public ci-dessus), pas par cette politique.
create policy "Utilisateur authentifié peut gérer les fichiers medias"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'medias')
  with check (bucket_id = 'medias');