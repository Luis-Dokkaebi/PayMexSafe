-- Row Level Security. Todo acceso de clientes pasa por pertenencia a la organización.
-- service_role (solo backend/worker) omite RLS por diseño de Supabase: nunca va al frontend.

alter table organizations enable row level security;
alter table profiles enable row level security;
alter table memberships enable row level security;
alter table roles enable row level security;
alter table document_requirements enable row level security;
alter table agent_definitions enable row level security;
alter table agent_dependencies enable row level security;
alter table graph_edges enable row level security;
alter table geopolitical_events enable row level security;
alter table country_risk_scores enable row level security;

-- Organizaciones: miembros leen; owner/admin actualizan.
create policy org_select on organizations for select to authenticated using (is_member(id));
create policy org_update on organizations for update to authenticated
  using (has_role(id, array['owner', 'admin']::member_role[]))
  with check (has_role(id, array['owner', 'admin']::member_role[]));

-- Perfil propio.
create policy profile_self_select on profiles for select to authenticated using (id = auth.uid());
create policy profile_self_upsert on profiles for insert to authenticated with check (id = auth.uid());
create policy profile_self_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Membresías: el miembro ve las de su organización; solo owner/admin administran.
create policy memb_select on memberships for select to authenticated using (is_member(organization_id));
create policy memb_admin_insert on memberships for insert to authenticated
  with check (has_role(organization_id, array['owner', 'admin']::member_role[]));
create policy memb_admin_update on memberships for update to authenticated
  using (has_role(organization_id, array['owner', 'admin']::member_role[]))
  with check (has_role(organization_id, array['owner', 'admin']::member_role[]));
create policy memb_admin_delete on memberships for delete to authenticated
  using (has_role(organization_id, array['owner', 'admin']::member_role[]));

-- Catálogos públicos de solo lectura (sin datos de clientes). Escritura solo service_role.
create policy roles_read on roles for select to authenticated, anon using (true);
create policy req_read on document_requirements for select to authenticated, anon using (true);
create policy agentdef_read on agent_definitions for select to authenticated, anon using (true);
create policy agentdep_read on agent_dependencies for select to authenticated, anon using (true);
create policy edges_read on graph_edges for select to authenticated, anon using (true);
create policy geo_read on geopolitical_events for select to authenticated using (true);
create policy crs_read on country_risk_scores for select to authenticated using (true);

-- Tablas por organización: políticas estándar generadas.
do $$
declare
  t text;
  tenant_tables text[] := array[
    'user_consents', 'documents', 'suppliers', 'importers', 'influencers', 'shops', 'shop_integrations',
    'social_posts', 'product_listings', 'matches', 'conversations', 'import_shipments', 'shipment_items',
    'shipment_costs', 'routes', 'currency_exposures', 'fx_scenarios', 'actuarial_models', 'actuarial_runs',
    'model_parameters', 'model_results', 'risk_metrics', 'insurance_quote_requests', 'insurance_quotes',
    'policy_documents', 'agent_runs', 'human_reviewers', 'model_reviews', 'integrations', 'billing',
    'capital_scenarios'
  ];
begin
  foreach t in array tenant_tables loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select to authenticated using (is_member(organization_id))', t || '_select', t);
    execute format($p$create policy %I on %I for insert to authenticated
      with check (has_role(organization_id, array['owner','admin','analyst']::member_role[]))$p$, t || '_insert', t);
    execute format($p$create policy %I on %I for update to authenticated
      using (has_role(organization_id, array['owner','admin','analyst']::member_role[]))
      with check (has_role(organization_id, array['owner','admin','analyst']::member_role[]))$p$, t || '_update', t);
    execute format($p$create policy %I on %I for delete to authenticated
      using (has_role(organization_id, array['owner','admin']::member_role[]))$p$, t || '_delete', t);
  end loop;
end $$;

-- Eventos de agentes: append-only para clientes (insertan analistas; nadie edita ni borra).
alter table agent_events enable row level security;
create policy agent_events_select on agent_events for select to authenticated using (is_member(organization_id));
create policy agent_events_insert on agent_events for insert to authenticated
  with check (has_role(organization_id, array['owner', 'admin', 'analyst']::member_role[]));

-- Bitácora de auditoría: lectura para miembros; escritura solo por funciones del backend.
alter table audit_events enable row level security;
create policy audit_select on audit_events for select to authenticated using (is_member(organization_id));

create or replace function forbid_mutation() returns trigger language plpgsql as $$
begin
  raise exception 'La tabla % es append-only', tg_table_name;
end $$;
create trigger audit_events_immutable before update or delete on audit_events
  for each row execute function forbid_mutation();
create trigger agent_events_immutable before update or delete on agent_events
  for each row execute function forbid_mutation();

-- Aprobaciones: analistas solicitan; solo reviewer/admin/owner deciden y nunca su propia solicitud.
alter table approvals enable row level security;
create policy approvals_select on approvals for select to authenticated using (is_member(organization_id));
create policy approvals_request on approvals for insert to authenticated
  with check (
    has_role(organization_id, array['owner', 'admin', 'analyst']::member_role[])
    and requested_by = auth.uid() and status = 'pendiente' and decided_by is null
  );
create policy approvals_decide on approvals for update to authenticated
  using (has_role(organization_id, array['owner', 'admin', 'reviewer']::member_role[]) and requested_by is distinct from auth.uid())
  with check (decided_by = auth.uid() and status in ('aprobada', 'rechazada'));
