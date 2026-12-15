/** Genera supabase/seed.sql desde el catálogo TypeScript (fuente única de verdad). */
import { writeFileSync } from "node:fs";
import { AGENTS, EDGES } from "../src/lib/agents/catalog";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

const agentRows = AGENTS.map(
  (a) => `(${q(a.id)}, ${q(a.slug)}, ${q(a.name)}, ${q(a.domain)}, ${q(a.kind)}, ${a.stage}, ${q(JSON.stringify(a))}::jsonb, ${q(a.policyVersion)}, ${q(a.promptVersion)})`,
);
const depRows = AGENTS.flatMap((a) => a.dependencies.map((d) => `(${q(a.id)}, ${q(d.id)}, ${q(d.type)})`));
const edgeRows = EDGES.map((e) => `(${q(e.from)}, ${q(e.to)}, ${q(e.type)})`);

const requirements: [string, string, string, string, string, number][] = [
  ["usuario_paymex", "cotizar_safe", "identificacion_oficial", "Solo si se solicita una cotización con contraparte que la exige", "Equipo de cumplimiento", 1825],
  ["usuario_paymex", "cotizar_safe", "contacto_y_consentimiento", "Para responder la solicitud", "Equipo de atención", 730],
  ["importador", "importacion", "acta_constitutiva", "Acreditar existencia de la persona moral", "Cumplimiento", 3650],
  ["importador", "importacion", "constancia_situacion_fiscal", "Validar RFC y régimen", "Cumplimiento", 3650],
  ["importador", "importacion", "identificacion_representante", "Validar facultades del representante", "Cumplimiento", 3650],
  ["importador", "importacion", "factura_comercial", "Calcular exposición, costo puesto y validar mercancía", "Operaciones y agentes C/G", 3650],
  ["importador", "importacion", "packing_list", "Conciliar cantidades y bultos", "Operaciones", 3650],
  ["importador", "importacion", "bl_awb", "Validar ruta, puertos y fechas", "Operaciones y logística", 3650],
  ["importador", "importacion", "certificado_origen", "Solo si se invoca un tratado comercial", "Operaciones", 3650],
  ["tienda", "conectar_shopify", "autorizacion_oauth", "Leer catálogo y pedidos con scopes aprobados; nunca contraseña", "Agente conector Shopify", 365],
  ["proveedor", "registro", "registro_empresa", "Verificar existencia y jurisdicción del proveedor", "Cumplimiento", 1825],
];
const reqRows = requirements.map((r) => `(${r.slice(0, 5).map((x) => q(String(x))).join(", ")}, ${r[5]})`);

const sql = `-- Generado por scripts/gen-seed.ts. No editar a mano.
insert into agent_definitions (id, slug, name, domain, kind, stage, definition, policy_version, prompt_version) values
${agentRows.join(",\n")};

insert into agent_dependencies (agent_id, depends_on, edge_type) values
${depRows.join(",\n")};

insert into graph_edges (from_agent, to_agent, edge_type) values
${edgeRows.join(",\n")};

insert into document_requirements (profile_type, operation_type, document_type, reason, visible_to, retention_days) values
${reqRows.join(",\n")};
`;
writeFileSync("supabase/seed.sql", sql);
process.stdout.write(`seed.sql: ${AGENTS.length} agentes, ${depRows.length} dependencias\n`);
