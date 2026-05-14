import { useMemo } from 'react'
import {
  extractFinal,
  calcEnergyMap, calcPatterns, calcChakraStrengths, NUM_MEANING,
  type NumerologyProfile, type PatternScore,
} from '../engine'
import type { Gender } from './InputForm'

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

// ─── Gender-aware expression maps ────────────────────────────────────────────
const LIFE_EXPRESSION_F: Record<number, string> = {
  1:'מובילה ויוצרת דרכים מכוחה האישי.', 2:'מחברת בין אנשים מתוך רגישות עמוקה.',
  3:'מביאה אור ושמחה בדרכים מגוונות.',  4:'בונה יסודות איתנים ואמינה.',
  5:'מתפתחת דרך שינוי ותנועה מתמדת.',   6:'מטפחת את הסביבה מתוך אהבה.',
  7:'חוקרת עומק ומחפשת אמת ומשמעות.',   8:'ממנפת כוח לתוצאות מעשיות.',
  9:'משפיעה דרך חכמה, נדיבות ושחרור.',
  11:'מרגישה ומשפיעה ברמות שאחרים לא רואים.',
  22:'בונה חזון ומממשת אותו במציאות.',    33:'מרפאת דרך חמלה ואהבה.',
}

function lifeExpr(n: number, gender: Gender): string {
  return gender === 'female' ? (LIFE_EXPRESSION_F[n] ?? '') : (LIFE_EXPRESSION[n] ?? '')
}

// Applies feminine forms to any Hebrew text addressing or describing the person
function genderize(text: string, gender: Gender): string {
  if (gender === 'male') return text
  return text
    // Imperative forms (singular masc → sing fem)
    .replace(/\bשמור\b/g, 'שמרי').replace(/\bלמד\b/g, 'למדי')
    .replace(/\bתרגל\b/g, 'תרגלי').replace(/\bזכור\b/g, 'זכרי')
    .replace(/\bהכר\b/g, 'הכירי').replace(/\bתן\b/g, 'תני')
    .replace(/\bסמוך\b/g, 'סמכי').replace(/\bהאמן\b/g, 'האמיני')
    .replace(/\bקח\b/g, 'קחי').replace(/\bבטא\b/g, 'בטאי')
    .replace(/\bהרגש\b/g, 'הרגישי').replace(/\bהישאר\b/g, 'הישארי')
    // Pronouns — no \b before because "שאתה" must also change
    .replace(/אתה\b/g, 'את')
    // Present-tense verbs (masc → fem)
    .replace(/\bפוגש\b/g, 'פוגשת')
    .replace(/\bמגשים\b/g, 'מגשימה')
    .replace(/\bמוצא\b/g, 'מוצאת')
    .replace(/\bתמצא\b/g, 'תמצאי')
    .replace(/\bיוצר\b/g, 'יוצרת')
    .replace(/\bמביע\b/g, 'מביעה')
    .replace(/\bנותן\b/g, 'נותנת')
    .replace(/\bמבקש\b/g, 'מבקשת')
    .replace(/\bמחפש\b/g, 'מחפשת')
    .replace(/\bמרגיש\b/g, 'מרגישה')
    // Plural → singular fem
    .replace(/\bשבחרתם\b/g, 'שבחרת')
}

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
function personalMessage(coreN: number, lpN: number, gender: Gender): string {
  const c = meaning(coreN), l = meaning(lpN)
  const expr = lifeExpr(coreN, gender)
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
  const filled = strength >= 0.80 ? 5
               : strength >= 0.65 ? 4
               : strength >= 0.45 ? 3
               : strength >= 0.28 ? 2
               : 1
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

      {/* Outer decorative geometric ring */}
      <circle cx={CX} cy={CY} r={228} fill="none" stroke={col} strokeOpacity={0.13} strokeWidth={1.2}/>
      <circle cx={CX} cy={CY} r={220} fill="none" stroke={col} strokeOpacity={0.08} strokeWidth={0.6} strokeDasharray="2 9"/>
      <circle cx={CX} cy={CY} r={208} fill="none" stroke={col} strokeOpacity={0.10} strokeWidth={0.8}/>
      <circle cx={CX} cy={CY} r={196} fill="none" stroke={col} strokeOpacity={0.06} strokeWidth={0.5} strokeDasharray="1 7"/>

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
    { label:'זהות כוללת',      type:'שם מלא',     sub: name, display: profile.name.fullNameReduced,   n: extractFinal(profile.name.fullNameReduced)   },
    { label:'עצמי פנימי',      type:'שם פרטי',    sub: fn,   display: profile.name.firstNameReduced,  n: extractFinal(profile.name.firstNameReduced)  },
    { label:'שורשים והשפעה',   type:'שם משפחה',   sub: ln,   display: profile.name.lastNameReduced,   n: extractFinal(profile.name.lastNameReduced)   },
    { label:'רוח ונשמה',       type:'אהו"י',       sub: '',   display: profile.name.vowelsReduced,     n: extractFinal(profile.name.vowelsReduced)     },
    { label:'כוח פנימי',       type:'עיצורים',    sub: '',   display: profile.name.consonantsReduced, n: extractFinal(profile.name.consonantsReduced) },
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
              <p style={{ fontSize:8, color:T4, marginTop:1, opacity:0.75 }}>{r.type}</p>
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
  const today  = new Date()
  const thisYear = today.getFullYear()
  const bdThisYear = new Date(thisYear, profile.date.month - 1, profile.date.day)
  const transitionYear = today < bdThisYear ? thisYear : thisYear + 1
  const d = String(profile.date.day).padStart(2, '0')
  const m = String(profile.date.month).padStart(2, '0')
  const bdStr = `${d}/${m}/${transitionYear}`
  return (
    <Card>
      <SectionLabel>שנה אישית</SectionLabel>
      <div style={{ display:'flex', gap:10 }}>
        {([
          { n: before, lbl: `עד ${bdStr}` },
          { n: after,  lbl: `מ-${bdStr}` },
        ]).map(({n, lbl}) => {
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
              <p style={{ fontSize:8.5,color:T4,lineHeight:1.2 }}>{lbl}</p>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

// ─── Right: Life path card ────────────────────────────────────────────────────
function LifePathCard({ profile, gender }: { profile: NumerologyProfile; gender: Gender }) {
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
        {lifeExpr(n, gender)}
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
function MessageCard({ profile, gender }: { profile: NumerologyProfile; gender: Gender }) {
  const coreN = extractFinal(profile.name.fullNameReduced)
  const col   = pal(coreN).ink
  const msg   = personalMessage(coreN, profile.date.lifePath, gender)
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
function EnergyConnections({ profile, patterns, gender }: { profile: NumerologyProfile; patterns: PatternScore[]; gender: Gender }) {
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
  ].slice(0, 5).map(s => genderize(s, gender))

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

// ─── Extended analysis content maps ──────────────────────────────────────────
const CORE_STRENGTHS: Record<number, string[]> = {
  1:  ['יוזמה ויצירתיות', 'הובלה אותנטית', 'עצמאות מחשבתית', 'אומץ לב'],
  2:  ['אמפתיה עמוקה', 'שיתוף פעולה', 'הקשבה והכלה', 'גישור'],
  3:  ['ביטוי עצמי חי', 'יצירתיות', 'חיוביות מדבקת', 'תקשורת'],
  4:  ['אמינות ועקביות', 'כושר ארגון', 'חוסן ויציבות', 'בנייה לטווח ארוך'],
  5:  ['הסתגלות מהירה', 'רוחב אופקים', 'חשיבה גמישה', 'יכולת שינוי'],
  6:  ['טיפוח ואכפתיות', 'נדיבות', 'ריפוי טבעי', 'יכולת לאחריות'],
  7:  ['עומק אנליטי', 'אינטואיציה', 'חקר ומחקר', 'חיבור פנימי'],
  8:  ['כוח ביצועי', 'אסטרטגיה', 'מנהיגות מעשית', 'ריאליזם'],
  9:  ['חכמה רגשית', 'נדיבות', 'ראייה כוללת', 'השפעה ושחרור'],
  11: ['השראה ורגישות', 'חזון', 'הנחיה אינטואיטיבית', 'חיבור לרמות עמוקות'],
  22: ['חשיבה מערכתית', 'ביצוע חזון', 'בנייה ומבנה', 'שילוב רוח ומציאות'],
  33: ['חמלה עמוקה', 'ריפוי', 'נתינה מהלב', 'חוכמת רגש'],
}

const SOUL_EMOTIONAL: Record<number, { title: string; insight: string; shadow: string }> = {
  1:  { title:'עצמאות רגשית', insight:'הנפש שלך מבקשת ביטוי אישי חופשי. ביכולת לפעול מתוך עצמך — ולא מציפיות חיצוניות — תמצא שקט פנימי אמיתי.', shadow:'נחרדות כשאוטונומיה מאוימת — שווה להכיר בדפוס.' },
  2:  { title:'עדינות ועומק', insight:'הנפש שלך רגישה ומכילה. מגע אמיתי עם אחרים ממלא אותך כשהוא נעשה מרצון ולא מחובה.', shadow:'נטייה לוותר על עצמך לטובת הזולת — שמור על גבולות.' },
  3:  { title:'שמחה ויצירה', insight:'הנפש שלך זקוקה לביטוי ולשמחה. כשאתה יוצר ומביע — כל האנרגיה שלך מתאזנת.', shadow:'דיכוי הצד הקליל עלול ליצור עצב עמוק.' },
  4:  { title:'יציבות ובטחון', insight:'הנפש שלך מחפשת אדמה מוצקה. בנייה מתוך סדר ואמינות משרתת אותך יותר מכל.', shadow:'קושי עם אי-ודאות — תרגול קבלה יכול לסייע.' },
  5:  { title:'חופש ותנועה', insight:'הנפש שלך שואפת לחופש ולחדשות. שינוי הוא תנאי לצמיחה שלך, לא איום.', shadow:'ריצה מהתחייבויות עלולה לעצור התפתחות.' },
  6:  { title:'אהבה ואחריות', insight:'הנפש שלך ניזונה מחיבור ואהבה. הנתינה שלך עמוקה — ולעיתים גדולה מהקבלה.', shadow:'לְמַד לקבל בשמחה כמו שאתה נותן.' },
  7:  { title:'עומק ובדידות', insight:'הנפש שלך מחפשת שקט ועומק. בדידות מרגישה לפעמים כמחסה בטוח — וזה לגיטימי.', shadow:'נטייה להתנתקות כשדברים מאיימים.' },
  8:  { title:'כוח ושליטה', insight:'הנפש שלך מבקשת יציבות ושליטה. ויתור מודע על שליטה — זה האתגר הגדול שלך.', shadow:'צורך בשליטה עלול לפגוע בקשרים.' },
  9:  { title:'שחרור ונדיבות', insight:'הנפש שלך רוצה לתת ולשחרר. יש עושר פנימי גדול שלא תמיד מוצא ביטוי.', shadow:'קושי עם פרידות ועם שחרור ישן.' },
  11: { title:'רגישות ואור', insight:'הנפש שלך קולטת מה שאחרים לא רואים. גבולות ברורים הם הגנה חיונית על המתנה הזו.', shadow:'הצפה רגשית כשגבולות אינם ברורים.' },
  22: { title:'עומק ואחריות', insight:'הנפש שלך נושאת אחריות גדולה. מימוש הפוטנציאל האמיתי שלך מחייב שיתוף עם אחרים.', shadow:'כובד האחריות עלול ליצור לחץ מוגבר.' },
  33: { title:'חמלה ועמקות', insight:'הנפש שלך ספוגה בחמלה. גבולות רגשיים הם לא חולשה — הם הגנה על המתנה שלך לעולם.', shadow:'קושי לדחות בקשות שפוגעות בך עצמך.' },
}

const ENV_MATCH: Record<number, { title: string; envs: string[]; avoid: string }> = {
  1:  { title:'סביבה של עצמאות ויוזמה', envs:['תפקידי הובלה', 'עצמאות מקצועית', 'אתגרים חדשניים'], avoid:'כפיפות מוגזמת וחוסר מרחב אישי' },
  2:  { title:'סביבה של שיתוף ויחסים', envs:['עבודת צוות', 'סביבה תומכת ואמינה', 'יחסים ארוכי טווח'], avoid:'תחרותיות ועולם לא שיתופי' },
  3:  { title:'סביבה של ביטוי ויצירה', envs:['תחומי תקשורת ואמנות', 'גמישות ושינוי', 'קהל שמעריך ביטוי'], avoid:'שגרה קשיחה וסביבה מדוכאת' },
  4:  { title:'סביבה של מבנה ויציבות', envs:['ארגון ושיטתיות', 'יעדים ברורים', 'תוכנית ומשמעת'], avoid:'אי-ודאות ושינויים תכופים ללא מבנה' },
  5:  { title:'סביבה של גמישות ותנועה', envs:['גיוון ותנועה', 'חדשנות', 'עצמאות ומשימות שונות'], avoid:'שגרה קשיחה וסביבה חונקת' },
  6:  { title:'סביבה של טיפוח ומשמעות', envs:['עבודה עם אנשים', 'סביבה טיפוחית', 'אחריות ומשמעות'], avoid:'סביבה קרה ומנוכרת' },
  7:  { title:'סביבה של עומק ושקט', envs:['עצמאות וחקר', 'שקט ופנאי לחשיבה', 'זמן לעיבוד פנימי'], avoid:'רעש, שטחיות, לחץ חברתי' },
  8:  { title:'סביבה של כוח ותוצאות', envs:['מדידה ותוצאות', 'אחריות ניהולית', 'אתגרים ועצמאות'], avoid:'חוסר הוקרה לתוצאות ועמימות' },
  9:  { title:'סביבה של השפעה ומשמעות', envs:['פעילות הומניטרית', 'לימוד ושיתוף ידע', 'השפעה מעבר לפרט'], avoid:'עבודה שטחית ללא משמעות' },
  11: { title:'סביבה של חזון והשראה', envs:['הנחיה וייעוץ', 'עבודה יצירתית', 'חזון ומשמעות'], avoid:'סביבה צינית ושטחית בלבד' },
  22: { title:'סביבה של בנייה ומבנה', envs:['פרויקטים גדולים', 'עבודה מתודית לטווח ארוך', 'יצירת מערכות'], avoid:'עבודה ספונטנית חסרת מבנה' },
  33: { title:'סביבה של ריפוי ונתינה', envs:['שירות ועזרה', 'ריפוי וסיוע', 'עבודה מהלב'], avoid:'תחרותיות ועוינות' },
}

const YEAR_AHEAD: Record<number, { theme: string; actions: string[] }> = {
  1:  { theme:'שנת יוזמה ופתיחה', actions:['פתחו מסלולים חדשים ביושר', 'הציבו יעדים אישיים ספציפיים', 'השקיעו בעצמאות וצמיחה אישית'] },
  2:  { theme:'שנת שיתוף ויחסים', actions:['פנו לשיתופי פעולה חדשים', 'עמיקו קשרים קיימים', 'פנו זמן לאיזון פנים-חוץ'] },
  3:  { theme:'שנת ביטוי ויצירה', actions:['בטאו את עצמכם בחופשיות', 'אמצו הזדמנויות תקשורת', 'הביאו שמחה לחיי היום-יום'] },
  4:  { theme:'שנת יסודות ובנייה', actions:['הניחו תשתיות לטווח ארוך', 'ארגנו ויצרו מבנה ברור', 'השקיעו ביציבות ובסדר'] },
  5:  { theme:'שנת חירות ושינוי', actions:['קבלו שינויים בפתיחות', 'נסו חוויות ומסלולים חדשים', 'שחררו מה שכבר לא משרת'] },
  6:  { theme:'שנת אחריות ואהבה', actions:['השקיעו ביחסים קרובים', 'פנו לקהילה ולמשפחה', 'ריפוי פצעים ישנים'] },
  7:  { theme:'שנת עומק ורוחניות', actions:['עמיקו ידע ולמידה', 'פנו זמן לשקט ולהתבוננות', 'אמינו לאינטואיציה שלכם'] },
  8:  { theme:'שנת כוח ומימוש', actions:['קחו אחריות על המציאות שלכם', 'קדמו יעדים מקצועיים', 'עמדו מאחורי ההחלטות'] },
  9:  { theme:'שנת סיום ושחרור', actions:['סגרו מעגלים ישנים', 'תנו לאחרים ממה שיש לכם', 'שחררו תפיסות שמעכבות'] },
  11: { theme:'שנת השראה ורוח', actions:['הובילו מתוך חזון', 'שמרו על הרגישות שלכם', 'שתפו תובנות ואינטואיציות'] },
  22: { theme:'שנת מימוש גדול', actions:['קחו על עצמכם פרויקטים משמעותיים', 'שלבו חזון עם פעולה מדודה', 'בנו מבנים שיחזיקו לאורך זמן'] },
  33: { theme:'שנת ריפוי ונתינה', actions:['שירתו אחרים מתוך מלאות', 'עסקו בריפוי עצמי ואחרים', 'חזקו גבולות תוך שמירת חמלה'] },
}

const JOURNEY_LP: Record<number, string[]> = {
  1:  ['פיתוח מנהיגות אותנטית מתוך ערכים', 'השלמה עם הצורך לעמוד לבד לפעמים', 'יצירת מסלול ייחודי שלא תלוי בהסכמת אחרים'],
  2:  ['פיתוח גבולות תוך שמירה על חיבור', 'ללמוד לקבל עזרה כמו שנותנים אותה', 'בניית יחסים מבוססי שוויון'],
  3:  ['מציאת פלטפורמה לביטוי מתמיד', 'שחרור שפיטה עצמית שמעצרת יצירה', 'שילוב עומק עם הביטוי הקליל'],
  4:  ['בנייה עקבית גם בקצב איטי', 'יצירת ביטחון פנימי שלא תלוי בנסיבות', 'ללמוד לזרום עם שינוי'],
  5:  ['הגדרת מסגרת חיים שתתמוך בחופש', 'כיבוד התחייבויות שבחרתם ביודעין', 'אינטגרציה של חופש ואחריות'],
  6:  ['יצירת מרחב לעצמכם לא רק לאחרים', 'שמירה על איזון בין תת לקחת', 'ריפוי הקשר עם עצמכם'],
  7:  ['שיתוף תובנות עם העולם', 'בניית גשר בין עולם פנימי לחיצוני', 'אמינות לאינטואיציה גם ללא הוכחה'],
  8:  ['שימוש בכוח לטובת אחרים', 'שחרור הצורך בשליטה', 'פיתוח ריכוך ואמפתיה לצד הכוח'],
  9:  ['שחרור הצורך לשמור על כל דבר', 'עידוד אחרים ללא ציפיות', 'חיים מתוך שפע ולא חסר'],
  11: ['שמירה על עצמכם כשנותנים', 'לגיטימציה לצורכי עצמכם', 'עיגון בארציות תוך שמירת הרוח'],
  22: ['פיתוח שיתוף פעולה', 'שחרור שלמות מוגזמת', 'גישה לחזון הגדול מהאדמה'],
  33: ['פיתוח גבולות בריאים', 'קבלת תשומת לב וחיבה', 'שחרור תחושת חובה לרפא הכל'],
}

// ─── Screen-only: Extended analysis sections ──────────────────────────────────
function ExtendedAnalysis({ profile, patterns, gender }: { profile: NumerologyProfile; patterns: PatternScore[]; gender: Gender }) {
  const coreN   = extractFinal(profile.name.fullNameReduced)
  const lpN     = profile.date.lifePath
  const pyN     = profile.personalYear.before
  const spiritN = extractFinal(profile.name.vowelsReduced)
  const col     = pal(coreN).ink

  const strengths = [
    ...(CORE_STRENGTHS[coreN] ?? []),
    ...(lpN !== coreN && meaning(lpN).keywords[0] ? [meaning(lpN).keywords[0]] : []),
  ].slice(0, 5)

  const emotional  = (() => {
    const e = SOUL_EMOTIONAL[spiritN] ?? SOUL_EMOTIONAL[coreN] ?? { title:'', insight:'', shadow:'' }
    return {
      ...e,
      insight: genderize(e.insight, gender),
      shadow:  genderize(e.shadow, gender),
    }
  })()
  const envMatch   = ENV_MATCH[lpN] ?? ENV_MATCH[1]!
  const yearGuide  = YEAR_AHEAD[pyN] ?? YEAR_AHEAD[1]!
  const jFocus     = JOURNEY_LP[lpN] ?? []
  const topPat     = [...patterns].sort((a, b) => b.score - a.score).slice(0, 3)

  return (
    <div style={{ marginTop:20 }}>
      <div style={{ height:1, marginBottom:16,
        background:`linear-gradient(to right,transparent,${col}35,transparent)` }} />
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>

        {/* חוזקות מרכזיות */}
        <Card>
          <SectionLabel>חוזקות מרכזיות</SectionLabel>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
            {strengths.map((s, i) => (
              <span key={i} style={{
                padding:'4px 13px',
                background:`${col}0f`,
                border:`1px solid ${col}28`,
                borderRadius:20,
                fontSize:11.5,
                color:T2,
                fontWeight:600,
              }}>{s}</span>
            ))}
          </div>
        </Card>

        {/* עולם רגשי — דפוסים פנימים */}
        <Card>
          <SectionLabel>עולם רגשי — דפוסים פנימים</SectionLabel>
          <p style={{ fontSize:12, fontWeight:700, color:pal(spiritN).ink, marginBottom:6 }}>
            {emotional.title}
          </p>
          <p style={{ fontSize:11.5, color:T2, lineHeight:1.65, marginBottom:8 }}>
            {emotional.insight}
          </p>
          {emotional.shadow && (
            <p style={{ fontSize:10.5, color:T3, fontStyle:'italic',
              borderTop:'1px solid rgba(165,130,80,0.12)', paddingTop:7 }}>
              <span style={{ fontWeight:700, fontStyle:'normal', color:T3 }}>נקודת עבודה: </span>
              {emotional.shadow}
            </p>
          )}
        </Card>

        {/* התאמה וסביבה מיטבית */}
        <Card>
          <SectionLabel>התאמה וסביבה מיטבית</SectionLabel>
          <p style={{ fontSize:12, fontWeight:700, color:pal(lpN).ink, marginBottom:8 }}>
            {envMatch.title}
          </p>
          <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
            {envMatch.envs.map((e, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ color:pal(lpN).ink, fontSize:13, lineHeight:1 }}>✦</span>
                <p style={{ fontSize:11.5, color:T2 }}>{e}</p>
              </div>
            ))}
            <p style={{ fontSize:10.5, color:T3, fontStyle:'italic',
              marginTop:6, borderTop:'1px solid rgba(165,130,80,0.12)', paddingTop:7 }}>
              <span style={{ fontWeight:700, fontStyle:'normal' }}>כדאי להימנע: </span>
              {envMatch.avoid}
            </p>
          </div>
        </Card>

        {/* הכוונה לשנה קרובה */}
        <Card accent={col}>
          <SectionLabel color={col}>הכוונה לשנה קרובה</SectionLabel>
          <p style={{ fontSize:12, fontWeight:700, color:col, marginBottom:8 }}>
            {yearGuide.theme}
          </p>
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {yearGuide.actions.map((a, i) => (
              <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:8 }}>
                <span style={{ color:col, fontWeight:700, fontSize:11.5, minWidth:14, lineHeight:1.5 }}>
                  {i + 1}.
                </span>
                <p style={{ fontSize:11.5, color:T2, lineHeight:1.5 }}>{a}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* מיקוד להמשך הדרך */}
        <Card>
          <SectionLabel>מיקוד להמשך הדרך</SectionLabel>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {jFocus.map((f, i) => (
              <div key={i} style={{
                padding:'8px 12px',
                background:`${col}08`,
                borderRadius:8,
                borderRight:`3px solid ${col}38`,
              }}>
                <p style={{ fontSize:11.5, color:T2, lineHeight:1.55 }}>{f}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* דפוסים מרכזיים */}
        <Card>
          <SectionLabel>דפוסים מרכזיים</SectionLabel>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {topPat.map(pt => (
              <div key={pt.id} style={{ display:'flex', gap:10, alignItems:'center' }}>
                <div style={{
                  width:36, height:36, borderRadius:9,
                  background:`${pt.color}14`,
                  border:`1px solid ${pt.color}28`,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  flexShrink:0,
                }}>
                  <span style={{ fontSize:16, color:pt.color }}>{PATTERN_ICONS[pt.id] ?? '·'}</span>
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:12, fontWeight:700, color:pt.color, marginBottom:2 }}>{pt.label}</p>
                  <p style={{ fontSize:10.5, color:T3, lineHeight:1.4 }}>{pt.description}</p>
                </div>
                <span style={{ fontSize:11, fontWeight:700, color:pt.color, opacity:0.65 }}>
                  {pt.score}/10
                </span>
              </div>
            ))}
          </div>
        </Card>

      </div>
    </div>
  )
}

// ─── Print page 2: Analysis ───────────────────────────────────────────────────
function PrintAnalysisPage({ profile, patterns, name, hasNarrative, gender }: {
  profile: NumerologyProfile; patterns: PatternScore[]; name: string; hasNarrative: boolean; gender: Gender
}) {
  const coreN   = extractFinal(profile.name.fullNameReduced)
  const lpN     = profile.date.lifePath
  const pyN     = profile.personalYear.before
  const spiritN = extractFinal(profile.name.vowelsReduced)
  const col     = pal(coreN).ink

  const strengths = [...(CORE_STRENGTHS[coreN] ?? []),
    ...(lpN !== coreN && meaning(lpN).keywords[0] ? [meaning(lpN).keywords[0]] : [])].slice(0, 5)
  const emotional = (() => {
    const e = SOUL_EMOTIONAL[spiritN] ?? SOUL_EMOTIONAL[coreN] ?? { title:'', insight:'', shadow:'' }
    return {
      ...e,
      insight: genderize(e.insight, gender),
      shadow:  genderize(e.shadow, gender),
    }
  })()
  const envMatch  = ENV_MATCH[lpN] ?? ENV_MATCH[1]!
  const yearGuide = YEAR_AHEAD[pyN] ?? YEAR_AHEAD[1]!
  const jFocus    = JOURNEY_LP[lpN] ?? []
  const topPat    = [...patterns].sort((a, b) => b.score - a.score).slice(0, 3)

  const cardStyle: React.CSSProperties = {
    padding: '10px 12px',
    background: CARD_BG,
    border: `1px solid ${CARD_B}`,
    borderRadius: 10,
    boxShadow: CARD_S,
  }
  const secLabel: React.CSSProperties = {
    fontSize: 8, fontWeight: 700, letterSpacing: '0.16em',
    textTransform: 'uppercase', color: T4, marginBottom: 7,
  }

  return (
    <div dir="rtl" lang="he"
      className={`print-page page-analysis${hasNarrative ? ' has-next-page' : ''}`}>
      <div style={{ padding:'12px 10px 8px', direction:'rtl', height:'100%', boxSizing:'border-box' }}>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:10, paddingBottom:8,
          borderBottom:`1px solid ${col}22` }}>
          <p style={{ fontSize:8, letterSpacing:'0.20em', textTransform:'uppercase', color:T4, marginBottom:3 }}>
            ניתוח מעמיק
          </p>
          <h2 style={{ fontSize:20, fontWeight:900, color:T1, letterSpacing:'-0.01em' }}>{name}</h2>
        </div>

        {/* 2-column grid */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>

          {/* חוזקות מרכזיות */}
          <div style={cardStyle}>
            <p style={secLabel}>חוזקות מרכזיות</p>
            <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
              {strengths.map((s, i) => (
                <span key={i} style={{
                  padding:'3px 11px', background:`${col}0f`,
                  border:`1px solid ${col}28`, borderRadius:15,
                  fontSize:10.5, color:T2, fontWeight:600,
                }}>{s}</span>
              ))}
            </div>
          </div>

          {/* עולם רגשי */}
          <div style={cardStyle}>
            <p style={secLabel}>עולם רגשי — דפוסים פנימים</p>
            <p style={{ fontSize:11, fontWeight:700, color:pal(spiritN).ink, marginBottom:5 }}>{emotional.title}</p>
            <p style={{ fontSize:10.5, color:T2, lineHeight:1.55, marginBottom:6 }}>{emotional.insight}</p>
            {emotional.shadow && (
              <p style={{ fontSize:9.5, color:T3, fontStyle:'italic',
                borderTop:`1px solid ${CARD_B}`, paddingTop:5 }}>
                <span style={{ fontWeight:700, fontStyle:'normal' }}>נקודת עבודה: </span>
                {emotional.shadow}
              </p>
            )}
          </div>

          {/* סביבה מיטבית */}
          <div style={cardStyle}>
            <p style={secLabel}>התאמה וסביבה מיטבית</p>
            <p style={{ fontSize:11, fontWeight:700, color:pal(lpN).ink, marginBottom:7 }}>{envMatch.title}</p>
            {envMatch.envs.map((e, i) => (
              <div key={i} style={{ display:'flex', gap:6, marginBottom:4 }}>
                <span style={{ color:pal(lpN).ink, fontSize:11, lineHeight:1 }}>✦</span>
                <p style={{ fontSize:10.5, color:T2 }}>{e}</p>
              </div>
            ))}
            <p style={{ fontSize:9.5, color:T3, fontStyle:'italic',
              marginTop:5, borderTop:`1px solid ${CARD_B}`, paddingTop:5 }}>
              <span style={{ fontWeight:700, fontStyle:'normal' }}>כדאי להימנע: </span>
              {envMatch.avoid}
            </p>
          </div>

          {/* הכוונה לשנה */}
          <div style={{ ...cardStyle, border:`1px solid ${col}28` }}>
            <p style={secLabel}>הכוונה לשנה קרובה</p>
            <p style={{ fontSize:11, fontWeight:700, color:col, marginBottom:7 }}>{yearGuide.theme}</p>
            {yearGuide.actions.map((a, i) => (
              <div key={i} style={{ display:'flex', gap:6, marginBottom:5 }}>
                <span style={{ color:col, fontWeight:700, fontSize:10.5, minWidth:14, lineHeight:1.5 }}>{i+1}.</span>
                <p style={{ fontSize:10.5, color:T2, lineHeight:1.45 }}>{a}</p>
              </div>
            ))}
          </div>

          {/* מיקוד להמשך */}
          <div style={cardStyle}>
            <p style={secLabel}>מיקוד להמשך הדרך</p>
            {jFocus.map((f, i) => (
              <div key={i} style={{
                padding:'6px 10px', background:`${col}08`,
                borderRadius:7, borderRight:`2px solid ${col}35`, marginBottom:6,
              }}>
                <p style={{ fontSize:10.5, color:T2, lineHeight:1.45 }}>{f}</p>
              </div>
            ))}
          </div>

          {/* דפוסים מרכזיים */}
          <div style={cardStyle}>
            <p style={secLabel}>דפוסים מרכזיים</p>
            {topPat.map(pt => (
              <div key={pt.id} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:9 }}>
                <div style={{
                  width:30, height:30, borderRadius:7, flexShrink:0,
                  background:`${pt.color}14`, border:`1px solid ${pt.color}28`,
                  display:'flex', alignItems:'center', justifyContent:'center',
                }}>
                  <span style={{ fontSize:14, color:pt.color }}>{PATTERN_ICONS[pt.id] ?? '·'}</span>
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:11, fontWeight:700, color:pt.color, marginBottom:2 }}>{pt.label}</p>
                  <p style={{ fontSize:9.5, color:T3, lineHeight:1.35 }}>{pt.description}</p>
                </div>
                <span style={{ fontSize:10, color:pt.color, opacity:0.70, fontWeight:700 }}>{pt.score}/10</span>
              </div>
            ))}
          </div>

        </div>

        {/* Footer */}
        <div style={{ marginTop:8, textAlign:'center',
          borderTop:`1px solid ${col}18`, paddingTop:6 }}>
          <p style={{ fontSize:7.5, letterSpacing:'0.20em', textTransform:'uppercase', color:T4 }}>
            מפת האדם הדינמית · ניתוח מעמיק
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface Props {
  name: string; day: number; month: number; year: number
  gender: Gender
  profile: NumerologyProfile; onReset: () => void
  narrative?: string | null
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function Dashboard({ name, gender, profile, onReset, narrative }: Props) {
  const em       = useMemo(() => calcEnergyMap(profile),       [profile])
  const patterns = useMemo(() => calcPatterns(profile),        [profile])
  const chakraS  = useMemo(() => calcChakraStrengths(profile), [profile])

  const coreN = extractFinal(profile.name.fullNameReduced)
  const col   = pal(coreN).ink

  return (
    <>
    {/* ── PAGE 1: Map ── */}
    <div dir="rtl" lang="he"
      className="print-page page-map has-next-page"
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

      {/* Decorative geometric ring — behind all content, relative to .page-map */}
      <div style={{
        position:'absolute', top:'42%', left:'50%',
        transform:'translate(-50%,-50%)',
        width:640, height:640, borderRadius:'50%',
        border:`1.5px solid ${col}`,
        opacity:0.14, pointerEvents:'none', zIndex:0,
      }}/>
      <div style={{
        position:'absolute', top:'42%', left:'50%',
        transform:'translate(-50%,-50%)',
        width:595, height:595, borderRadius:'50%',
        border:`0.8px solid ${col}`,
        opacity:0.08, pointerEvents:'none', zIndex:0,
      }}/>
      <div style={{
        position:'absolute', top:'42%', left:'50%',
        transform:'translate(-50%,-50%)',
        width:670, height:670, borderRadius:'50%',
        border:`0.5px solid ${col}`,
        opacity:0.05, pointerEvents:'none', zIndex:0,
      }}/>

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
          <div className="mandala-wrap" style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
            <MandalNetwork profile={profile} em={em} />
            {/* Core interpretation below mandala */}
            <div style={{ textAlign:'center', marginTop:8, padding:'0 20px' }}>
              <p style={{ fontSize:11,color:col,opacity:0.70,fontWeight:600,letterSpacing:'0.08em' }}>
                {SYMBOLIC_TITLE[coreN]}
              </p>
              <p style={{ fontSize:11,color:T3,marginTop:4,fontStyle:'italic',lineHeight:1.5 }}>
                {lifeExpr(coreN, gender)}
              </p>
              <p style={{ fontSize:10,color:T4,marginTop:6 }}>
                <span style={{ color:T3,fontWeight:600 }}>צל: </span>
                {meaning(coreN).shadow}
              </p>
            </div>
          </div>

          {/* Right column */}
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <LifePathCard profile={profile} gender={gender} />
            <PeaksCard profile={profile} />
            <MessageCard profile={profile} gender={gender} />
          </div>

        </div>

        {/* ── Chakra strip ── */}
        <ChakraStrip strengths={chakraS} profile={profile} />

        {/* ── Screen-only sections ── */}
        <div className="screen-only">
          <PatternCards patterns={patterns} />
          <EnergyConnections profile={profile} patterns={patterns} gender={gender} />
          <ExtendedAnalysis profile={profile} patterns={patterns} gender={gender} />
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

    {/* ── PAGE 2: Analysis ── */}
    <PrintAnalysisPage
      profile={profile}
      patterns={patterns}
      name={name}
      hasNarrative={!!narrative}
      gender={gender}
    />

    {/* ── PAGE 3: Narrative (when AI text generated) ── */}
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
