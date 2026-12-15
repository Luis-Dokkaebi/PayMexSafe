-- Pay Mex Safe / Pay Mex Actuarial — esquema base multi-tenant.
-- Principios: RLS en toda tabla con datos de cliente, separación demo/staging/producción,
-- bitácora append-only, catálogo de agentes no editable por usuarios ni por agentes.

create extension if not exists pgcrypto;

create type app_environment as enum ('demo', 'staging', 'production');
create type member_role as enum ('owner', 'admin', 'analyst', 'reviewer', 'viewer');
create type data_kind as enum ('dato_historico', 'supuesto', 'estimacion', 'sintetico');

-- ---------------------------------------------------------------- identidad
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 200),
  person_type text not null check (person_type in ('fisica', 'moral')),
  environment app_environment not null default 'demo',
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  profile_type text not null check (profile_type in ('emprendedor_influencer', 'tienda', 'usuario_paymex', 'importador', 'proveedor')),
  created_at timestamptz not null default now()
);

create table roles (
  role member_role primary key,
  description text not null
);
insert into roles (role, description) values
  ('owner', 'Dueño de la organización'),
  ('admin', 'Administra miembros e integraciones'),
  ('analyst', 'Crea expedientes y análisis'),
  ('reviewer', 'Aprueba decisiones con evidencia'),
  ('viewer', 'Solo lectura');

create table memberships (
  organization_id uuid not null references organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role member_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

-- Funciones de autorización (security definer para evitar recursión de RLS).
create or replace function is_member(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m where m.organization_id = org and m.user_id = auth.uid());
$$;

create or replace function has_role(org uuid, allowed member_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships m
    where m.organization_id = org and m.user_id = auth.uid() and m.role = any (allowed)
  );
$$;

-- ---------------------------------------------------------------- tablas por organización
-- Macro: columnas comunes organization_id + environment.
create table user_consents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  user_id uuid not null references auth.users (id) on delete cascade,
  purpose text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  retention_days int not null check (retention_days between 1 and 3650)
);

create table document_requirements (
  id uuid primary key default gen_random_uuid(),
  profile_type text not null,
  operation_type text not null,
  document_type text not null,
  reason text not null,
  visible_to text not null,
  retention_days int not null,
  required boolean not null default true
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  document_type text not null,
  storage_path text not null check (storage_path ~ '^[0-9a-f-]{36}/'),
  sha256 text not null,
  status text not null default 'recibido' check (status in ('recibido', 'clasificado', 'extraido', 'validado', 'rechazado')),
  uploaded_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  name text not null,
  country char(2) not null,
  verification_status text not null default 'sin_verificar'
    check (verification_status in ('sin_verificar', 'en_revision', 'identidad', 'empresa', 'documentos', 'verificado', 'rechazado')),
  verified_at timestamptz,
  constraint verified_needs_date check (verification_status <> 'verificado' or verified_at is not null)
);

create table importers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  legal_name text not null,
  rfc text check (rfc ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
  padron_importadores boolean
);

create table influencers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  handle text not null,
  identity_verified boolean not null default false,
  affiliate_terms_url text
);

create table shops (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  name text not null,
  platform text not null check (platform in ('shopify', 'csv', 'demo', 'otra'))
);

create table shop_integrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  shop_id uuid not null references shops (id) on delete cascade,
  provider text not null check (provider = 'shopify'),
  scopes text[] not null default '{}',
  -- El token vive en Supabase Vault; aquí solo la referencia.
  token_secret_id uuid,
  oauth_verified_at timestamptz,
  status text not null default 'no_conectado' check (status in ('no_conectado', 'pendiente', 'conectado', 'revocado')),
  constraint connected_requires_oauth check (status <> 'conectado' or oauth_verified_at is not null)
);

create table social_posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  author_id uuid not null references auth.users (id),
  kind text not null check (kind in ('busco_proveedor', 'tengo_inventario', 'busco_comprador', 'necesito_cotizacion', 'busco_socio_logistico', 'general')),
  body text not null check (length(body) between 1 and 1000),
  moderation_status text not null default 'pendiente' check (moderation_status in ('pendiente', 'aprobado', 'bloqueado')),
  created_at timestamptz not null default now()
);

create table product_listings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  title text not null,
  category text not null,
  unit_price numeric(14, 4) check (unit_price >= 0),
  currency char(3) not null,
  moq int check (moq > 0)
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  listing_id uuid references product_listings (id) on delete cascade,
  decision text not null check (decision in ('me_interesa', 'pasar')),
  explanation jsonb not null default '{}'
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  counterpart_org uuid references organizations (id),
  status text not null default 'solicitada' check (status in ('solicitada', 'aceptada', 'bloqueada', 'reportada'))
);

create table import_shipments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  reference text not null,
  supplier_id uuid references suppliers (id),
  incoterm text,
  invoice_currency char(3) not null,
  invoice_total numeric(16, 2) not null check (invoice_total > 0),
  payment_due date,
  created_at timestamptz not null default now()
);

create table shipment_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  shipment_id uuid not null references import_shipments (id) on delete cascade,
  description text not null,
  hs_code text,
  quantity numeric(16, 2) not null check (quantity > 0),
  unit_price numeric(16, 4) not null check (unit_price >= 0)
);

create table shipment_costs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  shipment_id uuid not null references import_shipments (id) on delete cascade,
  concept text not null,
  amount_mxn numeric(16, 2) not null,
  kind data_kind not null,
  source text not null
);

create table routes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  shipment_id uuid not null references import_shipments (id) on delete cascade,
  legs jsonb not null,
  mode text not null
);

create table currency_exposures (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  shipment_id uuid references import_shipments (id) on delete cascade,
  currency char(3) not null,
  amount numeric(16, 2) not null check (amount > 0),
  due_date date not null,
  purpose text not null
);

create table fx_scenarios (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  exposure_id uuid references currency_exposures (id) on delete cascade,
  seed bigint not null,
  paths int not null check (paths between 100 and 1000000),
  assumptions jsonb not null,
  results jsonb not null,
  created_at timestamptz not null default now()
);

create table actuarial_models (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  name text not null,
  engine text not null check (engine in ('fx', 'carga')), -- motores separados
  version text not null,
  status text not null default 'borrador' check (status in ('borrador', 'en_revision', 'aprobado', 'retirado'))
);

create table actuarial_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  model_id uuid not null references actuarial_models (id),
  seed bigint not null,
  created_at timestamptz not null default now()
);

create table model_parameters (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  model_id uuid not null references actuarial_models (id) on delete cascade,
  name text not null,
  value numeric not null,
  kind data_kind not null,
  source text not null,
  as_of date not null
);

create table model_results (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  run_id uuid not null references actuarial_runs (id) on delete cascade,
  metric text not null,
  value numeric not null
);

create table risk_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  scope text not null,
  metric text not null check (metric in ('var95', 'var99', 'es95', 'es99', 'hhi', 'h1_obstruction_bps', 'glue_obstruction', 'economic_capital')),
  value numeric not null,
  computed_at timestamptz not null default now()
);

create table insurance_quote_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  shipment_id uuid references import_shipments (id),
  insured_value_mxn numeric(16, 2) not null check (insured_value_mxn > 0),
  status text not null default 'borrador' check (status in ('borrador', 'enviada', 'cotizacion_recibida', 'vencida', 'cancelada'))
);

create table insurance_quotes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  request_id uuid not null references insurance_quote_requests (id) on delete cascade,
  insurer_name text not null,
  premium_mxn numeric(16, 2) not null,
  deductible text not null,
  valid_until date not null
);

create table policy_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  quote_id uuid not null references insurance_quotes (id),
  insurer_policy_number text not null,
  document_id uuid not null references documents (id),
  -- Solo una póliza real emitida por aseguradora en producción puede marcarse vigente.
  in_force boolean not null default false,
  constraint no_demo_policy_in_force check (not in_force or environment = 'production')
);

create table agent_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  run_key text not null,
  seed bigint not null,
  mode text not null check (mode in ('SIMULACION', 'EJECUCION_REAL', 'REPRODUCCION')),
  status text not null default 'en_curso' check (status in ('en_curso', 'pausada', 'bloqueada', 'completada', 'fallida')),
  langgraph_thread_id text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (organization_id, run_key),
  constraint real_only_in_production check (mode <> 'EJECUCION_REAL' or environment = 'production')
);

create table agent_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  run_id uuid not null references agent_runs (id) on delete cascade,
  agent_id text not null check (agent_id ~ '^AG-[0-9]{3}$'),
  event_type text not null,
  idempotency_key text not null,
  evidence_hash text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (run_id, idempotency_key),
  constraint completion_requires_evidence check (event_type not in ('completado', 'advertencia') or evidence_hash is not null)
);

create table human_reviewers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  user_id uuid references auth.users (id),
  specialty text not null,
  credentials_verified boolean not null default false,
  verified_by uuid references auth.users (id),
  conflicts_of_interest text
);

create table model_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  model_id uuid not null references actuarial_models (id),
  reviewer_id uuid not null references human_reviewers (id),
  decision text not null check (decision in ('aprobado', 'cambios', 'rechazado')),
  comments text,
  evidence_hash text not null,
  created_at timestamptz not null default now()
);

create table approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  run_id uuid references agent_runs (id),
  agent_id text not null,
  requested_by uuid references auth.users (id),
  status text not null default 'pendiente' check (status in ('pendiente', 'aprobada', 'rechazada')),
  decided_by uuid references auth.users (id),
  decided_at timestamptz,
  constraint four_eyes check (decided_by is null or decided_by is distinct from requested_by)
);

create table audit_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  hash text not null,
  created_at timestamptz not null default now()
);

create table integrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  provider text not null,
  status text not null default 'pendiente' check (status in ('pendiente', 'demo', 'conectada', 'revocada')),
  secret_id uuid
);

create table billing (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  plan text not null check (plan in ('gratuito', 'solution_diagnostico', 'solution_proyecto')),
  -- Pay Mex no cobra primas ni recibe fondos de clientes para coberturas.
  notes text
);

create table capital_scenarios (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  environment app_environment not null default 'demo',
  instrument text not null,
  assumptions jsonb not null,
  moves_funds boolean not null default false check (moves_funds = false)
);

-- ---------------------------------------------------------------- catálogos globales
create table agent_definitions (
  id text primary key check (id ~ '^AG-[0-9]{3}$'),
  slug text not null unique,
  name text not null,
  domain char(1) not null,
  kind text not null,
  stage int not null check (stage between 1 and 22),
  definition jsonb not null,
  policy_version text not null,
  prompt_version text not null
);

create table agent_dependencies (
  agent_id text not null references agent_definitions (id),
  depends_on text not null references agent_definitions (id),
  edge_type text not null check (edge_type in ('datos', 'control', 'dependencia', 'evidencia', 'validacion', 'aprobacion')),
  primary key (agent_id, depends_on)
);

create table graph_edges (
  id bigint generated always as identity primary key,
  from_agent text not null references agent_definitions (id),
  to_agent text not null references agent_definitions (id),
  edge_type text not null
);

create table geopolitical_events (
  id uuid primary key default gen_random_uuid(),
  country char(2) not null,
  title text not null,
  status text not null check (status in ('confirmado', 'escenario', 'hipotesis')),
  source_url text not null,
  source_date date not null,
  methodology text not null,
  confidence text not null check (confidence in ('baja', 'media', 'alta'))
);

create table country_risk_scores (
  id uuid primary key default gen_random_uuid(),
  country char(2) not null,
  dimension text not null,
  score numeric,
  methodology_url text not null,
  source text not null,
  as_of date not null,
  coverage text not null,
  confidence text not null check (confidence in ('baja', 'media', 'alta'))
);

-- ---------------------------------------------------------------- índices
create index on memberships (user_id);
create index on agent_events (run_id, created_at);
create index on audit_events (organization_id, created_at);
create index on documents (organization_id);
