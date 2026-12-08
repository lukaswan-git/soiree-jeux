// Règles de L'Imposteur, côté serveur.
// Le serveur est le seul à connaître tous les mots : chaque joueur ne reçoit que le sien.
const PAIRS = require("../words");

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MIN_PLAYERS = 3;
const MIN_WHITE = 4;      // Mr White possible à partir de 4 joueurs
const CLUE_ROUNDS = 2;
const TURN_MS = 40000;    // temps pour donner un indice
const PTS = { civil: 1, imp: 2, white: 3 };

// Compare deux mots sans tenir compte des majuscules, accents et espaces.
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

function start(room) {
  const online = room.players.filter(p => p.on);
  if (online.length < MIN_PLAYERS) return false;
  let o = shuffle(online.map(p => p.pid));
  let civ, iw, theme;
  if (room.custom) { ({ civ, iw, theme } = room.custom); room.custom = null; }
  else {
    // Seulement les thèmes cochés par l'hôte (tous si aucun n'est coché).
    const cats = room.opt.cats, pool = PAIRS.filter(p => !Array.isArray(cats) || cats.includes(p[3]));
    const p = pick(pool.length ? pool : PAIRS), sw = Math.random() < 0.5; civ = sw ? p[1] : p[0]; iw = sw ? p[0] : p[1]; theme = p[2];
  }
  const imp = pick(o);
  let white = null;
  if (room.opt.white && o.length >= MIN_WHITE) white = pick(o.filter(id => id !== imp));
  // Mr White ne commence jamais : il a besoin d'entendre au moins un indice.
  if (white && o[0] === white) { o = [...o.slice(1), white]; }
  const w = {};
  o.forEach(id => { w[id] = id === imp ? iw : id === white ? null : civ; });
  room.g = { id: Date.now().toString(36), o, w, imp, white, civ, iw, theme: theme || "Mystère", cl: {}, v: {}, vw: {}, guess: null, guessOk: false };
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
  // Vote : un vote "imposteur" par joueur, et s'il y a un Mr White en jeu, un vote "Mr White" (sur un autre joueur).
  const needW = !!g.white && act.includes(g.white);
  const vt = id => { const t = g.v[id]; return act.includes(t) && t !== id ? t : null; };
  const vw = id => { if (!needW) return null; const t = g.vw[id]; return act.includes(t) && t !== id && t !== vt(id) ? t : null; };
  const done = id => !!vt(id) && (!needW || !!vw(id));
  if (act.some(id => !done(id))) return { phase: "vote", act, vt, vw, needW, done };
  const outOf = f => {
    const t = {}; act.forEach(id => { const x = f(id); if (x) t[x] = (t[x] || 0) + 1; });
    const vals = Object.values(t); if (!vals.length) return { t, out: null };
    const max = Math.max(...vals), top = Object.keys(t).filter(k => t[k] === max);
    return { t, out: top.length === 1 ? top[0] : null };
  };
  const I = outOf(vt), W = outOf(vw);
  const base = { act, vt, vw, needW, tally: I.t, tallyW: W.t, out: I.out, outW: W.out };
  // Mr White doit toujours proposer le mot des innocents (pendant la manche ou juste après le vote).
  if (needW && g.guess === null) return { phase: "guess", ...base };
  const whiteFound = needW && W.out === g.white;
  const whiteWins = needW && g.guessOk; // sans le bon mot, Mr White ne marque rien
  return { phase: "reveal", ...base, found: I.out === g.imp, whiteFound, whiteWins };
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

// Vote validé en une fois (imposteur + Mr White s'il y en a un) ; ensuite il ne change plus.
function voteAll(room, pid, imp, white) {
  const c = compute(room);
  if (c.phase !== "vote" || !c.act.includes(pid)) return "Tu ne peux pas voter maintenant.";
  if (c.done(pid)) return "Tu as déjà voté.";
  if (!c.act.includes(imp) || imp === pid) return "Choisis l'imposteur.";
  if (c.needW && (!c.act.includes(white) || white === pid)) return "Choisis aussi Mr White.";
  if (c.needW && white === imp) return "Choisis deux joueurs différents.";
  room.g.v[pid] = imp;
  if (c.needW) room.g.vw[pid] = white;
  return null;
}

function vote(room, pid, target, kind) {
  const c = compute(room);
  if (c.phase !== "vote" || !c.act.includes(pid)) return "Tu ne peux pas voter maintenant.";
  if (c.done(pid)) return "Tu as déjà voté.";
  if (!c.act.includes(target) || target === pid) return "Vote invalide.";
  if (kind === "white") {
    if (!c.needW) return "Il n'y a pas de Mr White dans cette manche.";
    if (room.g.v[pid] === target) return "Tu as déjà désigné ce joueur comme imposteur.";
    room.g.vw[pid] = target;
  } else {
    if (room.g.vw[pid] === target) delete room.g.vw[pid]; // on ne peut pas viser le même joueur deux fois
    room.g.v[pid] = target;
  }
  return null;
}

// Temps écoulé : le joueur passe son tour.
function skip(room, pid) {
  const c = compute(room);
  if (c.phase !== "clues" || c.cur !== pid) return false;
  (room.g.cl[pid] = room.g.cl[pid] || []).push("—");
  return true;
}

function guess(room, pid, word) {
  const c = compute(room);
  if (!["clues", "vote", "guess"].includes(c.phase) || room.g.white !== pid || room.g.guess !== null) return "Tu ne peux pas deviner maintenant.";
  const w = String(word || "").trim().slice(0, 24);
  if (!w) return "Écris le mot que tu penses être celui des innocents.";
  room.g.guess = w;
  room.g.guessOk = norm(w) === norm(room.g.civ);
  return null;
}

// Points : innocents +1 chacun si l'imposteur est démasqué, et +1 si Mr White est démasqué sans deviner le mot ;
// imposteur +2 s'il n'est pas démasqué ; Mr White +3 seulement s'il trouve le mot (sinon 0).
function settle(room) {
  const c = compute(room), g = room.g;
  if (c.phase !== "reveal" || room.scored === g.id) return;
  room.scored = g.id;
  const add = (id, n) => { room.sc[id] = (room.sc[id] || 0) + n; };
  const civils = c.act.filter(id => id !== g.imp && id !== g.white);
  if (c.found) civils.forEach(id => add(id, PTS.civil)); else add(g.imp, PTS.imp);
  if (c.whiteFound && !g.guessOk) civils.forEach(id => add(id, PTS.civil));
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
  if (c.phase === "clues") { v.cur = c.cur; v.round = c.round; v.left = room.turn && room.turn.pid === c.cur ? Math.max(0, room.turn.deadline - Date.now()) : TURN_MS; v.turnMs = TURN_MS; }
  if (c.phase === "vote") {
    v.act = c.act.map(pub);
    v.needW = c.needW;
    v.votes = c.act.filter(id => c.done(id)).length;
    v.myVote = c.vt(pid); v.myVoteW = c.vw(pid);
    v.doneIds = c.act.filter(id => c.done(id)); v.myDone = c.done(pid);
  }
  if (v.isWhite) v.myGuess = g.guess;
  if (c.phase === "guess") {
    v.act = c.act.map(pub);
    // On ne dévoile Mr White à tout le monde que s'il a été démasqué par le vote.
    const found = c.outW === g.white;
    v.white = found || v.isWhite ? g.white : null; v.whiteName = found ? pub(g.white).name : null; v.whiteFound = found;
  }
  if (c.phase === "reveal") {
    v.act = c.act.map(pub);
    v.reveal = {
      imp: g.imp, impName: pub(g.imp).name, civ: g.civ, iw: g.iw, theme: g.theme,
      white: g.white, whiteName: g.white ? pub(g.white).name : null, guess: g.guess, guessOk: g.guessOk,
      out: c.out, outW: c.outW, found: c.found, whiteFound: c.whiteFound, whiteWins: c.whiteWins, tally: c.tally, tallyW: c.tallyW
    };
  }
  return v;
}

module.exports = { start, compute, clue, vote, voteAll, skip, guess, settle, view, MIN_PLAYERS, MIN_WHITE, TURN_MS };
