-- Allow standalone documents that are not associated with a chantier.
alter table public.documents_libres
  alter column chantier_id drop not null;
