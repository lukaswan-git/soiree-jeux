// Règles de L'Imposteur, côté serveur.
// Le serveur est le seul à connaître tous les mots : chaque joueur ne reçoit que le sien.
const PAIRS = require("../words");

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MIN_PLAYERS = 3;
const CLUE_ROUNDS = 2;

function start(room) {
  const online = room.players.filter(p => p.on);
  if (online.length < MIN_PLAYERS) return false;
  const o = shuffle(online.map(p => p.pid));
  const pair = pick(PAIRS), swap = Math.random() < 0.5;
  const civ = swap ? pair[1] : pair[0], iw = swap ? pair[0] : pair[1];
  const imp = pick(o), w = {};
  o.forEach(id => { w[id] = id === imp ? iw : civ; });
  room.g = { id: Date.now().toString(36), o, w, imp, civ, iw, cl: {}, v: {} };
  return true;
}

// Calcule où en est la manche à partir de l'état : jamais de "phase" stockée qui pourrait se désynchroniser.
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
  return { phase: "reveal", act, vt, tally, out, found: out === g.imp };
}

const norm = s => String(s).trim().toLowerCase();

function clue(room, pid, word) {
  const c = compute(room);
  if (c.phase !== "clues" || c.cur !== pid) return "Ce n'est pas ton tour.";
  const w = String(word || "").trim().replace(/\s+/g, " ").slice(0, 24);
  if (!w) return "Écris un indice.";
  if (norm(w) === norm(room.g.w[pid])) return "Tu ne peux pas donner ton propre mot !";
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

// Points : chaque innocent +1 si l'imposteur est démasqué, sinon l'imposteur +2.
function settle(room) {
  const c = compute(room);
  if (c.phase === "reveal" && room.scored !== room.g.id) {
    room.scored = room.g.id;
    if (c.found) c.act.filter(id => id !== room.g.imp).forEach(id => { room.sc[id] = (room.sc[id] || 0) + 1; });
    else room.sc[room.g.imp] = (room.sc[room.g.imp] || 0) + 2;
  }
}

// Ce que voit un joueur précis.
function view(room, pid) {
  const c = compute(room), g = room.g;
  const P = id => room.players.find(p => p.pid === id);
  const pub = id => { const p = P(id); return p ? { pid: id, name: p.name, col: p.col } : { pid: id, name: "?", col: 0 }; };
  const v = { phase: c.phase };
  if (!g) return v;
  v.inGame = g.o.includes(pid);
  v.word = v.inGame ? g.w[pid] : null;
  v.table = (c.act || []).map(id => ({ ...pub(id), c: (g.cl[id] || []).slice() }));
  if (c.phase === "clues") { v.cur = c.cur; v.round = c.round; }
  if (c.phase === "vote") {
    v.act = c.act.map(pub);
    v.votes = c.act.filter(id => c.vt(id)).length;
    v.myVote = c.vt(pid);
  }
  if (c.phase === "reveal") {
    v.act = c.act.map(pub);
    v.reveal = { imp: g.imp, impName: pub(g.imp).name, civ: g.civ, iw: g.iw, out: c.out, found: c.found, tally: c.tally };
  }
  return v;
}

module.exports = { start, compute, clue, vote, settle, view, MIN_PLAYERS };
