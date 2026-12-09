/**
 * Cloudflare Worker: contact acknowledgment emails via Resend.
 * Hardened with CORS allowlist, IP rate limiting, optional Turnstile siteverify.
 */

const ALLOWED_ORIGINS = [
    'https://brauporfafolio.web.app',
    'https://brauporfafolio.firebaseapp.com',
    'https://www.jbrau.dev',
    'https://jbrau.dev',
    'http://127.0.0.1:4173',
    'http://127.0.0.1:4174',
    'http://localhost:4173',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
]

const EXPECTED_HOSTNAMES = new Set([
    'jbrau.dev',
    'www.jbrau.dev',
    'brauporfafolio.web.app',
    'brauporfafolio.firebaseapp.com',
    'localhost',
    '127.0.0.1',
])

const RATE_LIMIT_MAX = 5
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000

/** @type {Map<string, number[]>} */
const rateLimitBuckets = new Map()

function securityHeaders() {
    return {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
        'X-Frame-Options': 'DENY',
    }
}

function corsHeaders(origin) {
    const headers = {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '3600',
        ...securityHeaders(),
    }
    if (origin && ALLOWED_ORIGINS.includes(origin)) {
        headers['Access-Control-Allow-Origin'] = origin
        headers['Vary'] = 'Origin'
    }
    return headers
}

function json(data, status, origin) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            ...corsHeaders(origin),
        },
    })
}

function getClientIp(request) {
    return (
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        'unknown'
    )
}

function isRateLimited(ip) {
    const now = Date.now()
    const recent = (rateLimitBuckets.get(ip) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS)
    if (recent.length >= RATE_LIMIT_MAX) {
        rateLimitBuckets.set(ip, recent)
        return true
    }
    recent.push(now)
    rateLimitBuckets.set(ip, recent)
    return false
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

async function verifyTurnstile({ token, secret, ip, expectedAction = 'contact' }) {
    if (!secret) return { ok: true, skipped: true }
    if (!token || typeof token !== 'string') return { ok: false, reason: 'missing_token' }

    const form = new URLSearchParams()
    form.set('secret', secret)
    form.set('response', token)
    if (ip && ip !== 'unknown') form.set('remoteip', ip)

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: form,
    })

    if (!res.ok) return { ok: false, reason: 'siteverify_http' }
    const data = await res.json()
    if (!data?.success)
        return { ok: false, reason: 'siteverify_failed', codes: data?.['error-codes'] }

    if (data.action && data.action !== expectedAction) {
        return { ok: false, reason: 'action_mismatch' }
    }

    if (data.hostname && !EXPECTED_HOSTNAMES.has(data.hostname)) {
        return { ok: false, reason: 'hostname_mismatch', hostname: data.hostname }
    }

    return { ok: true }
}

function buildAckEmail({ name, language }) {
    const safeName = escapeHtml(name.trim().slice(0, 80))
    const isEs = language !== 'en'

    const LINKEDIN_URL = 'https://www.linkedin.com/in/josebraulioe/'
    const GITHUB_URL = 'https://github.com/Jbraulio85'
    const PORTFOLIO_URL = 'https://jbrau.dev'

    const copy = isEs
        ? {
              subject: 'Gracias por tu mensaje — Braulio Echeverría',
              greeting: `Hola <strong style="color:#ff5a6a;">${safeName}</strong>,`,
              lead: 'Gracias por tu mensaje.',
              body: 'Recibí tu mensaje correctamente y lo revisaré con atención. Me pondré en contacto contigo a la mayor brevedad posible.',
              note: 'Si tu consulta es urgente, también puedes encontrarme en mis redes profesionales.',
              ctaLinkedin: 'LinkedIn',
              ctaGithub: 'GitHub',
              ctaPortfolio: 'Ver portafolio',
              signoff: 'Saludos cordiales,',
              role: 'Full Stack · EdTech / AI Builder · Docente · Guatemala',
              footer: 'Este es un mensaje automático de confirmación. Si no enviaste el formulario, puedes ignorar este correo.',
              text: `Hola ${name.trim()},\n\nGracias por tu mensaje. Recibí tu mensaje correctamente y me pondré en contacto contigo a la mayor brevedad posible.\n\nLinkedIn: ${LINKEDIN_URL}\nGitHub: ${GITHUB_URL}\nPortafolio: ${PORTFOLIO_URL}\n\nSaludos cordiales,\nBraulio Echeverría\nFull Stack · EdTech / AI Builder · Docente`,
          }
        : {
              subject: 'Thanks for your message — Braulio Echeverría',
              greeting: `Hi <strong style="color:#ff5a6a;">${safeName}</strong>,`,
              lead: 'Thank you for your message.',
              body: 'I received your message and will review it carefully. I will get back to you as soon as possible.',
              note: 'If your request is urgent, you can also reach me through my professional profiles.',
              ctaLinkedin: 'LinkedIn',
              ctaGithub: 'GitHub',
              ctaPortfolio: 'View portfolio',
              signoff: 'Best regards,',
              role: 'Full Stack · EdTech / AI Builder · Educator · Guatemala',
              footer: 'This is an automated confirmation. If you did not submit the contact form, you can safely ignore this email.',
              text: `Hi ${name.trim()},\n\nThank you for your message. I received it and will get back to you as soon as possible.\n\nLinkedIn: ${LINKEDIN_URL}\nGitHub: ${GITHUB_URL}\nPortfolio: ${PORTFOLIO_URL}\n\nBest regards,\nBraulio Echeverría\nFull Stack · EdTech / AI Builder · Educator`,
          }

    const html = `
<!DOCTYPE html>
<html lang="${isEs ? 'es' : 'en'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(copy.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#070d16;font-family:Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#070d16;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#121a27;border:1px solid #2a3548;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="height:4px;background-color:#ff5a6a;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:32px 32px 24px;">
              <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#8b96a8;">Braulio Echeverría</p>
              <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;font-weight:700;color:#e8edf5;">
                ${copy.lead}
              </h1>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#d1d5db;">
                ${copy.greeting}
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#d1d5db;">
                ${copy.body}
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#8b96a8;">
                ${copy.note}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="padding-right:10px;padding-bottom:10px;">
                    <a href="${LINKEDIN_URL}" style="display:inline-block;padding:12px 18px;background-color:#151e2d;border:1px solid #2a3548;border-radius:999px;color:#e8edf5;text-decoration:none;font-size:14px;font-weight:600;">
                      ${copy.ctaLinkedin}
                    </a>
                  </td>
                  <td style="padding-right:10px;padding-bottom:10px;">
                    <a href="${GITHUB_URL}" style="display:inline-block;padding:12px 18px;background-color:#151e2d;border:1px solid #2a3548;border-radius:999px;color:#e8edf5;text-decoration:none;font-size:14px;font-weight:600;">
                      ${copy.ctaGithub}
                    </a>
                  </td>
                  <td style="padding-bottom:10px;">
                    <a href="${PORTFOLIO_URL}" style="display:inline-block;padding:12px 18px;background-color:#ff5a6a;border:1px solid #ff5a6a;border-radius:999px;color:#070d16;text-decoration:none;font-size:14px;font-weight:600;">
                      ${copy.ctaPortfolio}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;background-color:#151e2d;border-top:1px solid #2a3548;">
              <p style="margin:0 0 4px;font-size:15px;line-height:1.6;color:#e8edf5;font-weight:700;">Braulio Echeverría</p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#8b96a8;">${copy.role}</p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#6b7280;">${copy.signoff}</p>
            </td>
          </tr>
        </table>
        <p style="margin:20px 0 0;max-width:560px;font-size:12px;line-height:1.6;color:#6b7280;text-align:center;">
          ${copy.footer}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`

    return {
        subject: copy.subject,
        html,
        text: copy.text,
    }
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin')

        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: corsHeaders(origin) })
        }

        if (request.method !== 'POST') {
            return json({ success: false, error: 'method_not_allowed' }, 405, origin)
        }

        if (origin && !ALLOWED_ORIGINS.includes(origin)) {
            return json({ success: false, error: 'origin_not_allowed' }, 403, origin)
        }

        const ip = getClientIp(request)
        if (isRateLimited(ip)) {
            return json({ success: false, error: 'rate_limited' }, 429, origin)
        }

        let body
        try {
            body = await request.json()
        } catch {
            return json({ success: false, error: 'invalid_json' }, 400, origin)
        }

        const { name, email, language = 'es', turnstileToken = '' } = body || {}

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            return json({ success: false, error: 'invalid_name' }, 400, origin)
        }

        if (!email || typeof email !== 'string' || !isValidEmail(email.trim())) {
            return json({ success: false, error: 'invalid_email' }, 400, origin)
        }

        try {
            const verification = await verifyTurnstile({
                token: turnstileToken,
                secret: env.TURNSTILE_SECRET,
                ip,
                expectedAction: 'contact',
            })
            if (!verification.ok) {
                return json({ success: false, error: 'turnstile_failed' }, 403, origin)
            }
        } catch (err) {
            console.error('Turnstile verification error', err)
            return json({ success: false, error: 'turnstile_failed' }, 403, origin)
        }

        if (!env.RESEND_API_KEY) {
            console.error('RESEND_API_KEY secret is missing')
            return json({ success: false, error: 'misconfigured' }, 500, origin)
        }

        const from = env.RESEND_FROM || 'Braulio Echeverría <noreply@jbrau.dev>'
        const replyTo = env.RESEND_REPLY_TO || 'braulioecheverria@kinal.org.gt'
        const content = buildAckEmail({ name, language })

        try {
            const resendResponse = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${env.RESEND_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    from,
                    to: [email.trim()],
                    reply_to: replyTo,
                    subject: content.subject,
                    html: content.html,
                    text: content.text,
                }),
            })

            if (!resendResponse.ok) {
                const errText = await resendResponse.text()
                console.error('Resend error', resendResponse.status, errText)
                return json({ success: false, error: 'send_failed' }, 502, origin)
            }

            return json({ success: true }, 200, origin)
        } catch (err) {
            console.error('Unexpected Resend failure', err)
            return json({ success: false, error: 'send_failed' }, 500, origin)
        }
    },
}
