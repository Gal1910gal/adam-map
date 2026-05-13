// Vercel serverless function — API key is server-side only, never in the browser bundle
import OpenAI from 'openai'
import type { IncomingMessage, ServerResponse } from 'node:http'

// ─── Cost constants ───────────────────────────────────────────────────────────
const MAX_TOKENS  = 900
const TIMEOUT_MS  = 25_000
const PRICE_IN    = 0.00000015   // $0.15 / 1M input tokens
const PRICE_OUT   = 0.00000060   // $0.60 / 1M output tokens

// ─── System prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are writing a Hebrew narrative numerology-energy diagnosis.

Use ONLY the provided calculated data.
Do not calculate or correct numbers.
Do not invent missing data.
Do not mention AI.

Write a flowing personal story in Hebrew RTL.
Do not use bullet points unless necessary.

Tone:
warm, deep, emotionally intelligent, grounded, professional.

Structure:
1. Opening paragraph about the person's core movement.
2. Core frequency and identity.
3. Life path and manifestation.
4. Name and gematria layer.
5. Chakra-energy layer.
6. Patterns and inner tensions.
7. Personal year and timing.
8. Practical direction.
9. Empowering closing paragraph.

Important:
Avoid deterministic predictions.
Use phrases like:
"נראה ש..."
"יש כאן נטייה..."
"המפה מצביעה על..."
"הכיוון המתאים הוא..."

Return only the Hebrew narrative.

Critical rule: Do NOT mention raw accumulation numbers (like 1085, 443, 642, 1006 or any 3-4 digit gematria sums).
Only reference the reduced frequencies: 14/5, 11/2, 3, 4, 8 etc.`

// ─── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
  if (req.method !== 'POST')    { res.writeHead(405); res.end(); return }

  // API-key guard
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    console.error('[generate-narrative] OPENAI_API_KEY not configured')
    res.writeHead(503, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'OPENAI_API_KEY is not configured on the server' }))
    return
  }

  let body = ''
  for await (const chunk of req) body += chunk

  const start      = Date.now()
  const controller = new AbortController()
  const timer      = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const payload = JSON.parse(body)
    const openai  = new OpenAI({ apiKey })

    // Usage log (Vercel logs are visible in the dashboard)
    console.log(`[generate-narrative] → gpt-4o-mini, max_tokens=${MAX_TOKENS}`)

    const response = await openai.chat.completions.create(
      {
        model:       'gpt-4o-mini',   // ← enforced
        max_tokens:  MAX_TOKENS,
        temperature: 0.75,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user',   content: JSON.stringify(payload, null, 2) },
        ],
      },
      { signal: controller.signal }
    )

    clearTimeout(timer)

    const narrative = response.choices[0]?.message?.content ?? ''
    const usage     = response.usage
    const elapsed   = Date.now() - start

    if (usage) {
      const cost = usage.prompt_tokens * PRICE_IN + usage.completion_tokens * PRICE_OUT
      console.log(
        `[generate-narrative] ✓ tokens: ${usage.prompt_tokens}in + ${usage.completion_tokens}out` +
        ` | ${elapsed}ms | ~$${cost.toFixed(6)}`
      )
    }

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ narrative }))
  } catch (err: unknown) {
    clearTimeout(timer)
    const isTimeout = (err as { name?: string }).name === 'AbortError'
    const msg       = isTimeout
      ? `Request timed out after ${TIMEOUT_MS / 1000}s`
      : err instanceof Error ? err.message : String(err)
    const status    = isTimeout ? 504
      : ((err as { status?: number }).status ?? 500)

    console.error(`[generate-narrative] ✗ (${status}) ${msg}`)

    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error: msg }))
  }
}
