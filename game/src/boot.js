// Boot for Word Echo III: reads ?shot= for screenshots, otherwise starts at
// the menu; wires every button and the word input; keeps lifetime stats and
// trophies in localStorage; runs the blitz / mirror / tower clocks.
import { startRun, tryWord, hint, reroll, expire, echoLetter, runSummary } from './core.js';
import { draw } from './ui.js';
import { stageShot } from './stage.js';
import { evaluate, freshLife } from './achieve.js';
import { lexiconSize } from './words.js';

const LIFE_KEY = 'wordecho3-life-v1';
const UNLOCKED_KEY = 'wordecho3-trophies-v1';

function loadLife() {
  try {
    const raw = JSON.parse(localStorage.getItem(LIFE_KEY) ?? 'null');
    if (!raw) return freshLife();
    return {
      wordsPlayed: new Set(raw.wordsPlayed ?? []),
      modesPlayed: new Set(raw.modesPlayed ?? []),
      regionsSeen: new Set(raw.regionsSeen ?? []),
      best: raw.best ?? 0,
    };
  } catch { return freshLife(); }
}

function saveLife(life) {
  try {
    localStorage.setItem(LIFE_KEY, JSON.stringify({
      wordsPlayed: [...life.wordsPlayed],
      modesPlayed: [...life.modesPlayed],
      regionsSeen: [...life.regionsSeen],
      best: life.best,
    }));
  } catch { /* storage unavailable: play on without saving */ }
}

function loadUnlocked() {
  try { return new Set(JSON.parse(localStorage.getItem(UNLOCKED_KEY) ?? '[]')); }
  catch { return new Set(); }
}

function saveUnlocked(unlocked) {
  try { localStorage.setItem(UNLOCKED_KEY, JSON.stringify([...unlocked])); }
  catch { /* ignore */ }
}

const life = loadLife();
const unlocked = loadUnlocked();
const state = { screen: 'menu', run: null, life, unlocked, message: null };
let clock = null;

function stopClock() {
  if (clock) { clearInterval(clock); clock = null; }
}

function startClock() {
  stopClock();
  const run = state.run;
  if (!run || run.timeLeft === null) return;
  clock = setInterval(() => {
    if (!state.run || state.run.over) { stopClock(); return; }
    state.run.timeLeft -= 1;
    if (state.run.timeLeft <= 0) {
      stopClock();
      expire(state.run);
      finishRun();
      return;
    }
    draw(state);
    wire(state);
  }, 1000);
}

/** After a run ends: save best, trophies, and show the end screen. */
function finishRun() {
  const run = state.run;
  if (!run) return;
  stopClock();
  life.best = Math.max(life.best, run.score);
  life.modesPlayed.add(run.mode);
  life.regionsSeen.add(run.region);
  for (const w of run.words) life.wordsPlayed.add(w.word);
  const fresh = evaluate(run, life, unlocked);
  saveLife(life);
  saveUnlocked(unlocked);
  state.screen = 'end';
  state.message = fresh.length ? { ok: true, text: `Trophy unlocked: ${fresh.join(', ')}` } : null;
  draw(state);
  wire(state);
}

/** Submit the word in the input box. */
function submitWord() {
  const input = document.getElementById('word-input');
  if (!input || !state.run || state.run.over) return;
  const raw = input.value;
  input.value = '';
  const res = tryWord(state.run, raw);
  if (res.ok) {
    state.message = { ok: true, text: `${raw.toUpperCase()} +${res.points}${res.badges.length ? ' · ' + res.badges.join(' · ') : ''}` };
    life.wordsPlayed.add(raw.toUpperCase());
    life.regionsSeen.add(state.run.region);
    evaluate(state.run, life, unlocked);
    saveLife(life);
    saveUnlocked(unlocked);
    if (state.run.over) { finishRun(); return; }
  } else {
    const why = {
      'too-short': 'Too short — words need 3+ letters.',
      'duplicate': 'Already played that word.',
      'wrong-letter': `Must start with ${echoLetter(state.run)}.`,
      'wrong-category': `Not in ${state.run.category} — try a ${state.run.category} word, or a mirror word.`,
      'not-mirror': 'Mirror Hunt takes palindromes only (LEVEL, RADAR, KAYAK…).',
      'over': 'This run is over.',
    }[res.reason] ?? 'Not accepted.';
    state.message = { ok: false, text: why };
    if (state.run.over) { finishRun(); return; }
  }
  draw(state);
  wire(state);
}

/** Wire every button on the current screen. */
function wire() {
  document.querySelectorAll('.mode-card').forEach((el) => {
    el.addEventListener('click', () => {
      state.run = startRun(el.dataset.mode, { seed: Date.now() % 100000 });
      state.screen = 'play';
      state.message = null;
      life.modesPlayed.add(state.run.mode);
      draw(state);
      wire();
      startClock();
    });
  });
  const howto = document.getElementById('howto-btn');
  if (howto) howto.addEventListener('click', () => { state.screen = 'howto'; draw(state); wire(); });
  const back = document.getElementById('back-btn');
  if (back) back.addEventListener('click', () => { state.screen = 'menu'; draw(state); wire(); });
  const playBtn = document.getElementById('play-btn');
  if (playBtn) playBtn.addEventListener('click', submitWord);
  const input = document.getElementById('word-input');
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitWord(); });
  const hintBtn = document.getElementById('hint-btn');
  if (hintBtn) hintBtn.addEventListener('click', () => {
    const w = hint(state.run);
    state.message = w ? { ok: true, text: `Hint: try ${w} (−25 points).` } : { ok: false, text: 'No hints left, or nothing fits that letter.' };
    draw(state); wire();
  });
  const rerollBtn = document.getElementById('reroll-btn');
  if (rerollBtn) rerollBtn.addEventListener('click', () => {
    const c = reroll(state.run);
    state.message = c ? { ok: true, text: `New category: ${c}.` } : { ok: false, text: 'No rerolls left.' };
    draw(state); wire();
  });
  const giveup = document.getElementById('giveup-btn');
  if (giveup) giveup.addEventListener('click', () => { state.run.over = true; finishRun(); });
  const again = document.getElementById('again-btn');
  if (again) again.addEventListener('click', () => {
    state.run = startRun(state.run.mode, { seed: Date.now() % 100000 });
    state.screen = 'play';
    state.message = null;
    draw(state); wire(); startClock();
  });
  const menu = document.getElementById('menu-btn');
  if (menu) menu.addEventListener('click', () => { state.screen = 'menu'; state.run = null; draw(state); wire(); });
}

// Screenshot mode: ?shot=play|howto|mirror|end&seed=N stages a fixed scene
// and draws it at once, so a headless browser can capture it.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') ?? '1');
  const staged = stageShot(shot, seed);
  state.screen = staged.screen;
  state.run = staged.run;
  if (staged.run) life.best = Math.max(life.best, staged.run.score);
  draw(state);
} else {
  draw(state);
  wire();
}

// The lexicon size is part of the game itself: expose it for the dossier.
window.__wordecho3 = { lexiconSize: lexiconSize(), modes: 6, categories: 24 };
