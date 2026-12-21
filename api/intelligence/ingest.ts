import { createClient } from '@supabase/supabase-js'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
  const supabaseKey =
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: 'SUPABASE_URL and SUPABASE_KEY are not configured.' })
  }

  const body = req.body || {}
  const eventType = String(body.event_type || 'EVENT').trim()
  const entityType = String(body.entity_type || 'record').trim()
  const entityId = String(body.entity_id || '').trim()
  const summary = String(body.summary || '').trim()
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {}
  const appName = String(body.app_name || 'Sai Gayatri Industries').trim()
  const tenantId = 'sai-gayatri'

  if (!summary && !entityId) {
    return res.status(400).json({ error: 'summary or entity_id is required' })
  }

  const supabase = createClient(supabaseUrl, supabaseKey)
  const results: Record<string, string> = {}

  const { error: evErr } = await supabase.from('intelligence_events').insert({
    tenant_id: tenantId,
    app_name: appName,
    event_type: eventType,
    entity_type: entityType,
    entity_id: entityId,
    summary,
    payload
  })
  results.intelligence_events = evErr ? evErr.message : 'ok'

  const docKey = `${entityType}:${entityId || Date.now()}`
  const { error: ragErr } = await supabase.from('rag_documents').upsert({
    doc_key: docKey,
    tenant_id: tenantId,
    entity_type: entityType,
    entity_id: entityId,
    title: `${eventType}${entityId ? ` · ${entityId}` : ''}`,
    content: summary,
    metadata: payload,
    updated_at: new Date().toISOString()
  })
  results.rag_documents = ragErr ? ragErr.message : 'ok'

  if (entityType === 'sale' && typeof payload.total === 'number') {
    const { error: kpiErr } = await supabase.from('kpi_snapshots').upsert({
      key: 'latest_sale_total',
      tenant_id: tenantId,
      data: { entity_id: entityId, event_type: eventType, ...payload },
      updated_at: new Date().toISOString()
    })
    results.kpi_snapshots = kpiErr ? kpiErr.message : 'ok'
  }

  return res.status(200).json({ ok: true, results })
}
