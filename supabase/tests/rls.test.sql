-- Pruebas de aislamiento multi-tenant y controles. Falla con excepción si algo no se cumple.
\set ON_ERROR_STOP on
insert into auth.users (id) values
  ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000b1');
insert into organizations (id, name, person_type) values
  ('11111111-1111-1111-1111-111111111111', 'Org A demo', 'moral'),
  ('22222222-2222-2222-2222-222222222222', 'Org B demo', 'moral');
insert into memberships values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a1', 'analyst'),
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a2', 'reviewer'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000b1', 'owner');
insert into import_shipments (organization_id, reference, invoice_currency, invoice_total) values
  ('11111111-1111-1111-1111-111111111111', 'A-1', 'CNY', 558000),
  ('22222222-2222-2222-2222-222222222222', 'B-1', 'USD', 1000);
insert into storage.objects (bucket_id, name) values
  ('documents', '11111111-1111-1111-1111-111111111111/factura.pdf'),
  ('documents', '22222222-2222-2222-2222-222222222222/factura.pdf');

-- 1. Aislamiento: el analista de A solo ve A.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
do $$ begin
  assert (select count(*) from import_shipments) = 1, 'analista A ve envíos de otra organización';
  assert (select reference from import_shipments) = 'A-1', 'analista A no ve su envío';
  assert (select count(*) from organizations) = 1, 'analista A ve otra organización';
  assert (select count(*) from storage.objects) = 1, 'analista A ve documentos de otra organización';
end $$;

-- 2. No puede insertar en otra organización.
do $$ begin
  begin
    insert into import_shipments (organization_id, reference, invoice_currency, invoice_total)
      values ('22222222-2222-2222-2222-222222222222', 'X', 'USD', 1);
    raise exception 'FALLO: insertó en otra organización';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 3. Usuarios (y agentes con credencial de usuario) no pueden editar el catálogo de agentes.
do $$ begin
  assert (select count(*) from agent_definitions) = 137, 'catálogo incompleto';
  update agent_definitions set policy_version = 'hack' where id = 'AG-001';
  assert (select policy_version from agent_definitions where id = 'AG-001') = 'pol-1.0.0', 'catálogo editable';
end $$;

-- 4. Aprobaciones: el analista solicita y no puede aprobar.
insert into approvals (organization_id, agent_id, requested_by)
  values ('11111111-1111-1111-1111-111111111111', 'AG-128', '00000000-0000-0000-0000-0000000000a1');
do $$ begin
  update approvals set status = 'aprobada', decided_by = auth.uid(), decided_at = now();
  assert (select status from approvals) = 'pendiente', 'el analista aprobó su propia solicitud';
end $$;

-- 5. El revisor sí aprueba (cuatro ojos).
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
do $$ begin
  update approvals set status = 'aprobada', decided_by = auth.uid(), decided_at = now();
  assert (select status from approvals) = 'aprobada', 'el revisor no pudo aprobar';
end $$;

-- 6. Bitácora append-only: ni el superusuario puede editar eventos.
reset role;
insert into agent_runs (id, organization_id, run_key, seed, mode, langgraph_thread_id)
  values ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'RUN-1', 1, 'SIMULACION', 'RUN-1');
insert into agent_events (organization_id, run_id, agent_id, event_type, idempotency_key, evidence_hash)
  values ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'AG-001', 'completado', 'k1', 'abc');
do $$ begin
  begin
    update agent_events set event_type = 'error';
    raise exception 'FALLO: agent_events editable';
  exception when raise_exception then
    if sqlerrm not like '%append-only%' then raise; end if;
  end;
end $$;

-- 7. Idempotencia: la misma clave no duplica.
do $$ begin
  begin
    insert into agent_events (organization_id, run_id, agent_id, event_type, idempotency_key, evidence_hash)
      values ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'AG-001', 'completado', 'k1', 'abc');
    raise exception 'FALLO: evento duplicado';
  exception when unique_violation then null;
  end;
end $$;

-- 8. Completar sin evidencia está prohibido.
do $$ begin
  begin
    insert into agent_events (organization_id, run_id, agent_id, event_type, idempotency_key)
      values ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'AG-002', 'completado', 'k2');
    raise exception 'FALLO: completado sin evidencia';
  exception when check_violation then null;
  end;
end $$;

-- 9. Ejecución real solo en producción; capital nunca mueve fondos; Shopify no se marca conectado sin OAuth.
do $$ begin
  begin
    insert into agent_runs (organization_id, run_key, seed, mode, langgraph_thread_id)
      values ('11111111-1111-1111-1111-111111111111', 'RUN-2', 1, 'EJECUCION_REAL', 'RUN-2');
    raise exception 'FALLO: ejecución real en demo';
  exception when check_violation then null;
  end;
  begin
    insert into capital_scenarios (organization_id, instrument, assumptions, moves_funds)
      values ('11111111-1111-1111-1111-111111111111', 'VC', '{}', true);
    raise exception 'FALLO: escenario de capital mueve fondos';
  exception when check_violation then null;
  end;
  insert into shops (id, organization_id, name, platform)
    values ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'Tienda demo', 'demo');
  begin
    insert into shop_integrations (organization_id, shop_id, provider, status)
      values ('11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'shopify', 'conectado');
    raise exception 'FALLO: Shopify conectado sin OAuth';
  exception when check_violation then null;
  end;
end $$;

-- 10. anon no lee datos de clientes (RLS sin política para anon ⇒ cero filas).
set role anon;
do $$ begin
  assert (select count(*) from import_shipments) = 0, 'anon leyó envíos';
  assert (select count(*) from agent_definitions) = 137, 'anon no lee el catálogo público';
end $$;
reset role;
select 'RLS OK: 10 grupos de pruebas pasaron' as resultado;
