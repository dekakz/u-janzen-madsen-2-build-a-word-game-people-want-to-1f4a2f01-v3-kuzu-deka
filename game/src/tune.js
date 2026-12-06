// Tuning for Word Echo III: the six modes, the eight-region journey, and the
// scoring table. One place for every number the engine and the UI share.
export const TUNE = {
  /** Points per letter of a played word, before multipliers. */
  pointsPerLetter: 10,
  /** Combo multiplier: 1 + step per correct word in a row, capped. */
  comboStep: 0.1,
  comboCap: 3.0,
  /** Rhyme bonus: last two letters match the previous word's last two. */
  rhymeTimes: 3,
  /** Wild bonus: every Nth word, 7+ letters, any category. */
  wildEvery: 5,
  wildMinLen: 7,
  wildTimes: 2,
  /** Mirror bonus: a palindrome word, any category. */
  mirrorTimes: 5,
  /** A level (and a new journey region) every N correct words. */
  wordsPerLevel: 5,
  /** Lives in the modes that end on misses. */
  lives: 3,
  /** Blitz 90: seconds on the clock. */
  blitzSeconds: 90,
  /** Mirror Hunt: seconds on the clock. */
  mirrorSeconds: 60,
  /** Tower Run: seconds per word, win floor, lose floor. */
  towerSecondsPerWord: 25,
  towerWinFloor: 20,
  towerLoseFloor: 0,
  /** Hints and rerolls per run. */
  hints: 3,
  rerolls: 2,
  /** Hint costs points. */
  hintCost: 25,
};

/** The six modes, in menu order. */
export const MODES = [
  { id: 'classic', name: 'Classic Chain', blurb: 'Chain words, 3 lives, climb the journey.' },
  { id: 'blitz', name: 'Blitz 90', blurb: '90 seconds, as many words as you can.' },
  { id: 'daily', name: 'Daily Echo', blurb: 'One fixed chain a day, same for everyone.' },
  { id: 'zen', name: 'Zen Chain', blurb: 'No clock, no lives lost. Just the chain.' },
  { id: 'tower', name: 'Tower Run', blurb: 'Climb 20 floors. A miss drops you one.' },
  { id: 'mirror', name: 'Mirror Hunt', blurb: 'Only palindromes count. Every one pays x5.' },
];

/** The eight-region journey: one region per level, in order. */
export const REGIONS = [
  'Verdant Vale',
  'Ember Coast',
  'Crystal Peaks',
  'Silent Dunes',
  'Storm Isles',
  'Coral Deep',
  'Moonlit Vale',
  'Starfield',
];

/** Region for a level (1-based): regions repeat past the eighth. */
export function regionForLevel(level) {
  return REGIONS[(level - 1) % REGIONS.length];
}
