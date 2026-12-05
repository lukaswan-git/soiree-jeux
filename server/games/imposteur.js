// Règles de L'Imposteur, côté serveur.
// Le serveur est le seul à connaître tous les mots : chaque joueur ne reçoit que le sien.
const PAIRS = require("../words");

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MIN_PLAYERS = 3;
const MIN_WHITE = 4;      // Mr White possible à partir de 4 joueurs
const CLUE_ROUNDS = 2;
const PTS = { civil: 1, imp: 2, white: 3 };

// Compare deux mots sans tenir compte des majuscules, accents et espaces.
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

function start(room) {
  const online = room.players.filter(p => p.on);
  if (online.length < MIN_PLAYERS) return false;
  let o = shuffle(online.map(p => p.pid));
  let civ, iw, theme;
  if (room.custom) { ({ civ, iw, theme } = room.custom); room.custom = null; }
  else { const p = pick(PAIRS), sw = Math.random() < 0.5; civ = sw ? p[1] : p[0]; iw = sw ? p[0] : p[1]; theme = p[2]; }
  const imp = pick(o);
  let white = null;
  if (room.opt.white && o.length >= MIN_WHITE) white = pick(o.filter(id => id !== imp));
  // Mr White ne commence jamais : il a besoin d'entendre au moins un indice.
  if (white && o[0] === white) { o = [...o.slice(1), white]; }
  const w = {};
  o.forEach(id => { w[id] = id === imp ? iw : id === white ? null : civ; });
  room.g = { id: Date.now().toString(36), o, w, imp, white, civ, iw, theme: theme || "Mystère", cl: {}, v: {}, guess: null, guessOk: false };
  return true;
}

// Calcule où en est la manche à partir de l'état (aucune "phase" stockée qui pourrait se désynchroniser).
function compute(room) {
  const g = room.g;
  if (!g) return { phase: "lobby" };
  const isOn = id => { const p = room.players.find(x => x.pid === id); return !!(p && p.on); };
  const act = g.o.filter(isOn);
  if (!isOn(g.imp)) return { phase: "gone", act };
  if (act.length < MIN_PLAYERS) return { phase: "few", act };
  let cur = null, min = 99;
  for (const id of act) { const n = (g.cl[id] || []).length; if (n < min) { min = n; cur = id; } }
  if (min < CLUE_ROUNDS) return { phase: "clues", act, cur, round: min + 1 };
  const vt = id => { const t = g.v[id]; return act.includes(t) && t !== id ? t : null; };
  if (act.some(id => !vt(id))) return { phase: "vote", act, vt };
  const tally = {};
  act.forEach(id => { const t = vt(id); tally[t] = (tally[t] || 0) + 1; });
  const max = Math.max(...Object.values(tally));
  const top = Object.keys(tally).filter(k => tally[k] === max);
  const out = top.length === 1 ? top[0] : null;
  // Mr White éliminé : il a droit à une tentative pour deviner le mot des innocents.
  if (g.white && out === g.white && g.guess === null && isOn(g.white)) return { phase: "guess", act, vt, tally, out };
  const whiteWins = !!g.white && act.includes(g.white) && (out !== g.white || g.guessOk);
  return { phase: "reveal", act, vt, tally, out, found: out === g.imp, whiteWins };
}

function clue(room, pid, word) {
  const c = compute(room);
  if (c.phase !== "clues" || c.cur !== pid) return "Ce n'est pas ton tour.";
  const w = String(word || "").trim().replace(/\s+/g, " ").slice(0, 24);
  if (!w) return "Écris un indice.";
  if (room.g.w[pid] && norm(w) === norm(room.g.w[pid])) return "Tu ne peux pas donner ton propre mot !";
  (room.g.cl[pid] = room.g.cl[pid] || []).push(w);
  return null;
}

function vote(room, pid, target) {
  const c = compute(room);
  if (c.phase !== "vote" || !c.act.includes(pid)) return "Tu ne peux pas voter maintenant.";
  if (!c.act.includes(target) || target === pid) return "Vote invalide.";
  room.g.v[pid] = target;
  return null;
}

function guess(room, pid, word) {
  const c = compute(room);
  if (c.phase !== "guess" || room.g.white !== pid) return "Tu ne peux pas deviner maintenant.";
  const w = String(word || "").trim().slice(0, 24);
  if (!w) return "Écris le mot que tu penses être celui des innocents.";
  room.g.guess = w;
  room.g.guessOk = norm(w) === norm(room.g.civ);
  return null;
}

// Points : innocents +1 chacun si l'imposteur est éliminé ; imposteur +2 s'il n'est pas éliminé ;
// Mr White +3 s'il n'est pas éliminé ou s'il devine le mot des innocents.
function settle(room) {
  const c = compute(room), g = room.g;
  if (c.phase !== "reveal" || room.scored === g.id) return;
  room.scored = g.id;
  const add = (id, n) => { room.sc[id] = (room.sc[id] || 0) + n; };
  if (c.found) c.act.filter(id => id !== g.imp && id !== g.white).forEach(id => add(id, PTS.civil));
  else add(g.imp, PTS.imp);
  if (c.whiteWins) add(g.white, PTS.white);
}

// Ce que voit un joueur précis.
function view(room, pid) {
  const c = compute(room), g = room.g;
  const P = id => room.players.find(p => p.pid === id);
  const pub = id => { const p = P(id); return p ? { pid: id, name: p.name, av: p.av } : { pid: id, name: "?", av: "h0" }; };
  const v = { phase: c.phase };
  if (!g) return v;
  v.inGame = g.o.includes(pid);
  v.isWhite = g.white === pid;
  v.word = v.inGame && !v.isWhite ? g.w[pid] : null;
  if (v.isWhite) v.theme = g.theme;
  v.hasWhite = !!g.white;
  v.table = (c.act || []).map(id => ({ ...pub(id), c: (g.cl[id] || []).slice() }));
  if (c.phase === "clues") { v.cur = c.cur; v.round = c.round; }
  if (c.phase === "vote") {
    v.act = c.act.map(pub);
    v.votes = c.act.filter(id => c.vt(id)).length;
    v.myVote = c.vt(pid);
  }
  if (c.phase === "guess") { v.act = c.act.map(pub); v.white = g.white; v.whiteName = pub(g.white).name; v.tally = c.tally; }
  if (c.phase === "reveal") {
    v.act = c.act.map(pub);
    v.reveal = {
      imp: g.imp, impName: pub(g.imp).name, civ: g.civ, iw: g.iw, theme: g.theme,
      white: g.white, whiteName: g.white ? pub(g.white).name : null, guess: g.guess, guessOk: g.guessOk,
      out: c.out, found: c.found, whiteWins: c.whiteWins, tally: c.tally
    };
  }
  return v;
}

module.exports = { start, compute, clue, vote, guess, settle, view, MIN_PLAYERS, MIN_WHITE };
