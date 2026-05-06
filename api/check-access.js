import { getSupabase, sendJson, getAccess } from './_supabase.js';

export default async function handler(req, res) {
  try {
    const slug = req.query.slug;
    if (!slug) return sendJson(res, 400, { ok: false, error: 'slug_required' });

    const supabase = getSupabase();
    const { data: client, error } = await supabase
      .from('clients')
      .select('id,slug,company_name,domain,status,plan,paid_until,price_per_m2,edging_price_per_m,zipper_price_per_m,install_price_per_m2,logo_url,payment_link')
      .eq('slug', slug)
      .single();

    if (error || !client) return sendJson(res, 404, { ok: false, error: 'client_not_found' });

    const access = getAccess(client, req.headers.origin || req.headers.referer || '');
    const settings = access.allowed ? {
      companyName: client.company_name,
      plan: client.plan,
      paidUntil: client.paid_until,
      logoUrl: client.logo_url,
      pricePerM2: Number(client.price_per_m2),
      edgingPricePerM: Number(client.edging_price_per_m),
      zipperPricePerM: Number(client.zipper_price_per_m),
      installPricePerM2: Number(client.install_price_per_m2),
      features: {
        pdf: ['business','pro'].includes(client.plan),
        telegram: ['business','pro'].includes(client.plan),
        materialCalc: ['pro'].includes(client.plan)
      }
    } : null;

    return sendJson(res, 200, {
      ok: true,
      allowed: access.allowed,
      reason: access.reason,
      paymentLink: client.payment_link || process.env.DEFAULT_PAYMENT_LINK || null,
      settings
    });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
}
