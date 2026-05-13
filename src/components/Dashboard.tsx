import { useMemo } from 'react'
import {
  extractFinal,
  calcEnergyMap, calcPatterns, calcChakraStrengths, NUM_MEANING,
  type NumerologyProfile, type PatternScore,
} from '../engine'

// ─── Tokens ───────────────────────────────────────────────────────────────────
const PAL: Record<number, { ink: string }> = {
  1:{ ink:'#a84e36' }, 2:{ ink:'#a07028' }, 3:{ ink:'#8a7a22' },
  4:{ ink:'#3d7856' }, 5:{ ink:'#2e7878' }, 6:{ ink:'#3d6090' },
  7:{ ink:'#6458a0' }, 8:{ ink:'#784098' }, 9:{ ink:'#904060' },
  11:{ ink:'#907220' }, 22:{ ink:'#2e7870' }, 33:{ ink:'#903838' },
}
const CHAKRA_COLORS = ['#b04030','#c07030','#a89030','#3a7850','#2e7888','#4850a0','#7248a8']

const TEXT1 = '#2a1f12'
const TEXT2 = '#5c4a32'
const TEXT3 = '#8c7a62'
const TEXT4 = '#b0a090'

function pal(n: number) { return PAL[n] ?? { ink:'#806040' } }
function meaning(n: number) { return NUM_MEANING[n] ?? { keywords:[], shadow:'' } }

// ─── Interpretive layer (UI only — zero engine changes) ──────────────────────

const SYMBOLIC_TITLE: Record<number, string> = {
  1:'ראשית ויוזמה', 2:'שיתוף ועדינות', 3:'יצירה ושמחה',
  4:'יציבות ובנייה', 5:'חופש דרך שינוי', 6:'אהבה ואחריות',
  7:'עומק ותבונה', 8:'כוח ומימוש', 9:'חכמה ונדיבות',
  11:'רגישות ואור גבוה', 22:'בניית מציאות', 33:'ריפוי וחמלה',
}

const LIFE_EXPRESSION: Record<number, string> = {
  1:'מוביל ויוצר דרכים — מניע תהליכים מכוחו האישי.',
  2:'מחבר בין אנשים ויוצר שיתוף מעמיק מתוך רגישות.',
  3:'מביא אור ויצירתיות, מבטא שמחה בדרכים מגוונות.',
  4:'בונה יסודות איתנים — אמין, מסודר ומחויב.',
  5:'מתפתח דרך שינוי ותנועה, חי חיים מלאי חוויה.',
  6:'מטפח ומשפיע על הסביבה מתוך אהבה ואחריות.',
  7:'חוקר עומק, מחפש אמת ומשמעות מעבר לנראה.',
  8:'ממנף כוח אישי לתוצאות מעשיות בעולם.',
  9:'מחנך ומשפיע דרך חכמה, נדיבות ושחרור.',
  11:'מרגיש ומשפיע ברמות עמוקות שאחרים לא תמיד רואים.',
  22:'בונה חזון גדול ומממש אותו במציאות המוחשית.',
  33:'מרפא ומחנך דרך חמלה ואהבה ללא תנאי.',
}

const CHAKRA_MEANING: Record<number, string> = {
  1:'יציבות · שורשים · בטחון',
  2:'יצירתיות · רגש · תשוקה',
  3:'כוח אישי · ביטחון עצמי',
  4:'אהבה · חיבור · ריפוי',
  5:'ביטוי · תקשורת · אמת',
  6:'אינטואיציה · תובנה · ראייה',
  7:'חיבור לעצמי הגבוה · כיוון',
}

// Interpretive labels replacing technical terms
const LABEL_MAP: Record<string, string> = {
  'שם מלא':    'זהות כוללת',
  'שם פרטי':   'עצמי פנימי',
  'שם משפחה':  'שורשים והשפעה',
  'אהו"י':     'רוח ונשמה',
  'עיצורים':   'כוח פנימי',
  'יום':        'אנרגיית לידה',
  'חודש':       'תדר חיצוני',
  'שנה':        'רקע אנרגטי',
  'מסלול חיים': 'שביל הנשמה',
}

function chakraState(s: number): { label: string; desc: string } {
  if (s >= 0.80) return { label:'דומיננטי',   desc:'נוכח בחוזקה ומשפיע על כל תחום חיים.' }
  if (s >= 0.65) return { label:'עוצמתי',     desc:'אנרגיה חזקה ופעילה — כוח שמבקש ביטוי.' }
  if (s >= 0.50) return { label:'פתוח',       desc:'זרימה טובה ויכולת ביטוי טבעית.' }
  if (s >= 0.40) return { label:'מאוזן',      desc:'אנרגיה יציבה, לא חסומה ולא גועשת.' }
  if (s >= 0.30) return { label:'בתהליך',     desc:'מתפתח ומחפש ביטוי — תשומת לב תסייע.' }
  if (s >= 0.20) return { label:'רגיש',       desc:'נוכח אך עדין — כדאי לפנות מקום להכלה.' }
  return              { label:'חסום חלקית', desc:'אנרגיה שממתינה לשחרור ועיבוד.' }
}

function generateConnections(p: NumerologyProfile, patterns: PatternScore[]): string[] {
  const core   = extractFinal(p.name.fullNameReduced)
  const lp     = p.date.lifePath
  const py     = p.personalYear.before
  const inner  = extractFinal(p.name.firstNameReduced)
  const outer  = extractFinal(p.name.consonantsReduced)
  const spirit = extractFinal(p.name.vowelsReduced)
  const m      = (n: number) => meaning(n)
  const ins: string[] = []

  ins.push(
    `תדר ${core} — ${m(core).keywords.slice(0,2).join(' ו')} — פוגש השנה את אנרגיית ${py} (${m(py).keywords[0]}). ` +
    `זוהי הזמנה להביא את ${SYMBOLIC_TITLE[core] ?? m(core).keywords[0]} לביטוי חדש.`
  )
  ins.push(
    `מסלול ${lp} — ${m(lp).keywords.slice(0,2).join(' ו')} — הוא השדה הבסיסי. ` +
    `לא מה שאתה, אלא הדרך שבה אתה מגשים את עצמך.`
  )
  ins.push(
    inner === outer
      ? `יש עקביות נדירה בין הפנים לחוץ — אנרגיית ${inner} נוכחת בשניהם. עוצמה של שלמות.`
      : Math.abs(inner - outer) >= 3
        ? `מתח יצירתי בין העולם הפנימי (${inner}, ${m(inner).keywords[0]}) לחיצוני (${outer}, ${m(outer).keywords[0]}) — מנוע לצמיחה.`
        : `דיאלוג עדין בין הפנים (${inner}) לחוץ (${outer}) — עושר ומורכבות שמזינים את ההתפתחות.`
  )
  ins.push(
    spirit === core
      ? `הרוח ותדר הזהות זהים — מה שמרגישים ומה שמוצגים הם אחד. עקביות עמוקה.`
      : `הרוח (${spirit}, ${m(spirit).keywords[0]}) שונה מהזהות (${core}) — ממד פנימי שמזין את הכל מאחורי הקלעים.`
  )
  const top = [...patterns].sort((a,b) => b.score - a.score)[0]
  if (top && top.score >= 5) {
    ins.push(`${top.label} (${top.score}/10) — ${top.description}. הכרה בדפוס הזה ועבודה איתו היא חלק מהמסע.`)
  }
  return ins.filter(Boolean).slice(0, 5)
}

// ─── SVG helpers — 680×680, center (340,340) ──────────────────────────────────
const CX = 340, CY = 340

function pt(r: number, deg: number) {
  const a = (deg - 90) * Math.PI / 180
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) }
}

// ─── Layout primitives ────────────────────────────────────────────────────────
function Divider({ symbol = '✦' }: { symbol?: string }) {
  return (
    <div className="print-divider" style={{
      display:'flex', alignItems:'center', gap:14,
      margin:'32px 0',
    }}>
      <div style={{ flex:1, height:1,
        background:'linear-gradient(to right, transparent, rgba(165,130,80,0.25))' }} />
      <span style={{ fontSize:11, color:'rgba(165,130,80,0.50)',
                     letterSpacing:'0.35em', lineHeight:1 }}>
        {symbol}
      </span>
      <div style={{ flex:1, height:1,
        background:'linear-gradient(to left, transparent, rgba(165,130,80,0.25))' }} />
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="section-title-p" style={{
      fontSize:10, fontWeight:700, letterSpacing:'0.24em',
      textTransform:'uppercase', color:TEXT4,
      textAlign:'center', marginBottom:20,
    }}>
      {children}
    </p>
  )
}

// ─── Sacred geometry ──────────────────────────────────────────────────────────
function SacredGeometry({ ink }: { ink: string }) {
  const rings  = [318, 268, 218, 170, 126, 86, 50]
  const petals = Array.from({ length: 6 }, (_, i) => pt(50, i * 60))
  return (
    <g>
      {petals.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={50}
          fill="none" stroke={ink} strokeOpacity={0.028} strokeWidth={0.7} />
      ))}
      <circle cx={CX} cy={CY} r={50}
        fill="none" stroke={ink} strokeOpacity={0.028} strokeWidth={0.7} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = pt(26, i * 30), b = pt(318, i * 30)
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
          stroke={ink} strokeOpacity={0.018} strokeWidth={0.6} />
      })}
      {rings.map((r, i) => (
        <circle key={r} cx={CX} cy={CY} r={r}
          fill="none" stroke={ink}
          strokeOpacity={0.024 + i * 0.004} strokeWidth={0.8} />
      ))}
      {/* Slowly rotating outer ring */}
      <circle cx={CX} cy={CY} r={318}
        fill="none" stroke={ink} strokeOpacity={0.052} strokeWidth={1}
        strokeDasharray="3 8">
        <animateTransform attributeName="transform" type="rotate"
          from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`}
          dur="90s" repeatCount="indefinite" />
      </circle>
    </g>
  )
}

// ─── Energy line ──────────────────────────────────────────────────────────────
function EnergyLine({ x1,y1,x2,y2,c1,c2,intensity,uid }:
  { x1:number;y1:number;x2:number;y2:number;c1:string;c2:string;intensity:number;uid:string }) {
  const op = 0.26 + intensity * 0.50
  const w  = 1.1  + intensity * 1.4
  return (
    <>
      <defs>
        <linearGradient id={`lg${uid}`} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor={c1} stopOpacity={op} />
          <stop offset="100%" stopColor={c2} stopOpacity={op * 0.18} />
        </linearGradient>
      </defs>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`url(#lg${uid})`} strokeWidth={w} />
      <line x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={c1} strokeOpacity={op} strokeWidth={w} strokeDasharray="8 6"
        style={{ animation:`lineDash ${2.6+(1-intensity)*2.2}s linear infinite` }} />
    </>
  )
}

// ─── Core orb ─────────────────────────────────────────────────────────────────
function CoreOrb({ value, display, intensity }:
  { value:number; display:string; intensity:number }) {
  const col = pal(value).ink
  const m   = meaning(value)
  return (
    <g>
      <circle cx={CX} cy={CY} r={148} fill={col} fillOpacity={0.030}
        style={{ animation:'atmGlow 5s ease-in-out infinite' }} />
      <circle cx={CX} cy={CY} r={124} fill={col} fillOpacity={0.048}
        style={{ animation:'atmGlow 4s ease-in-out infinite 1s' }} />
      {/* Counter-rotating deco ring */}
      <circle cx={CX} cy={CY} r={108}
        fill="none" stroke={col} strokeOpacity={0.20+intensity*0.22}
        strokeWidth={1.2} strokeDasharray="3.5 4">
        <animateTransform attributeName="transform" type="rotate"
          from={`0 ${CX} ${CY}`} to={`-360 ${CX} ${CY}`}
          dur="36s" repeatCount="indefinite" />
      </circle>
      <circle cx={CX} cy={CY} r={97}
        fill="none" stroke={col}
        strokeOpacity={0.36+intensity*0.28} strokeWidth={1.5} />
      {/* Parchment face */}
      <radialGradient id="coreGrad" cx="36%" cy="32%" r="65%">
        <stop offset="0%"   stopColor="#fef9f2" />
        <stop offset="50%"  stopColor="#f3e8d6" />
        <stop offset="100%" stopColor="#e4d0b8" />
      </radialGradient>
      <circle cx={CX} cy={CY} r={90}
        fill="url(#coreGrad)" stroke={col} strokeOpacity={0.22} strokeWidth={1}
        style={{ animation:'coreBreathe 4.5s ease-in-out infinite' }} />
      <circle cx={CX-26} cy={CY-26} r={42} fill="white" fillOpacity={0.10} />
      {/* Label */}
      <text x={CX} y={CY-44} textAnchor="middle"
        fontSize="12" fontWeight="700" letterSpacing="0.20em"
        fill={col} fillOpacity={0.58} fontFamily="'Segoe UI',Arial,sans-serif">
        תדר ליבה
      </text>
      {/* Dominant number */}
      <text x={CX} y={CY+22} textAnchor="middle" dominantBaseline="central"
        fontSize="84" fontWeight="900" fill={col}
        fontFamily="'Segoe UI',Arial,sans-serif" letterSpacing="-0.04em">
        {display}
        <animate attributeName="opacity" values="0.82;1.0;0.82"
          dur="4.5s" repeatCount="indefinite" />
      </text>
      {/* Keyword */}
      <text x={CX} y={CY+60} textAnchor="middle"
        fontSize="13" fill={col} fillOpacity={0.50}
        fontFamily="'Segoe UI',Arial,sans-serif">
        {m.keywords.slice(0,2).join(' · ')}
      </text>
    </g>
  )
}

// ─── Orbit node ───────────────────────────────────────────────────────────────
function OrbitNode({ value,display,title,sub,intensity,x,y,delay=0 }:
  { value:number;display:string|number;title:string;sub?:string;
    intensity:number;x:number;y:number;delay?:number }) {
  const col = pal(value).ink
  const r   = 36
  return (
    <g style={{ animation:`orbitPulse ${4.5+delay}s ease-in-out infinite ${delay}s` }}>
      <circle cx={x} cy={y} r={r+20} fill={col} fillOpacity={0.035} />
      <circle cx={x} cy={y} r={r+10} fill={col} fillOpacity={0.055} />
      <circle cx={x} cy={y} r={r+3}
        fill="none" stroke={col} strokeOpacity={0.14+intensity*0.18} strokeWidth={1} />
      <circle cx={x} cy={y} r={r}
        fill={col} fillOpacity={0.82+intensity*0.13}
        stroke={col} strokeOpacity={0.28} strokeWidth={1.5} />
      <circle cx={x-r*0.28} cy={y-r*0.28} r={r*0.40}
        fill="white" fillOpacity={0.16} />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central"
        fontSize="26" fontWeight="800" fill="white"
        fontFamily="'Segoe UI',Arial,sans-serif">
        {display}
      </text>
      <text x={x} y={y-r-13} textAnchor="middle"
        fontSize="13" fontWeight="700" fill={col} fillOpacity={0.84}
        letterSpacing="0.05em" fontFamily="'Segoe UI',Arial,sans-serif">
        {title}
      </text>
      {sub && (
        <text x={x} y={y+r+15} textAnchor="middle"
          fontSize="11" fill={TEXT4} fontFamily="'Segoe UI',Arial,sans-serif">
          {sub}
        </text>
      )}
      <text x={x} y={y+r+(sub?28:15)} textAnchor="middle"
        fontSize="10" fill={col} fillOpacity={0.48}
        fontFamily="'Segoe UI',Arial,sans-serif">
        {meaning(value).keywords[0]}
      </text>
    </g>
  )
}

// ─── Inner node ───────────────────────────────────────────────────────────────
function InnerNode({ value,display,title,x,y }:
  { value:number;display:string|number;title:string;x:number;y:number }) {
  const col = pal(value).ink
  const r   = 28
  return (
    <g>
      <circle cx={x} cy={y} r={r+10} fill={col} fillOpacity={0.06} />
      <circle cx={x} cy={y} r={r}
        fill={col} fillOpacity={0.84} stroke={col} strokeOpacity={0.28} strokeWidth={1} />
      <circle cx={x-r*0.26} cy={y-r*0.26} r={r*0.36}
        fill="white" fillOpacity={0.14} />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central"
        fontSize="18" fontWeight="800" fill="white"
        fontFamily="'Segoe UI',Arial,sans-serif">
        {display}
      </text>
      <text x={x} y={y+r+14} textAnchor="middle"
        fontSize="11" fontWeight="600" fill={col} fillOpacity={0.72}
        fontFamily="'Segoe UI',Arial,sans-serif">
        {title}
      </text>
    </g>
  )
}

// ─── Mandala ──────────────────────────────────────────────────────────────────
function MandalaMap({ profile, em }:
  { profile:NumerologyProfile; em:ReturnType<typeof calcEnergyMap> }) {
  const coreN   = extractFinal(profile.name.fullNameReduced)
  const spiritN = extractFinal(profile.name.vowelsReduced)
  const groundN = extractFinal(profile.name.lastNameReduced)
  const innerN  = extractFinal(profile.name.firstNameReduced)
  const outerN  = extractFinal(profile.name.consonantsReduced)
  const lpN     = profile.date.lifePath

  const spirit = pt(220, 0)
  const inner  = pt(220, 90)
  const ground = pt(220, 180)
  const outer  = pt(220, 270)
  const lpPos  = pt(125, 225)
  const pyPos  = pt(125, 135)

  return (
    <svg viewBox="0 0 680 680" style={{ width:'100%', display:'block', overflow:'visible' }}>
      <SacredGeometry ink={pal(coreN).ink} />

      <EnergyLine x1={CX} y1={CY} x2={spirit.x} y2={spirit.y}
        c1={pal(coreN).ink} c2={pal(spiritN).ink} intensity={em.spirit} uid="sp" />
      <EnergyLine x1={CX} y1={CY} x2={ground.x} y2={ground.y}
        c1={pal(coreN).ink} c2={pal(groundN).ink} intensity={em.grounding} uid="gr" />
      <EnergyLine x1={CX} y1={CY} x2={inner.x}  y2={inner.y}
        c1={pal(coreN).ink} c2={pal(innerN).ink}  intensity={em.inner}    uid="in" />
      <EnergyLine x1={CX} y1={CY} x2={outer.x}  y2={outer.y}
        c1={pal(coreN).ink} c2={pal(outerN).ink}  intensity={em.outer}   uid="ou" />
      <EnergyLine x1={CX} y1={CY} x2={lpPos.x}  y2={lpPos.y}
        c1={pal(coreN).ink} c2={pal(lpN).ink} intensity={em.lifePath*0.85} uid="lp" />
      <EnergyLine x1={CX} y1={CY} x2={pyPos.x}  y2={pyPos.y}
        c1={pal(coreN).ink} c2={pal(profile.personalYear.before).ink}
        intensity={0.48} uid="py" />

      <OrbitNode value={spiritN} display={profile.name.vowelsReduced}
        title="רוח ונשמה" sub={SYMBOLIC_TITLE[spiritN]}
        intensity={em.spirit} x={spirit.x} y={spirit.y} delay={0} />
      <OrbitNode value={innerN} display={profile.name.firstNameReduced}
        title="עצמי פנימי" sub={SYMBOLIC_TITLE[innerN]}
        intensity={em.inner} x={inner.x} y={inner.y} delay={0.8} />
      <OrbitNode value={groundN} display={profile.name.lastNameReduced}
        title="שורשים" sub={SYMBOLIC_TITLE[groundN]}
        intensity={em.grounding} x={ground.x} y={ground.y} delay={1.6} />
      <OrbitNode value={outerN} display={profile.name.consonantsReduced}
        title="כוח פנימי" sub={SYMBOLIC_TITLE[outerN]}
        intensity={em.outer} x={outer.x} y={outer.y} delay={2.4} />

      <InnerNode value={lpN} display={profile.date.lifePathDisplay}
        title="מסלול חיים" x={lpPos.x} y={lpPos.y} />
      <InnerNode value={profile.personalYear.before} display={profile.personalYear.before}
        title="שנה אישית" x={pyPos.x} y={pyPos.y} />

      <CoreOrb value={coreN} display={profile.name.fullNameReduced} intensity={em.core} />
    </svg>
  )
}

// ─── Core summary strip ───────────────────────────────────────────────────────
function CoreSummary({ profile }: { profile: NumerologyProfile }) {
  const n   = extractFinal(profile.name.fullNameReduced)
  const col = pal(n).ink
  const m   = meaning(n)
  const sym = SYMBOLIC_TITLE[n] ?? ''
  const expr = LIFE_EXPRESSION[n] ?? ''
  return (
    <div style={{ textAlign:'center', padding:'0 24px' }}>
      {sym && (
        <p style={{ fontSize:12, color:col, opacity:0.70, fontWeight:600,
                    letterSpacing:'0.10em', marginBottom:6 }}>
          {sym}
        </p>
      )}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
                    gap:10, flexWrap:'wrap', marginBottom:8 }}>
        {m.keywords.map(k => (
          <span key={k} style={{ fontSize:13, color:TEXT3 }}>{k}</span>
        ))}
      </div>
      {expr && (
        <p style={{ fontSize:12, color:TEXT3, fontStyle:'italic',
                    opacity:0.78, marginBottom:6, lineHeight:1.55 }}>
          {expr}
        </p>
      )}
      <p style={{ fontSize:11, color:TEXT4 }}>
        <span style={{ color:TEXT3, fontWeight:600, fontStyle:'normal' }}>צל: </span>
        {m.shadow}
      </p>
    </div>
  )
}

// ─── Gematria + date grid ─────────────────────────────────────────────────────
function GematriaGrid({ profile, name }: { profile: NumerologyProfile; name: string }) {
  const parts = name.trim().split(/\s+/)
  const fn = parts[0] ?? '', ln = parts.slice(1).join(' ')

  const nameRows = [
    { label:'שם מלא',   sub: name,  display:profile.name.fullNameReduced,   n:extractFinal(profile.name.fullNameReduced)  },
    { label:'שם פרטי',  sub: fn,    display:profile.name.firstNameReduced,  n:extractFinal(profile.name.firstNameReduced) },
    { label:'שם משפחה', sub: ln,    display:profile.name.lastNameReduced,   n:extractFinal(profile.name.lastNameReduced)  },
    { label:`אהו"י`,    sub: '',    display:profile.name.vowelsReduced,     n:extractFinal(profile.name.vowelsReduced)    },
    { label:'עיצורים',  sub: '',    display:profile.name.consonantsReduced, n:extractFinal(profile.name.consonantsReduced)},
  ]
  const dateRows = [
    { label:'מסלול חיים', display:profile.date.lifePathDisplay, n:profile.date.lifePath     },
    { label:'יום',        display:profile.date.dayReduced,      n:profile.date.dayReduced   },
    { label:'חודש',       display:profile.date.monthReduced,    n:profile.date.monthReduced },
    { label:'שנה',        display:profile.date.yearReduced,     n:profile.date.yearReduced  },
  ]

  const Row = ({ label, sub, display, n }: { label:string; sub?:string; display:string|number; n:number }) => {
    const col = pal(n).ink
    const sym = SYMBOLIC_TITLE[n]
    return (
      <div className="geo-row" style={{ display:'flex', alignItems:'center',
                    justifyContent:'space-between', padding:'8px 0',
                    borderBottom:`1px solid rgba(165,130,80,0.08)` }}>
        <div>
          <p style={{ fontSize:12, fontWeight:600, color:TEXT3, lineHeight:1 }}>
            {LABEL_MAP[label] ?? label}
          </p>
          {sub && <p style={{ fontSize:9.5, color:TEXT4, marginTop:2 }}>{sub}</p>}
        </div>
        <div style={{ textAlign:'left' }}>
          <span style={{ fontSize:24, fontWeight:900, color:col,
                         textShadow:`0 0 10px ${col}30`, display:'block', lineHeight:1 }}>
            {display}
          </span>
          {sym && (
            <span style={{ fontSize:8.5, color:col, opacity:0.55, display:'block', marginTop:1 }}>
              {sym}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 36px', padding:'0 4px' }}>
      <div>
        <p className="geo-col-title" style={{ fontSize:9, letterSpacing:'0.20em', textTransform:'uppercase',
                    color:TEXT4, marginBottom:12, fontWeight:700 }}>מרכיבי הזהות</p>
        {nameRows.map(r => <Row key={r.label} {...r} />)}
      </div>
      <div>
        <p className="geo-col-title" style={{ fontSize:9, letterSpacing:'0.20em', textTransform:'uppercase',
                    color:TEXT4, marginBottom:12, fontWeight:700 }}>שורשי הזמן</p>
        {dateRows.map(r => <Row key={r.label} {...r} />)}
      </div>
    </div>
  )
}

// ─── Personal year banner ─────────────────────────────────────────────────────
function PersonalYearBanner({ profile }: { profile: NumerologyProfile }) {
  const before = profile.personalYear.before
  const after  = profile.personalYear.after

  return (
    <div style={{ display:'flex', gap:20, justifyContent:'center' }}>
      {([{ n:before, label:'לפני יום הולדת' }, { n:after, label:'אחרי יום הולדת' }] as const).map(({ n, label }) => {
        const col = pal(n).ink
        const m   = meaning(n)
        return (
          <div key={label} className="year-card" style={{
            flex:1, maxWidth:240, textAlign:'center',
            padding:'24px 16px 20px',
            background:`${col}09`,
            borderRadius:16,
            border:`1px solid ${col}1e`,
          }}>
            <div className="year-orb" style={{
              width:72, height:72, borderRadius:'50%',
              background:col, opacity:0.90,
              display:'flex', alignItems:'center', justifyContent:'center',
              margin:'0 auto 14px',
              boxShadow:`0 0 22px ${col}50, 0 4px 12px ${col}28`,
            }}>
              <span style={{ fontSize:34, fontWeight:900, color:'white' }}>{n}</span>
            </div>
            <p style={{ fontSize:15, fontWeight:700, color:col, marginBottom:4 }}>
              {m.keywords[0]}
            </p>
            <p style={{ fontSize:11, color:TEXT3, marginBottom:6 }}>
              {m.keywords.slice(1).join(' · ')}
            </p>
            <p style={{ fontSize:10, color:TEXT4 }}>{label}</p>
          </div>
        )
      })}
    </div>
  )
}

// ─── Peaks arc ────────────────────────────────────────────────────────────────
function PeaksArc({ profile }: { profile: NumerologyProfile }) {
  const vals   = [profile.peaks.p1, profile.peaks.p2, profile.peaks.p3, profile.peaks.p4]
  const labels = ['פסגה 1', 'פסגה 2', 'פסגה 3', 'פסגה 4']
  const arc    = 'M 30 100 Q 360 6 690 100'
  const bez    = (t: number) => ({
    x: (1-t)**2*30 + 2*t*(1-t)*360 + t**2*690,
    y: (1-t)**2*100 + 2*t*(1-t)*6  + t**2*100,
  })
  const pos = [bez(0.11), bez(0.36), bez(0.64), bez(0.89)]

  return (
    <svg className="peaks-svg" viewBox="0 0 720 136" style={{ width:'100%', display:'block', overflow:'visible' }}>
      <path d={arc} fill="none"
        stroke="rgba(165,130,80,0.20)" strokeWidth={1.5} strokeDasharray="5 5" />
      <path d={arc} fill="none"
        stroke="rgba(165,130,80,0.38)" strokeWidth={1} strokeDasharray="10 18"
        style={{ animation:'lineDash 7s linear infinite' }} />
      {pos.map((p, i) => {
        const col = pal(vals[i]).ink
        const r   = 26
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={r+9} fill={col} fillOpacity={0.07} />
            <circle cx={p.x} cy={p.y} r={r}
              fill={col} fillOpacity={0.85}
              stroke={col} strokeOpacity={0.28} strokeWidth={1} />
            <circle cx={p.x-7} cy={p.y-7} r={8}
              fill="white" fillOpacity={0.16} />
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central"
              fontSize="16" fontWeight="800" fill="white"
              fontFamily="'Segoe UI',Arial,sans-serif">
              {vals[i]}
            </text>
            <text x={p.x} y={p.y+r+15} textAnchor="middle"
              fontSize="11" fill={TEXT3}
              fontFamily="'Segoe UI',Arial,sans-serif">
              {labels[i]}
            </text>
            <text x={p.x} y={p.y+r+28} textAnchor="middle"
              fontSize="10" fill={col} fillOpacity={0.58}
              fontFamily="'Segoe UI',Arial,sans-serif">
              {meaning(vals[i]).keywords[0]}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ─── Chakra energies (interpretive, no percentages) ──────────────────────────
function ChakraEnergies({ strengths }: { strengths: Record<number, number> }) {
  const defs = [
    {num:1,name:'שורש'},{num:2,name:'סקרלי'},{num:3,name:'סולאר'},
    {num:4,name:'לב'},{num:5,name:'גרון'},{num:6,name:'עין שלישית'},{num:7,name:'כתר'},
  ]
  return (
    <div>
      {/* Spectrum gradient line */}
      <div style={{ height:3, borderRadius:2, marginBottom:20,
                    background:`linear-gradient(to left,${CHAKRA_COLORS.join(',')})`,
                    opacity:0.32 }} />
      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {defs.map((ch, i) => {
          const s     = strengths[ch.num] ?? 0.2
          const state = chakraState(s)
          const color = CHAKRA_COLORS[i]
          const orbSize = 12 + s * 10
          return (
            <div key={ch.num} style={{ display:'flex', alignItems:'flex-start', gap:12 }}>
              {/* Orb */}
              <div style={{
                width: orbSize, height: orbSize, minWidth: orbSize,
                borderRadius:'50%', background: color, flexShrink:0,
                opacity: 0.28 + s * 0.68, marginTop:4,
                boxShadow: s >= 0.45 ? `0 0 ${7+s*12}px ${color}70` : 'none',
              }} />
              {/* Content */}
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', alignItems:'center', flexWrap:'wrap',
                              gap:6, marginBottom:3 }}>
                  <span style={{ fontSize:13, fontWeight:700, color, opacity:0.9 }}>
                    {ch.name}
                  </span>
                  <span style={{ fontSize:10, color:TEXT4 }}>
                    {CHAKRA_MEANING[ch.num]}
                  </span>
                  <span style={{
                    marginRight:'auto', fontSize:9.5, fontWeight:700,
                    color, background:`${color}18`, padding:'1px 9px',
                    borderRadius:12, letterSpacing:'0.04em',
                  }}>
                    {state.label}
                  </span>
                </div>
                <p style={{ fontSize:11, color:TEXT3, lineHeight:1.45 }}>
                  {state.desc}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Energy connections (rule-based, not AI) ─────────────────────────────────
function EnergyConnections({ profile, patterns }: { profile: NumerologyProfile; patterns: PatternScore[] }) {
  const col         = pal(extractFinal(profile.name.fullNameReduced)).ink
  const connections = generateConnections(profile, patterns)
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
      {connections.map((c, i) => (
        <div key={i} style={{
          padding:'11px 14px 11px 0',
          borderRight:`3px solid ${col}${['40','35','2e','28','22'][i] ?? '28'}`,
          paddingRight:14,
        }}>
          <p style={{ fontSize:13, color:TEXT2, lineHeight:1.65 }}>{c}</p>
        </div>
      ))}
    </div>
  )
}

// ─── Pattern bars ─────────────────────────────────────────────────────────────
function PatternBars({ patterns }: { patterns: PatternScore[] }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      {patterns.map(pt => (
        <div key={pt.id}>
          <div style={{ display:'flex', justifyContent:'space-between',
                        alignItems:'baseline', marginBottom:6 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{
                width:8, height:8, borderRadius:'50%',
                background:pt.color, opacity:0.7,
                boxShadow:pt.score>=7?`0 0 8px ${pt.color}80`:undefined,
              }} />
              <span style={{ fontSize:14, fontWeight:700, color:TEXT1 }}>{pt.label}</span>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ fontSize:11, color:TEXT3 }}>{pt.description}</span>
              <span style={{ fontSize:14, fontWeight:800, color:pt.color,
                             minWidth:28, textAlign:'left' }}>{pt.score}/10</span>
            </div>
          </div>
          <div style={{ height:5, borderRadius:3,
                        background:'rgba(165,130,80,0.08)' }}>
            <div style={{
              width:`${pt.score*10}%`, height:'100%', borderRadius:3,
              background:`linear-gradient(to left, ${pt.color}, ${pt.color}80)`,
              boxShadow:pt.score>=7?`0 1px 6px ${pt.color}55`:undefined,
            }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Props + main ─────────────────────────────────────────────────────────────
interface Props {
  name: string; day: number; month: number; year: number
  profile: NumerologyProfile; onReset: () => void
  narrative?: string | null
}

export default function Dashboard({ name, profile, onReset, narrative }: Props) {
  const em       = useMemo(() => calcEnergyMap(profile),       [profile])
  const patterns = useMemo(() => calcPatterns(profile),        [profile])
  const chakraS  = useMemo(() => calcChakraStrengths(profile), [profile])

  const coreN = extractFinal(profile.name.fullNameReduced)
  const col   = pal(coreN).ink

  return (
    <>
    {/* ── Page 1: Visual map ── */}
    <div dir="rtl" lang="he"
      className={`print-page page-map${narrative ? ' has-next-page' : ''}`}
      style={{ position:'relative', minHeight:'100vh' }}>

      {/* Atmospheric glow: screen-only, removed in print */}
      <div className="screen-only" style={{
        position:'fixed', inset:0, pointerEvents:'none', zIndex:0,
        background:`radial-gradient(ellipse 60% 55% at 50% 35%, ${col}0a 0%, transparent 65%)`,
      }} />

      {/* UI buttons: screen-only (button selector also hides them in print) */}
      <button onClick={onReset} className="screen-only" style={{
        position:'fixed', top:18, left:24, zIndex:100,
        fontSize:11, color:TEXT3, cursor:'pointer',
        background:'rgba(255,251,243,0.80)', backdropFilter:'blur(8px)',
        border:'1px solid rgba(165,130,80,0.22)',
        borderRadius:8, padding:'5px 12px',
      }}>
        ← מפה חדשה
      </button>

      <button onClick={() => window.print()} className="screen-only" style={{
        position:'fixed', top:18, right:24, zIndex:100,
        fontSize:11, fontWeight:600, cursor:'pointer',
        color:'rgba(255,251,243,0.94)',
        background: col, border:'none',
        borderRadius:8, padding:'6px 14px',
        boxShadow:`0 2px 14px ${col}45`,
      }}>
        הדפסה / PDF
      </button>

      {/* ── Report content wrapper ── */}
      <div className="report-content" style={{
        position:'relative', zIndex:1,
        maxWidth:700, margin:'0 auto',
        padding:'0 32px 72px',
      }}>

        {/* ① Header */}
        <div className="report-header" style={{ textAlign:'center', padding:'44px 0 20px' }}>
          <h1 style={{
            fontSize:40, fontWeight:900, color:TEXT1,
            letterSpacing:'-0.02em', lineHeight:1, marginBottom:10,
          }}>
            {name}
          </h1>
          <p style={{ fontSize:13, color:TEXT3, letterSpacing:'0.14em' }}>
            {profile.date.day} · {profile.date.month} · {profile.date.year}
          </p>
          <div style={{
            marginTop:18, height:1,
            background:`linear-gradient(to right, transparent, ${col}45, transparent)`,
          }} />
          <p style={{ fontSize:10, color:TEXT4, letterSpacing:'0.24em',
                      textTransform:'uppercase', marginTop:14 }}>
            מפת האנרגיה האנושית
          </p>
        </div>

        {/* ② Mandala — the central sacred map */}
        <div className="mandala-wrap" style={{ margin:'0 -8px' }}>
          <MandalaMap profile={profile} em={em} />
        </div>

        {/* ③ Core energy summary */}
        <CoreSummary profile={profile} />

        <Divider />

        {/* ④ Gematria + date */}
        <SectionTitle>מרכיבי הזהות</SectionTitle>
        <GematriaGrid profile={profile} name={name} />

        <Divider symbol="◇" />

        {/* ⑤ Personal year */}
        <SectionTitle>האיזון שהחיים מבקשים</SectionTitle>
        <PersonalYearBanner profile={profile} />

        <Divider />

        {/* ⑥ Peaks */}
        <SectionTitle>פסגות המסע</SectionTitle>
        <PeaksArc profile={profile} />

        <Divider symbol="◇" />

        {/* ⑦ Chakra energies — interpretive, no percentages */}
        <SectionTitle>מפת האנרגיות</SectionTitle>
        <ChakraEnergies strengths={chakraS} />

        <Divider />

        {/* ⑧ Energy connections — screen only, rule-based */}
        <div className="screen-only">
          <SectionTitle>חיבורים במפה</SectionTitle>
          <EnergyConnections profile={profile} patterns={patterns} />
        </div>

        <Divider symbol="◇" />

        {/* ⑨ Patterns — screen only */}
        <div className="screen-only">
          <SectionTitle>מה מבקש להתפתח</SectionTitle>
          <PatternBars patterns={patterns} />
        </div>

        {/* Footer */}
        <div className="report-footer" style={{ marginTop:48, textAlign:'center' }}>
          <div style={{ height:1, marginBottom:16,
                        background:`linear-gradient(to right, transparent, ${col}30, transparent)` }} />
          <p style={{ fontSize:9, color:TEXT4, letterSpacing:'0.26em',
                      textTransform:'uppercase' }}>
            מפת האדם הדינמית
          </p>
        </div>

      </div>
    </div>

    {/* ── Page 2: Narrative — hidden on screen, full A4 page in print ── */}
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
