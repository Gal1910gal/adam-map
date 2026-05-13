import { describe, it, expect } from 'vitest'
import {
  letterValue, isHebrewLetter, sumWord, sumVowels, sumConsonants,
  reduce, fmt, extractFinal,
  calcName, calcDate, calcPersonalYear, calcPeaks,
} from './index'

// ─── Gematria — letter values ─────────────────────────────────────────────────

describe('gematria — letter values', () => {
  it('א = 1',   () => expect(letterValue('א')).toBe(1))
  it('י = 10',  () => expect(letterValue('י')).toBe(10))
  it('כ = 20',  () => expect(letterValue('כ')).toBe(20))
  it('ת = 400', () => expect(letterValue('ת')).toBe(400))

  it('final ך = 20 (same as כ)', () => expect(letterValue('ך')).toBe(20))
  it('final ם = 40 (same as מ)', () => expect(letterValue('ם')).toBe(40))
  it('final ן = 50 (same as נ)', () => expect(letterValue('ן')).toBe(50))
  it('final ף = 80 (same as פ)', () => expect(letterValue('ף')).toBe(80))
  it('final ץ = 90 (same as צ)', () => expect(letterValue('ץ')).toBe(90))

  it('space returns 0',          () => expect(letterValue(' ')).toBe(0))
  it('Latin letter returns 0',   () => expect(letterValue('A')).toBe(0))
  it('digit returns 0',          () => expect(letterValue('5')).toBe(0))

  it('isHebrewLetter — ג is Hebrew',   () => expect(isHebrewLetter('ג')).toBe(true))
  it('isHebrewLetter — final ן is Hebrew', () => expect(isHebrewLetter('ן')).toBe(true))
  it('isHebrewLetter — space is not',  () => expect(isHebrewLetter(' ')).toBe(false))
  it('isHebrewLetter — A is not',      () => expect(isHebrewLetter('A')).toBe(false))
})

// ─── Gematria — sumWord ───────────────────────────────────────────────────────

describe('gematria — sumWord', () => {
  it('גלית = 443',       () => expect(sumWord('גלית')).toBe(443))
  it('גרינשטיין = 642',  () => expect(sumWord('גרינשטיין')).toBe(642))
  it('empty string = 0', () => expect(sumWord('')).toBe(0))
})

// ─── Gematria — vowels (אהו"י) ────────────────────────────────────────────────

describe('gematria — vowels', () => {
  // גלית: ג(cons) ל(cons) י(vowel=10) ת(cons)
  it('sumVowels(גלית) = 10',  () => expect(sumVowels('גלית')).toBe(10))

  // גרינשטיין: three י (10+10+10=30)
  it('sumVowels(גרינשטיין) = 30', () => expect(sumVowels('גרינשטיין')).toBe(30))

  // Full name without space
  it('sumVowels(גליתגרינשטיין) = 40', () => expect(sumVowels('גליתגרינשטיין')).toBe(40))

  it('pure consonant string has vowels = 0', () => expect(sumVowels('בכל')).toBe(0))
  it('empty string = 0', () => expect(sumVowels('')).toBe(0))
})

// ─── Gematria — consonants ────────────────────────────────────────────────────

describe('gematria — consonants', () => {
  // גלית: ג(3)+ל(30)+ת(400) = 433  (י is vowel, excluded)
  it('sumConsonants(גלית) = 433', () => expect(sumConsonants('גלית')).toBe(433))

  // vowels + consonants must equal sumWord for any word
  it('vowels + consonants = sumWord for גלית', () => {
    expect(sumVowels('גלית') + sumConsonants('גלית')).toBe(sumWord('גלית'))
  })
  it('vowels + consonants = sumWord for גרינשטיין', () => {
    expect(sumVowels('גרינשטיין') + sumConsonants('גרינשטיין')).toBe(sumWord('גרינשטיין'))
  })

  it('empty string = 0', () => expect(sumConsonants('')).toBe(0))
})

// ─── Reduction ────────────────────────────────────────────────────────────────

describe('reduce', () => {
  it('single digit passes through unchanged', () => {
    expect(reduce(5)).toEqual({ raw: 5, intermediate: null, final: 5 })
  })

  it('443 → intermediate 11 (master) → final 2', () => {
    expect(reduce(443)).toEqual({ raw: 443, intermediate: 11, final: 2 })
    expect(fmt(reduce(443))).toBe('11/2')
  })

  it('1085 → intermediate 14 (karmic) → final 5', () => {
    expect(reduce(1085)).toEqual({ raw: 1085, intermediate: 14, final: 5 })
    expect(fmt(reduce(1085))).toBe('14/5')
  })

  it('642 → plain reduction → 3', () => {
    expect(reduce(642).final).toBe(3)
    expect(fmt(reduce(642))).toBe('3')
  })

  it('40 → plain reduction → 4', () => {
    expect(fmt(reduce(40))).toBe('4')
  })

  it('1045 → plain reduction → 1', () => {
    expect(fmt(reduce(1045))).toBe('1')
  })

  it('karmic 13 preserved — raw with digitSum 13', () => {
    // 49: 4+9=13
    expect(reduce(49)).toEqual({ raw: 49, intermediate: 13, final: 4 })
    expect(fmt(reduce(49))).toBe('13/4')
  })

  it('karmic 16 preserved — raw with digitSum 16', () => {
    // 88: 8+8=16
    expect(reduce(88)).toEqual({ raw: 88, intermediate: 16, final: 7 })
    expect(fmt(reduce(88))).toBe('16/7')
  })

  it('master 22 preserved — raw with digitSum 22', () => {
    // 499: 4+9+9=22
    expect(reduce(499)).toEqual({ raw: 499, intermediate: 22, final: 4 })
    expect(fmt(reduce(499))).toBe('22/4')
  })
})

// ─── extractFinal ─────────────────────────────────────────────────────────────

describe('extractFinal', () => {
  it('"11/2" → 2',  () => expect(extractFinal('11/2')).toBe(2))
  it('"14/5" → 5',  () => expect(extractFinal('14/5')).toBe(5))
  it('"3" → 3',     () => expect(extractFinal('3')).toBe(3))
  it('number 8 → 8', () => expect(extractFinal(8)).toBe(8))
})

// ─── Name calculations — גלית גרינשטיין ──────────────────────────────────────

describe('name — גלית גרינשטיין', () => {
  const n = calcName('גלית גרינשטיין')

  it('first name raw = 443',        () => expect(n.firstName).toBe(443))
  it('first name reduced = "11/2"', () => expect(n.firstNameReduced).toBe('11/2'))

  it('last name raw = 642',         () => expect(n.lastName).toBe(642))
  it('last name reduced = "3"',     () => expect(n.lastNameReduced).toBe('3'))

  it('full name raw = 1085',        () => expect(n.fullName).toBe(1085))
  it('full name reduced = "14/5"',  () => expect(n.fullNameReduced).toBe('14/5'))

  it('vowels raw = 40',             () => expect(n.vowels).toBe(40))
  it('vowels reduced = "4"',        () => expect(n.vowelsReduced).toBe('4'))

  it('consonants raw = 1045',       () => expect(n.consonants).toBe(1045))
  it('consonants reduced = "1"',    () => expect(n.consonantsReduced).toBe('1'))

  it('vowels + consonants = full name raw', () =>
    expect(n.vowels + n.consonants).toBe(n.fullName))
})

// ─── Life path — 19/10/1968 ───────────────────────────────────────────────────

describe('life path — 19/10/1968', () => {
  const d = calcDate(19, 10, 1968)

  it('day 19 reduces to 1',   () => expect(d.dayReduced).toBe(1))
  it('month 10 reduces to 1', () => expect(d.monthReduced).toBe(1))
  it('year 1968 reduces to 6', () => expect(d.yearReduced).toBe(6))
  it('life path = 8',          () => expect(d.lifePath).toBe(8))
  it('lifePathDisplay = "8"',  () => expect(d.lifePathDisplay).toBe('8'))
})

// ─── Personal year — born 19/10 ───────────────────────────────────────────────

describe('personal year — born 19/10', () => {
  it('before birthday (May 11 2026): year = 3', () => {
    const py = calcPersonalYear(19, 10, new Date(2026, 4, 11))
    expect(py.before).toBe(3)
  })

  it('on birthday (Oct 19 2026): year = 4', () => {
    const py = calcPersonalYear(19, 10, new Date(2026, 9, 19))
    expect(py.before).toBe(4)
  })

  it('after birthday (Oct 20 2026): year = 4', () => {
    const py = calcPersonalYear(19, 10, new Date(2026, 9, 20))
    expect(py.before).toBe(4)
  })

  it('before and after values match when birthday not yet passed', () => {
    const py = calcPersonalYear(19, 10, new Date(2026, 4, 11))
    // both slots reflect the same upcoming transition
    expect(py.after).toBe(4)
  })
})

// ─── Four peaks — 19/10/1968 ─────────────────────────────────────────────────

describe('four peaks — 19/10/1968', () => {
  const p = calcPeaks(19, 10, 1968)

  // d=1 m=1 y=6
  it('peak 1 (day+month) = 2',     () => expect(p.p1).toBe(2))
  it('peak 2 (day+year)  = 7',     () => expect(p.p2).toBe(7))
  it('peak 3 (p1+p2)     = 9',     () => expect(p.p3).toBe(9))
  it('peak 4 (month+year)= 7',     () => expect(p.p4).toBe(7))
})
