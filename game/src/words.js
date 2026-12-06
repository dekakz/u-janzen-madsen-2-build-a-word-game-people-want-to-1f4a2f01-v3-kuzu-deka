// Lexicon index for Word Echo III: combines the four word-hoards, looks a word
// up by category and first letter, and knows the mirror (palindrome) pool.
// Every word is uppercase, 3+ letters, single token.
import { HOARD_A } from './data-a.js';
import { HOARD_B } from './data-b.js';
import { HOARD_C } from './data-c.js';
import { HOARD_D } from './data-d.js';

/** The mirror pool: palindromes, playable in any run for a MIRROR x5 bonus,
 * and the whole word list of Mirror Hunt mode. */
export const MIRRORS = 'LEVEL|RADAR|KAYAK|MADAM|REFER|CIVIC|ROTOR|DEED|PEEP|POP|MOM|DAD|EYE|NOON|TENET|SOLOS|STATS|REDDER|REVIVER|RACECAR|ANNA|EVE|ADA|OTTO|HANNAH|ABBA|SEES|TOOT|BOOB|GIG|NUN|PAP|PEP|PUP|SOS|TOT|WOW|YAY|BIB|DID|GAG|SIS|TAT';

/** All categories in display order: the 19 carried from Word Echo II plus the
 * five new in v3 (School & Learning, Money & Business, Time & Calendar,
 * People & Family, Cinema & Stories). */
export const HOARDS = [HOARD_A, HOARD_B, HOARD_C, HOARD_D];

/** Category name -> Set of its words. */
export const BY_CATEGORY = new Map();
for (const hoard of HOARDS) {
  for (const [name, pipe] of Object.entries(hoard)) {
    BY_CATEGORY.set(name, new Set(pipe.split('|')));
  }
}

/** Category names in display order. */
export const CATEGORIES = [...BY_CATEGORY.keys()];

/** Every distinct word in the lexicon, across all categories. */
export const ALL_WORDS = new Set();
for (const words of BY_CATEGORY.values()) for (const w of words) ALL_WORDS.add(w);

/** Mirror words as a Set. */
export const MIRROR_SET = new Set(MIRRORS.split('|'));

/** First-letter index: category -> letter -> word list, for fast lookups and
 * for the "N words for X" pool line on the cover. */
export const BY_LETTER = new Map();
for (const [name, words] of BY_CATEGORY) {
  const per = new Map();
  for (const w of words) {
    const letter = w[0];
    if (!per.has(letter)) per.set(letter, []);
    per.get(letter).push(w);
  }
  BY_LETTER.set(name, per);
}

/** Is `word` a palindrome (reads the same backwards), 3+ letters? */
export function isMirror(word) {
  if (word.length < 3) return false;
  for (let i = 0, j = word.length - 1; i < j; i++, j--) {
    if (word[i] !== word[j]) return false;
  }
  return true;
}

/** Is `word` a known word in `category`, or a mirror word (playable anywhere)? */
export function knowsWord(word, category) {
  if (MIRROR_SET.has(word)) return true;
  const set = BY_CATEGORY.get(category);
  return set ? set.has(word) : false;
}

/** How many words in `category` start with `letter`? */
export function poolCount(category, letter) {
  const per = BY_LETTER.get(category);
  const list = per ? per.get(letter) : undefined;
  return list ? list.length : 0;
}

/** Total distinct playable words: the lexicon union the mirror pool. */
export function lexiconSize() {
  const all = new Set(ALL_WORDS);
  for (const w of MIRROR_SET) all.add(w);
  return all.size;
}

/** A deterministic pick: the first unused word in `category` starting with
 * `letter` (used by the daily mode's fixed start). */
export function firstWord(category, letter, used) {
  const per = BY_LETTER.get(category);
  const list = per ? per.get(letter) : undefined;
  if (!list) return null;
  for (const w of list) if (!used.has(w)) return w;
  return null;
}
