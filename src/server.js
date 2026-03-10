import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Inicializar Supabase
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_API_KEY!
);

// Inicializar OpenRouter (usamos OpenAI SDK con base URL)
const openai = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

// Esquema de la base de datos (descripción para la IA)
const SCHEMA_DESCRIPTION = `
Tablas disponibles:

1. leads_raw
   - nombre, dni, mail, telefono, whatsapp, instagram, usuario_ig
   - origen, primer_origen, etapa, temperatura, calidad_lead, modelo_negocio
   - utm_source, utm_medium, utm_campaign, utm_content, utm_term
   - adname, adset, campaign, responsable, responsable_id, setter, closer, aplica
   - lista_negra (boolean), recuperado, cliente_viejo (boolean), agendo
   - facturacion, facturacion_total, cash_collected_total, saldo, inversion
   - score, fecha_llamada, fecha_agenda, fecha_venta, extra
   - respondio_apertura, confirmo_mensaje, llamada_meg, ghlid, call_confirm
   - llamada_cc, u_product_adquirido, f_venta_meg, estrategia_a, fecha_creada
   - seguimiento_setting, producto_de_interes, embudo_meg, embudo_club, producto_adq
   - fecha_cancelada, fecha_rt, nuevo_seguidor, recurso_ig, calendario_agendado
   - created_time, last_edited_time, archived (boolean)

2. comprobantes
   - adname, adset, agenda_format, csm_2_0, calidad, campaign, cantidad_de_pagos
   - cash_collected, cash_collected_ars, cash_collected_total, cliente
   - cobranza_relacionada, comprobante, conciliacion_financiera, conciliacion_financiera_2
   - conciliar, correspondiente_format, creado_por, dni_cuit, estado, facturacion
   - facturacion_ars, facturacion_arca, facturar, fecha_correspondiente, fecha_creado
   - fecha_de_agendamiento, fecha_facturado, fecha_respaldo, finalizar, info_comprobantes
   - mail, medios_de_pago, modelo_de_negocio, monto_pesos, origen, producto_format
   - productos, rebotar_pago, rectificar_pago, responsable_actual, score, tc, telefono
   - tipo, tipo_banco, venta_relacionada, verificacion, verificacion_comisiones
   - crear_registro_csm, agenda_periodo_a, agenda_periodo_m, correspondiente_periodo_m
   - correspondiente_periodo_a, estado_cc, fecha_de_venta_format, llamada_meg, cheque (boolean)
   - fecha_de_acreditacion, fecha_de_llamada, calendario_agendado, venta_periodo_m, venta_periodo_a
   - neto_club, medios_de_pago_format, setter, f_acreditacion, f_acreditacion_format
   - cliente_format, porcentaje_venta_vieja_format, acreditado_periodo_m, acreditado_periodo_y
   - porcentaje_venta_vieja, f_venta, f_transaccion_string, f_renovacion, f_renovacion_string
   - created_at, updated_at, ghlid

3. csm
   - id (PK), nombre, acceso, actividad, bienvenida, cant_prod, cashflow, closer, contrato
   - costos_1, costos_2, crm_2_0, dispo_acceso, eerr_economico, eerr_financiero
   - f_onboarding, fecha_final, formulario, mail, modulo_1..modulo_10, onboarding, pausa
   - productos_adquiridos, progreso_curso, proximo_contacto_csm, telefono
   - ultima_fecha_de_avance, ultima_respuesta, ultimo_producto_adquirido
   - fecha_de_agendamiento, fecha_de_agendamiento_format, agenda_periodo_m, agenda_periodo_a
   - modulo_1_format...modulo_10_format, f_onboarding_format, f_costos_1, f_costos_2
   - f_eerr_economico, f_eerr_financiero, f_cashflow, f_traffiker, f_coaching
   - costos_1_format, costos_2_format, eerr_eco_format, eerr_fin_format, cashflow_format
   - coaching_format, traffiker_format, despedida, caso_de_exito (date), fecha_final_renovacion
   - created_at, updated_at, ghlid

4. kpi_marketing_diario
   - fecha (date), origen, reuniones_agendadas, agendas_aplicables, cash_collected, facturacion
   - aplicaciones_formulario, aplicaciones_aplicables_ghl, leads_contactados_cc
   - call_confirmer_exitosos, llamadas_venta_asistidas_cce, ventas_cce
   - aplicaciones_no_calificaban_cc, llamadas_venta_asistidas_ccne, ventas_ccne

5. agenda_totales
   - anio, mes, total_agendados, total_aplica, total_respondio, total_confirmo
   - total_cancelado, total_no_asistidas, total_pendientes, total_efectuadas, total_ventas
   - total_paid_upfront, aov, tasa_cierre, ccne, ccne_efectuadas, ccne_vendidas
   - cce, cce_efectuadas, cce_vendidas, facturacion_total_mes, cash_collected_real_mes
   - cash_collected_otros_meses, cash_collected_agendas_mes
   - meg_1, meg_2, personalizado, renovacion_meg_personalizado, reportes_financieros
   - renovacion_meg, renovacion_meg_2, meg_2_1, renovacion_meg_2_1
   - facturacion_f_agenda, cash_collected_agenda

6. kpi_closers_mensual
   - anio, mes, closer, efectuadas, aplica, ventas_llamada, cierre_segun_llamada
   - asistencia_segun_llamada, efectuadas_agenda, aplica_agenda, tasa_asistencia, tasa_cierre
   - cash_collected, cash_collected_3m, facturacion, facturacion_3m
`;

// Función para convertir respuesta de IA a consulta Supabase
function parseQueryResponse(aiResponse) {
  try {
    // Extraer JSON si está envuelto en markdown o texto
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');
    const parsed = JSON.parse(jsonMatch[0]);

    return {
      table: parsed.table,
      columns: parsed.columns || '*',
      filters: parsed.filters || {},
      limit: parsed.limit || 10,
      orderBy: parsed.orderBy,
      aggregate: parsed.aggregate || null, // sum, count, avg
    };
  } catch (e) {
    throw new Error(`No pude interpretar la consulta: ${e.message}`);
  }
}

// Ejecutar consulta en Supabase
async function executeQuery(query) {
  const { table, columns, filters, limit, orderBy, aggregate } = query;

  if (!table || !SUPPORTED_TABLES.includes(table)) {
    throw new Error(`Tabla ${table} no soportada o no existe`);
  }

  let q = supabase.from(table).select(columns).limit(limit);

  // Aplicar filtros
  for (const [key, value] of Object.entries(filters)) {
    if (key.includes('.')) {
      // Filtro anidado (ej: filters["estado"] = "pendiente")
      q = q.eq(key, value);
    } else {
      q = q.eq(key, value);
    }
  }

  if (orderBy) {
    q = q.orderBy(orderBy.column, orderBy.order || 'desc');
  }

  const { data, error } = await q;

  if (error) throw error;

  // Si hay agregación, calcularla en JavaScript (para simplificar)
  if (aggregate) {
    // Implementar lógica de agregación sobre data si es necesario
    return { aggregated: true, data };
  }

  return data;
}

// Lista de tablas permitidas
const SUPPORTED_TABLES = [
  'leads_raw',
  'comprobantes',
  'csm',
  'kpi_marketing_diario',
  'agenda_totales',
  'kpi_closers_mensual',
  'webhook_logs',
  'cash_collected_diario_closer',
  'agenda_detalle_diario_closer',
  'ventas_diario_closer',
  'agenda_detalle_por_origen_closer',
];

// Endpoint principal
app.post('/chat', async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Se requiere un mensaje' });
  }

  try {
    // Paso 1: Preguntar a OpenRouter que convierta la pregunta en consulta
    const completion = await openai.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || 'openrouter/auto',
      messages: [
        {
          role: 'system',
          content: `Eres un asistente que convierte preguntas en consultas a Supabase.

${SCHEMA_DESCRIPTION}

Reglas:
- Responde solo con un objeto JSON, sin explicaciones.
- El JSON debe tener estas claves:
  {
    "table": "nombre_de_la_tabla",
    "columns": ["col1", "col2", ...] o "*",
    "filters": { "campo": "valor", ... },
    "limit": número (por defecto 10),
    "orderBy": { "column": "campo", "order": "asc|desc" } (opcional),
    "aggregate": null o "sum|count|avg" (opcional, para operaciones de agregación)
  }
- Usa filtros exactos. Para fechas, usa formato ISO (YYYY-MM-DD).
- Si la pregunta es ambigua, elige la tabla más relevante.
- Si pide totales o promedios, sugiere agregación.

Ejemplos:
Pregunta: "Muéstrame los últimos 10 leads de Instagram"
JSON:
{
  "table": "leads_raw",
  "columns": ["nombre", "mail", "telefono", "origen", "fecha_creada"],
  "filters": { "origen": "instagram" },
  "limit": 10,
  "orderBy": { "column": "fecha_creada", "order": "desc" }
}

Pregunta: "¿Cuántos leads se crearon hoy?"
JSON:
{
  "table": "leads_raw",
  "columns": ["id"],
  "filters": { "fecha_creada": "2025-03-09" },
  "limit": 1000,
  "aggregate": "count"
}`,
        },
        { role: 'user', content: message },
      ],
      temperature: 0.1,
      max_tokens: 500,
    });

    const aiResponse = completion.choices[0].message.content.trim();
    const query = parseQueryResponse(aiResponse);

    // Paso 2: Ejecutar consulta
    const results = await executeQuery(query);

    // Paso 3: Formatear respuesta natural
    const summary = await generateNaturalResponse(message, results, query);

    res.json({
      question: message,
      query,
      results,
      answer: summary,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      error: 'Error procesando la pregunta',
      details: error.message,
    });
  }
});

// Generar respuesta natural
async function generateNaturalResponse(question, results, query) {
  if (results.length === 0) {
    return 'No encontré resultados para esa consulta.';
  }

  const resultCount = results.length;

  // Preguntar a IA que formule una respuesta natural
  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || 'openrouter/auto',
      messages: [
        {
          role: 'system',
          content: 'Eres un asistente que resume resultados de bases de datos en español, de forma clara y concisa.',
        },
        {
          role: 'user',
          content: `Pregunta: "${question}"
Resultados (${resultCount} registros):
${JSON.stringify(results.slice(0, 10), null, 2)}${resultCount > 10 ? '\n... (más resultados)' : ''}

Formula una respuesta natural en español que responda la pregunta usando los datos. Si hay números, destácalos.`,
        },
      ],
      temperature: 0.5,
      max_tokens: 300,
    });

    return completion.choices[0].message.content.trim();
  } catch (e) {
    // Fallback: devolver raw
    return `Encontré ${resultCount} resultados. Primeros: ${JSON.stringify(results.slice(0, 3))}...`;
  }
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
  console.log(`Supabase: ${process.env.SUPABASE_URL}`);
});
