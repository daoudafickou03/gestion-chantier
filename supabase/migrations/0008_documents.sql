-- Module Documents.

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('DECHARGE', 'RECU', 'FACTURE')),
  numero text unique, -- uniquement pour les factures (format FAC-AAAA-NNN)
  chantier_id uuid not null references public.chantiers(id),
  client_id uuid not null references public.clients(id),
  montant numeric not null default 0,
  -- Snapshot figé au moment de la génération (décision Phase 2 : un
  -- document déjà généré ne change jamais rétroactivement, même si les
  -- données sources sont corrigées après coup).
  donnees_snapshot jsonb not null,
  date date not null default current_date,
  archive boolean not null default false
);

create index if not exists documents_chantier_id_idx on public.documents (chantier_id);

alter table public.documents enable row level security;

create policy "Utilisateur authentifié peut tout faire sur documents"
  on public.documents
  for all
  to authenticated
  using (true)
  with check (true);

-- Compteur de factures, un par année (décision D7, Phase 1).
create table if not exists public.facture_compteur (
  annee integer primary key,
  dernier_numero integer not null default 0
);

alter table public.facture_compteur enable row level security;

create policy "Utilisateur authentifié peut tout faire sur facture_compteur"
  on public.facture_compteur
  for all
  to authenticated
  using (true)
  with check (true);

-- Génère le prochain numéro de facture pour une année donnée, au format
-- FAC-AAAA-NNN (ex. FAC-2026-001), en incrémentant un compteur atomique.
create or replace function public.prochain_numero_facture(p_annee integer)
returns text
language plpgsql
as $$
declare
  v_numero integer;
begin
  insert into public.facture_compteur (annee, dernier_numero)
  values (p_annee, 1)
  on conflict (annee)
  do update set dernier_numero = public.facture_compteur.dernier_numero + 1
  returning dernier_numero into v_numero;

  return 'FAC-' || p_annee || '-' || lpad(v_numero::text, 3, '0');
end;
$$;

grant execute on function public.prochain_numero_facture(integer) to authenticated;