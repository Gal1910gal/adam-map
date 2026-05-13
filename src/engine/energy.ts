import type { NumerologyProfile } from './calculations'
import { extractFinal } from './calculations'

// ─── Number → meaning ─────────────────────────────────────────────────────────
export const NUM_MEANING: Record<number, { keywords: string[]; shadow: string }> = {
  1:  { keywords: ['יוזמה', 'כוח', 'עצמאות'],        shadow: 'שליטה, קושי לשתף' },
  2:  { keywords: ['רגישות', 'שיתוף', 'איזון'],       shadow: 'היסוס, פחד מחשיפה' },
  3:  { keywords: ['יצירה', 'שמחה', 'ביטוי'],         shadow: 'פיזור, שטחיות' },
  4:  { keywords: ['מבנה', 'יציבות', 'אחריות'],       shadow: 'נוקשות, חשש משינוי' },
  5:  { keywords: ['חופש', 'שינוי', 'הרפתקה'],        shadow: 'אי-שקט, בריחה' },
  6:  { keywords: ['אהבה', 'דאגה', 'איזון'],          shadow: 'שליטה מתוך אהבה' },
  7:  { keywords: ['עומק', 'ניתוח', 'רוח'],           shadow: 'בדידות, ספקנות' },
  8:  { keywords: ['כוח', 'ביטוי', 'ניהול'],          shadow: 'שאיפת שליטה יתרה' },
  9:  { keywords: ['חכמה', 'נדיבות', 'שלמות'],        shadow: 'השקעה ביתר, תפיסת קורבן' },
  11: { keywords: ['אנרגיית אור', 'רגישות', 'נבואה'], shadow: 'עצבים, ספיגת אנרגיות' },
  22: { keywords: ['בונה מציאות', 'חזון', 'מימוש'],   shadow: 'פחד מכישלון גדול' },
  33: { keywords: ['חמלה', 'ריפוי', 'אלוהות'],        shadow: 'מסירות עצמית מוגזמת' },
}

// ─── Number intensity (0–1) ───────────────────────────────────────────────────
function numIntensity(n: number): number {
  if (n === 11 || n === 22 || n === 33) return 1.0
  const map: Record<number, number> = {
    9: 0.90, 8: 0.85, 1: 0.78, 7: 0.75,
    5: 0.72, 3: 0.68, 6: 0.65, 2: 0.62, 4: 0.58,
  }
  return map[n] ?? 0.55
}

export interface EnergyMap {
  core:       number   // 0–1
  spirit:     number
  grounding:  number
  inner:      number
  outer:      number
  lifePath:   number
}

export function calcEnergyMap(p: NumerologyProfile): EnergyMap {
  return {
    core:      numIntensity(extractFinal(p.name.fullNameReduced)),
    spirit:    numIntensity(extractFinal(p.name.vowelsReduced)),
    grounding: numIntensity(extractFinal(p.name.lastNameReduced)),
    inner:     numIntensity(extractFinal(p.name.firstNameReduced)),
    outer:     numIntensity(extractFinal(p.name.consonantsReduced)),
    lifePath:  numIntensity(p.date.lifePath),
  }
}

// ─── Pattern analysis ─────────────────────────────────────────────────────────
export interface PatternScore {
  id:          string
  label:       string
  description: string
  score:       number   // 0–10
  color:       string
}

function countWeighted(pool: number[], targets: Record<number, number>): number {
  return pool.reduce((sum, n) => sum + (targets[n] ?? 0), 0)
}

export function calcPatterns(p: NumerologyProfile): PatternScore[] {
  const pool: number[] = [
    extractFinal(p.name.fullNameReduced),
    p.date.lifePath,
    extractFinal(p.name.firstNameReduced),
    extractFinal(p.name.lastNameReduced),
    extractFinal(p.name.vowelsReduced),
    extractFinal(p.name.consonantsReduced),
    p.personalYear.before,
    p.personalYear.after,
    p.peaks.p1, p.peaks.p2, p.peaks.p3, p.peaks.p4,
    p.date.dayReduced, p.date.monthReduced, p.date.yearReduced,
  ]

  const cap = (n: number) => Math.min(10, Math.round(n))

  return [
    {
      id: 'control',
      label: 'שליטה',
      description: 'נטייה לנהל את הסביבה; כוח ארגוני',
      score: cap(countWeighted(pool, { 1: 2.2, 4: 1.5, 8: 2.8 })),
      color: '#f87171',
    },
    {
      id: 'movement',
      label: 'תנועה',
      description: 'דחף לשינוי, לנסיעה, לחוויות חדשות',
      score: cap(countWeighted(pool, { 3: 1.6, 5: 2.5, 9: 1.8 })),
      color: '#fb923c',
    },
    {
      id: 'overthinking',
      label: 'חשיבת יתר',
      description: 'ניתוח אינסופי; נלכד בלולאות מחשבה',
      score: cap(countWeighted(pool, { 7: 2.8, 11: 3.5, 2: 0.8 })),
      color: '#c4b5fd',
    },
    {
      id: 'fear_exposure',
      label: 'חשש מחשיפה',
      description: 'קושי להיראות בגודל האמיתי',
      score: cap(countWeighted(pool, { 2: 2.0, 6: 1.8, 4: 1.0 })),
      color: '#7dd3fc',
    },
    {
      id: 'freedom',
      label: 'צורך בחופש',
      description: 'עצמאות, סלידה ממסגרות, ריחוק מהגבלות',
      score: cap(countWeighted(pool, { 5: 2.8, 9: 1.8, 3: 1.4, 1: 0.8 })),
      color: '#6ee7b7',
    },
  ]
}

// ─── Chakra strengths (0–1 per chakra 1–7) ────────────────────────────────────
export function calcChakraStrengths(p: NumerologyProfile): Record<number, number> {
  const pool: number[] = [
    extractFinal(p.name.fullNameReduced),
    p.date.lifePath,
    extractFinal(p.name.firstNameReduced),
    extractFinal(p.name.lastNameReduced),
    extractFinal(p.name.vowelsReduced),
    extractFinal(p.name.consonantsReduced),
    p.personalYear.before,
    p.personalYear.after,
    p.peaks.p1, p.peaks.p2, p.peaks.p3, p.peaks.p4,
  ]

  const strengths: Record<number, number> = {}
  for (let ch = 1; ch <= 7; ch++) {
    const hits = pool.filter(n => n === ch || n === ch + 9).length
    // Base + hit bonus
    strengths[ch] = Math.min(1, 0.2 + hits * 0.25)
  }
  return strengths
}
