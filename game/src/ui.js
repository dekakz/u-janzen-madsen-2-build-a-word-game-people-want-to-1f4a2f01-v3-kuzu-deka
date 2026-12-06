// Renderer for Word Echo III: four screens (menu, how-to, play, end) drawn as
// HTML strings into #app. The boot wires the buttons after each draw.
import { CATEGORIES, BY_CATEGORY, lexiconSize, poolCount } from './words.js';
import { MODES, REGIONS, regionForLevel } from './tune.js';
import { echoLetter } from './core.js';
import { TROPHIES } from './achieve.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The eight-region journey strip; `level` is the current level. */
function journeyStrip(level) {
  const chips = REGIONS.map((name, i) => {
    const n = i + 1;
    const cls = n < level ? 'done' : n === level ? 'now' : '';
    return `<span class="region ${cls}">${n} · ${esc(name)}</span>`;
  }).join('');
  return `<div class="journey">${chips}</div>`;
}

/** The chain list (left column): every played word with its badges. */
function chainList(run) {
  const rows = run.words.map((w, i) => {
    const badges = w.badges.map((b) => `<span class="badge">${esc(b)}</span>`).join(' ');
    return `<div class="chain-row"><span class="chain-num">${i + 1}</span><span class="chain-word">${esc(w.word)}</span>${badges}<span class="chain-pts">+${w.points}</span></div>`;
  }).join('');
  const longest = run.words.reduce((m, w) => (w.word.length > m.length ? w.word : m), '');
  return `<div class="panel chain-panel"><div class="panel-title">THE CHAIN <span class="panel-count">${run.words.length} words</span></div>${rows || '<div class="chain-empty">No words yet — start the chain.</div>'}<div class="chain-foot">Longest word: ${esc(longest) || '—'}</div></div>`;
}

/** The right-hand stats column. */
function statsPanel(run, life) {
  const hearts = run.lives === Infinity ? '♥♥♥' : '♥'.repeat(Math.max(0, run.lives)) + '♡'.repeat(Math.max(0, 3 - run.lives));
  const toNext = 5 - (run.words.length % 5);
  return `<div class="panel stats-panel">
    <div class="stat"><div class="stat-label">LEVEL</div><div class="stat-big">${run.level}</div><div class="stat-sub">${toNext}/5 words to level ${run.level + 1} · ${esc(run.region)}</div></div>
    <div class="stat"><div class="stat-label">COMBO</div><div class="stat-big">×${(1 + 0.1 * Math.min(run.streak, 20)).toFixed(1)}</div><div class="stat-sub">${run.streak} in a row</div></div>
    <div class="stat"><div class="stat-label">STREAK</div><div class="stat-big">🔥 ${run.bestChain}</div><div class="stat-sub">best chain this run</div></div>
    <div class="stat"><div class="stat-label">LIVES</div><div class="stat-big hearts">${hearts}</div><div class="stat-sub">${run.mode === 'zen' ? 'Zen: no lives lost' : run.mode === 'tower' ? `Tower floor ${run.floor}/20` : '3 misses ends the run'}</div></div>
    <div class="stat"><div class="stat-label">WORDS</div><div class="stat-big">${run.words.length}</div><div class="stat-sub">this game</div></div>
    <div class="stat"><div class="stat-label">MIRRORS</div><div class="stat-big">${run.mirrorCount}</div><div class="stat-sub">palindromes played · ×5 each</div></div>
    <div class="stat"><div class="stat-label">BEST SCORE</div><div class="stat-big">${life.best}</div><div class="stat-sub">lifetime best</div></div>
  </div>`;
}

/** The centre column: echo letter, category, input, timer, controls. */
function centrePanel(run, state) {
  const letter = echoLetter(run);
  const pool = poolCount(run.category, letter);
  // Mirror Hunt takes any palindrome, so the echo letter does not constrain it:
  // show the mirror panel instead of an echo letter that would mislead.
  const echoBlock = run.mode === 'mirror'
    ? `<div class="echo-row"><div class="echo-tile mirror-tile">↔</div><div class="echo-text"><div class="echo-label">MIRROR HUNT — ANY PALINDROME COUNTS</div><div class="echo-cat">Mirror words</div><div class="echo-pool">43 palindromes in the mirror pool · ${lexiconSize().toLocaleString('en-US')} in the lexicon</div></div></div>`
    : `<div class="echo-row"><div class="echo-tile">${esc(letter)}</div><div class="echo-text"><div class="echo-label">ECHO LETTER — YOUR WORD STARTS WITH THIS</div><div class="echo-cat">${esc(run.category)}</div><div class="echo-pool">${pool} ${pool === 1 ? 'word' : 'words'} for ${letter} in ${esc(run.category)} · ${lexiconSize().toLocaleString('en-US')} in the lexicon</div></div></div>`;
  const placeholder = run.mode === 'mirror'
    ? 'Type a palindrome (LEVEL, RADAR, KAYAK…)…'
    : `Type a word from ${esc(run.category)} starting with ${letter}…`;
  const timer = run.timeLeft !== null
    ? `<div class="timer"><div class="timer-label">TIME FOR THIS WORD</div><div class="timer-bar"><div class="timer-fill" style="width:${Math.max(0, Math.min(100, (run.timeLeft / (run.mode === 'blitz' ? 90 : 60)) * 100))}%"></div></div><div class="timer-secs">${run.timeLeft}s</div></div>`
    : '';
  const msg = state.message ? `<div class="msg ${state.message.ok ? 'msg-ok' : 'msg-bad'}">${esc(state.message.text)}</div>` : '';
  return `<div class="panel centre-panel">
    ${echoBlock}
    <div class="input-row"><input id="word-input" type="text" placeholder="${placeholder}" autocomplete="off" autocapitalize="characters" spellcheck="false"><button id="play-btn" class="btn-primary">PLAY ↵</button></div>
    <div class="next-line">+${(3 * 10 * (1 + 0.1 * Math.min(run.streak, 20))).toFixed(0)} points minimum next letter: ${letter}. Mirror words (LEVEL, RADAR, KAYAK…) pay ×5.</div>
    ${timer}
    <div class="controls"><button id="hint-btn" class="btn-ghost">💡 Hint (−25) · ${run.hintsLeft} left</button><button id="reroll-btn" class="btn-ghost">🎲 Reroll (${run.rerollsLeft})</button><button id="giveup-btn" class="btn-danger">Give up</button></div>
    ${msg}
  </div>`;
}

/** The play screen: header, journey, three columns. */
function playScreen(run, life, state) {
  const mode = MODES.find((m) => m.id === run.mode);
  return `<header class="topbar"><div class="title-block"><h1>WORD ECHO III</h1><div class="subtitle">CHAIN · RHYME · MIRROR</div></div><div class="score-block"><div class="score-label">SCORE</div><div class="score-big">${run.score.toLocaleString('en-US')}</div><div class="score-sub">BEST ${life.best}</div></div></header>
  ${journeyStrip(run.level)}
  <main class="play-grid">${chainList(run)}${centrePanel(run, state)}${statsPanel(run, life)}</main>
  <footer class="foot">${esc(mode ? mode.name : run.mode)} · ${esc(run.category)} · Mirror words pay ×5 · Rhyme ×3 · Wild every 5th word ×2</footer>`;
}

/** The how-to screen: six rules and all 24 category chips with true counts. */
function howtoScreen() {
  const chips = CATEGORIES.map((c) => `<span class="cat-chip">${esc(c)} (${BY_CATEGORY.get(c).size})</span>`).join('');
  return `<header class="topbar"><div class="title-block"><h1>WORD ECHO III</h1><div class="subtitle">HOW TO PLAY</div></div><div class="score-block"><div class="score-label">LEXICON</div><div class="score-big">${lexiconSize().toLocaleString('en-US')}</div><div class="score-sub">words · 24 categories</div></div></header>
  <main class="howto">
    <div class="rules">
      <div class="rule"><span class="rule-num">1</span><div><b>Echo the letter.</b> Every word you play must start with the last letter of the word before it, and belong to the round's category.</div></div>
      <div class="rule"><span class="rule-num">2</span><div><b>Rhyme pays ×3.</b> End your word with the same two letters the last word ended with and it pays triple.</div></div>
      <div class="rule"><span class="rule-num">3</span><div><b>Wild every 5th word.</b> On the 5th, 10th, 15th… word, any category counts if the word is 7+ letters — and it pays ×2.</div></div>
      <div class="rule"><span class="rule-num">4</span><div><b>Mirror pays ×5.</b> A palindrome — LEVEL, RADAR, KAYAK, MADAM — reads the same backwards and pays five times. Mirror Hunt takes only palindromes.</div></div>
      <div class="rule"><span class="rule-num">5</span><div><b>Climb the journey.</b> Every 5 words is a level, and every level is a new region: Verdant Vale to Starfield.</div></div>
      <div class="rule"><span class="rule-num">6</span><div><b>Tower Run.</b> Climb 20 floors: a correct word climbs one, a miss drops you one. Win at floor 20, lose at floor 0.</div></div>
    </div>
    <div class="panel"><div class="panel-title">24 CATEGORIES — ${lexiconSize().toLocaleString('en-US')} WORDS</div><div class="cat-chips">${chips}</div></div>
    <div class="panel"><div class="panel-title">6 MODES</div><div class="mode-grid">${MODES.map((m) => `<div class="mode-card" style="cursor:default"><span class="mode-name">${esc(m.name)}</span><span class="mode-blurb">${esc(m.blurb)}</span></div>`).join('')}</div></div>
    <div class="controls center"><button id="back-btn" class="btn-primary">← BACK TO MENU</button></div>
  </main>`;
}

/** The menu screen: six modes, best score, trophies. */
function menuScreen(life, unlocked) {
  const modes = MODES.map((m) => `<button class="mode-card" data-mode="${m.id}"><span class="mode-name">${esc(m.name)}</span><span class="mode-blurb">${esc(m.blurb)}</span></button>`).join('');
  return `<header class="topbar"><div class="title-block"><h1>WORD ECHO III</h1><div class="subtitle">CHAIN · RHYME · MIRROR</div></div><div class="score-block"><div class="score-label">BEST SCORE</div><div class="score-big">${life.best}</div><div class="score-sub">${unlocked.size} / ${TROPHIES.length} trophies</div></div></header>
  ${journeyStrip(2)}
  <main class="menu"><div class="menu-tag">Every word echoes the last letter of the word before it. Rhyme it for ×3, mirror it for ×5, and climb the tower.</div><div class="mode-grid">${modes}</div><div class="controls center"><button id="howto-btn" class="btn-primary">HOW TO PLAY</button></div></main>
  <footer class="foot">6 modes · 24 categories · ${lexiconSize().toLocaleString('en-US')} words · 28 trophies · 8 regions</footer>`;
}

/** The end screen: final score and stats. */
function endScreen(run, life) {
  const title = run.won ? 'YOU WIN!' : run.mode === 'blitz' || run.mode === 'mirror' ? "TIME'S UP!" : 'OUT OF LIVES!';
  const total = run.words.length + run.misses;
  const acc = total ? Math.round((run.words.length / total) * 100) : 0;
  return `<header class="topbar"><div class="title-block"><h1>WORD ECHO III</h1><div class="subtitle">${esc(run.mode.toUpperCase())} · ${esc(run.category)}</div></div><div class="score-block"><div class="score-label">FINAL SCORE</div><div class="score-big">${run.score.toLocaleString('en-US')}</div><div class="score-sub">BEST ${life.best}</div></div></header>
  <main class="end"><h2 class="end-title">${title}</h2><div class="end-stats">
    <div class="end-stat"><span class="end-num">${run.words.length}</span><span class="end-label">words</span></div>
    <div class="end-stat"><span class="end-num">${acc}%</span><span class="end-label">accuracy</span></div>
    <div class="end-stat"><span class="end-num">${run.bestChain}</span><span class="end-label">best chain</span></div>
    <div class="end-stat"><span class="end-num">${run.mirrorCount}</span><span class="end-label">mirrors ×5</span></div>
    <div class="end-stat"><span class="end-num">${run.rhymeCount}</span><span class="end-label">rhymes ×3</span></div>
    <div class="end-stat"><span class="end-num">${run.level}</span><span class="end-label">level · ${esc(run.region)}</span></div>
  </div><div class="controls center"><button id="again-btn" class="btn-primary">PLAY AGAIN</button><button id="menu-btn" class="btn-ghost">MENU</button></div></main>`;
}

/** Draw the whole app for `state` ({ screen, run, life, unlocked, message }). */
export function draw(state) {
  const app = document.getElementById('app');
  if (!app) return;
  if (state.screen === 'howto') app.innerHTML = howtoScreen();
  else if (state.screen === 'play' && state.run) app.innerHTML = playScreen(state.run, state.life, state);
  else if (state.screen === 'end' && state.run) app.innerHTML = endScreen(state.run, state.life);
  else app.innerHTML = menuScreen(state.life, state.unlocked);
  const input = document.getElementById('word-input');
  if (input) input.focus();
}
