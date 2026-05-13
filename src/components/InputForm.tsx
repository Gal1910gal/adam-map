import { useState } from 'react'

const TEXT1  = '#2a1f12'

const TEXT3  = '#8c7a62'
const TEXT4  = '#b0a090'
const CARD   = 'rgba(255,251,243,0.90)'
const CARD_B = 'rgba(185,158,118,0.28)'
const CARD_S = '0 4px 32px rgba(130,95,50,0.10), 0 1px 6px rgba(130,95,50,0.07)'
const INPUT_B = 'rgba(165,130,80,0.28)'
const INPUT_FOCUS_B = 'rgba(130,90,40,0.55)'

interface Props {
  onSubmit: (name: string, day: number, month: number, year: number) => void
}

export default function InputForm({ onSubmit }: Props) {
  const [name, setName]       = useState('')
  const [dateStr, setDateStr] = useState('')
  const [error, setError]     = useState('')
  const [nameFocus, setNameFocus]   = useState(false)
  const [dateFocus, setDateFocus]   = useState(false)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!name.trim()) { setError('נא להזין שם מלא'); return }

    const parts = dateStr.split('/')
    if (parts.length !== 3) { setError('פורמט תאריך: DD/MM/YYYY'); return }

    const [d, m, y] = parts.map(Number)
    if (!d || !m || !y || d < 1 || d > 31 || m < 1 || m > 12 || y < 1900) {
      setError('תאריך לא תקין')
      return
    }

    onSubmit(name.trim(), d, m, y)
  }

  const inputStyle = (focused: boolean): React.CSSProperties => ({
    width: '100%',
    background: focused ? 'rgba(255,251,243,0.98)' : 'rgba(255,251,240,0.70)',
    border: `1px solid ${focused ? INPUT_FOCUS_B : INPUT_B}`,
    borderRadius: 10,
    padding: '12px 16px',
    fontSize: 15,
    color: TEXT1,
    outline: 'none',
    transition: 'border-color 0.2s, background 0.2s',
    boxShadow: focused ? `0 0 0 3px rgba(165,130,80,0.10)` : 'none',
  })

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: TEXT3,
    marginBottom: 6,
    textAlign: 'right',
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center rounded-3xl p-10"
        style={{ background: CARD, border: `1px solid ${CARD_B}`, boxShadow: CARD_S }}>

        {/* Title */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{
            fontSize: 28, fontWeight: 900, letterSpacing: '-0.02em',
            color: TEXT1, marginBottom: 6,
          }}>
            מפת האדם הדינמית
          </h1>
          <p style={{ fontSize: 12, color: TEXT4 }}>
            מפת אנרגיה נומרולוגית אישית
          </p>

          {/* Warm divider */}
          <div style={{
            margin: '16px auto 0',
            width: 48, height: 2,
            background: 'linear-gradient(to left, transparent, rgba(165,130,80,0.40), transparent)',
            borderRadius: 2,
          }} />
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
          dir="rtl" lang="he">

          <div style={{ textAlign: 'right' }}>
            <label style={labelStyle}>שם מלא בעברית</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              onFocus={() => setNameFocus(true)}
              onBlur={() => setNameFocus(false)}
              placeholder="לדוגמה: גלית גרינשטיין"
              dir="rtl"
              lang="he"
              style={{ ...inputStyle(nameFocus), textAlign: 'right' }}
            />
          </div>

          <div style={{ textAlign: 'right' }}>
            <label style={labelStyle}>תאריך לידה (DD/MM/YYYY)</label>
            <input
              type="text"
              value={dateStr}
              onChange={e => setDateStr(e.target.value)}
              onFocus={() => setDateFocus(true)}
              onBlur={() => setDateFocus(false)}
              placeholder="19/10/1968"
              dir="ltr"
              style={{ ...inputStyle(dateFocus), textAlign: 'center' }}
            />
          </div>

          {error && (
            <p style={{ fontSize: 12, color: '#b04030', textAlign: 'right', marginTop: -6 }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            style={{
              width: '100%',
              padding: '13px 0',
              borderRadius: 12,
              fontWeight: 700,
              fontSize: 15,
              color: 'rgba(255,251,243,0.96)',
              background: 'linear-gradient(135deg, #8a6030 0%, #b07840 50%, #8a6030 100%)',
              border: '1px solid rgba(185,140,70,0.40)',
              boxShadow: '0 2px 16px rgba(130,90,40,0.22), 0 1px 3px rgba(130,90,40,0.15)',
              cursor: 'pointer',
              letterSpacing: '0.02em',
              transition: 'opacity 0.15s, transform 0.15s',
              marginTop: 4,
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.88')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          >
            גלה את המפה שלך ✦
          </button>
        </form>

        <p style={{ fontSize: 9, color: TEXT4, marginTop: 24,
                    letterSpacing: '0.18em', textTransform: 'uppercase' }}>
          מפת האדם הדינמית
        </p>
      </div>
    </div>
  )
}
