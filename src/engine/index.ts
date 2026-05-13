// Single public API for the numerology engine.
// All UI code imports exclusively from this module.

export {
  LETTER_VALUES,
  VOWEL_LETTERS,
  letterValue,
  isHebrewLetter,
  sumWord,
  sumVowels,
  sumConsonants,
} from './gematria'

export {
  reduce,
  fmt,
  reducePlain,
  extractFinal,
  calcName,
  calcDate,
  calcPersonalYear,
  calcPeaks,
  buildProfile,
  type NameCalc,
  type DateCalc,
  type Peaks,
  type NumerologyProfile,
} from './calculations'

export {
  NUM_MEANING,
  calcEnergyMap,
  calcPatterns,
  calcChakraStrengths,
  type EnergyMap,
  type PatternScore,
} from './energy'

export {
  reduce22,
  fmtArcana,
  calcDestinyMatrix,
  ARCANA,
  type DestinyMatrixProfile,
  type ChakraTriad,
} from './destinyMatrix'
