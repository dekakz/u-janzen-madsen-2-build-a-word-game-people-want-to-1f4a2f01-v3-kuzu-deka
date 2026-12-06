// Achievements for Word Echo III: 28 trophies, each with a test that reads a
// finished (or live) run plus lifetime stats. Pure functions, no DOM.
export const TROPHIES = [
  { id: 'first-word', name: 'First Echo', desc: 'Play your first word.' },
  { id: 'chain-5', name: 'Chain of Five', desc: '5 words in a row without a miss.' },
  { id: 'chain-10', name: 'Chain of Ten', desc: '10 words in a row without a miss.' },
  { id: 'chain-20', name: 'Chain of Twenty', desc: '20 words in a row without a miss.' },
  { id: 'rhyme-1', name: 'Rhyme Time', desc: 'Land your first rhyme x3.' },
  { id: 'rhyme-5', name: 'Rhyme Master', desc: '5 rhymes in one run.' },
  { id: 'wild-1', name: 'Wild Card', desc: 'Land your first wild x2.' },
  { id: 'wild-3', name: 'Wild Streak', desc: '3 wilds in one run.' },
  { id: 'mirror-1', name: 'Mirror Image', desc: 'Play your first palindrome for x5.' },
  { id: 'mirror-3', name: 'Hall of Mirrors', desc: '3 mirrors in one run.' },
  { id: 'mirror-hunt-5', name: 'Mirror Hunter', desc: '5 palindromes in Mirror Hunt.' },
  { id: 'tower-10', name: 'Halfway Up', desc: 'Reach floor 10 in Tower Run.' },
  { id: 'tower-20', name: 'Top of the Tower', desc: 'Win Tower Run at floor 20.' },
  { id: 'blitz-500', name: 'Blitz 500', desc: 'Score 500+ in Blitz 90.' },
  { id: 'blitz-1000', name: 'Blitz 1000', desc: 'Score 1000+ in Blitz 90.' },
  { id: 'century', name: 'Century', desc: 'Score 100+ points on a single word.' },
  { id: 'scholar', name: 'Scholar', desc: 'Play a word of 12+ letters.' },
  { id: 'comeback', name: 'Comeback', desc: 'Finish a run after losing 2 lives.' },
  { id: 'perfect', name: 'Flawless', desc: 'Finish a run at 100% accuracy (10+ words).' },
  { id: 'level-5', name: 'Level Five', desc: 'Reach level 5.' },
  { id: 'level-8', name: 'Starfield', desc: 'Reach level 8 and the Starfield region.' },
  { id: 'journey', name: 'World Traveller', desc: 'Visit all 8 journey regions.' },
  { id: 'daily', name: 'Daily Devotee', desc: 'Finish a Daily Echo.' },
  { id: 'zen-20', name: 'Zen Master', desc: '20 words in Zen Chain.' },
  { id: 'all-modes', name: 'Six Ways to Play', desc: 'Play all six modes.' },
  { id: 'lexicon-100', name: 'Word Hoard', desc: 'Play 100 distinct words (lifetime).' },
  { id: 'lexicon-500', name: 'Word Vault', desc: 'Play 500 distinct words (lifetime).' },
  { id: 'echo-master', name: 'Echo Master', desc: 'Score 2000+ in a single run.' },
];

/** Lifetime stats, kept in localStorage by the UI. */
export function freshLife() {
  return { wordsPlayed: new Set(), modesPlayed: new Set(), regionsSeen: new Set(), best: 0 };
}

/** Evaluate a run (live or finished) against every trophy.
 * Returns the ids newly unlocked (not already in `unlocked`). */
export function evaluate(run, life, unlocked) {
  const hit = [];
  const test = (id, ok) => { if (ok && !unlocked.has(id)) { hit.push(id); unlocked.add(id); } };
  const words = run.words;
  const maxWord = words.reduce((m, w) => Math.max(m, w.word.length), 0);
  const maxPoints = words.reduce((m, w) => Math.max(m, w.points), 0);
  const total = words.length + run.misses;
  const acc = total ? words.length / total : 0;
  test('first-word', words.length >= 1);
  test('chain-5', run.bestChain >= 5);
  test('chain-10', run.bestChain >= 10);
  test('chain-20', run.bestChain >= 20);
  test('rhyme-1', run.rhymeCount >= 1);
  test('rhyme-5', run.rhymeCount >= 5);
  test('wild-1', run.wildCount >= 1);
  test('wild-3', run.wildCount >= 3);
  test('mirror-1', run.mirrorCount >= 1);
  test('mirror-3', run.mirrorCount >= 3);
  test('mirror-hunt-5', run.mode === 'mirror' && run.mirrorCount >= 5);
  test('tower-10', run.mode === 'tower' && run.floor >= 10);
  test('tower-20', run.mode === 'tower' && run.won);
  test('blitz-500', run.mode === 'blitz' && run.score >= 500);
  test('blitz-1000', run.mode === 'blitz' && run.score >= 1000);
  test('century', maxPoints >= 100);
  test('scholar', maxWord >= 12);
  test('comeback', run.over && run.misses >= 2 && words.length >= 5);
  test('perfect', run.over && acc === 1 && words.length >= 10);
  test('level-5', run.level >= 5);
  test('level-8', run.level >= 8);
  test('journey', life.regionsSeen.size >= 8);
  test('daily', run.mode === 'daily' && run.over);
  test('zen-20', run.mode === 'zen' && words.length >= 20);
  test('all-modes', life.modesPlayed.size >= 6);
  test('lexicon-100', life.wordsPlayed.size >= 100);
  test('lexicon-500', life.wordsPlayed.size >= 500);
  test('echo-master', run.score >= 2000);
  return hit;
}
