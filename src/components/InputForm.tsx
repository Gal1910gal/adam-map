import { useState, useEffect } from 'react'

export type Gender = 'female' | 'male'

interface HistoryEntry {
  name: string; date: string; gender: Gender; ts: number
}

const HISTORY_KEY = 'adam-map-history'

function loadHistory(): HistoryEntry[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') } catch { return [] }
}
function saveHistory(e: HistoryEntry) {
  const hist = loadHistory().filter(h => !(h.name === e.name && h.date === e.date))
  hist.unshift(e)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(hist.slice(0, 8)))
}

const TEXT1 = '#2a1f12', TEXT3 = '#8c7a62', TEXT4 = '#b0a090'
const CARD   = 'rgba(255,251,243,0.90)'
const CARD_B = 'rgba(185,158,118,0.28)'
const CARD_S = '0 4px 32px rgba(130,95,50,0.10), 0 1px 6px rgba(130,95,50,0.07)'
const INPUT_B = 'rgba(165,130,80,0.28)'
const INPUT_FOCUS_B = 'rgba(130,90,40,0.55)'

interface Props {
  onSubmit: (name: string, day: number, month: number, year: number, gender: Gender) => void
}

export default function InputForm({ onSubmit }: Props) {
  const [name,      setName     ] = useState('')
  const [dateStr,   setDateStr  ] = useState('')
  const [gender,    setGender   ] = useState<Gender>('female')
  const [error,     setError    ] = useState('')
  const [nameFocus, setNameFocus] = useState(false)
  const [dateFocus, setDateFocus] = useState(false)
  const [history,   setHistory  ] = useState<HistoryEntry[]>([])

  useEffect(() => { setHistory(loadHistory()) }, [])

  const fill = (h: HistoryEntry) => { setName(h.name); setDateStr(h.date); setGender(h.gender) }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    if (!name.trim()) { setError('נא להזין שם מלא'); return }
    const parts = dateStr.split('/')
    if (parts.length !== 3) { setError('פורמט תאריך: DD/MM/YYYY'); return }
    const [d, m, y] = parts.map(Number)
    if (!d || !m || !y || d < 1 || d > 31 || m < 1 || m > 12 || y < 1900) {
      setError('תאריך לא תקין'); return
    }
    const entry: HistoryEntry = { name: name.trim(), date: dateStr, gender, ts: Date.now() }
    saveHistory(entry)
    setHistory(loadHistory())
    onSubmit(name.trim(), d, m, y, gender)
  }

  const inputStyle = (focused: boolean): React.CSSProperties => ({
    width: '100%',
    background: focused ? 'rgba(255,251,243,0.98)' : 'rgba(255,251,240,0.70)',
    border: `1px solid ${focused ? INPUT_FOCUS_B : INPUT_B}`,
    borderRadius: 10, padding: '12px 16px', fontSize: 15, color: TEXT1,
    outline: 'none', transition: 'border-color 0.2s, background 0.2s',
    boxShadow: focused ? `0 0 0 3px rgba(165,130,80,0.10)` : 'none',
  })

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '0.14em',
    textTransform: 'uppercase', color: TEXT3, marginBottom: 6, textAlign: 'right',
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center rounded-3xl p-10"
        style={{ background: CARD, border: `1px solid ${CARD_B}`, boxShadow: CARD_S }}>

        {/* Title */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.02em', color: TEXT1, marginBottom: 6 }}>
            מפת האדם הדינמית
          </h1>
          <p style={{ fontSize: 12, color: TEXT4 }}>מפת אנרגיה נומרולוגית אישית</p>
          <div style={{ margin: '14px auto 0', width: 48, height: 2,
            background: 'linear-gradient(to left, transparent, rgba(165,130,80,0.40), transparent)',
            borderRadius: 2 }} />
        </div>

        <form onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          dir="rtl" lang="he">

          {/* Gender toggle */}
          <div style={{ textAlign: 'right' }}>
            <label style={labelStyle}>מין</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['female', 'male'] as Gender[]).map(g => (
                <button key={g} type="button" onClick={() => setGender(g)} style={{
                  flex: 1, padding: '10px 0', borderRadius: 10, cursor: 'pointer',
                  border: `1px solid ${gender === g ? INPUT_FOCUS_B : INPUT_B}`,
                  background: gender === g ? 'rgba(165,130,80,0.14)' : 'rgba(255,251,240,0.70)',
                  color: gender === g ? TEXT1 : TEXT3,
                  fontSize: 14, fontWeight: gender === g ? 700 : 500,
                  transition: 'all 0.15s',
                }}>
                  {g === 'female' ? '♀ נקבה' : '♂ זכר'}
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div style={{ textAlign: 'right' }}>
            <label style={labelStyle}>שם מלא בעברית</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              onFocus={() => setNameFocus(true)} onBlur={() => setNameFocus(false)}
              placeholder="לדוגמה: גלית גרינשטיין"
              dir="rtl" lang="he"
              style={{ ...inputStyle(nameFocus), textAlign: 'right' }} />
          </div>

          {/* Date */}
          <div style={{ textAlign: 'right' }}>
            <label style={labelStyle}>תאריך לידה (DD/MM/YYYY)</label>
            <input type="text" value={dateStr} onChange={e => setDateStr(e.target.value)}
              onFocus={() => setDateFocus(true)} onBlur={() => setDateFocus(false)}
              placeholder="19/10/1968" dir="ltr"
              style={{ ...inputStyle(dateFocus), textAlign: 'center' }} />
          </div>

          {error && (
            <p style={{ fontSize: 12, color: '#b04030', textAlign: 'right', marginTop: -6 }}>{error}</p>
          )}

          <button type="submit" style={{
            width: '100%', padding: '13px 0', borderRadius: 12,
            fontWeight: 700, fontSize: 15, color: 'rgba(255,251,243,0.96)',
            background: 'linear-gradient(135deg, #8a6030 0%, #b07840 50%, #8a6030 100%)',
            border: '1px solid rgba(185,140,70,0.40)',
            boxShadow: '0 2px 16px rgba(130,90,40,0.22), 0 1px 3px rgba(130,90,40,0.15)',
            cursor: 'pointer', letterSpacing: '0.02em', transition: 'opacity 0.15s',
            marginTop: 4,
          }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.88')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}>
            גלה את המפה שלך ✦
          </button>
        </form>

        {/* Recent history */}
        {history.length > 0 && (
          <div style={{ marginTop: 20, textAlign: 'right' }}>
            <p style={{ fontSize: 9, color: TEXT4, letterSpacing: '0.16em',
              textTransform: 'uppercase', marginBottom: 8 }}>
              מפות קודמות
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {history.slice(0, 5).map((h, i) => (
                <button key={i} type="button" onClick={() => fill(h)} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px',
                  background: 'rgba(255,251,240,0.60)',
                  border: `1px solid ${CARD_B}`, borderRadius: 8,
                  cursor: 'pointer', transition: 'background 0.15s',
                }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(165,130,80,0.10)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,251,240,0.60)')}>
                  <span style={{ fontSize: 12, color: TEXT1, fontWeight: 600 }}>{h.name}</span>
                  <span style={{ fontSize: 10, color: TEXT3 }}>
                    {h.date} · {h.gender === 'female' ? 'נקבה' : 'זכר'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <p style={{ fontSize: 9, color: TEXT4, marginTop: 20,
          letterSpacing: '0.18em', textTransform: 'uppercase' }}>
          מפת האדם הדינמית
        </p>
      </div>
    </div>
  )
}
