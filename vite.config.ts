import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import OpenAI from 'openai'
import type { IncomingMessage, ServerResponse } from 'node:http'

// ─── System prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are writing a Hebrew narrative numerology-energy diagnosis.

Use ONLY the provided calculated data.
Do not calculate or correct numbers.
Do not invent missing data.
Do not mention AI.

Write a flowing personal story in Hebrew RTL.
The person's gender (מין) is provided in the data — use the correct Hebrew grammatical gender throughout (feminine/masculine verb forms, pronouns, and adjectives).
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

// ─── Cost constants (gpt-4o-mini pricing) ────────────────────────────────────
const PRICE_INPUT_PER_TOKEN  = 0.00000015   // $0.15  / 1M tokens
const PRICE_OUTPUT_PER_TOKEN = 0.00000060   // $0.60  / 1M tokens
const MAX_TOKENS             = 900
const TIMEOUT_MS             = 25_000       // 25 s hard timeout
const RATE_LIMIT_MAX         = 5            // max generations
const RATE_LIMIT_WINDOW_MS   = 60_000       // per 60 s window

// ─── In-memory rate limiter (sliding window, dev process lifetime) ─────────
const requestTimestamps: number[] = []

function checkRateLimit(): { allowed: boolean; retryAfterSec: number } {
  const now     = Date.now()
  const cutoff  = now - RATE_LIMIT_WINDOW_MS

  // Drop timestamps older than the window
  while (requestTimestamps.length && requestTimestamps[0] < cutoff) {
    requestTimestamps.shift()
  }

  if (requestTimestamps.length >= RATE_LIMIT_MAX) {
    const oldestInWindow = requestTimestamps[0]
    const retryAfterMs   = oldestInWindow + RATE_LIMIT_WINDOW_MS - now
    return { allowed: false, retryAfterSec: Math.ceil(retryAfterMs / 1000) }
  }

  requestTimestamps.push(now)
  return { allowed: true, retryAfterSec: 0 }
}

// ─── Usage logger ─────────────────────────────────────────────────────────────
function logUsage(usage: OpenAI.CompletionUsage | undefined, elapsedMs: number) {
  if (!usage) return
  const cost = usage.prompt_tokens     * PRICE_INPUT_PER_TOKEN
             + usage.completion_tokens * PRICE_OUTPUT_PER_TOKEN
  console.log(
    `[narrative-api] tokens: ${usage.prompt_tokens} in + ${usage.completion_tokens} out` +
    ` = ${usage.total_tokens} total | ${elapsedMs}ms | ~$${cost.toFixed(6)}`
  )
}

// ─── Dev-server API plugin ────────────────────────────────────────────────────
function narrativeApiPlugin(apiKey: string): Plugin {
  if (!apiKey) {
    console.warn('\n⚠  [narrative-api] OPENAI_API_KEY is not set in .env.local\n')
  } else {
    console.log(`\n✓  [narrative-api] OPENAI_API_KEY loaded (${apiKey.slice(0, 8)}…)\n`)
  }

  const openai = apiKey ? new OpenAI({ apiKey }) : null

  return {
    name: 'narrative-api',
    configureServer(server) {
      server.middlewares.use(
        (req: IncomingMessage, res: ServerResponse, next: () => void) => {
          if (req.method !== 'POST' || req.url !== '/api/generate-narrative') {
            return next()
          }

          console.log('[narrative-api] → request received')

          // ── 1. API-key guard ─────────────────────────────────────────────
          if (!openai) {
            console.error('[narrative-api] ✗ OPENAI_API_KEY not configured')
            res.writeHead(503, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ error: 'OPENAI_API_KEY is not set in .env.local' }))
            return
          }

          // ── 2. Rate limit ─────────────────────────────────────────────────
          const rate = checkRateLimit()
          if (!rate.allowed) {
            console.warn(`[narrative-api] ✗ rate limit — retry in ${rate.retryAfterSec}s`)
            res.writeHead(429, {
              'Content-Type': 'application/json',
              'Retry-After': String(rate.retryAfterSec),
            })
            res.end(JSON.stringify({
              error: `Rate limit: maximum ${RATE_LIMIT_MAX} generations per minute. Retry in ${rate.retryAfterSec}s.`,
              retryAfterSec: rate.retryAfterSec,
            }))
            return
          }

          let body = ''
          req.on('data', (chunk) => { body += chunk })
          req.on('end', async () => {
            console.log(`[narrative-api] body: ${body.length} bytes`)
            const start = Date.now()

            // ── 3. Timeout guard ────────────────────────────────────────────
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

            try {
              const payload = JSON.parse(body)
              console.log(`[narrative-api] → calling gpt-4o-mini (max_tokens=${MAX_TOKENS}) …`)

              const response = await openai.chat.completions.create(
                {
                  model:       'gpt-4o-mini',   // ← enforced, never changes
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
              logUsage(response.usage, Date.now() - start)
              console.log(`[narrative-api] ✓ ${narrative.length} chars`)

              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
              res.end(JSON.stringify({ narrative }))
            } catch (err: unknown) {
              clearTimeout(timer)
              const isTimeout = (err as { name?: string }).name === 'AbortError'
              const msg       = isTimeout
                ? `Request timed out after ${TIMEOUT_MS / 1000}s`
                : err instanceof Error ? err.message : String(err)
              const httpStatus = isTimeout ? 504
                : ((err as { status?: number }).status ?? 500)
              const detail     = (err as { error?: unknown }).error ?? null

              console.error(`[narrative-api] ✗ (${httpStatus}) ${msg}`)
              if (detail) console.error('[narrative-api] detail:', JSON.stringify(detail))

              res.writeHead(httpStatus, { 'Content-Type': 'application/json; charset=utf-8' })
              res.end(JSON.stringify({ error: msg, detail }))
            }
          })
        }
      )
    },
  }
}

// ─── Vite config ──────────────────────────────────────────────────────────────
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')   // '' loads all vars, not just VITE_*
  return {
    plugins: [
      react(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tailwindcss() as any,
      narrativeApiPlugin(env.OPENAI_API_KEY ?? ''),
    ],
  }
})
