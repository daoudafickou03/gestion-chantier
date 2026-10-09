-- Table devis
create table devis (
  id uuid primary key default gen_random_uuid(),
  chantier_id uuid references chantiers(id) on delete cascade,
  titre text not null,
  date date default now(),
  notes text,
  created_at timestamptz default now()
);

-- Table des lignes de devis
create table devis_lignes (
  id uuid primary key default gen_random_uuid(),
  devis_id uuid references devis(id) on delete cascade,
  section text,                 -- "R.D.C", "R+1", null = hors section
  designation text not null,    -- "Fer 12", "Ciment", "Sable"
  quantite numeric not null,
  unite text not null,          -- 'kg' | 't' | 'ballot' | 'camion' | 'u' | 'm' | 'm2' | 'm3' | 'FCFA'
  prix_unitaire numeric,        -- optionnel (peut être null pour devis quantitatif)
  ordre int default 0,
  created_at timestamptz default now()
);