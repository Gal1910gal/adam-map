import { useMemo } from 'react'
import {
  extractFinal,
  calcEnergyMap, calcPatterns, calcChakraStrengths, NUM_MEANING,
  type NumerologyProfile, type PatternScore,
} from '../engine'

// ─── Palette ──────────────────────────────────────────────────────────────────
const PAL: Record<number, { ink: string }> = {
  1:{ ink:'#a84e36' }, 2:{ ink:'#a07028' }, 3:{ ink:'#8a7a22' },
  4:{ ink:'#3d7856' }, 5:{ ink:'#2e7878' }, 6:{ ink:'#3d6090' },
  7:{ ink:'#6458a0' }, 8:{ ink:'#784098' }, 9:{ ink:'#904060' },
  11:{ ink:'#907220' }, 22:{ ink:'#2e7870' }, 33:{ ink:'#903838' },
}
const CHAKRA_COLORS = ['#b04030','#c07030','#a89030','#3a7850','#2e7888','#4850a0','#7248a8']

const T1='#2a1f12', T2='#5c4a32', T3='#8c7a62', T4='#b0a090'
const CARD_BG = 'rgba(255,251,243,0.92)'
const CARD_B  = 'rgba(185,158,118,0.22)'
const CARD_S  = '0 2px 16px rgba(130,95,50,0.07)'

function pal(n: number)     { return PAL[n] ?? { ink:'#806040' } }
function meaning(n: number) { return NUM_MEANING[n] ?? { keywords:[], shadow:'' } }

// ─── Interpretive layer (UI only) ─────────────────────────────────────────────
const SYMBOLIC_TITLE: Record<number, string> = {
  1:'ראשית ויוזמה', 2:'שיתוף ועדינות', 3:'יצירה ושמחה',
  4:'יציבות ובנייה', 5:'חופש דרך שינוי', 6:'אהבה ואחריות',
  7:'עומק ותבונה',  8:'כוח ומימוש',    9:'חכמה ונדיבות',
  11:'רגישות ואור גבוה', 22:'בניית מציאות', 33:'ריפוי וחמלה',
}

const LIFE_EXPRESSION: Record<number, string> = {
  1:'מוביל ויוצר דרכים מכוחו האישי.', 2:'מחבר בין אנשים מתוך רגישות עמוקה.',
  3:'מביא אור ושמחה בדרכים מגוונות.', 4:'בונה יסודות איתנים ואמין.',
  5:'מתפתח דרך שינוי ותנועה מתמדת.', 6:'מטפח את הסביבה מתוך אהבה.',
  7:'חוקר עומק ומחפש אמת ומשמעות.',  8:'ממנף כוח לתוצאות מעשיות.',
  9:'משפיע דרך חכמה, נדיבות ושחרור.',
  11:'מרגיש ומשפיע ברמות שאחרים לא רואים.',
  22:'בונה חזון ומממש אותו במציאות.', 33:'מרפא דרך חמלה ואהבה.',
}

const CHAKRA_MEANING: Record<number, string> = {
  1:'יציבות · שורשים · בטחון', 2:'יצירתיות · רגש · תשוקה',
  3:'כוח אישי · ביטחון עצמי',  4:'אהבה · חיבור · ריפוי',
  5:'ביטוי · תקשורת · אמת',    6:'אינטואיציה · תובנה',
  7:'חיבור לעצמי הגבוה',
}

// Each chakra draws its number from a specific calculation
function chakraSource(num: number, p: NumerologyProfile): { display: string; n: number; label: string } {
  switch (num) {
    case 1: return { display: p.name.consonantsReduced, n: extractFinal(p.name.consonantsReduced), label: 'כוח פנימי' }
    case 2: return { display: p.name.fullNameReduced,   n: extractFinal(p.name.fullNameReduced),   label: 'זהות כוללת' }
    case 3: return { display: p.date.lifePathDisplay,   n: p.date.lifePath,                        label: 'שביל הנשמה' }
    case 4: return { display: String(p.date.dayReduced),   n: p.date.dayReduced,   label: 'אנרגיית לידה' }
    case 5: return { display: p.name.vowelsReduced,        n: extractFinal(p.name.vowelsReduced), label: 'רוח ונשמה' }
    case 6: return { display: String(p.date.monthReduced), n: p.date.monthReduced, label: 'תדר חיצוני' }
    case 7: return { display: String(p.date.yearReduced),  n: p.date.yearReduced,  label: 'רקע אנרגטי' }
    default: return { display:'0', n:0, label:'' }
  }
}

function chakraState(s: number): { label: string; desc: string } {
  if (s >= 0.80) return { label:'דומיננטי',   desc:'נוכח בחוזקה ומשפיע על כל תחום.' }
  if (s >= 0.65) return { label:'עוצמתי',     desc:'אנרגיה חזקה שמבקשת ביטוי.' }
  if (s >= 0.50) return { label:'פתוח',       desc:'זרימה טובה ויכולת ביטוי.' }
  if (s >= 0.40) return { label:'מאוזן',      desc:'יציב, לא חסום ולא גועש.' }
  if (s >= 0.30) return { label:'בתהליך',     desc:'מתפתח ומחפש ביטוי.' }
  if (s >= 0.20) return { label:'רגיש',       desc:'נוכח אך עדין — כדאי לפנות מקום.' }
  return              { label:'חסום חלקית', desc:'ממתין לשחרור ועיבוד.' }
}

// Peak age ranges (UI only — no engine change)
function peakRanges(lp: number): string[] {
  const e1 = 36 - lp
  return [`0–${e1}`, `${e1+1}–${e1+9}`, `${e1+10}–${e1+18}`, `${e1+19}+`]
}

// Personal message (rule-based, not AI)
function personalMessage(coreN: number, lpN: number): string {
  const c = meaning(coreN), l = meaning(lpN)
  const expr = LIFE_EXPRESSION[coreN] ?? ''
  return `הכוח שלך הוא ${c.keywords[0]} ו${c.keywords[1] ?? c.keywords[0]}. ${expr} הכיוון המתאים הוא לפעול מתוך ${l.keywords[0]}, ולסמוך על הדרך הפנימית שלך.`
}

// ─── Shared UI atoms ──────────────────────────────────────────────────────────
function SectionLabel({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <p style={{ fontSize:9, fontWeight:700, letterSpacing:'0.18em',
                textTransform:'uppercase', color: color ?? T4, marginBottom:10 }}>
      {children}
    </p>
  )
}

function Card({ children, accent, style }:
  { children: React.ReactNode; accent?: string; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: CARD_BG, border:`1px solid ${accent ? accent+'28' : CARD_B}`,
      borderRadius:14, padding:'12px 14px', boxShadow: CARD_S, ...style,
    }}>
      {children}
    </div>
  )
}

function EnergyDots({ strength, color }: { strength: number; color: string }) {
  const filled = Math.round(strength * 5)
  return (
    <div style={{ display:'flex', gap:3, marginTop:4 }}>
      {Array.from({length:5}, (_,i) => (
        <div key={i} style={{
          width:7, height:7, borderRadius:'50%',
          background: i < filled ? color : 'transparent',
          border:`1.5px solid ${i < filled ? color : 'rgba(165,130,80,0.25)'}`,
          opacity: i < filled ? 0.75 + i * 0.05 : 0.3,
        }} />
      ))}
    </div>
  )
}

// ─── Center mandala ───────────────────────────────────────────────────────────
const CX = 240, CY = 240
function pt(r: number, deg: number) {
  const a = (deg - 90) * Math.PI / 180
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) }
}

function MandalNetwork({ profile, em }: {
  profile: NumerologyProfile; em: ReturnType<typeof calcEnergyMap>
}) {
  const coreN   = extractFinal(profile.name.fullNameReduced)
  const spiritN = extractFinal(profile.name.vowelsReduced)
  const groundN = extractFinal(profile.name.lastNameReduced)
  const innerN  = extractFinal(profile.name.firstNameReduced)
  const outerN  = extractFinal(profile.name.consonantsReduced)
  const lpN     = profile.date.lifePath
  const col     = pal(coreN).ink

  const axes = [
    { n: spiritN, display: profile.name.vowelsReduced, title:'רוח ונשמה',   ...pt(160, 0)   },
    { n: innerN,  display: profile.name.firstNameReduced, title:'עצמי פנימי',...pt(160, 90)  },
    { n: groundN, display: profile.name.lastNameReduced, title:'שורשים',    ...pt(160, 180) },
    { n: outerN,  display: profile.name.consonantsReduced, title:'כוח פנימי',...pt(160, 270) },
  ]

  const intensity = [em.spirit, em.inner, em.grounding, em.outer]

  return (
    <svg viewBox="0 0 480 480" style={{ width:'100%', maxWidth:440, display:'block', margin:'0 auto', overflow:'visible' }}>
      <defs>
        <filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <radialGradient id="cg" cx="36%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#fef9f2"/><stop offset="100%" stopColor="#e8d6be"/>
        </radialGradient>
      </defs>

      {/* Decorative rings */}
      {[185, 150, 105, 65].map(r => (
        <circle key={r} cx={CX} cy={CY} r={r}
          fill="none" stroke={col} strokeOpacity={0.06+0.01*(185-r)/30} strokeWidth={0.8} />
      ))}

      {/* Cross guides */}
      <line x1={CX} y1={50} x2={CX} y2={430} stroke={col} strokeOpacity={0.05} strokeWidth={0.8}/>
      <line x1={50} y1={CY} x2={430} y2={CY} stroke={col} strokeOpacity={0.05} strokeWidth={0.8}/>

      {/* Energy lines */}
      {axes.map((ax, i) => (
        <line key={i} x1={CX} y1={CY} x2={ax.x} y2={ax.y}
          stroke={pal(ax.n).ink} strokeOpacity={0.25+intensity[i]*0.45}
          strokeWidth={1+intensity[i]*1.5} strokeDasharray="5 4">
          <animate attributeName="stroke-dashoffset" from="0" to="-18"
            dur={`${2.5+(1-intensity[i])*2}s`} repeatCount="indefinite"/>
        </line>
      ))}

      {/* Axis nodes */}
      {axes.map((ax, i) => {
        const c = pal(ax.n).ink, r = 28
        return (
          <g key={i}>
            <circle cx={ax.x} cy={ax.y} r={r+10} fill={c} fillOpacity={0.06}/>
            <circle cx={ax.x} cy={ax.y} r={r} fill={c} fillOpacity={0.85}
              stroke={c} strokeOpacity={0.3} strokeWidth={1.5}/>
            <circle cx={ax.x-r*0.28} cy={ax.y-r*0.28} r={r*0.38} fill="white" fillOpacity={0.18}/>
            <text x={ax.x} y={ax.y} textAnchor="middle" dominantBaseline="central"
              fontSize="16" fontWeight="800" fill="white" fontFamily="'Segoe UI',sans-serif">
              {ax.display}
            </text>
            <text x={ax.x} y={ax.y - r - 10} textAnchor="middle"
              fontSize="8.5" fontWeight="600" fill={c} fillOpacity={0.80}
              fontFamily="'Segoe UI',sans-serif">
              {ax.title}
            </text>
            <text x={ax.x} y={ax.y + r + 13} textAnchor="middle"
              fontSize="8" fill={c} fillOpacity={0.50} fontFamily="'Segoe UI',sans-serif">
              {SYMBOLIC_TITLE[ax.n]}
            </text>
          </g>
        )
      })}

      {/* Life path inner node */}
      {(() => {
        const pos = pt(78, 225), c = pal(lpN).ink, r = 20
        return (
          <g>
            <circle cx={pos.x} cy={pos.y} r={r+7} fill={c} fillOpacity={0.07}/>
            <circle cx={pos.x} cy={pos.y} r={r} fill={c} fillOpacity={0.84}/>
            <text x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="central"
              fontSize="13" fontWeight="800" fill="white" fontFamily="'Segoe UI',sans-serif">
              {profile.date.lifePathDisplay}
            </text>
            <text x={pos.x} y={pos.y+r+10} textAnchor="middle"
              fontSize="8" fill={c} fillOpacity={0.65} fontFamily="'Segoe UI',sans-serif">
              שביל
            </text>
          </g>
        )
      })()}

      {/* Personal year inner node */}
      {(() => {
        const pos = pt(78, 135), c = pal(profile.personalYear.before).ink, r = 20
        return (
          <g>
            <circle cx={pos.x} cy={pos.y} r={r+7} fill={c} fillOpacity={0.07}/>
            <circle cx={pos.x} cy={pos.y} r={r} fill={c} fillOpacity={0.84}/>
            <text x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="central"
              fontSize="13" fontWeight="800" fill="white" fontFamily="'Segoe UI',sans-serif">
              {profile.personalYear.before}
            </text>
            <text x={pos.x} y={pos.y+r+10} textAnchor="middle"
              fontSize="8" fill={c} fillOpacity={0.65} fontFamily="'Segoe UI',sans-serif">
              שנה
            </text>
          </g>
        )
      })()}

      {/* Core medallion */}
      <circle cx={CX} cy={CY} r={62} fill={col} fillOpacity={0.06}
        style={{ animation:'atmGlow 4s ease-in-out infinite' }}/>
      <circle cx={CX} cy={CY} r={50} fill="url(#cg)"
        stroke={col} strokeOpacity={0.22} strokeWidth={1.5}
        style={{ animation:'coreBreathe 4.5s ease-in-out infinite' }}/>
      <circle cx={CX-14} cy={CY-14} r={20} fill="white" fillOpacity={0.12}/>
      <text x={CX} y={CY-16} textAnchor="middle" fontSize="8" fontWeight="600"
        letterSpacing="0.14em" fill={col} fillOpacity={0.55} fontFamily="'Segoe UI',sans-serif">
        תדר ליבה
      </text>
      <text x={CX} y={CY+18} textAnchor="middle" dominantBaseline="central"
        fontSize="38" fontWeight="900" fill={col} fontFamily="'Segoe UI',sans-serif"
        letterSpacing="-0.03em" filter="url(#glow)">
        {profile.name.fullNameReduced}
      </text>
      <text x={CX} y={CY+38} textAnchor="middle" fontSize="9" fill={col} fillOpacity={0.50}
        fontFamily="'Segoe UI',sans-serif">
        {SYMBOLIC_TITLE[coreN]}
      </text>
    </svg>
  )
}

// ─── Left: Gematria card ──────────────────────────────────────────────────────
function GematriaCard({ profile, name }: { profile: NumerologyProfile; name: string }) {
  const parts = name.trim().split(/\s+/)
  const fn = parts[0] ?? '', ln = parts.slice(1).join(' ')
  const rows = [
    { label:'זהות כוללת',      sub: name,  display: profile.name.fullNameReduced,   n: extractFinal(profile.name.fullNameReduced)   },
    { label:'עצמי פנימי',      sub: fn,    display: profile.name.firstNameReduced,  n: extractFinal(profile.name.firstNameReduced)  },
    { label:'שורשים והשפעה',   sub: ln,    display: profile.name.lastNameReduced,   n: extractFinal(profile.name.lastNameReduced)   },
    { label:'רוח ונשמה',       sub: '',    display: profile.name.vowelsReduced,     n: extractFinal(profile.name.vowelsReduced)     },
    { label:'כוח פנימי',       sub: '',    display: profile.name.consonantsReduced, n: extractFinal(profile.name.consonantsReduced) },
  ]
  return (
    <Card>
      <SectionLabel>מרכיבי הזהות</SectionLabel>
      {rows.map(r => {
        const c = pal(r.n).ink
        return (
          <div key={r.label} style={{ display:'flex', justifyContent:'space-between',
            alignItems:'center', padding:'5px 0', borderBottom:'1px solid rgba(165,130,80,0.08)' }}>
            <div>
              <p style={{ fontSize:11, fontWeight:600, color:T3, lineHeight:1 }}>{r.label}</p>
              {r.sub && <p style={{ fontSize:8.5, color:T4, marginTop:1 }}>{r.sub}</p>}
            </div>
            <div style={{ textAlign:'left', minWidth:52 }}>
              <span style={{ fontSize:18, fontWeight:900, color:c, display:'block', lineHeight:1 }}>
                {r.display}
              </span>
              <span style={{ fontSize:8, color:c, opacity:0.55 }}>
                {SYMBOLIC_TITLE[r.n]}
              </span>
            </div>
          </div>
        )
      })}
    </Card>
  )
}

// ─── Left: Personal year card ─────────────────────────────────────────────────
function PersonalYearCard({ profile }: { profile: NumerologyProfile }) {
  const before = profile.personalYear.before
  const after  = profile.personalYear.after
  return (
    <Card>
      <SectionLabel>האיזון שהחיים מבקשים</SectionLabel>
      <div style={{ display:'flex', gap:10 }}>
        {([{ n:before, lbl:'לפני יום הולדת' }, { n:after, lbl:'אחרי יום הולדת' }]).map(({n,lbl}) => {
          const c = pal(n).ink
          return (
            <div key={lbl} style={{ flex:1, textAlign:'center', padding:'8px 6px',
              background:`${c}0d`, borderRadius:10, border:`1px solid ${c}22` }}>
              <div style={{ width:38,height:38,borderRadius:'50%',background:c,opacity:0.88,
                display:'flex',alignItems:'center',justifyContent:'center',
                margin:'0 auto 6px', boxShadow:`0 0 12px ${c}45` }}>
                <span style={{ fontSize:18,fontWeight:900,color:'white' }}>{n}</span>
              </div>
              <p style={{ fontSize:11,fontWeight:700,color:c,marginBottom:2 }}>
                {meaning(n).keywords[0]}
              </p>
              <p style={{ fontSize:8.5,color:T4 }}>{lbl}</p>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

// ─── Right: Life path card ────────────────────────────────────────────────────
function LifePathCard({ profile }: { profile: NumerologyProfile }) {
  const n   = profile.date.lifePath
  const col = pal(n).ink
  const m   = meaning(n)
  return (
    <Card accent={col}>
      <SectionLabel color={col}>שביל הנשמה</SectionLabel>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <div style={{ width:52,height:52,borderRadius:'50%',background:col,opacity:0.90,
          flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',
          boxShadow:`0 0 18px ${col}50` }}>
          <span style={{ fontSize:24,fontWeight:900,color:'white' }}>
            {profile.date.lifePathDisplay}
          </span>
        </div>
        <div>
          <p style={{ fontSize:13,fontWeight:700,color:col,marginBottom:3 }}>
            {SYMBOLIC_TITLE[n]}
          </p>
          <p style={{ fontSize:11,color:T3,lineHeight:1.4 }}>
            {m.keywords.join(' · ')}
          </p>
        </div>
      </div>
      <p style={{ fontSize:11,color:T3,marginTop:10,lineHeight:1.5,fontStyle:'italic' }}>
        {LIFE_EXPRESSION[n]}
      </p>
    </Card>
  )
}

// ─── Right: Peaks card ────────────────────────────────────────────────────────
function PeaksCard({ profile }: { profile: NumerologyProfile }) {
  const vals   = [profile.peaks.p1, profile.peaks.p2, profile.peaks.p3, profile.peaks.p4]
  const ranges = peakRanges(profile.date.lifePath)
  return (
    <Card>
      <SectionLabel>פסגות המסע</SectionLabel>
      <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
        {vals.map((v, i) => {
          const c = pal(v).ink
          return (
            <div key={i} style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:32,height:32,borderRadius:'50%',background:c,opacity:0.88,
                flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <span style={{ fontSize:15,fontWeight:900,color:'white' }}>{v}</span>
              </div>
              <div style={{ flex:1 }}>
                <p style={{ fontSize:10,fontWeight:600,color:c }}>{meaning(v).keywords[0]}</p>
                <p style={{ fontSize:8.5,color:T4 }}>{ranges[i]} שנים</p>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

// ─── Right: Personal message card ────────────────────────────────────────────
function MessageCard({ profile }: { profile: NumerologyProfile }) {
  const coreN = extractFinal(profile.name.fullNameReduced)
  const col   = pal(coreN).ink
  const msg   = personalMessage(coreN, profile.date.lifePath)
  return (
    <Card accent={col}>
      <SectionLabel color={col}>מסר עבורך</SectionLabel>
      <p style={{ fontSize:12, color:T2, lineHeight:1.65 }}>{msg}</p>
    </Card>
  )
}

// ─── Bottom: Chakra strip ─────────────────────────────────────────────────────
function ChakraStrip({ strengths, profile }: { strengths: Record<number,number>; profile: NumerologyProfile }) {
  const defs = [
    {num:1,name:'שורש'},{num:2,name:'סקרלי'},{num:3,name:'מקלעת'},{num:4,name:'לב'},
    {num:5,name:'גרון'},{num:6,name:'עין שלישית'},{num:7,name:'כתר'},
  ]
  return (
    <div style={{ marginTop:14 }}>
      <div style={{ height:3,borderRadius:2,marginBottom:12,opacity:0.30,
        background:`linear-gradient(to left,${CHAKRA_COLORS.join(',')})` }} />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:8 }}>
        {defs.map((ch, i) => {
          const s     = strengths[ch.num] ?? 0.2
          const state = chakraState(s)
          const color = CHAKRA_COLORS[i]
          const src   = chakraSource(ch.num, profile)
          return (
            <div key={ch.num} style={{
              background: CARD_BG,
              border:`1px solid ${color}25`,
              borderTop:`3px solid ${color}`,
              borderRadius:'0 0 12px 12px',
              padding:'10px 8px 10px',
              display:'flex', flexDirection:'column', alignItems:'center', gap:4,
            }}>
              {/* Orb */}
              <div style={{ width:22+s*10,height:22+s*10,borderRadius:'50%',
                background:color,opacity:0.28+s*0.65,marginBottom:2,
                boxShadow:s>=0.45?`0 0 ${6+s*10}px ${color}60`:undefined }} />
              {/* Name */}
              <p style={{ fontSize:11,fontWeight:700,color,textAlign:'center',lineHeight:1 }}>
                {ch.name}
              </p>
              {/* Source + value */}
              <p style={{ fontSize:8.5,color:T4,textAlign:'center' }}>{src.label}</p>
              <p style={{ fontSize:16,fontWeight:900,color,lineHeight:1 }}>{src.display}</p>
              {/* Symbolic title */}
              <p style={{ fontSize:8,color,opacity:0.60,textAlign:'center',lineHeight:1.2 }}>
                {SYMBOLIC_TITLE[src.n]}
              </p>
              {/* Meaning keywords */}
              <p style={{ fontSize:8.5,color:T3,textAlign:'center',lineHeight:1.3 }}>
                {CHAKRA_MEANING[ch.num]}
              </p>
              {/* State badge */}
              <span style={{ fontSize:8.5,fontWeight:700,color,background:`${color}18`,
                padding:'1px 8px',borderRadius:10,marginTop:2 }}>
                {state.label}
              </span>
              {/* Energy dots */}
              <EnergyDots strength={s} color={color} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Bottom: Pattern cards (screen only) ─────────────────────────────────────
const PATTERN_ICONS: Record<string, string> = {
  control:'♛', movement:'→', overthinking:'∞',
  fear_exposure:'◯', freedom:'✦',
}

function PatternCards({ patterns }: { patterns: PatternScore[] }) {
  return (
    <div style={{ marginTop:14 }}>
      <p style={{ fontSize:9,fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',
        color:T4,textAlign:'center',marginBottom:12 }}>
        מה מבקש להתפתח
      </p>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10 }}>
        {patterns.map(pt => (
          <div key={pt.id} style={{
            background:CARD_BG, border:`1px solid ${pt.color}28`,
            borderRadius:12, padding:'12px 10px', textAlign:'center',
          }}>
            <p style={{ fontSize:20,marginBottom:6,color:pt.color }}>
              {PATTERN_ICONS[pt.id] ?? '·'}
            </p>
            <p style={{ fontSize:12,fontWeight:700,color:pt.color,marginBottom:4 }}>
              {pt.label}
            </p>
            <p style={{ fontSize:9.5,color:T3,lineHeight:1.4,marginBottom:8 }}>
              {pt.description}
            </p>
            <div style={{ height:4,borderRadius:2,background:'rgba(165,130,80,0.10)' }}>
              <div style={{ width:`${pt.score*10}%`,height:'100%',borderRadius:2,
                background:`linear-gradient(to left,${pt.color},${pt.color}80)`,
                boxShadow:pt.score>=7?`0 1px 5px ${pt.color}60`:undefined }} />
            </div>
            <p style={{ fontSize:9,color:pt.color,marginTop:4,fontWeight:700 }}>
              {pt.score}/10
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Screen-only: Energy connections ─────────────────────────────────────────
function EnergyConnections({ profile, patterns }: { profile: NumerologyProfile; patterns: PatternScore[] }) {
  const col  = pal(extractFinal(profile.name.fullNameReduced)).ink
  const m    = (n: number) => meaning(n)
  const core   = extractFinal(profile.name.fullNameReduced)
  const lp     = profile.date.lifePath
  const py     = profile.personalYear.before
  const inner  = extractFinal(profile.name.firstNameReduced)
  const outer  = extractFinal(profile.name.consonantsReduced)
  const spirit = extractFinal(profile.name.vowelsReduced)
  const top    = [...patterns].sort((a,b) => b.score - a.score)[0]

  const items = [
    `תדר ${core} — ${m(core).keywords.slice(0,2).join(' ו')} — פוגש השנה את אנרגיית ${py} (${m(py).keywords[0]}). הזמנה להביא את ${SYMBOLIC_TITLE[core] ?? ''} לביטוי חדש.`,
    `מסלול ${lp} — ${m(lp).keywords.slice(0,2).join(' ו')} — הוא השדה הבסיסי. לא מה שאתה, אלא הדרך שבה אתה מגשים.`,
    inner === outer
      ? `עקביות נדירה בין הפנים לחוץ — אנרגיית ${inner} נוכחת בשניהם.`
      : `דיאלוג בין הפנים (${inner}, ${m(inner).keywords[0]}) לחוץ (${outer}, ${m(outer).keywords[0]}) — עושר שמזין את ההתפתחות.`,
    spirit === core
      ? `הרוח ותדר הזהות זהים — מה שמרגישים ומה שמוצגים הם אחד.`
      : `הרוח (${spirit}, ${m(spirit).keywords[0]}) שונה מהזהות (${core}) — ממד פנימי עמוק.`,
    ...(top && top.score >= 5 ? [`${top.label} (${top.score}/10) — ${top.description}.`] : []),
  ].slice(0, 5)

  return (
    <div style={{ marginTop:14 }}>
      <p style={{ fontSize:9,fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',
        color:T4,textAlign:'center',marginBottom:12 }}>
        חיבורים במפה
      </p>
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {items.map((c, i) => (
          <div key={i} style={{
            padding:'10px 14px', paddingRight:14,
            borderRight:`3px solid ${col}${['45','38','30','28','20'][i] ?? '28'}`,
            background:'rgba(255,251,243,0.7)', borderRadius:'0 10px 10px 0',
          }}>
            <p style={{ fontSize:12.5, color:T2, lineHeight:1.6 }}>{c}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface Props {
  name: string; day: number; month: number; year: number
  profile: NumerologyProfile; onReset: () => void
  narrative?: string | null
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function Dashboard({ name, profile, onReset, narrative }: Props) {
  const em       = useMemo(() => calcEnergyMap(profile),       [profile])
  const patterns = useMemo(() => calcPatterns(profile),        [profile])
  const chakraS  = useMemo(() => calcChakraStrengths(profile), [profile])

  const coreN = extractFinal(profile.name.fullNameReduced)
  const col   = pal(coreN).ink

  return (
    <>
    {/* ── PAGE 1: Map ── */}
    <div dir="rtl" lang="he"
      className={`print-page page-map${narrative ? ' has-next-page' : ''}`}
      style={{ position:'relative', minHeight:'100vh' }}>

      {/* Atmospheric glow */}
      <div className="screen-only" style={{
        position:'fixed',inset:0,pointerEvents:'none',zIndex:0,
        background:`radial-gradient(ellipse 60% 55% at 50% 35%,${col}0a 0%,transparent 65%)`,
      }} />

      {/* Buttons */}
      <button onClick={onReset} className="screen-only" style={{
        position:'fixed',top:18,left:24,zIndex:100,fontSize:11,color:T3,cursor:'pointer',
        background:'rgba(255,251,243,0.80)',backdropFilter:'blur(8px)',
        border:`1px solid rgba(165,130,80,0.22)`,borderRadius:8,padding:'5px 12px',
      }}>← מפה חדשה</button>

      <button onClick={() => window.print()} className="screen-only" style={{
        position:'fixed',top:18,right:24,zIndex:100,fontSize:11,fontWeight:600,cursor:'pointer',
        color:'rgba(255,251,243,0.94)',background:col,border:'none',
        borderRadius:8,padding:'6px 14px',boxShadow:`0 2px 14px ${col}45`,
      }}>הדפסה / PDF</button>

      {/* Content */}
      <div className="report-content" style={{
        position:'relative',zIndex:1,
        maxWidth:1100,margin:'0 auto',
        padding:'20px 20px 40px',
      }}>

        {/* Header */}
        <div className="report-header" style={{ textAlign:'center', paddingBottom:16 }}>
          <p style={{ fontSize:9,letterSpacing:'0.22em',textTransform:'uppercase',
                      color:T4,marginBottom:6 }}>מפת האנרגיה האנושית</p>
          <h1 style={{ fontSize:32,fontWeight:900,color:T1,letterSpacing:'-0.02em',
                       lineHeight:1,marginBottom:6 }}>
            {name}
          </h1>
          <p style={{ fontSize:12,color:T3,letterSpacing:'0.12em' }}>
            {profile.date.day} · {profile.date.month} · {profile.date.year}
          </p>
          <div style={{ marginTop:12,height:1,
            background:`linear-gradient(to right,transparent,${col}40,transparent)` }} />
        </div>

        {/* ── 3-column main layout ── */}
        <div className="map-grid" style={{ display:'grid', gridTemplateColumns:'200px 1fr 200px', gap:14, alignItems:'start' }}>

          {/* Left column */}
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <GematriaCard profile={profile} name={name} />
            <PersonalYearCard profile={profile} />
          </div>

          {/* Center: Mandala */}
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
            <MandalNetwork profile={profile} em={em} />
            {/* Core interpretation below mandala */}
            <div style={{ textAlign:'center', marginTop:8, padding:'0 20px' }}>
              <p style={{ fontSize:11,color:col,opacity:0.70,fontWeight:600,letterSpacing:'0.08em' }}>
                {SYMBOLIC_TITLE[coreN]}
              </p>
              <p style={{ fontSize:11,color:T3,marginTop:4,fontStyle:'italic',lineHeight:1.5 }}>
                {LIFE_EXPRESSION[coreN]}
              </p>
              <p style={{ fontSize:10,color:T4,marginTop:6 }}>
                <span style={{ color:T3,fontWeight:600 }}>צל: </span>
                {meaning(coreN).shadow}
              </p>
            </div>
          </div>

          {/* Right column */}
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <LifePathCard profile={profile} />
            <PeaksCard profile={profile} />
            <MessageCard profile={profile} />
          </div>

        </div>

        {/* ── Chakra strip ── */}
        <ChakraStrip strengths={chakraS} profile={profile} />

        {/* ── Screen-only sections ── */}
        <div className="screen-only">
          <PatternCards patterns={patterns} />
          <EnergyConnections profile={profile} patterns={patterns} />
        </div>

        {/* Footer */}
        <div className="report-footer" style={{ marginTop:24,textAlign:'center' }}>
          <div style={{ height:1,marginBottom:10,
            background:`linear-gradient(to right,transparent,${col}30,transparent)` }} />
          <p style={{ fontSize:8,color:T4,letterSpacing:'0.22em',textTransform:'uppercase' }}>
            מפת האדם הדינמית
          </p>
        </div>

      </div>
    </div>

    {/* ── PAGE 2: Narrative ── */}
    {narrative && (
      <div dir="rtl" lang="he" className="print-page page-narrative">
        <div className="narrative-print-content">
          <p className="narrative-print-name">{name}</p>
          <p className="narrative-print-title">סיפור המפה האישית</p>
          <div className="narrative-print-sep" />
          {narrative.split(/\n\n+/).filter(Boolean).map((para, i) => (
            <p key={i} className="narrative-print-para">
              {para.replace(/\n/g, ' ')}
            </p>
          ))}
        </div>
      </div>
    )}
    </>
  )
}
