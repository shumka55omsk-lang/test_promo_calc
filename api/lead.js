import { getSupabase, sendJson, readBody, getAccess } from './_supabase.js';

async function sendTelegram(client, lead) {
  if (!client.telegram_bot_token || !client.telegram_chat_id) return;
  const text = [
    `🪟 Новая заявка: ${client.company_name}`,
    `Имя: ${lead.customer_name || '-'}`,
    `Телефон: ${lead.customer_phone || '-'}`,
    `Мессенджер: ${lead.customer_messenger || '-'}`,
    `Сумма: ${Math.round(lead.total_price).toLocaleString('ru-RU')} ₽`,
    `Окна: ${JSON.stringify(lead.windows_data)}`
  ].join('\n');

  await fetch(`https://api.telegram.org/bot${client.telegram_bot_token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: client.telegram_chat_id, text })
  });
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    const body = await readBody(req);
    const slug = body.slug;
    if (!slug) return sendJson(res, 400, { ok: false, error: 'slug_required' });

    const supabase = getSupabase();
    const { data: client, error } = await supabase
      .from('clients')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !client) return sendJson(res, 404, { ok: false, error: 'client_not_found' });
    const access = getAccess(client, req.headers.origin || req.headers.referer || '');
    if (!access.allowed) return sendJson(res, 403, { ok: false, error: access.reason });

    const lead = {
      client_id: client.id,
      customer_name: body.customerName || null,
      customer_phone: body.customerPhone || null,
      customer_messenger: body.customerMessenger || null,
      windows_data: body.windows || [],
      total_price: Number(body.totalPrice || 0),
      source_url: body.sourceUrl || null
    };

    const { data, error: insertError } = await supabase.from('leads').insert(lead).select('id').single();
    if (insertError) return sendJson(res, 500, { ok: false, error: insertError.message });

    sendTelegram(client, lead).catch(() => {});
    return sendJson(res, 200, { ok: true, leadId: data.id });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
}
