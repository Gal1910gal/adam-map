// ─── Destiny Matrix Engine ────────────────────────────────────────────────────
// Completely independent of the Hebrew gematria engine.
// Numbers 1–22 (Major Arcana). No overlap with Engine 1.

// ─── Arcana meanings ──────────────────────────────────────────────────────────
export const ARCANA: Record<number, { he: string; keywords: string[]; shadow: string }> = {
  1:  { he: 'המאגוס',           keywords: ['כוח רצון', 'ביטוי', 'יצירה'],           shadow: 'מניפולציה, הגזמה' },
  2:  { he: 'הכוהנת הגדולה',   keywords: ['אינטואיציה', 'תבונה', 'סוד'],          shadow: 'סגירות, ספקות' },
  3:  { he: 'הקיסרית',          keywords: ['שפע', 'יצירתיות', 'אהבה'],             shadow: 'תלות, ביזבוז' },
  4:  { he: 'הקיסר',            keywords: ['מבנה', 'שלטון', 'יציבות'],             shadow: 'נוקשות, שליטה' },
  5:  { he: 'הכוהן הגדול',      keywords: ['חכמה', 'הוראה', 'מסורת'],             shadow: 'דוגמטיות' },
  6:  { he: 'האוהבים',          keywords: ['אהבה', 'בחירה', 'ברית'],              shadow: 'ספק, פיתוי' },
  7:  { he: 'הרכב',             keywords: ['ניצחון', 'תנועה', 'שליטה עצמית'],     shadow: 'אגרסיה, פזיזות' },
  8:  { he: 'הכוח',             keywords: ['אומץ', 'סבלנות', 'כוח פנימי'],       shadow: 'כוח גס, חולשה' },
  9:  { he: 'המתבודד',          keywords: ['חכמה פנימית', 'חיפוש', 'בדידות'],    shadow: 'בידוד, ביקורת' },
  10: { he: 'גלגל המזל',        keywords: ['מחזוריות', 'גורל', 'שינוי'],          shadow: 'מקריות, חוסר שליטה' },
  11: { he: 'הצדק',             keywords: ['צדק', 'איזון', 'אמת'],               shadow: 'שיפוטיות, קשיחות' },
  12: { he: 'התלוי',            keywords: ['הקרבה', 'נקודת מבט חדשה'],           shadow: 'מרטיריות, עצירה' },
  13: { he: 'השינוי',           keywords: ['טרנספורמציה', 'סיום', 'ראשית'],      shadow: 'פחד שינוי, נוקשות' },
  14: { he: 'המיזוג',           keywords: ['איזון', 'מזיגה', 'ריפוי'],           shadow: 'קיצוניות, חוסר סבלנות' },
  15: { he: 'הכוח החומרי',      keywords: ['קשרים חומריים', 'תשוקה', 'כוח'],    shadow: 'שעבוד, יצרים' },
  16: { he: 'המגדל',            keywords: ['שינוי פתאומי', 'התגלות', 'חופש'],   shadow: 'אסון, קריסה' },
  17: { he: 'הכוכב',            keywords: ['תקווה', 'השראה', 'התחדשות'],         shadow: 'אשליות, ניתוק' },
  18: { he: 'הירח',             keywords: ['לא-מודע', 'אינטואיציה', 'פחד'],      shadow: 'אשליות, בלבול' },
  19: { he: 'השמש',             keywords: ['שמחה', 'בהירות', 'הצלחה'],           shadow: 'גאווה, פזיזות' },
  20: { he: 'ההתחדשות',         keywords: ['ריפוי', 'עלייה', 'כוח גבוה'],       shadow: 'חרטה, ריקנות' },
  21: { he: 'העולם',            keywords: ['שלמות', 'הישג', 'שלמות מעגל'],      shadow: 'עצירה, בריחה' },
  22: { he: 'הטיפש / האפס',    keywords: ['חופש', 'ספונטניות', 'ראשית גדולה'], shadow: 'פזיזות, חוסר זהירות' },
}

// ─── Reduction 1–22 ───────────────────────────────────────────────────────────
function digitSum(n: number): number {
  return String(Math.abs(n)).split('').reduce((s, d) => s + Number(d), 0)
}

/** Reduce any positive integer to 1–22 by subtracting 22 while > 22 */
export function reduce22(n: number): number {
  while (n > 22) n -= 22
  return n < 1 ? n + 22 : n
}

/** Display string — always single number for Destiny Matrix */
export function fmtArcana(n: number): string {
  return String(n)
}

// ─── Profile types ────────────────────────────────────────────────────────────

export interface ChakraTriad {
  chakra:   number   // 1–7 (1=root, 7=crown)
  name:     string
  color:    string
  physics:  number   // material plane
  energy:   number   // energy plane
  emotions: number   // emotional plane
}

export interface DestinyMatrixProfile {
  // ── Birth base values ─────────────────────────────────────────────────────
  A: number   // day  (reduce22)
  B: number   // month (reduce22)
  C: number   // year digits sum (reduce22)

  // ── Outer diamond (4 compass points) ─────────────────────────────────────
  top:    number   // personal soul energy (A)
  right:  number   // social / month (B)
  bottom: number   // material / year (C)
  left:   number   // karmic sum  reduce22(A+B+C)

  // ── Center ────────────────────────────────────────────────────────────────
  center: number   // personal comfort  reduce22(A+B+C+left)

  // ── 4 outer-edge midpoints (between adjacent outer corners) ──────────────
  edgeTR: number   // top-right edge
  edgeRB: number   // right-bottom edge
  edgeBL: number   // bottom-left edge
  edgeLT: number   // left-top edge

  // ── Inner diamond (between edge midpoints) ────────────────────────────────
  innerTop:    number   // reduce22(edgeLT + edgeTR)
  innerRight:  number   // reduce22(edgeTR + edgeRB)
  innerBottom: number   // reduce22(edgeRB + edgeBL)
  innerLeft:   number   // reduce22(edgeBL + edgeLT)

  // ── Deep inner nodes (between inner diamond and center) ───────────────────
  deepTL: number   // reduce22(innerLeft + innerTop)
  deepTR: number   // reduce22(innerTop  + innerRight)
  deepBR: number   // reduce22(innerRight + innerBottom)
  deepBL: number   // reduce22(innerBottom + innerLeft)

  // ── Special lines ─────────────────────────────────────────────────────────
  purpose:     number   // reduce22(top + center)    — personal purpose
  karmicTail:  number   // reduce22(bottom + center) — karmic tail

  // ── Line of life (horizontal axis, left → right) ─────────────────────────
  lineOfLife: number[]  // [left, edgeLT, innerLeft, deepTL, center, deepTR, innerRight, edgeTR, right]

  // ── Chakra table ──────────────────────────────────────────────────────────
  chakras: ChakraTriad[]
}

// ─── Chakra metadata ──────────────────────────────────────────────────────────
const CHAKRA_META = [
  { name: 'מולדהרה',     color: '#c04040' }, // 1 root
  { name: 'סוואדהיסטנה', color: '#d06020' }, // 2 sacral
  { name: 'מניפורה',     color: '#c09020' }, // 3 solar
  { name: 'אנאהאטה',     color: '#3a8050' }, // 4 heart
  { name: "וישודהא",     color: '#2878a0' }, // 5 throat
  { name: "אג'נה",       color: '#4050a0' }, // 6 third eye
  { name: 'סהסרארה',     color: '#7040a8' }, // 7 crown
]

// ─── Main calculation ─────────────────────────────────────────────────────────
export function calcDestinyMatrix(day: number, month: number, year: number): DestinyMatrixProfile {
  const A = reduce22(day)
  const B = reduce22(month)
  const C = reduce22(digitSum(year))

  // Outer compass
  const top    = A
  const right  = B
  const bottom = C
  const left   = reduce22(A + B + C)

  // Center of personal comfort
  const center = reduce22(A + B + C + left)

  // Outer-edge midpoints
  const edgeTR = reduce22(top + right)
  const edgeRB = reduce22(right + bottom)
  const edgeBL = reduce22(bottom + left)
  const edgeLT = reduce22(left + top)

  // Inner diamond
  const innerTop    = reduce22(edgeLT + edgeTR)
  const innerRight  = reduce22(edgeTR + edgeRB)
  const innerBottom = reduce22(edgeRB + edgeBL)
  const innerLeft   = reduce22(edgeBL + edgeLT)

  // Deep inner nodes
  const deepTL = reduce22(innerLeft + innerTop)
  const deepTR = reduce22(innerTop  + innerRight)
  const deepBR = reduce22(innerRight + innerBottom)
  const deepBL = reduce22(innerBottom + innerLeft)

  // Special
  const purpose    = reduce22(top + center)
  const karmicTail = reduce22(bottom + center)

  // Line of life — horizontal axis through the matrix
  const lineOfLife = [left, edgeLT, innerLeft, deepTL, center, deepTR, innerRight, edgeTR, right]

  // Chakra triads — each chakra maps to 3 matrix positions
  // Physics = left-side node, Energy = central/diagonal node, Emotions = right-side node
  const triads: [number, number, number][] = [
    [left,      edgeLT,    edgeBL   ],   // 1 root      — karmic left axis
    [innerLeft, deepTL,    deepBL   ],   // 2 sacral     — inner left
    [deepTL,    center,    deepBL   ],   // 3 solar      — center zone
    [deepTL,    deepTR,    deepBR   ],   // 4 heart      — inner cross
    [innerTop,  deepTR,    innerRight],  // 5 throat     — upper inner
    [edgeLT,    innerTop,  edgeTR   ],   // 6 third eye  — upper mid
    [left,      top,       right    ],   // 7 crown      — outer compass top
  ]

  const chakras: ChakraTriad[] = triads.map(([p, e, em], i) => ({
    chakra:   i + 1,
    name:     CHAKRA_META[i].name,
    color:    CHAKRA_META[i].color,
    physics:  p,
    energy:   e,
    emotions: em,
  }))

  return {
    A, B, C,
    top, right, bottom, left, center,
    edgeTR, edgeRB, edgeBL, edgeLT,
    innerTop, innerRight, innerBottom, innerLeft,
    deepTL, deepTR, deepBR, deepBL,
    purpose, karmicTail, lineOfLife, chakras,
  }
}
