import { getSupabase, sendJson, readBody, isAdmin } from './_supabase.js';

function addDays(date, days) {
  const d = date ? new Date(date) : new Date();
  const base = d.getTime() > Date.now() ? d : new Date();
  base.setDate(base.getDate() + Number(days || 30));
  return base.toISOString();
}

export default async function handler(req, res) {
  try {
    if (!isAdmin(req)) return sendJson(res, 401, { ok: false, error: 'unauthorized' });
    const supabase = getSupabase();

    if (req.method === 'GET') {
      const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true, clients: data });
    }

    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    const body = await readBody(req);

    if (body.action === 'create') {
      const payload = {
        slug: body.slug,
        company_name: body.companyName,
        domain: body.domain || null,
        status: body.status || 'trial',
        plan: body.plan || 'start',
        paid_until: body.paidUntil || addDays(null, body.periodDays || 14),
        price_per_m2: body.pricePerM2 || 1800,
        payment_link: body.paymentLink || process.env.DEFAULT_PAYMENT_LINK || null,
        telegram_chat_id: body.telegramChatId || null,
        telegram_bot_token: body.telegramBotToken || null
      };
      const { data, error } = await supabase.from('clients').insert(payload).select('*').single();
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true, client: data });
    }

    if (body.action === 'renew') {
      const { data: client, error: findError } = await supabase.from('clients').select('*').eq('slug', body.slug).single();
      if (findError || !client) return sendJson(res, 404, { ok: false, error: 'client_not_found' });
      const paidUntil = addDays(client.paid_until, body.periodDays || 30);
      const { data, error } = await supabase
        .from('clients')
        .update({ status: 'active', paid_until: paidUntil, plan: body.plan || client.plan })
        .eq('id', client.id)
        .select('*')
        .single();
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      await supabase.from('payments').insert({
        client_id: client.id,
        provider: body.provider || 'manual',
        amount: body.amount || 0,
        status: 'paid',
        period_days: body.periodDays || 30,
        raw_payload: body
      });
      return sendJson(res, 200, { ok: true, client: data });
    }

    if (body.action === 'block') {
      const { data, error } = await supabase.from('clients').update({ status: 'blocked' }).eq('slug', body.slug).select('*').single();
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true, client: data });
    }

    return sendJson(res, 400, { ok: false, error: 'unknown_action' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
}
