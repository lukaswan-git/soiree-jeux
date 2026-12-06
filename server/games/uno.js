// Règles de Wajin Uno, côté serveur. Le serveur est le seul à connaître toutes les mains.
//
// Identifiants des cartes : couleur-valeur-numéro, par exemple "r-5-1" ou "w-d4-2".
//   Couleurs : r (rouge), y (jaune), g (vert), b (bleu), w (joker, sans couleur)
//   Valeurs : 0 à 9, "skip" (passe), "rev" (inversion), "d2" (+2), "wild" (joker), "d4" (+4)
// Paquet de 108 cartes : par couleur un 0, deux de chaque chiffre 1 à 9 et deux de chaque action ; 4 jokers et 4 +4.
//
// Règles maison, chacune activable par l'hôte :
//   stack     : cumul des +2 et +4 (+2 sur +2, +4 sur +2 ou +4)
//   challenge : contester un +4 (bluff : le poseur pioche 4 ; sinon le contestataire pioche 6)
//   sevenZero : 7 = échange ta main avec un joueur, 0 = toutes les mains tournent
//   drawUntil : on pioche jusqu'à pouvoir jouer

const ROUNDS = 7;
const MIN_PLAYERS = 2, MAX_PLAYERS = 10;
const TURN_MS = 25000, END_MS = 25000;
const COLORS = ["r", "y", "g", "b"];
const OPTS = ["stack", "challenge", "sevenZero", "drawUntil"];
const HAND = 7;

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function buildDeck() {
  const d = [];
  for (const c of COLORS) {
    d.push(`${c}-0-1`);
    for (let n = 1; n <= 9; n++) d.push(`${c}-${n}-1`, `${c}-${n}-2`);
    for (const v of ["skip", "rev", "d2"]) d.push(`${c}-${v}-1`, `${c}-${v}-2`);
  }
  for (let i = 1; i <= 4; i++) d.push(`w-wild-${i}`, `w-d4-${i}`);
  return d;
}
const info = id => { const [c, v] = String(id).split("-"); return { c, v }; };
const points = id => { const { v } = info(id); return /^\d$/.test(v) ? +v : v === "wild" || v === "d4" ? 50 : 20; };

function newGame(room) {
  const players = room.players.filter(p => p.on).map(p => p.pid);
  if (players.length < MIN_PLAYERS) return false;
  const order = shuffle(players);
  const scores = {}, hist = {};
  order.forEach(p => { scores[p] = 0; hist[p] = []; });
  room.uno = { id: Date.now().toString(36), order, scores, hist, round: 0, opts: Object.assign({}, room.unoOpt), first: Math.floor(Math.random() * order.length) };
  startRound(room.uno);
  return true;
}

function startRound(U) {
  U.round++;
  U.deck = shuffle(buildDeck());
  U.hands = {};
  for (const p of U.order) U.hands[p] = U.deck.splice(0, HAND);
  // Première carte retournée : on retourne jusqu'à tomber sur un chiffre.
  let i = U.deck.findIndex(c => /^\d$/.test(info(c).v));
  const top = U.deck.splice(i, 1)[0];
  U.discard = [top];
  U.color = info(top).c;
  U.dir = 1;
  U.turn = (U.first + U.round - 1) % U.order.length; // chacun commence une manche à tour de rôle
  U.stack = 0; U.stackType = null; U.d4 = null;
  U.drawn = null; U.called = {}; U.vuln = null;
  U.phase = "play"; U.winner = null; U.roundRes = null;
  U.log = [];
  U.deadline = Date.now() + TURN_MS;
}

const cur = U => U.order[U.turn];
const idx = (U, k) => ((U.turn + k * U.dir) % U.order.length + U.order.length) % U.order.length;
function say(U, t) { U.log.push(t); if (U.log.length > 4) U.log.shift(); }

// Pioche une carte (on remélange la défausse si la pioche est vide).
function drawOne(U) {
  if (!U.deck.length) {
    const top = U.discard.pop();
    U.deck = shuffle(U.discard); U.discard = [top];
  }
  return U.deck.length ? U.deck.shift() : null;
}
function give(U, pid, n) {
  let k = 0;
  for (let i = 0; i < n; i++) { const c = drawOne(U); if (!c) break; U.hands[pid].push(c); k++; }
  if (U.hands[pid].length > 1) delete U.called[pid];
  return k;
}

// Une carte peut-elle être posée maintenant ?
function canPlay(U, pid, id) {
  if (!U.hands[pid].includes(id)) return false;
  if (U.drawn && U.drawn !== id) return false;
  const { c, v } = info(id), top = info(U.discard[U.discard.length - 1]);
  if (U.stack > 0) {
    if (!U.opts.stack) return false;
    return v === "d4" || (v === "d2" && U.stackType === "d2");
  }
  if (c === "w") return true;
  return c === U.color || v === top.v;
}
const playable = (U, pid) => U.phase === "play" && cur(U) === pid ? U.hands[pid].filter(c => canPlay(U, pid, c)) : [];

function next(U, steps = 1) {
  U.turn = idx(U, steps);
  U.drawn = null;
  U.deadline = Date.now() + TURN_MS;
}

function endRound(U, pid) {
  let pts = 0;
  const res = {};
  for (const p of U.order) { const s = U.hands[p].reduce((t, c) => t + points(c), 0); res[p] = { left: U.hands[p].length, cardPts: s, pts: 0 }; if (p !== pid) pts += s; }
  res[pid].pts = pts;
  U.scores[pid] += pts;
  for (const p of U.order) U.hist[p].push({ round: U.round, pts: res[p].pts, left: res[p].left });
  U.winner = pid; U.roundRes = res;
  U.phase = U.round >= ROUNDS ? "end" : "roundEnd";
  U.deadline = U.phase === "end" ? 0 : Date.now() + END_MS;
}

function play(room, pid, id, extra) {
  const U = room.uno;
  if (!U || U.phase !== "play") return "Ce n'est pas le moment.";
  if (cur(U) !== pid) return "Ce n'est pas ton tour.";
  if (!canPlay(U, pid, id)) return U.stack > 0 ? (U.opts.stack ? `Pose un ${U.stackType === "d2" ? "+2 ou un +4" : "+4"}, ou pioche les ${U.stack} cartes.` : "Tu dois piocher.") : U.drawn ? "Tu ne peux jouer que la carte piochée." : "Cette carte ne se pose pas ici.";
  const { c, v } = info(id);
  let color = c;
  if (c === "w") { color = extra && COLORS.includes(extra.color) ? extra.color : null; if (!color) return "Choisis une couleur."; }
  let target = null;
  if (U.opts.sevenZero && v === "7" && U.order.length > 1) {
    target = extra && extra.target;
    if (!U.order.includes(target) || target === pid) return "Choisis avec qui échanger ta main.";
  }
  if (U.vuln && U.vuln !== pid) U.vuln = null;
  const prevColor = U.color;
  U.hands[pid] = U.hands[pid].filter(x => x !== id);
  U.discard.push(id);
  U.color = color;
  U.drawn = null;
  const name = nameOf(room, pid);
  // Annonce « Uno » : sans elle, un joueur à une carte peut se faire prendre par les autres.
  if (U.hands[pid].length === 1) { if (!U.called[pid]) U.vuln = pid; }
  else if (U.hands[pid].length > 1) delete U.called[pid];

  if (v === "7" && target) {
    [U.hands[pid], U.hands[target]] = [U.hands[target], U.hands[pid]];
    say(U, `${name} échange sa main avec ${nameOf(room, target)}.`);
    fixUno(U, pid); fixUno(U, target);
  } else if (U.opts.sevenZero && v === "0") {
    const hs = U.order.map(p => U.hands[p]), n = U.order.length;
    U.order.forEach((p, i) => { U.hands[p] = hs[((i - U.dir) % n + n) % n]; });
    say(U, "Toutes les mains tournent !");
    U.order.forEach(p => fixUno(U, p));
  }

  // Main vide : fin de manche (un +2 ou +4 posé en dernier fait quand même piocher le suivant).
  if (!U.hands[pid].length) {
    const nx = U.order[idx(U, 1)];
    if (v === "d2") give(U, nx, U.stack + 2);
    else if (v === "d4") give(U, nx, U.stack + 4);
    U.stack = 0; U.vuln = null;
    say(U, `${name} pose sa dernière carte !`);
    endRound(U, pid);
    return null;
  }

  if (v === "skip") { say(U, `${name} fait passer son tour à ${nameOf(room, U.order[idx(U, 1)])}.`); next(U, 2); }
  else if (v === "rev") {
    U.dir *= -1;
    if (U.order.length === 2) { say(U, `${name} inverse le sens : il rejoue.`); next(U, 2); }
    else { say(U, `${name} inverse le sens.`); next(U, 1); }
  }
  else if (v === "d2" || v === "d4") {
    const n = v === "d2" ? 2 : 4;
    const victim = U.order[idx(U, 1)];
    const contestable = v === "d4" && U.opts.challenge;
    if (U.opts.stack || contestable) {
      U.stack += n; U.stackType = v;
      U.d4 = contestable ? { pid, bluff: U.hands[pid].some(x => info(x).c === prevColor) } : null;
      say(U, `${name} pose un +${n}${U.stack > n ? ` (total +${U.stack})` : ""}.`);
      next(U, 1);
    } else {
      const k = give(U, victim, n);
      say(U, `${nameOf(room, victim)} pioche ${k} carte${k > 1 ? "s" : ""} et passe son tour.`);
      next(U, 2);
    }
  }
  else { next(U, 1); }
  return null;
}
function fixUno(U, p) {
  if (U.hands[p].length !== 1) { delete U.called[p]; if (U.vuln === p) U.vuln = null; }
  else if (!U.called[p] && !U.vuln) U.vuln = p;
}

// Piocher : une carte (ou jusqu'à pouvoir jouer, selon la règle maison), ou prendre les cartes accumulées.
function draw(room, pid) {
  const U = room.uno;
  if (!U || U.phase !== "play") return "Ce n'est pas le moment.";
  if (cur(U) !== pid) return "Ce n'est pas ton tour.";
  if (U.vuln && U.vuln !== pid) U.vuln = null;
  const name = nameOf(room, pid);
  if (U.stack > 0) {
    const k = give(U, pid, U.stack);
    say(U, `${name} pioche ${k} carte${k > 1 ? "s" : ""} et passe son tour.`);
    U.stack = 0; U.stackType = null; U.d4 = null;
    next(U, 1);
    return null;
  }
  if (U.drawn) return "Tu as déjà pioché : joue la carte piochée ou passe.";
  let k = 0, last = null;
  do { const c = drawOne(U); if (!c) break; U.hands[pid].push(c); k++; last = c; } while (U.opts.drawUntil && !canPlay(U, pid, last));
  delete U.called[pid];
  if (U.vuln === pid) U.vuln = null;
  say(U, `${name} pioche ${k > 1 ? k + " cartes" : "une carte"}.`);
  if (last && canPlay(U, pid, last)) { U.drawn = last; U.deadline = Date.now() + TURN_MS; }
  else next(U, 1);
  return null;
}

function pass(room, pid) {
  const U = room.uno;
  if (!U || U.phase !== "play" || cur(U) !== pid) return "Ce n'est pas ton tour.";
  if (!U.drawn) return "Pioche d'abord.";
  next(U, 1);
  return null;
}

// Contester le +4 qu'on vient de recevoir.
function challenge(room, pid) {
  const U = room.uno;
  if (!U || U.phase !== "play" || cur(U) !== pid || !U.d4 || U.stack <= 0) return "Il n'y a rien à contester.";
  const { pid: from, bluff } = U.d4;
  U.d4 = null;
  if (bluff) {
    const k = give(U, from, 4);
    U.stack -= 4;
    say(U, `Bluff démasqué ! ${nameOf(room, from)} avait la couleur et pioche ${k} cartes.`);
    if (U.stack <= 0) { U.stack = 0; U.stackType = null; }
    U.deadline = Date.now() + TURN_MS;
  } else {
    const k = give(U, pid, U.stack + 2);
    say(U, `${nameOf(room, from)} n'avait pas bluffé : ${nameOf(room, pid)} pioche ${k} cartes.`);
    U.stack = 0; U.stackType = null;
    next(U, 1);
  }
  return null;
}

function uno(room, pid) {
  const U = room.uno;
  if (!U || U.phase !== "play" || !U.hands[pid]) return null;
  if (U.hands[pid].length > 2) return "Tu as encore trop de cartes pour dire Uno.";
  if (U.hands[pid].length === 2 && cur(U) !== pid) return "Dis Uno au moment de poser ton avant-dernière carte.";
  U.called[pid] = true;
  if (U.vuln === pid) U.vuln = null;
  say(U, `${nameOf(room, pid)} : « UNO ! »`);
  return null;
}
function catchUno(room, pid, target) {
  const U = room.uno;
  if (!U || U.phase !== "play" || !U.vuln || U.vuln !== target || target === pid) return "Trop tard !";
  const k = give(U, target, 2);
  U.vuln = null;
  say(U, `${nameOf(room, pid)} a pris ${nameOf(room, target)} : pas de « Uno », il pioche ${k} cartes !`);
  return null;
}

function nextRound(room) {
  const U = room.uno;
  if (!U || U.phase !== "roundEnd") return "La manche n'est pas finie.";
  startRound(U);
  return null;
}

// Temps écoulé : pioche automatique (ou on passe si on avait déjà pioché), manche suivante en fin de manche.
function timeout(room) {
  const U = room.uno;
  if (!U) return;
  if (U.phase === "roundEnd") return void startRound(U);
  if (U.phase !== "play") return;
  const pid = cur(U);
  if (U.drawn) return void next(U, 1);
  draw(room, pid);
  if (U.phase === "play" && U.drawn && cur(U) === pid) next(U, 1);
}

function nameOf(room, pid) { const p = room.players.find(x => x.pid === pid); return (p && p.name) || "?"; }

function view(room, pid) {
  const U = room.uno;
  if (!U) return { phase: "lobby" };
  const P = id => room.players.find(p => p.pid === id) || {};
  const v = {
    phase: U.phase, id: U.id, round: U.round, rounds: ROUNDS, opts: U.opts,
    left: U.deadline ? Math.max(0, U.deadline - Date.now()) : 0, total: U.phase === "roundEnd" ? END_MS : TURN_MS,
    top: U.discard[U.discard.length - 1], under: U.discard.slice(-7, -1), pile: U.discard.length, color: U.color, dir: U.dir, turn: cur(U), deck: U.deck.length,
    stack: U.stack, stackType: U.stackType, canChallenge: !!U.d4 && U.stack > 0, vuln: U.vuln, log: U.log.slice(),
    inGame: U.order.includes(pid),
    players: U.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, cards: U.hands[p].length, score: U.scores[p], called: !!U.called[p], hist: U.hist[p] })),
    winner: U.winner, roundRes: U.roundRes
  };
  if (v.inGame) {
    v.hand = U.hands[pid].slice();
    v.playable = playable(U, pid);
    v.drawn = cur(U) === pid ? U.drawn : null;
  }
  return v;
}

module.exports = { newGame, play, draw, pass, challenge, uno, catchUno, nextRound, timeout, view, buildDeck, info, points, canPlay, playable, ROUNDS, MIN_PLAYERS, MAX_PLAYERS, OPTS, COLORS, TURN_MS };
