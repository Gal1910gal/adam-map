// Hebrew letter values (standard gematria)
export const LETTER_VALUES: Record<string, number> = {
  'א': 1,  'ב': 2,  'ג': 3,  'ד': 4,  'ה': 5,
  'ו': 6,  'ז': 7,  'ח': 8,  'ט': 9,  'י': 10,
  'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60,
  'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100,'ר': 200,
  'ש': 300,'ת': 400,
  // Final (sofit) forms — same numerical value
  'ך': 20, 'ם': 40, 'ן': 50, 'ף': 80, 'ץ': 90,
}

// Vowel letters (אותיות אהו"י)
export const VOWEL_LETTERS = new Set(['א', 'ה', 'ו', 'י'])

export function letterValue(ch: string): number {
  return LETTER_VALUES[ch] ?? 0
}

export function isHebrewLetter(ch: string): boolean {
  return ch in LETTER_VALUES
}

export function sumWord(word: string): number {
  return [...word].reduce((sum, ch) => sum + letterValue(ch), 0)
}

export function sumVowels(word: string): number {
  return [...word].reduce((sum, ch) => sum + (VOWEL_LETTERS.has(ch) ? letterValue(ch) : 0), 0)
}

export function sumConsonants(word: string): number {
  return [...word].reduce((sum, ch) => sum + (!VOWEL_LETTERS.has(ch) && isHebrewLetter(ch) ? letterValue(ch) : 0), 0)
}
