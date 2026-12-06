// Engine for Word Echo III: the chain, the scoring, the six modes.
// A run is plain data; tryWord validates one guess and scores it.
// Fresh code for v3: new identifiers, new structure, same fair rules.
import { ALL_WORDS, BY_CATEGORY, MIRROR_SET, isMirror, knowsWord, poolCount } from './words.js';
import { TUNE, MODES, regionForLevel } from './tune.js';

/** Tiny seeded RNG (mulberry32) so daily runs are reproducible. */
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The echo letter a run is waiting for: the last letter of the last word,
 * or the run's start letter when nothing is played yet. */
export function echoLetter(run) {
  if (run.words.length === 0) return run.startLetter;
  return run.words[run.words.length - 1].word.slice(-1);
}

/** Is this the wild turn (every Nth word) for the run? */
function isWildTurn(run) {
  return (run.words.length + 1) % TUNE.wildEvery === 0;
}

/** Start a run. opts: category, startLetter, seed (for daily). */
export function startRun(mode, opts = {}) {
  const rand = rng(opts.seed ?? 1);
  const categories = [...BY_CATEGORY.keys()];
  const category = opts.category ?? categories[Math.floor(rand() * categories.length)];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const startLetter = opts.startLetter ?? letters[Math.floor(rand() * 26)];
  const run = {
    mode,
    category,
    startLetter,
    words: [],
    used: new Set(),
    score: 0,
    lives: mode === 'zen' ? Infinity : TUNE.lives,
    streak: 0,
    bestChain: 0,
    level: 1,
    region: regionForLevel(1),
    floor: 1,
    timeLeft: mode === 'blitz' ? TUNE.blitzSeconds : mode === 'mirror' ? TUNE.mirrorSeconds : null,
    over: false,
    won: false,
    misses: 0,
    mirrorCount: 0,
    rhymeCount: 0,
    wildCount: 0,
    hintsLeft: TUNE.hints,
    rerollsLeft: TUNE.rerolls,
    log: [],
  };
  return run;
}

/** The reason a word is refused, or null when it is playable. */
function refusal(run, word) {
  if (run.over) return 'over';
  if (word.length < 3) return 'too-short';
  if (run.used.has(word)) return 'duplicate';
  if (run.mode === 'mirror') {
    if (!isMirror(word)) return 'not-mirror';
    return null;
  }
  const letter = echoLetter(run);
  if (word[0] !== letter) return 'wrong-letter';
  if (knowsWord(word, run.category)) return null;
  if (isWildTurn(run) && word.length >= TUNE.wildMinLen && ALL_WORDS.has(word)) return null;
  return 'wrong-category';
}

/** Score one accepted word. Returns { points, badges }. */
function scoreWord(run, word) {
  const badges = [];
  let mult = 1;
  const combo = 1 + TUNE.comboStep * Math.min(run.streak, (TUNE.comboCap - 1) / TUNE.comboStep);
  mult *= combo;
  const prev = run.words.length ? run.words[run.words.length - 1].word : null;
  if (prev && word.slice(-2) === prev.slice(-2)) {
    mult *= TUNE.rhymeTimes;
    badges.push('RHYME x3');
    run.rhymeCount++;
  }
  if (isWildTurn(run) && word.length >= TUNE.wildMinLen) {
    mult *= TUNE.wildTimes;
    badges.push('WILD x2');
    run.wildCount++;
  }
  if (isMirror(word)) {
    mult *= TUNE.mirrorTimes;
    badges.push('MIRROR x5');
    run.mirrorCount++;
  }
  const points = Math.round(word.length * TUNE.pointsPerLetter * mult);
  return { points, badges, combo };
}

/** Play one word. Returns { ok, points, badges, reason, run }. */
export function tryWord(run, raw) {
  const word = String(raw ?? '').trim().toUpperCase();
  const reason = refusal(run, word);
  if (reason) {
    run.misses++;
    run.streak = 0;
    if (run.mode === 'tower') {
      run.floor -= 1;
      if (run.floor <= TUNE.towerLoseFloor) { run.over = true; run.won = false; }
    } else if (run.mode !== 'zen') {
      run.lives -= 1;
      if (run.lives <= 0) { run.over = true; run.won = false; }
    }
    run.log.push({ word, ok: false, reason });
    return { ok: false, reason, run };
  }
  const { points, badges, combo } = scoreWord(run, word);
  run.words.push({ word, points, badges });
  run.used.add(word);
  run.score += points;
  run.streak++;
  run.bestChain = Math.max(run.bestChain, run.streak);
  if (run.words.length % TUNE.wordsPerLevel === 0) {
    run.level++;
    run.region = regionForLevel(run.level);
  }
  if (run.mode === 'tower') {
    run.floor += 1;
    if (run.floor >= TUNE.towerWinFloor) { run.over = true; run.won = true; }
  }
  run.log.push({ word, ok: true, points, badges, combo });
  return { ok: true, points, badges, combo, run };
}

/** A hint: the first unused word in the run's category for the echo letter.
 * Costs points; returns null when no hints are left. */
export function hint(run) {
  if (run.hintsLeft <= 0) return null;
  run.hintsLeft--;
  run.score = Math.max(0, run.score - TUNE.hintCost);
  const letter = echoLetter(run);
  const words = BY_CATEGORY.get(run.category);
  if (!words) return null;
  for (const w of words) {
    if (w[0] === letter && !run.used.has(w)) return w;
  }
  return null;
}

/** A reroll: switch the run to a new category that has words for the echo
 * letter. Returns the new category, or null when no rerolls are left. */
export function reroll(run) {
  if (run.rerollsLeft <= 0) return null;
  run.rerollsLeft--;
  const letter = echoLetter(run);
  const options = [...BY_CATEGORY.keys()].filter((c) => c !== run.category && poolCount(c, letter) > 0);
  if (!options.length) return null;
  run.category = options[Math.floor(Math.random() * options.length)];
  return run.category;
}

/** End a run when its clock runs out (blitz / mirror). */
export function expire(run) {
  run.over = true;
  run.won = run.mode === 'tower' ? run.floor >= TUNE.towerWinFloor : false;
  return run;
}

/** Final stats for the end screen. */
export function runSummary(run) {
  const correct = run.words.length;
  const total = correct + run.misses;
  return {
    score: run.score,
    words: correct,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    bestChain: run.bestChain,
    level: run.level,
    region: run.region,
    floor: run.floor,
    mirrorCount: run.mirrorCount,
    rhymeCount: run.rhymeCount,
    wildCount: run.wildCount,
    won: run.won,
    mode: run.mode,
    category: run.category,
  };
}

/** The mode definition for an id, or null. */
export function modeDef(id) {
  return MODES.find((m) => m.id === id) ?? null;
}
