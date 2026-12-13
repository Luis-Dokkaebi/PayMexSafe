-- Solicitudes de diagnóstico de Pay Mex Solution. Se insertan solo desde el backend
-- (service_role) tras validar y limitar tasa; nadie las lee desde el frontend.
create table solution_requests (
  id uuid primary key default gen_random_uuid(),
  environment app_environment not null default 'demo',
  company text not null check (length(company) between 2 and 160),
  contact_email text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  services text[] not null check (cardinality(services) between 1 and 10),
  description text not null check (length(description) between 10 and 2000),
  consent boolean not null check (consent),
  created_at timestamptz not null default now()
);
alter table solution_requests enable row level security;
-- Sin políticas: anon y authenticated no pueden leer ni escribir.
