import { sumWord, sumVowels, sumConsonants } from './gematria'

// ─── Reduction helpers ────────────────────────────────────────────────────────

const MASTER_NUMBERS = new Set([11, 22, 33])
const KARMIC_NUMBERS = new Set([13, 14, 16, 19])

function digitSum(n: number): number {
  return String(Math.abs(n))
    .split('')
    .reduce((a, d) => a + parseInt(d), 0)
}

/** Reduce a number to single digit; track master/karmic intermediates */
export function reduce(n: number): { raw: number; intermediate: number | null; final: number } {
  const s = digitSum(n)

  if (MASTER_NUMBERS.has(s) || KARMIC_NUMBERS.has(s)) {
    return { raw: n, intermediate: s, final: digitSum(s) }
  }

  if (s <= 9) return { raw: n, intermediate: null, final: s }

  // Two-digit non-special: recurse, don't expose intermediate
  const deeper = reduce(s)
  return { raw: n, intermediate: null, final: deeper.final }
}

/** Format reduction result: "11/2" | "14/5" | "3" */
export function fmt({ intermediate, final }: { intermediate: number | null; final: number }): string {
  return intermediate !== null ? `${intermediate}/${final}` : String(final)
}

/** Fully reduce to single digit (no master/karmic tracking) */
export function reducePlain(n: number): number {
  while (n > 9) n = digitSum(n)
  return n
}

/** Extract the final single digit from a display string, e.g. "11/2" → 2, "3" → 3 */
export function extractFinal(display: string | number): number {
  return parseInt(String(display).split('/').pop() ?? '0')
}

// ─── Name calculations ────────────────────────────────────────────────────────

export interface NameCalc {
  firstName: number
  firstNameReduced: string
  lastName: number
  lastNameReduced: string
  fullName: number
  fullNameReduced: string
  vowels: number           // אהו"י
  vowelsReduced: string
  consonants: number
  consonantsReduced: string
}

export function calcName(fullNameStr: string): NameCalc {
  const parts = fullNameStr.trim().split(/\s+/)
  const first = parts[0] ?? ''
  const last = parts.slice(1).join('')

  const firstName = sumWord(first)
  const lastName = sumWord(last)
  const fullName = firstName + lastName
  const vowels = sumVowels(fullNameStr.replace(/\s/g, ''))
  const consonants = sumConsonants(fullNameStr.replace(/\s/g, ''))

  return {
    firstName,
    firstNameReduced: fmt(reduce(firstName)),
    lastName,
    lastNameReduced: fmt(reduce(lastName)),
    fullName,
    fullNameReduced: fmt(reduce(fullName)),
    vowels,
    vowelsReduced: fmt(reduce(vowels)),
    consonants,
    consonantsReduced: fmt(reduce(consonants)),
  }
}

// ─── Date calculations ────────────────────────────────────────────────────────

export interface DateCalc {
  day: number
  month: number
  year: number
  dayReduced: number
  monthReduced: number
  yearReduced: number
  lifePath: number
  lifePathDisplay: string
}

export function calcDate(day: number, month: number, year: number): DateCalc {
  const dayReduced = reducePlain(day)
  const monthReduced = reducePlain(month)
  const yearReduced = reducePlain(year)

  const lifePathRaw = dayReduced + monthReduced + yearReduced
  const lifePathResult = reduce(lifePathRaw)

  return {
    day, month, year,
    dayReduced,
    monthReduced,
    yearReduced,
    lifePath: lifePathResult.final,
    lifePathDisplay: fmt(lifePathResult),
  }
}

// ─── Personal year (with birthday transition) ─────────────────────────────────

export function calcPersonalYear(
  day: number,
  month: number,
  referenceDate: Date = new Date()
): { before: number; after: number } {
  const refYear = referenceDate.getFullYear()
  const refMonth = referenceDate.getMonth() + 1
  const refDay = referenceDate.getDate()

  // Has the birthday passed in the reference year?
  const birthdayPassed =
    refMonth > month || (refMonth === month && refDay >= day)

  // Before birthday: use current year; after birthday: use next year
  const yearBefore = refYear
  const yearAfter = refYear + 1

  const calc = (yr: number): number => {
    const s = digitSum(day) + digitSum(month) + digitSum(yr)
    return reducePlain(s)
  }

  return {
    before: birthdayPassed ? calc(yearAfter) : calc(yearBefore),
    after: birthdayPassed ? calc(yearAfter) : calc(yearAfter),
  }
}

// ─── Four peaks ───────────────────────────────────────────────────────────────

export interface Peaks {
  p1: number  // day + month
  p2: number  // day + year
  p3: number  // p1 + p2
  p4: number  // month + year
}

export function calcPeaks(day: number, month: number, year: number): Peaks {
  const d = reducePlain(day)
  const m = reducePlain(month)
  const y = reducePlain(year)

  const p1 = reducePlain(d + m)
  const p2 = reducePlain(d + y)
  const p3 = reducePlain(p1 + p2)
  const p4 = reducePlain(m + y)

  return { p1, p2, p3, p4 }
}

// ─── Full profile ─────────────────────────────────────────────────────────────

export interface NumerologyProfile {
  name: NameCalc
  date: DateCalc
  personalYear: { before: number; after: number }
  peaks: Peaks
}

export function buildProfile(
  fullName: string,
  day: number,
  month: number,
  year: number,
  referenceDate?: Date
): NumerologyProfile {
  return {
    name: calcName(fullName),
    date: calcDate(day, month, year),
    personalYear: calcPersonalYear(day, month, referenceDate),
    peaks: calcPeaks(day, month, year),
  }
}
