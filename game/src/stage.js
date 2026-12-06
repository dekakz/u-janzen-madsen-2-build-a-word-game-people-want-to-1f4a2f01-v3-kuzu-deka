// Staging: the four screenshot scenes, each played forward through the real
// engine from a fresh run, so every frame is what a real game looks like.
// The cover chain shows all three twists on one word: REVIVER is a rhyme
// (TIGER ends ER, REVIVER ends ER), a wild 5th word at 7 letters, and a
// palindrome mirror — RHYME x3 + WILD x2 + MIRROR x5 at once.
import { startRun, tryWord } from './core.js';

/** The fixed word lists each scene plays. */
const CHAINS = {
  play: {
    mode: 'classic',
    category: 'Animals',
    start: 'S',
    words: ['SNAKE', 'EAGLE', 'ELEPHANT', 'TIGER', 'REVIVER', 'RACCOON', 'NEWT', 'TOUCAN'],
  },
  mirror: {
    mode: 'mirror',
    category: 'Animals',
    start: 'L',
    words: ['LEVEL', 'RADAR', 'KAYAK', 'MADAM', 'ROTOR', 'CIVIC', 'NOON', 'TENET'],
  },
  end: {
    mode: 'classic',
    category: 'Geography',
    start: 'A',
    words: ['AFRICA', 'ASIA', 'AMERICA', 'ANTARCTICA', 'ARCTIC', 'CONTINENT', 'TROPIC', 'CHANNEL', 'LATITUDE', 'EUROPE'],
    misses: ['ZZZ', 'QQQ', 'XXX'],
  },
};

/** Play a fixed chain through the engine; throws if any staged word is refused. */
function playChain(spec, seed) {
  const run = startRun(spec.mode, { category: spec.category, startLetter: spec.start, seed });
  for (const word of spec.words) {
    const res = tryWord(run, word);
    if (!res.ok) throw new Error('staged word refused: ' + word + ' (' + res.reason + ')');
  }
  for (const miss of spec.misses ?? []) tryWord(run, miss);
  return run;
}

/**
 * Stage a scene by name: play (cover), howto, mirror, end.
 * Returns { screen, run } for the boot to draw.
 */
export function stageShot(name, seed) {
  if (name === 'howto') return { screen: 'howto', run: null };
  if (name === 'mirror') return { screen: 'play', run: playChain(CHAINS.mirror, seed) };
  if (name === 'end') return { screen: 'end', run: playChain(CHAINS.end, seed) };
  return { screen: 'play', run: playChain(CHAINS.play, seed) };
}
