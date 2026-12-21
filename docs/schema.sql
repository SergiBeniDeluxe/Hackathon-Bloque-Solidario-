-- Esquema de base de datos PostgreSQL / Supabase para RENOVA (Bloque Solidario)
-- Ejecutar en el SQL Editor de Supabase o en cualquier instancia PostgreSQL.

create table if not exists organizations (
  id text primary key,
  alias text not null,
  sello_issued boolean not null default false,
  sello_credential_id text,
  sello_tx_hash text,
  modules_done jsonb not null default '{"portafolio":false,"formulacion":false,"tableroFinanciero":false}'::jsonb,
  module_evidence jsonb,
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id text primary key,
  org_id text not null references organizations(id) on delete cascade,
  title text not null,
  description text not null,
  goal_cop integer not null check (goal_cop > 0),
  deliverables jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists solicitudes (
  id text primary key,
  titulo text not null,
  descripcion text not null,
  categoria text not null,
  hito text not null check (hito in ('M1', 'M2', 'M3')),
  monto_cop integer not null check (monto_cop > 0),
  fecha_limite date not null,
  estado text not null check (estado in ('pendiente', 'abierta', 'con_evidencia', 'rechazada')),
  origen text not null check (origen in ('fundacion', 'usuario')),
  creada_por text not null,
  creada_en timestamptz not null default now(),
  revision_ia jsonb,
  nota_fundacion text
);

create table if not exists evidencias (
  id text primary key,
  solicitud_id text not null references solicitudes(id) on delete cascade,
  usuario text not null,
  proveedor text not null,
  nit text not null default '',
  fecha date not null,
  concepto text not null,
  total_cop integer not null check (total_cop > 0),
  descripcion text not null,
  hash_archivo text,
  archivo_url text,
  estado text not null check (estado in ('pendiente', 'aprobada', 'rechazada')),
  revision_ia jsonb not null,
  nota_fundacion text,
  enviada_en timestamptz not null default now()
);

create table if not exists donations (
  id text primary key,
  campaign_id text not null references campaigns(id) on delete cascade,
  amount_cop integer not null check (amount_cop > 0),
  tx_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists users (
  email text primary key,
  nombre text not null,
  password_hash text not null,
  rol text not null check (rol in ('fundacion', 'usuario')),
  created_at timestamptz not null default now()
);

create table if not exists user_progress (
  email text primary key references users(email) on delete cascade,
  org_json jsonb not null,
  campaign_json jsonb,
  published boolean not null default false,
  escrow_json jsonb not null,
  milestones_json jsonb not null default '[]'::jsonb,
  receipts_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists media_files (
  id text primary key,
  owner_email text not null,
  filename text not null,
  mime_type text not null,
  url text not null,
  created_at timestamptz not null default now()
);

-- Nota para Supabase Storage:
-- Crea un bucket público llamado "archivos" en Storage -> New Bucket (Public = ON)
-- para guardar fotos de proyectos, evidencias y facturas en imagen/PDF.

create index if not exists idx_solicitudes_estado on solicitudes(estado);
create index if not exists idx_evidencias_solicitud on evidencias(solicitud_id);
create index if not exists idx_donations_campaign on donations(campaign_id);

-- Datos iniciales de demostración (idempotentes)
insert into organizations (id, alias, sello_issued, modules_done, module_evidence)
values (
  'ORG-0001',
  'Grupo de danza y reciclaje (niños)',
  false,
  '{"portafolio":false,"formulacion":false,"tableroFinanciero":false}'::jsonb,
  '{"portafolio":"Catálogo de presentaciones comunitarias y registro fotográfico de jornadas de reciclaje.","formulacion":"Propuesta: dotación de 2 tambores y equipo de sonido portátil para ensayos y jornadas ambientales.","tableroFinanciero":"Presupuesto detallado por hitos ($500.000 tambores, $250.000 sonido, $250.000 presentación)."}'::jsonb
)
on conflict (id) do nothing;

insert into solicitudes (id, titulo, descripcion, categoria, hito, monto_cop, fecha_limite, estado, origen, creada_por, creada_en)
values
  ('SOL-0001', 'Compra de tambores para el taller', 'Instrumentos para el grupo de la escuela de música.', 'Educación ambiental', 'M1', 500000, '2026-12-31', 'abierta', 'fundacion', 'fundacion', '2026-12-19T09:00:00.000Z'),
  ('SOL-0002', 'Equipo de sonido para las presentaciones', 'Parlantes y micrófono para la presentación de cierre.', 'Educación ambiental', 'M2', 250000, '2027-01-15', 'abierta', 'fundacion', 'fundacion', '2026-12-19T09:05:00.000Z')
on conflict (id) do nothing;
