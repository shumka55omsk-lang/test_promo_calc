import { getSupabase, sendJson, readBody } from './_supabase.js';

function addDays(date, days) {
  const d = date ? new Date(date) : new Date();
  const base = d.getTime() > Date.now() ? d : new Date();
  base.setDate(base.getDate() + Number(days || 30));
  return base.toISOString();
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method_not_allowed' });

    const secret = req.headers['x-payment-secret'];
    if (process.env.PAYMENT_PROVIDER_SECRET && secret !== process.env.PAYMENT_PROVIDER_SECRET) {
      return sendJson(res, 401, { ok: false, error: 'bad_secret' });
    }

    const body = await readBody(req);
    // Universal payload expected from payment provider or automation:
    // { slug: 'demo', amount: 1990, status: 'paid', periodDays: 30, providerPaymentId: '...' }
    if (body.status !== 'paid') return sendJson(res, 200, { ok: true, ignored: true });
    if (!body.slug) return sendJson(res, 400, { ok: false, error: 'slug_required' });

    const supabase = getSupabase();
    const { data: client, error: findError } = await supabase.from('clients').select('*').eq('slug', body.slug).single();
    if (findError || !client) return sendJson(res, 404, { ok: false, error: 'client_not_found' });

    const periodDays = Number(body.periodDays || 30);
    const paidUntil = addDays(client.paid_until, periodDays);
    const { data, error } = await supabase
      .from('clients')
      .update({ status: 'active', paid_until: paidUntil })
      .eq('id', client.id)
      .select('*')
      .single();
    if (error) return sendJson(res, 500, { ok: false, error: error.message });

    await supabase.from('payments').insert({
      client_id: client.id,
      provider: body.provider || 'webhook',
      provider_payment_id: body.providerPaymentId || null,
      amount: body.amount || 0,
      status: body.status,
      period_days: periodDays,
      raw_payload: body
    });

    return sendJson(res, 200, { ok: true, client: data });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
}
