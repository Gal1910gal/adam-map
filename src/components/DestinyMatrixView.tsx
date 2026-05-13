import { useMemo } from 'react'
import type { DestinyMatrixProfile, ChakraTriad } from '../engine/destinyMatrix'
import { ARCANA } from '../engine/destinyMatrix'

// ─── Palette ──────────────────────────────────────────────────────────────────
const TEXT1 = '#2a1f12'
const TEXT3 = '#8c7a62'
const TEXT4 = '#b0a090'
const CARD  = 'rgba(255,251,243,0.90)'
const CARD_B = 'rgba(185,158,118,0.22)'
const CARD_S = '0 2px 24px rgba(130,95,50,0.09), 0 1px 4px rgba(130,95,50,0.06)'

// Arcana color (warm spectrum 1–22)
function arcanaColor(n: number): string {
  const colors: Record<number, string> = {
    1: '#c05828', 2: '#b06840', 3: '#a07830',  4: '#887820',
    5: '#c8a020', 6: '#68a830', 7: '#289850',  8: '#208870',
    9: '#207888', 10:'#205890', 11:'#284898', 12:'#483890',
    13:'#603080', 14:'#782870', 15:'#882050', 16:'#982038',
    17:'#883040', 18:'#784848', 19:'#d08820', 20:'#488860',
    21:'#388088', 22:'#704898',
  }
  return colors[n] ?? '#806040'
}

// ─── SVG node positions (700 × 700 canvas, center 350,350) ───────────────────
// The diamond is oriented with corners at the 4 compass points.
const R = 350  // canvas half-size
const C_X = 350
const C_Y = 350
const OD  = 295 // outer diamond radius (corner to center)
const MD  = 208 // mid-edge radius
const ID  = 165 // inner diamond radius
const DD  = 110 // deep inner radius

const POS = {
  // Outer corners
  top:         { x: C_X,        y: C_Y - OD      },
  right:       { x: C_X + OD,   y: C_Y           },
  bottom:      { x: C_X,        y: C_Y + OD      },
  left:        { x: C_X - OD,   y: C_Y           },
  // Outer edge midpoints (diagonal, 45°)
  edgeTR:      { x: C_X + MD,   y: C_Y - MD      },
  edgeRB:      { x: C_X + MD,   y: C_Y + MD      },
  edgeBL:      { x: C_X - MD,   y: C_Y + MD      },
  edgeLT:      { x: C_X - MD,   y: C_Y - MD      },
  // Inner diamond corners (cardinal)
  innerTop:    { x: C_X,        y: C_Y - ID      },
  innerRight:  { x: C_X + ID,   y: C_Y           },
  innerBottom: { x: C_X,        y: C_Y + ID      },
  innerLeft:   { x: C_X - ID,   y: C_Y           },
  // Deep inner nodes (diagonal)
  deepTL:      { x: C_X - DD,   y: C_Y - DD      },
  deepTR:      { x: C_X + DD,   y: C_Y - DD      },
  deepBR:      { x: C_X + DD,   y: C_Y + DD      },
  deepBL:      { x: C_X - DD,   y: C_Y + DD      },
  // Center
  center:      { x: C_X,        y: C_Y           },
  // Special
  purpose:     { x: C_X,        y: C_Y - OD - 60 },
  karmicTail:  { x: C_X,        y: C_Y + OD + 60 },
}

void R  // suppress unused warning

// ─── Lines to draw ────────────────────────────────────────────────────────────
const LINES: [keyof typeof POS, keyof typeof POS][] = [
  // Outer diamond perimeter
  ['top', 'edgeTR'], ['edgeTR', 'right'], ['right', 'edgeRB'],
  ['edgeRB', 'bottom'], ['bottom', 'edgeBL'], ['edgeBL', 'left'],
  ['left', 'edgeLT'], ['edgeLT', 'top'],
  // Inner diamond perimeter
  ['innerTop', 'innerRight'], ['innerRight', 'innerBottom'],
  ['innerBottom', 'innerLeft'], ['innerLeft', 'innerTop'],
  // Vertical axis
  ['top', 'innerTop'], ['innerTop', 'center'], ['center', 'innerBottom'], ['innerBottom', 'bottom'],
  // Horizontal axis (line of life)
  ['left', 'edgeLT'], // already in perimeter — extend through deep nodes:
  ['left', 'innerLeft'], ['innerLeft', 'center'], ['center', 'innerRight'], ['innerRight', 'right'],
  // Diagonals (outer to inner)
  ['edgeLT', 'deepTL'], ['deepTL', 'center'],
  ['edgeTR', 'deepTR'], ['deepTR', 'center'],
  ['edgeRB', 'deepBR'], ['deepBR', 'center'],
  ['edgeBL', 'deepBL'], ['deepBL', 'center'],
  // Purpose & karmic tail stems
  ['top', 'purpose'],
  ['bottom', 'karmicTail'],
]

// ─── Line of life nodes (horizontal axis) ────────────────────────────────────
const LOL_KEYS: (keyof typeof POS)[] = [
  'left', 'edgeLT', 'innerLeft', 'deepTL', 'center', 'deepTR', 'innerRight', 'edgeTR', 'right',
]

// ─── SVG Node component ───────────────────────────────────────────────────────
function MatrixNode({
  pos, value, r = 22, highlight = false, special = false,
}: {
  pos: { x: number; y: number }
  value: number
  r?: number
  highlight?: boolean
  special?: boolean
}) {
  const col   = arcanaColor(value)
  const glow  = highlight ? `0 0 18px ${col}aa` : special ? `0 0 10px ${col}66` : 'none'
  const bgOpacity = highlight ? 1 : special ? 0.88 : 0.78

  return (
    <g>
      {/* Glow ring */}
      {(highlight || special) && (
        <circle cx={pos.x} cy={pos.y} r={r + 6}
          fill="none"
          stroke={col}
          strokeOpacity={highlight ? 0.35 : 0.18}
          strokeWidth={highlight ? 2.5 : 1.5} />
      )}
      {/* Main circle */}
      <circle cx={pos.x} cy={pos.y} r={r}
        fill={col}
        fillOpacity={bgOpacity}
        filter={highlight ? 'url(#glow)' : undefined}
        style={{ filter: highlight ? undefined : `drop-shadow(0 1px 4px ${col}55)` }} />
      {/* Inner highlight */}
      <circle cx={pos.x - r * 0.25} cy={pos.y - r * 0.25} r={r * 0.38}
        fill="white" fillOpacity={0.18} />
      {/* Number */}
      <text
        x={pos.x} y={pos.y}
        textAnchor="middle" dominantBaseline="central"
        fontSize={r < 18 ? 11 : r < 24 ? 14 : 18}
        fontWeight="800"
        fill="white"
        style={{ fontFamily: "'Segoe UI', Arial, sans-serif" }}>
        {value}
      </text>
      {/* Glow box shadow simulation via rect */}
      <rect x={pos.x - r} y={pos.y - r} width={r * 2} height={r * 2}
        fill="none"
        style={{ filter: `drop-shadow(0 0 ${glow !== 'none' ? 8 : 0}px ${col})` }} />
    </g>
  )
}

// ─── Diamond SVG ──────────────────────────────────────────────────────────────
function DiamondSVG({ m }: { m: DestinyMatrixProfile }) {
  const lineOfLifeSet = new Set(LOL_KEYS)

  const nodeValues: Partial<Record<keyof typeof POS, number>> = {
    top:         m.top,
    right:       m.right,
    bottom:      m.bottom,
    left:        m.left,
    edgeTR:      m.edgeTR,
    edgeRB:      m.edgeRB,
    edgeBL:      m.edgeBL,
    edgeLT:      m.edgeLT,
    innerTop:    m.innerTop,
    innerRight:  m.innerRight,
    innerBottom: m.innerBottom,
    innerLeft:   m.innerLeft,
    deepTL:      m.deepTL,
    deepTR:      m.deepTR,
    deepBR:      m.deepBR,
    deepBL:      m.deepBL,
    center:      m.center,
    purpose:     m.purpose,
    karmicTail:  m.karmicTail,
  }

  const nodeSizes: Partial<Record<keyof typeof POS, number>> = {
    top: 28, right: 28, bottom: 28, left: 28,
    center: 32,
    purpose: 20, karmicTail: 20,
    edgeTR: 22, edgeRB: 22, edgeBL: 22, edgeLT: 22,
    innerTop: 20, innerRight: 20, innerBottom: 20, innerLeft: 20,
    deepTL: 18, deepTR: 18, deepBR: 18, deepBL: 18,
  }

  return (
    <svg viewBox="0 0 700 700" style={{ width: '100%', maxWidth: 580, display: 'block', margin: '0 auto' }}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* Line of life highlight band */}
        <linearGradient id="lolGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="rgba(200,160,60,0.00)" />
          <stop offset="15%"  stopColor="rgba(200,160,60,0.12)" />
          <stop offset="50%"  stopColor="rgba(200,160,60,0.18)" />
          <stop offset="85%"  stopColor="rgba(200,160,60,0.12)" />
          <stop offset="100%" stopColor="rgba(200,160,60,0.00)" />
        </linearGradient>
      </defs>

      {/* Faint cross guide */}
      <line x1="55" y1="350" x2="645" y2="350"
        stroke="rgba(165,130,80,0.08)" strokeWidth="1" />
      <line x1="350" y1="55" x2="350" y2="645"
        stroke="rgba(165,130,80,0.08)" strokeWidth="1" />

      {/* Line of Life highlight band */}
      <rect x="55" y="310" width="590" height="80"
        fill="url(#lolGrad)" rx="40" />

      {/* All connecting lines */}
      {LINES.map(([a, b], i) => {
        const pa = POS[a], pb = POS[b]
        const isLOL = lineOfLifeSet.has(a) && lineOfLifeSet.has(b)
        return (
          <line key={i}
            x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
            stroke={isLOL ? 'rgba(200,160,60,0.40)' : 'rgba(165,130,80,0.18)'}
            strokeWidth={isLOL ? 1.5 : 1}
            strokeDasharray={isLOL ? undefined : '4 3'} />
        )
      })}

      {/* Purpose label */}
      <text x={C_X + 32} y={C_Y - OD - 56}
        fontSize="11" fill={TEXT3}
        style={{ fontFamily: 'inherit' }}
        textAnchor="start">
        ייעוד
      </text>

      {/* Karmic tail label */}
      <text x={C_X + 32} y={C_Y + OD + 64}
        fontSize="11" fill={TEXT3}
        style={{ fontFamily: 'inherit' }}
        textAnchor="start">
        זנב קארמי
      </text>

      {/* All nodes */}
      {(Object.entries(nodeValues) as [keyof typeof POS, number][]).map(([key, val]) => {
        if (val === undefined) return null
        const pos   = POS[key]
        const r     = nodeSizes[key] ?? 18
        const isLOL = lineOfLifeSet.has(key)
        const isOuter = ['top','right','bottom','left'].includes(key)
        const isCenter = key === 'center'
        return (
          <MatrixNode key={key}
            pos={pos} value={val} r={r}
            highlight={isLOL && isOuter}
            special={isCenter || isLOL} />
        )
      })}

      {/* Axis labels (outside the diamond) */}
      {([
        { key: 'top',    label: 'שמים',       dx:  0, dy: -38 },
        { key: 'bottom', label: 'ארץ',         dx:  0, dy:  38 },
        { key: 'left',   label: 'קו האבות',   dx: -52, dy:   0 },
        { key: 'right',  label: 'קו האמהות',  dx:  52, dy:   0 },
      ] as const).map(({ key, label, dx, dy }) => {
        const p = POS[key as keyof typeof POS]
        return (
          <text key={key}
            x={p.x + dx} y={p.y + dy}
            textAnchor="middle" dominantBaseline="central"
            fontSize="10" fontWeight="600"
            fill={TEXT4}
            style={{ fontFamily: 'inherit', letterSpacing: '0.08em' }}>
            {label}
          </text>
        )
      })}
    </svg>
  )
}

// ─── Chakra table ─────────────────────────────────────────────────────────────
function ChakraTable({ chakras }: { chakras: ChakraTriad[] }) {
  const colLabel: React.CSSProperties = {
    fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
    textTransform: 'uppercase', color: TEXT4, padding: '6px 10px',
    textAlign: 'center', borderBottom: `1px solid rgba(165,130,80,0.14)`,
  }
  const cell: React.CSSProperties = {
    padding: '8px 12px', textAlign: 'center', fontSize: 16, fontWeight: 800,
    borderBottom: `1px solid rgba(165,130,80,0.08)`,
  }

  return (
    <div style={{ borderRadius: 16, overflow: 'hidden',
                  border: `1px solid ${CARD_B}`, boxShadow: CARD_S,
                  background: CARD }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', direction: 'rtl' }}>
        <thead>
          <tr>
            <th style={{ ...colLabel, textAlign: 'right', padding: '6px 14px' }}>צ׳אקרה</th>
            <th style={{ ...colLabel, color: '#a05030' }}>גוף</th>
            <th style={{ ...colLabel, color: '#3a7858' }}>אנרגיה</th>
            <th style={{ ...colLabel, color: '#304898' }}>רגש</th>
          </tr>
        </thead>
        <tbody>
          {[...chakras].reverse().map(ch => (
            <tr key={ch.chakra}
              style={{ transition: 'background 0.15s' }}
              onMouseEnter={e => (e.currentTarget.style.background = `${ch.color}0a`)}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              {/* Chakra name + orb */}
              <td style={{ ...cell, textAlign: 'right', padding: '8px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%',
                    background: ch.color, opacity: 0.85, flexShrink: 0,
                    boxShadow: `0 0 6px ${ch.color}80`,
                  }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: TEXT1 }}>{ch.name}</div>
                    <div style={{ fontSize: 9, color: TEXT4 }}>צ׳אקרה {ch.chakra}</div>
                  </div>
                </div>
              </td>
              {/* Physics */}
              <td style={{ ...cell, color: arcanaColor(ch.physics) }}>
                <span>{ch.physics}</span>
                <div style={{ fontSize: 8, color: TEXT4, fontWeight: 400, marginTop: 1 }}>
                  {ARCANA[ch.physics]?.he ?? ''}
                </div>
              </td>
              {/* Energy */}
              <td style={{ ...cell, color: arcanaColor(ch.energy) }}>
                <span>{ch.energy}</span>
                <div style={{ fontSize: 8, color: TEXT4, fontWeight: 400, marginTop: 1 }}>
                  {ARCANA[ch.energy]?.he ?? ''}
                </div>
              </td>
              {/* Emotions */}
              <td style={{ ...cell, color: arcanaColor(ch.emotions) }}>
                <span>{ch.emotions}</span>
                <div style={{ fontSize: 8, color: TEXT4, fontWeight: 400, marginTop: 1 }}>
                  {ARCANA[ch.emotions]?.he ?? ''}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Arcana detail card ───────────────────────────────────────────────────────
function ArcanaCard({ n, label }: { n: number; label: string }) {
  const a   = ARCANA[n]
  const col = arcanaColor(n)
  if (!a) return null
  return (
    <div style={{
      borderRadius: 12, padding: '12px 14px',
      background: `${col}10`,
      border: `1px solid ${col}28`,
      boxShadow: `0 0 12px ${col}18`,
    }}>
      <div style={{ fontSize: 9, color: TEXT4, letterSpacing: '0.14em',
                    textTransform: 'uppercase', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 28, fontWeight: 900, color: col, lineHeight: 1 }}>{n}</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: TEXT1 }}>{a.he}</div>
          <div style={{ fontSize: 10, color: TEXT3 }}>{a.keywords.join(' · ')}</div>
        </div>
      </div>
      <div style={{ fontSize: 9, color: TEXT4, marginTop: 6,
                    borderTop: `1px solid ${col}20`, paddingTop: 5 }}>
        <span style={{ color: TEXT3 }}>צל: </span>{a.shadow}
      </div>
    </div>
  )
}

// ─── Line of Life strip ───────────────────────────────────────────────────────
function LineOfLife({ values }: { values: number[] }) {
  return (
    <div style={{
      borderRadius: 14, padding: '12px 16px',
      background: CARD, border: `1px solid rgba(200,160,60,0.28)`,
      boxShadow: `${CARD_S}, 0 0 20px rgba(200,160,60,0.08)`,
    }}>
      <p style={{ fontSize: 9, color: TEXT4, letterSpacing: '0.16em',
                  textTransform: 'uppercase', marginBottom: 10, textAlign: 'center' }}>
        קו החיים — ציר אופקי
      </p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center',
                    gap: 4, flexWrap: 'wrap' }}>
        {values.map((v, i) => {
          const isCenter = i === Math.floor(values.length / 2)
          const col = arcanaColor(v)
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: isCenter ? 40 : 32, height: isCenter ? 40 : 32,
                borderRadius: '50%',
                background: col,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontWeight: 800,
                fontSize: isCenter ? 16 : 13,
                boxShadow: isCenter ? `0 0 14px ${col}80` : `0 2px 6px ${col}50`,
                border: isCenter ? `2px solid rgba(255,255,255,0.3)` : 'none',
                flexShrink: 0,
              }}>
                {v}
              </div>
              {i < values.length - 1 && (
                <div style={{ width: 12, height: 1.5,
                              background: 'rgba(165,130,80,0.25)', flexShrink: 0 }} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────
interface Props {
  matrix: DestinyMatrixProfile
  day: number; month: number; year: number
}

export default function DestinyMatrixView({ matrix, day, month, year }: Props) {
  const keyCards = useMemo(() => [
    { n: matrix.center,      label: 'מרכז — נוחות אישית' },
    { n: matrix.top,         label: 'שמים — אנרגיית נשמה' },
    { n: matrix.left,        label: 'קו האבות — קארמה' },
    { n: matrix.purpose,     label: 'ייעוד עליון' },
    { n: matrix.karmicTail,  label: 'זנב קארמי' },
  ], [matrix])

  return (
    <div className="print-page" dir="rtl" lang="he"
      style={{ minHeight: '100vh', padding: '20px', maxWidth: 900, margin: '0 auto', boxSizing: 'border-box' }}>

      {/* Print button — screen only */}
      <button className="screen-only" onClick={() => window.print()} style={{
        position: 'fixed', top: 18, right: 24, zIndex: 100,
        fontSize: 11, fontWeight: 600, cursor: 'pointer',
        color: 'rgba(255,251,243,0.94)',
        background: '#4850a0', border: 'none',
        borderRadius: 8, padding: '6px 14px',
        boxShadow: '0 2px 14px rgba(72,80,160,0.40)',
      }}>הדפסה / PDF</button>

      {/* Header */}
      <header className="report-header" style={{ marginBottom: 16, textAlign: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 900, color: TEXT1,
                     letterSpacing: '-0.02em' }}>
          מטריקס הגורל
        </h2>
        <p style={{ fontSize: 12, color: TEXT3, marginTop: 2 }}>
          {day}/{month}/{year} · שיטת הארקנות 1–22
        </p>
      </header>

      {/* Diamond */}
      <div className="matrix-diamond" style={{
        borderRadius: 20, padding: '16px 12px',
        background: CARD, border: `1px solid ${CARD_B}`, boxShadow: CARD_S,
        marginBottom: 14,
      }}>
        <DiamondSVG m={matrix} />
      </div>

      {/* Line of Life */}
      <div style={{ marginBottom: 16 }}>
        <LineOfLife values={matrix.lineOfLife} />
      </div>

      {/* Key arcana cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px,1fr))',
                    gap: 10, marginBottom: 16 }}>
        {keyCards.map(({ n, label }) => (
          <ArcanaCard key={label} n={n} label={label} />
        ))}
      </div>

      {/* Chakra table */}
      <ChakraTable chakras={matrix.chakras} />

      <p style={{ textAlign: 'center', fontSize: 8, color: TEXT4,
                  marginTop: 20, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
        מטריקס הגורל · מפת האדם הדינמית
      </p>
    </div>
  )
}
