import { useState, useMemo, useEffect, useRef } from 'react'
import InputForm from './components/InputForm'
import Dashboard from './components/Dashboard'
import DestinyMatrixView from './components/DestinyMatrixView'
import {
  buildProfile,
  calcPatterns, calcChakraStrengths,
  type NumerologyProfile, type PatternScore,
} from './engine'
import { calcDestinyMatrix, type DestinyMatrixProfile } from './engine/destinyMatrix'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Entry {
  name: string
  day: number; month: number; year: number
  profile: NumerologyProfile       // Engine 1 — Hebrew gematria
  matrix:  DestinyMatrixProfile    // Engine 2 — Destiny Matrix
}

type Tab = 'energy' | 'destiny' | 'combined'

// ─── Palette ──────────────────────────────────────────────────────────────────
const TEXT1  = '#2a1f12'
const TEXT3  = '#8c7a62'
const CARD   = 'rgba(255,251,243,0.90)'
const CARD_B = 'rgba(185,158,118,0.22)'

// ─── Tab bar ──────────────────────────────────────────────────────────────────
const TABS: { id: Tab; label: string }[] = [
  { id: 'energy',   label: 'מפת האנרגיה האנושית' },
  { id: 'destiny',  label: 'מטריקס הגורל' },
  { id: 'combined', label: 'ניתוח משולב' },
]

function TabBar({
  active, onChange, onReset,
}: {
  active: Tab
  onChange: (t: Tab) => void
  onReset: () => void
}) {
  return (
    <div className="no-print tabs" style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: 'rgba(246,240,228,0.94)',
      backdropFilter: 'blur(12px)',
      borderBottom: `1px solid ${CARD_B}`,
      padding: '0 20px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 8,
    }}>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2 }}>
        {TABS.map(t => {
          const isActive = t.id === active
          return (
            <button key={t.id}
              onClick={() => onChange(t.id)}
              style={{
                padding: '12px 16px',
                fontSize: 12, fontWeight: isActive ? 700 : 500,
                color: isActive ? TEXT1 : TEXT3,
                background: 'none',
                border: 'none',
                borderBottom: `2.5px solid ${isActive ? '#a07030' : 'transparent'}`,
                cursor: 'pointer',
                transition: 'all 0.15s',
                whiteSpace: 'nowrap',
              }}>
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Reset */}
      <button onClick={onReset}
        style={{
          fontSize: 11, color: TEXT3,
          background: 'none', border: `1px solid ${CARD_B}`,
          borderRadius: 8, padding: '5px 10px',
          cursor: 'pointer',
        }}>
        ← מפה חדשה
      </button>
    </div>
  )
}

// ─── Combined analysis tab ────────────────────────────────────────────────────
function CombinedAnalysis({ entry }: { entry: Entry }) {
  const { profile, matrix } = entry
  const TEXT4 = '#b0a090'
  const CARD_S = '0 2px 24px rgba(130,95,50,0.09), 0 1px 4px rgba(130,95,50,0.06)'

  const insights = [
    {
      title: 'מסלול חיים מול מרכז המטריקס',
      body: `מסלול החיים (גמטריה עברית): ${profile.date.lifePathDisplay}  |  מרכז אישי (מטריקס גורל): ${matrix.center}
— שני המספרים מייצגים את תדר הנשמה מזוויות שונות.`,
    },
    {
      title: 'שנה אישית מול ייעוד עליון',
      body: `שנה אישית כעת: ${profile.personalYear.before}  |  ייעוד עליון (מטריקס): ${matrix.purpose}
— השנה האישית מראה את האנרגיה הפעילה; הייעוד את המגנט הנצחי.`,
    },
    {
      title: 'פסגות מול קו החיים',
      body: `פסגות (גמטריה): ${profile.peaks.p1} · ${profile.peaks.p2} · ${profile.peaks.p3} · ${profile.peaks.p4}
קו החיים (מטריקס): ${matrix.lineOfLife.join(' · ')}
— הפסגות מייצגות עונות חיים; קו החיים — הציר האנרגטי הבסיסי.`,
    },
    {
      title: 'קארמה',
      body: `אנרגיית שם מלא (גמטריה): ${profile.name.fullNameReduced}  |  זנב קארמי (מטריקס): ${matrix.karmicTail}
— שתי מערכות מצביעות על עומק קארמי שונה אך משלים.`,
    },
  ]

  return (
    <div className="min-h-screen p-5 max-w-3xl mx-auto" dir="rtl" lang="he">
      <header style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 900, color: TEXT1 }}>ניתוח משולב</h2>
        <p style={{ fontSize: 12, color: TEXT3, marginTop: 2 }}>
          מנוע 1: גמטריה עברית · מנוע 2: מטריקס גורל
        </p>
      </header>

      {/* Quick numbers bar */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 10, marginBottom: 20,
      }}>
        {[
          { label: 'מסלול חיים',   value: profile.date.lifePathDisplay,       sub: 'גמטריה' },
          { label: 'מרכז מטריקס', value: String(matrix.center),               sub: 'מטריקס' },
          { label: 'שנה אישית',   value: String(profile.personalYear.before), sub: 'גמטריה' },
          { label: 'ייעוד',        value: String(matrix.purpose),              sub: 'מטריקס' },
        ].map(item => (
          <div key={item.label} style={{
            borderRadius: 14, padding: '12px 10px', textAlign: 'center',
            background: CARD, border: `1px solid ${CARD_B}`, boxShadow: CARD_S,
          }}>
            <p style={{ fontSize: 8, color: TEXT4, letterSpacing: '0.14em',
                        textTransform: 'uppercase', marginBottom: 4 }}>
              {item.label}
            </p>
            <span style={{ fontSize: 28, fontWeight: 900, color: TEXT1 }}>{item.value}</span>
            <p style={{ fontSize: 8, color: TEXT4, marginTop: 2 }}>{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Insight cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {insights.map(ins => (
          <div key={ins.title} style={{
            borderRadius: 14, padding: '14px 16px',
            background: CARD, border: `1px solid ${CARD_B}`, boxShadow: CARD_S,
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: TEXT1, marginBottom: 6 }}>
              {ins.title}
            </p>
            <p style={{ fontSize: 12, color: TEXT3, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
              {ins.body}
            </p>
          </div>
        ))}
      </div>

      <p style={{ textAlign: 'center', fontSize: 8, color: TEXT4,
                  marginTop: 24, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
        מפת האדם הדינמית · ניתוח משולב
      </p>
    </div>
  )
}

// ─── Narrative payload builder ────────────────────────────────────────────────
function buildNarrativePayload(entry: Entry, patterns: PatternScore[], chakraS: Record<number, number>) {
  const { name, profile, matrix } = entry
  return {
    fullName:  name,
    birthDate: { day: profile.date.day, month: profile.date.month, year: profile.date.year },
    gematria: {
      fullName:   { raw: profile.name.fullName,   reduced: profile.name.fullNameReduced   },
      firstName:  { raw: profile.name.firstName,  reduced: profile.name.firstNameReduced  },
      lastName:   { raw: profile.name.lastName,   reduced: profile.name.lastNameReduced   },
      vowels:     { raw: profile.name.vowels,     reduced: profile.name.vowelsReduced     },
      consonants: { raw: profile.name.consonants, reduced: profile.name.consonantsReduced },
    },
    dateComponents: {
      dayReduced:   profile.date.dayReduced,
      monthReduced: profile.date.monthReduced,
      yearReduced:  profile.date.yearReduced,
    },
    lifePath:     profile.date.lifePathDisplay,
    personalYear: { beforeBirthday: profile.personalYear.before, afterBirthday: profile.personalYear.after },
    peaks:        { p1: profile.peaks.p1, p2: profile.peaks.p2, p3: profile.peaks.p3, p4: profile.peaks.p4 },
    chakraStrengths: chakraS,
    patterns: patterns.map(p => ({ label: p.label, description: p.description, score: p.score })),
    destinyMatrix: {
      center: matrix.center,   top: matrix.top,
      bottom: matrix.bottom,   left: matrix.left,   right: matrix.right,
      purpose: matrix.purpose, karmicTail: matrix.karmicTail,
      lineOfLife: matrix.lineOfLife,
    },
  }
}

// ─── Narrative section ────────────────────────────────────────────────────────
const N_TEXT1 = '#2a1f12', N_TEXT3 = '#8c7a62', N_TEXT4 = '#b0a090'
const N_CARD  = 'rgba(255,251,243,0.92)'
const N_CARD_B = 'rgba(185,158,118,0.22)'
const N_CARD_S = '0 2px 28px rgba(130,95,50,0.10), 0 1px 6px rgba(130,95,50,0.06)'

function NarrativeSection({
  entry, narrative, onNarrative,
}: {
  entry: Entry
  narrative: string | null
  onNarrative: (text: string | null) => void
}) {
  const patterns = useMemo(() => calcPatterns(entry.profile),        [entry.profile])
  const chakraS  = useMemo(() => calcChakraStrengths(entry.profile), [entry.profile])

  const [loading,     setLoading    ] = useState(false)
  const [error,       setError      ] = useState<string | null>(null)
  // cooldownSec > 0 means the retry button is disabled
  const [cooldownSec, setCooldownSec] = useState(0)
  const cooldownTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  // Countdown tick
  useEffect(() => {
    if (cooldownSec <= 0) return
    cooldownTimer.current = setInterval(() => {
      setCooldownSec(s => {
        if (s <= 1) {
          clearInterval(cooldownTimer.current!)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => { if (cooldownTimer.current) clearInterval(cooldownTimer.current) }
  }, [cooldownSec > 0])   // re-run only when cooldown starts/stops

  const startCooldown = (seconds: number) => {
    if (cooldownTimer.current) clearInterval(cooldownTimer.current)
    setCooldownSec(seconds)
  }

  const generate = async () => {
    if (loading || cooldownSec > 0) return   // hard guard against loops
    setLoading(true)
    setError(null)
    try {
      const payload = buildNarrativePayload(entry, patterns, chakraS)

      let res: Response
      try {
        res = await fetch('/api/generate-narrative', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } catch (networkErr) {
        throw new Error(
          `לא ניתן להתחבר ל-API: ${networkErr instanceof Error ? networkErr.message : String(networkErr)}`
        )
      }

      // Always read the body first — it contains the real error on non-2xx
      let data: { narrative?: string; error?: string; detail?: unknown; retryAfterSec?: number }
      try {
        data = await res.json()
      } catch {
        throw new Error(`HTTP ${res.status} — תשובה לא תקינה מהשרת`)
      }

      if (!res.ok || data.error) {
        // Use server-supplied cooldown (rate limit) or default 8 s
        const wait = data.retryAfterSec ?? (res.status === 429 ? 60 : 8)
        startCooldown(wait)
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }

      onNarrative(data.narrative ?? '')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[narrative] error:', msg)
      setError(msg)
      // Ensure at least 8 s cooldown after any error (if not already set)
      setCooldownSec(s => s > 0 ? s : 8)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen-only" dir="rtl" lang="he"
      style={{ maxWidth: 700, margin: '0 auto', padding: '0 32px 72px' }}>

      {/* Warm separator */}
      <div style={{
        height: 1, marginBottom: 32,
        background: 'linear-gradient(to right, transparent, rgba(165,130,80,0.28), transparent)',
      }} />

      {/* ── Idle state: generate button ── */}
      {!narrative && !loading && (
        <div style={{ textAlign: 'center' }}>
          <button onClick={generate} style={{
            fontSize: 14, fontWeight: 700, letterSpacing: '0.04em',
            color: 'rgba(255,251,243,0.95)',
            background: 'linear-gradient(135deg, #8a6030 0%, #b07840 50%, #8a6030 100%)',
            border: '1px solid rgba(185,140,70,0.40)',
            borderRadius: 14, padding: '12px 32px',
            cursor: 'pointer',
            boxShadow: '0 2px 18px rgba(130,90,40,0.28), 0 1px 4px rgba(130,90,40,0.18)',
          }}>
            ✦ &nbsp;צור סיפור אבחון
          </button>
          <p style={{ fontSize: 11, color: N_TEXT4, marginTop: 10 }}>
            ניתוח נרטיבי אישי מבוסס המפה — מופק על ידי AI
          </p>
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '32px 0' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            border: '3px solid rgba(165,130,80,0.18)',
            borderTopColor: '#a07030',
            margin: '0 auto 16px',
            animation: 'spin 0.9s linear infinite',
          }} />
          <p style={{ fontSize: 13, color: N_TEXT3, letterSpacing: '0.06em' }}>
            מנסחת את סיפור המפה...
          </p>
        </div>
      )}

      {/* ── Error ── */}
      {error && !loading && (
        <div style={{
          borderRadius: 12, padding: '14px 18px',
          background: 'rgba(168,78,54,0.06)',
          border: '1px solid rgba(168,78,54,0.22)',
          textAlign: 'center',
        }}>
          <p style={{ fontSize: 13, color: '#a84e36', marginBottom: 10 }}>{error}</p>
          <button
            onClick={generate}
            disabled={cooldownSec > 0}
            style={{
              fontSize: 11, color: cooldownSec > 0 ? '#b0a090' : '#a84e36',
              background: 'none',
              border: `1px solid ${cooldownSec > 0 ? 'rgba(165,130,80,0.20)' : 'rgba(168,78,54,0.30)'}`,
              borderRadius: 8, padding: '4px 14px',
              cursor: cooldownSec > 0 ? 'default' : 'pointer',
              transition: 'color 0.2s, border-color 0.2s',
            }}>
            {cooldownSec > 0 ? `נסה שוב בעוד ${cooldownSec}s` : 'נסה שוב'}
          </button>
        </div>
      )}

      {/* ── Narrative ── */}
      {narrative && !loading && (
        <div>
          <h2 style={{
            fontSize: 20, fontWeight: 900, color: N_TEXT1,
            letterSpacing: '-0.01em', textAlign: 'center', marginBottom: 20,
          }}>
            סיפור המפה שלך
          </h2>

          <div style={{
            borderRadius: 18, padding: '28px 26px',
            background: N_CARD, border: `1px solid ${N_CARD_B}`, boxShadow: N_CARD_S,
            fontSize: 14.5, color: N_TEXT3, lineHeight: 1.90,
            direction: 'rtl', textAlign: 'right',
          }}>
            {narrative.split('\n\n').filter(Boolean).map((para, i, arr) => (
              <p key={i} style={{ marginBottom: i < arr.length - 1 ? 18 : 0 }}>
                {para.replace(/\n/g, ' ')}
              </p>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button onClick={() => { onNarrative(null); setError(null) }} style={{
              fontSize: 11, color: N_TEXT4,
              background: 'none', border: '1px solid rgba(165,130,80,0.22)',
              borderRadius: 8, padding: '4px 14px', cursor: 'pointer',
            }}>
              יצר מחדש
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Root app ─────────────────────────────────────────────────────────────────
export default function App() {
  const [entry,     setEntry    ] = useState<Entry | null>(null)
  const [tab,       setTab      ] = useState<Tab>('energy')
  // Narrative is lifted here so Dashboard (print) and NarrativeSection (screen) share one source
  const [narrative, setNarrative] = useState<string | null>(null)

  const handleSubmit = (name: string, day: number, month: number, year: number) => {
    const profile = buildProfile(name, day, month, year)
    const matrix  = calcDestinyMatrix(day, month, year)
    setEntry({ name, day, month, year, profile, matrix })
    setNarrative(null)   // reset narrative for new person
    setTab('energy')
  }

  if (!entry) return <InputForm onSubmit={handleSubmit} />

  return (
    <>
      <TabBar
        active={tab}
        onChange={setTab}
        onReset={() => setEntry(null)}
      />

      {tab === 'energy' && (
        <>
          <Dashboard
            name={entry.name}
            day={entry.day}
            month={entry.month}
            year={entry.year}
            profile={entry.profile}
            onReset={() => setEntry(null)}
            narrative={narrative}
          />
          <NarrativeSection
            entry={entry}
            narrative={narrative}
            onNarrative={setNarrative}
          />
        </>
      )}

      {tab === 'destiny' && (
        <DestinyMatrixView
          matrix={entry.matrix}
          day={entry.day}
          month={entry.month}
          year={entry.year}
        />
      )}

      {tab === 'combined' && (
        <CombinedAnalysis entry={entry} />
      )}
    </>
  )
}
