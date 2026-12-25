/**
 * Cloudflare Worker: monirhossen-contact
 * Receives POST /api/contact briefs from https://monirhossen.tech and sends
 * them directly to Monir's verified inbox via Cloudflare Email Service binding.
 */

const ALLOWED_ORIGINS = new Set([
  'https://monirhossen.tech',
  'https://www.monirhossen.tech',
  'https://monirhossen.pages.dev'
]);

const FROM_EMAIL = 'hello@monirhossen.tech';
const TO_EMAIL = 'hey.monir07@gmail.com';

function corsHeaders(origin) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://monirhossen.tech';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanHeader(str) {
  return String(str).replace(/[\r\n]+/g, ' ').trim();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = {
      'Content-Type': 'application/json',
      ...corsHeaders(origin)
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
        status: 405,
        headers
      });
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON body' }), {
        status: 400,
        headers
      });
    }

    // Silent honeypot for bots
    if (payload && typeof payload.website === 'string' && payload.website.trim().length > 0) {
      return new Response(JSON.stringify({ ok: true, id: 'accepted' }), { status: 200, headers });
    }

    const name = cleanHeader(payload?.name || '').slice(0, 120);
    const email = cleanHeader(payload?.email || '').slice(0, 200);
    const message = String(payload?.message || '').trim().slice(0, 4000);
    const needs = Array.isArray(payload?.needs)
      ? payload.needs.map(n => cleanHeader(n).slice(0, 60)).filter(Boolean).slice(0, 6)
      : [];

    if (!name) {
      return new Response(JSON.stringify({ ok: false, error: 'Please enter your name.' }), { status: 400, headers });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ ok: false, error: 'Please enter a valid email address.' }), { status: 400, headers });
    }
    if (message.length < 10) {
      return new Response(JSON.stringify({ ok: false, error: 'Please share a bit more about your project.' }), { status: 400, headers });
    }

    const needsText = needs.length ? needs.join(', ') : 'General Inquiry';
    const subject = `New Project Brief from ${name} — ${needsText}`;
    const timestamp = new Date().toISOString();

    const textBody = [
      `New Project Brief via monirhossen.tech`,
      `========================================`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Looking for: ${needsText}`,
      `Submitted: ${timestamp}`,
      ``,
      `Message:`,
      message
    ].join('\n');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F2F2F5; padding: 28px 16px; color: #1B1C24;">
        <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 18px; border: 1px solid #E4E4EE; overflow: hidden;">
          <div style="background: #ABA6F2; padding: 18px 24px; color: #FFFFFF;">
            <div style="font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.9;">MONIRHOSSEN.TECH · NEW BRIEF</div>
            <div style="font-size: 20px; font-weight: 700; margin-top: 4px;">${escapeHtml(name)}</div>
          </div>
          <div style="padding: 24px;">
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
              <tr><td style="padding: 6px 0; color: #6B6E80; width: 110px;">Reply Email</td><td style="padding: 6px 0; font-weight: 600;"><a href="mailto:${escapeHtml(email)}" style="color: #5A52C4;">${escapeHtml(email)}</a></td></tr>
              <tr><td style="padding: 6px 0; color: #6B6E80;">Category</td><td style="padding: 6px 0; font-weight: 600;">${escapeHtml(needsText)}</td></tr>
              <tr><td style="padding: 6px 0; color: #6B6E80;">Submitted</td><td style="padding: 6px 0;">${escapeHtml(timestamp)}</td></tr>
            </table>
            <div style="background: #F7F7FB; border: 1px solid #E7E7F1; border-radius: 12px; padding: 16px; font-size: 14.5px; line-height: 1.65; white-space: pre-wrap;">${escapeHtml(message)}</div>
            <p style="font-size: 12px; color: #7C7F92; margin-top: 18px;">Hit <strong>Reply</strong> in your email client to respond directly to ${escapeHtml(name)} (${escapeHtml(email)}).</p>
          </div>
        </div>
      </div>
    `;

    try {
      const result = await env.EMAIL.send({
        from: { email: FROM_EMAIL, name: 'Monir Portfolio' },
        to: TO_EMAIL,
        replyTo: { email, name },
        subject,
        text: textBody,
        html: htmlBody
      });

      console.log(JSON.stringify({ event: 'contact_sent', to: TO_EMAIL, fromVisitor: email, messageId: result?.messageId || null }));

      return new Response(JSON.stringify({
        ok: true,
        messageId: result?.messageId || null
      }), { status: 200, headers });
    } catch (err) {
      console.error(JSON.stringify({ event: 'contact_send_failed', error: String(err) }));
      return new Response(JSON.stringify({
        ok: false,
        error: 'Could not deliver right now. Please email hello@monirhossen.tech directly.',
        detail: String(err?.message || err)
      }), { status: 502, headers });
    }
  }
};
