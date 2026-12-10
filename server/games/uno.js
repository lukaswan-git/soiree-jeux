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
//   sevenZero : 0 = toutes les mains tournent. Le 7 échange (un 7 sur deux, marqué « x ») est toujours dans le paquet.
//   drawUntil : on pioche jusqu'à pouvoir jouer
//   show      : version Show, avec des +6 et des +10 (jokers) en plus dans le paquet.
//               Règle de pitié : un joueur qui atteint 25 cartes est éliminé de la manche.
//   wizz      : version Wizz, 12 cartes numérotées tirées au hasard à chaque partie portent un tourbillon :
//               le joueur suivant doit tourner la roue (malus et bonus) avant de jouer. Elles ont un « s » à la fin : "r-3-2s".

const ROUNDS = 7;
const MIN_PLAYERS = 2, MAX_PLAYERS = 10;
const TURN_MS = 25000, END_MS = 25000;
const COLORS = ["r", "y", "g", "b"];
const OPTS = ["stack", "challenge", "sevenZero", "drawUntil", "show", "wizz"];
// Valeur de pioche des cartes « +n ». On peut renvoyer une carte de valeur égale ou supérieure.
const DRAW = { d2: 2, d4: 4, rd4: 4, d6: 6, d10: 10 };
const MERCY = 25, MERCY_WIZZ = 30;
// Seuil d'élimination : 25 cartes en version Show, 30 en version Wizz (le plus bas si les deux sont cochées), sinon aucun.
const mercyOf = U => U.opts.show ? MERCY : U.opts.wizz ? MERCY_WIZZ : 0;
// La roue de la version Wizz (cases choisies par Lukas). bad = malus pour celui qui tourne.
const WHEEL = [
  { k: "untilb", t: "Pioche jusqu'à tomber sur du bleu", bad: true }, { k: "dump2", t: "Pose tout ton jeu sauf 2 cartes", bad: false },
  { k: "d6", t: "Pioche 6", bad: true }, { k: "peek", t: "Regarde le jeu du joueur de ton choix", bad: false },
  { k: "untilr", t: "Pioche jusqu'à tomber sur du rouge", bad: true }, { k: "same", t: "Pose toutes tes cartes du chiffre de ton choix", bad: false },
  { k: "d10", t: "Pioche 10", bad: true }, { k: "rot", t: "Toutes les mains tournent (comme le 0)", bad: false },
  { k: "race", t: "UNO WIZZ : le dernier à appuyer sur UNO pioche 4", bad: true }
];
const PEEK_MS = 8000, RACE_MS = 6000, SPIN_MS = 2600, DUEL_MS = 8000, DUEL_RES_MS = 3000;
const HAND = 7;

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function buildDeck(opts = {}, whirl = []) {
  const d = [], w = id => whirl.includes(id) ? id + "s" : id;
  for (const c of COLORS) {
    d.push(w(`${c}-0-1`));
    // Le deuxième 7 de chaque couleur est un 7 échange (« x ») : il permet d'échanger son jeu avec un autre joueur.
    for (let n = 1; n <= 9; n++) d.push(w(`${c}-${n}-1`), w(n === 7 ? `${c}-7-2x` : `${c}-${n}-2`));
    for (const v of ["skip", "rev", "d2"]) d.push(`${c}-${v}-1`, `${c}-${v}-2`);
  }
  for (let i = 1; i <= 4; i++) d.push(`w-wild-${i}`, `w-d4-${i}`);
  // Joker Shield (2 par paquet) : sur un cumul de +, il le bloque et renvoie toutes les cartes au dernier qui a posé un +.
  d.push("w-shield-1", "w-shield-2");
  // Joker « changement de sens +4 » (2 par paquet) : le sens s'inverse, puis le joueur suivant (dans le nouveau sens) pioche 4.
  d.push("w-rd4-1", "w-rd4-2");
  // Show : 4 jokers +6 et 2 jokers +10, et un troisième +2 par couleur pour garder l'équilibre.
  if (opts.show) { for (let i = 1; i <= 4; i++) d.push(`w-d6-${i}`); d.push("w-d10-1", "w-d10-2"); for (const c of COLORS) d.push(`${c}-d2-3`); }
  return d;
}
const info = id => { const [c, v, k] = String(id).split("-"); return { c, v, whirl: !!k && k.endsWith("s"), swap: !!k && k.includes("x") }; };
const points = id => { const { v, c } = info(id); return /^\d$/.test(v) ? +v : c === "w" ? 50 : 20; };

function newGame(room) {
  const players = room.players.filter(p => p.on).map(p => p.pid);
  if (players.length < MIN_PLAYERS) return false;
  const order = shuffle(players);
  const scores = {}, hist = {};
  order.forEach(p => { scores[p] = 0; hist[p] = []; });
  const opts = Object.assign({}, room.unoOpt);
  // Wizz : 12 cartes numérotées au hasard reçoivent un tourbillon, différentes à chaque partie.
  const whirl = opts.wizz ? shuffle(buildDeck().filter(c => /^\d$/.test(info(c).v))).slice(0, 16) : [];
  room.uno = { id: Date.now().toString(36), order, scores, hist, round: 0, opts, whirl, first: Math.floor(Math.random() * order.length) };
  startRound(room.uno);
  return true;
}

function startRound(U) {
  U.round++;
  U.deck = shuffle(buildDeck(U.opts, U.whirl || []));
  U.total = U.deck.length;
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
  U.duel = null; U.duelQ = []; U.duelRes = null;
  U.ending = null; U.mustSpin = null; U.pickColor = null; U.pickPeek = null; U.peek = null; U.race = null; U.spinWait = null; U.pickKeep = null; U.pickNum = null; U.spin = U.spin || null;
  U.out = {}; U.outPts = 0; U.toOut = [];
  U.phase = "play"; U.winner = null; U.roundRes = null;
  U.log = [];
  U.deadline = Date.now() + TURN_MS;
}

const cur = U => U.order[U.turn];
// Position du k-ième joueur encore en jeu après le joueur courant, dans le sens du jeu.
function idx(U, k) {
  const n = U.order.length; let i = U.turn, left = k;
  for (let guard = 0; left > 0 && guard < n * 4; guard++) { i = ((i + U.dir) % n + n) % n; if (!U.out || !U.out[U.order[i]]) left--; }
  return i;
}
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
  if (mercyOf(U) && U.hands[pid].length >= mercyOf(U) && !U.toOut.includes(pid)) U.toOut.push(pid);
  return k;
}
// Règle de pitié (Show : 25 cartes, Wizz : 30) : les joueurs au seuil ou plus quittent la manche ; leurs cartes retournent dans la pioche.
function settleOut(room) {
  const U = room.uno;
  if (!U || U.phase !== "play" || U.ending || !U.toOut) return;
  // Aussi après un échange ou une rotation des mains : toute main au-dessus du seuil est éliminée.
  const lim = mercyOf(U);
  if (lim) U.order.forEach(p => { if (!(U.out && U.out[p]) && U.hands[p].length >= lim && !U.toOut.includes(p)) U.toOut.push(p); });
  if (!U.toOut.length) return;
  for (const p of U.toOut) {
    if (U.out[p]) continue;
    U.out[p] = true;
    U.outPts += U.hands[p].reduce((t, c) => t + points(c), 0);
    U.deck.push(...shuffle(U.hands[p])); U.hands[p] = [];
    delete U.called[p]; if (U.vuln === p) U.vuln = null; if (U.mustSpin === p) U.mustSpin = null; if (U.pickColor === p) U.pickColor = null; if (U.pickPeek === p) U.pickPeek = null; if (U.pickKeep === p) U.pickKeep = null; if (U.pickNum === p) U.pickNum = null;
    say(U, `${nameOf(room, p)} a ${mercyOf(U)} cartes ou plus : éliminé de la manche !`);
  }
  U.toOut = [];
  const alive = U.order.filter(p => !U.out[p]);
  if (alive.length === 1) return void endRound(U, alive[0]);
  if (U.out[cur(U)]) { U.stack = 0; U.stackType = null; U.d4 = null; next(U, 1); }
}

// Une carte peut-elle être posée maintenant ?
function canPlay(U, pid, id) {
  if (!U.hands[pid].includes(id)) return false;
  if (U.drawn && U.drawn !== id) return false;
  const { c, v } = info(id), top = info(U.discard[U.discard.length - 1]);
  if (U.mustSpin || U.pickColor) return false;
  if (U.stack > 0) {
    if (v === "shield") return true;
    if (!U.opts.stack || !DRAW[v]) return false;
    return DRAW[v] >= DRAW[U.stackType];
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

// Fin de manche : on laisse d'abord quelques secondes pour voir la dernière carte posée (tout est bloqué), puis les scores.
const END_PAUSE = 3000;
function endRound(U, pid) {
  if (U.ending) return;
  U.ending = pid; U.auto = null; U.deadline = Date.now() + END_PAUSE;
}
function finishRound(U, pid) {
  U.ending = null;
  let pts = 0;
  const res = {};
  for (const p of U.order) { const s = U.hands[p].reduce((t, c) => t + points(c), 0); res[p] = { left: U.hands[p].length, cardPts: s, pts: 0, out: !!(U.out && U.out[p]) }; if (p !== pid) pts += s; }
  pts += U.outPts || 0;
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
  if (U.mustSpin === pid) return "Tourne d'abord la roue !";
  if (U.pickColor === pid) return "Choisis d'abord la couleur.";
  if (U.pickPeek === pid) return "Choisis d'abord le joueur dont tu regardes le jeu.";
  if (U.race) return "Uno Wizz en cours : appuie sur UNO !";
  if (U.spinWait) return "La roue tourne…";
  if (U.pickKeep === pid) return "Choisis d'abord les 2 cartes que tu gardes.";
  if (U.pickNum === pid) return "Choisis d'abord le chiffre à poser.";
  if (!canPlay(U, pid, id)) return U.stack > 0 ? (U.opts.stack ? `Renvoie avec un +${DRAW[U.stackType]} ou plus, ou pioche les ${U.stack} cartes.` : "Tu dois piocher.") : U.drawn ? "Tu ne peux jouer que la carte piochée." : "Cette carte ne se pose pas ici.";
  const { c, v, swap } = info(id);
  let color = c;
  if (c === "w") { color = extra && COLORS.includes(extra.color) ? extra.color : null; if (!color) return "Choisis une couleur."; }
  let target = null;
  // 7 échange : on choisit un joueur avec qui échanger, ou « keep » pour garder son jeu.
  // Dernière carte : pas d'échange (sinon le poseur récupérerait une main) ; il gagne directement.
  const last = U.hands[pid].length === 1;
  if (swap && U.order.length > 1 && !last) {
    target = extra && extra.target;
    if (target === "keep") target = null;
    else if (!U.order.includes(target) || target === pid || (U.out && U.out[target])) return "Choisis avec qui échanger ta main, ou garde ton jeu.";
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

  if (swap && target) {
    [U.hands[pid], U.hands[target]] = [U.hands[target], U.hands[pid]];
    say(U, `${name} échange sa main avec ${nameOf(room, target)}.`);
    fixUno(U, pid); fixUno(U, target);
  } else if (swap && U.order.length > 1 && !last) {
    say(U, `${name} pose un 7 échange et garde son jeu.`);
  } else if (U.opts.sevenZero && v === "0" && !last) {
    // Seuls les joueurs encore dans la manche font tourner leurs mains (les éliminés à 25 cartes sont sautés).
    const alive = U.order.filter(p => !(U.out && U.out[p])), hs = alive.map(p => U.hands[p]), n = alive.length;
    alive.forEach((p, i) => { U.hands[p] = hs[((i - U.dir) % n + n) % n]; });
    say(U, "Toutes les mains tournent !");
    U.order.forEach(p => fixUno(U, p));
  }

  // Changement de sens +4 : on inverse d'abord le sens, le +4 vise le suivant dans le nouveau sens.
  if (v === "rd4") { U.dir *= -1; say(U, `${name} change le sens !`); }
  // Main vide : fin de manche (un +2 ou +4 posé en dernier fait quand même piocher le suivant).
  if (!U.hands[pid].length) {
    const nx = U.order[idx(U, 1)];
    if (DRAW[v]) give(U, nx, v === "d10" ? DRAW[v] : U.stack + DRAW[v]);
    if (v === "shield" && U.stack > 0 && U.lastMalus && U.lastMalus !== pid && !(U.out && U.out[U.lastMalus])) give(U, U.lastMalus, U.stack);
    U.stack = 0; U.vuln = null;
    say(U, `${name} pose sa dernière carte !`);
    endRound(U, pid);
    return null;
  }

  if (v === "shield" && U.stack > 0) {
    // Shield : le cumul est annulé pour ce joueur et part chez le dernier qui a posé un +.
    const back = U.lastMalus, n = U.stack;
    U.stack = 0; U.stackType = null; U.d4 = null;
    if (back && back !== pid && !(U.out && U.out[back])) { const k = give(U, back, n); say(U, `${name} pose un Shield : ${nameOf(room, back)} pioche ${k} carte${k > 1 ? "s" : ""} !`); }
    else say(U, `${name} pose un Shield : le cumul est annulé.`);
    next(U, 1);
  }
  else if (v === "skip") { say(U, `${name} fait passer son tour à ${nameOf(room, U.order[idx(U, 1)])}.`); next(U, 2); }
  else if (v === "rev") {
    U.dir *= -1;
    if (U.order.length === 2) { say(U, `${name} inverse le sens : il rejoue.`); next(U, 2); }
    else { say(U, `${name} inverse le sens.`); next(U, 1); }
  }
  else if (DRAW[v]) {
    const n = DRAW[v];
    const victim = U.order[idx(U, 1)];
    const contestable = v === "d4" && U.opts.challenge;
    if (U.opts.stack || contestable) {
      // Un +10 annule les + déjà cumulés : le suivant ne pioche que 10 cartes.
      const reset = v === "d10" && U.stack > 0;
      U.stack = reset ? n : U.stack + n; U.stackType = v; U.lastMalus = pid;
      U.d4 = contestable ? { pid, bluff: U.hands[pid].some(x => info(x).c === prevColor) } : null;
      say(U, reset ? `${name} pose un +10 : les + d'avant sont annulés, +10 seulement.` : `${name} pose un +${n}${U.stack > n ? ` (total +${U.stack})` : ""}.`);
      next(U, 1);
    } else {
      const k = give(U, victim, n);
      say(U, `${nameOf(room, victim)} pioche ${k} carte${k > 1 ? "s" : ""} et passe son tour.`);
      next(U, 2);
    }
  }
  else { next(U, 1); }
  // Tourbillon : le joueur suivant doit tourner la roue avant de jouer.
  if (info(id).whirl && U.phase === "play") { U.mustSpin = cur(U); say(U, `Tourbillon ! ${nameOf(room, cur(U))} doit tourner la roue.`); }
  return null;
}

// Version Wizz : la roue tombe sur un malus ou un bonus, appliqué au joueur qui la tourne.
function spin(room, pid) {
  const U = room.uno;
  if (!U || U.phase !== "play" || U.mustSpin !== pid) return "Tu n'as pas de roue à tourner.";
  const seg = Math.floor(Math.random() * WHEEL.length);
  U.mustSpin = null;
  U.spin = { n: ((U.spin && U.spin.n) || 0) + 1, seg, pid };
  // L'effet de la case attend que la roue ait fini de tourner chez tout le monde (appliqué par timeout).
  U.spinWait = { seg, pid }; U.deadline = Date.now() + SPIN_MS + 200;
  say(U, `${nameOf(room, pid)} fait tourner la roue…`);
  return null;
}
function spinApply(room) {
  const U = room.uno, { seg, pid } = U.spinWait, W = WHEEL[seg], name = nameOf(room, pid);
  U.spinWait = null;
  U.deadline = Date.now() + TURN_MS;
  if (U.vuln && U.vuln !== pid) U.vuln = null;
  const H = U.hands[pid];
  // Cartes posées par la roue : glissées sous la carte du dessus (la couleur demandée ne change pas).
  const bury = cards => { U.hands[pid] = H.filter(c => !cards.includes(c)); U.discard.splice(U.discard.length - 1, 0, ...shuffle(cards)); };
  if (W.k === "d6" || W.k === "d10") { const k = give(U, pid, W.k === "d6" ? 6 : 10); say(U, `Roue : ${name} pioche ${k} cartes, puis joue.`); }
  else if (W.k === "untilb" || W.k === "untilr") {
    const col = W.k === "untilb" ? "b" : "r"; let k = 0, c;
    do { c = drawOne(U); if (!c) break; H.push(c); k++; } while (info(c).c !== col && k < 40);
    if (H.length > 1) delete U.called[pid];
    if (mercyOf(U) && H.length >= mercyOf(U) && !U.toOut.includes(pid)) U.toOut.push(pid);
    say(U, `Roue : ${name} pioche jusqu'au ${col === "b" ? "bleu" : "rouge"} : ${k} carte${k > 1 ? "s" : ""}, puis joue.`);
  }
  else if (W.k === "dump2") {
    // Le joueur choisit les 2 cartes qu'il garde (au hasard si le temps est écoulé).
    if (H.length > 2) { U.pickKeep = pid; say(U, `Roue : ${name} pose tout son jeu sauf 2 cartes : il choisit lesquelles garder.`); }
    else say(U, `Roue : ${name} n'a déjà que ${H.length} carte${H.length > 1 ? "s" : ""}, rien à poser.`);
  }
  else if (W.k === "same") {
    // Le joueur choisit le chiffre dont il pose toutes les cartes (au hasard si le temps est écoulé).
    if (H.some(c => /^\d$/.test(info(c).v))) { U.pickNum = pid; say(U, `Roue : ${name} choisit un chiffre et pose toutes ses cartes de ce chiffre.`); }
    else say(U, `Roue : ${name} n'a aucun chiffre à poser.`);
  }
  else if (W.k === "peek") {
    if (U.order.some(p => p !== pid && !(U.out && U.out[p]))) { U.pickPeek = pid; say(U, `Roue : ${name} va regarder le jeu d'un joueur.`); }
  }
  else if (W.k === "rot") {
    const alive = U.order.filter(p => !(U.out && U.out[p])), hs = alive.map(p => U.hands[p]), n = alive.length;
    alive.forEach((p, i) => { U.hands[p] = hs[((i - U.dir) % n + n) % n]; });
    U.order.forEach(p => fixUno(U, p));
    say(U, `Roue : toutes les mains tournent ! ${name} joue.`);
  }
  else if (W.k === "race") {
    U.race = { pressed: [], until: Date.now() + RACE_MS }; U.deadline = U.race.until;
    say(U, "Roue : UNO WIZZ ! Le dernier à appuyer sur UNO pioche 4 cartes !");
  }
  if (U.hands[pid] && U.hands[pid].length !== 1) { if (U.vuln === pid) U.vuln = null; }
  else if (U.hands[pid] && !U.called[pid]) U.vuln = pid;
  return null;
}
// Regarder le jeu d'un joueur (case de la roue) : seul celui qui a tourné voit ce jeu, quelques secondes.
function peekAt(room, pid, target) {
  const U = room.uno;
  if (!U || U.pickPeek !== pid) return "Ce n'est pas à toi de choisir.";
  if (!U.order.includes(target) || target === pid || (U.out && U.out[target])) return "Choisis un joueur.";
  U.pickPeek = null; U.peek = { pid, target, until: Date.now() + PEEK_MS, n: Date.now() };
  U.deadline = Date.now() + TURN_MS;
  say(U, `${nameOf(room, pid)} regarde le jeu de ${nameOf(room, target)}.`);
  return null;
}
// Uno Wizz : chacun appuie sur UNO ; dès qu'il ne reste qu'un joueur, il pioche 4. À la fin du temps, tous ceux qui n'ont pas appuyé piochent 4.
function dropNumber(room, pid, num) {
  const U = room.uno;
  if (!U || U.pickNum !== pid) return "Ce n'est pas à toi de choisir.";
  num = String(num); const cards = U.hands[pid].filter(c => info(c).v === num);
  if (!/^\d$/.test(num) || !cards.length) return "Choisis un chiffre que tu as en main.";
  U.hands[pid] = U.hands[pid].filter(c => !cards.includes(c)); U.discard.splice(U.discard.length - 1, 0, ...shuffle(cards));
  U.pickNum = null; U.deadline = Date.now() + TURN_MS;
  say(U, `${nameOf(room, pid)} pose ${cards.length > 1 ? "ses " + cards.length + " cartes" : "sa carte"} « ${num} » !`);
  if (!U.hands[pid].length) { U.vuln = null; endRound(U, pid); return null; }
  if (U.hands[pid].length === 1 && !U.called[pid]) U.vuln = pid;
  return null;
}
function keepCards(room, pid, cards) {
  const U = room.uno;
  if (!U || U.pickKeep !== pid) return "Ce n'est pas à toi de choisir.";
  const H = U.hands[pid], keep = [...new Set(Array.isArray(cards) ? cards.map(String) : [])].filter(c => H.includes(c));
  if (keep.length !== Math.min(2, H.length)) return "Choisis 2 cartes à garder.";
  const rest = H.filter(c => !keep.includes(c)), n = rest.length;
  U.hands[pid] = keep; U.discard.splice(U.discard.length - 1, 0, ...shuffle(rest));
  U.pickKeep = null; U.deadline = Date.now() + TURN_MS;
  if (U.vuln === pid) U.vuln = null;
  say(U, `${nameOf(room, pid)} pose ${n} carte${n > 1 ? "s" : ""} et n'en garde que 2 !`);
  return null;
}
function racePress(room, pid) {
  const U = room.uno;
  if (!U || !U.race || U.phase !== "play") return "Trop tard !";
  if (!U.order.includes(pid) || (U.out && U.out[pid]) || U.race.pressed.includes(pid)) return null;
  U.race.pressed.push(pid);
  const left = U.order.filter(p => !(U.out && U.out[p]) && !U.race.pressed.includes(p));
  if (left.length <= 1) raceEnd(room);
  return null;
}
function raceEnd(room) {
  const U = room.uno; if (!U || !U.race) return;
  const left = U.order.filter(p => !(U.out && U.out[p]) && !U.race.pressed.includes(p));
  U.race = null;
  for (const p of left) { const k = give(U, p, 4); if (U.vuln === p) U.vuln = null; say(U, `Uno Wizz : ${nameOf(room, p)} a appuyé trop tard et pioche ${k} cartes !`); }
  if (!left.length) say(U, "Uno Wizz : tout le monde a appuyé à temps !");
  U.deadline = Date.now() + TURN_MS;
}
function chooseColor(room, pid, color) {
  const U = room.uno;
  if (!U || U.pickColor !== pid) return "Ce n'est pas à toi de choisir.";
  if (!COLORS.includes(color)) return "Couleur inconnue.";
  U.color = color; U.pickColor = null; U.deadline = Date.now() + TURN_MS;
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
  if (U.mustSpin === pid) return "Tourne d'abord la roue !";
  if (U.pickColor === pid) return "Choisis d'abord la couleur.";
  if (U.pickPeek === pid) return "Choisis d'abord le joueur dont tu regardes le jeu.";
  if (U.race) return "Uno Wizz en cours : appuie sur UNO !";
  if (U.spinWait) return "La roue tourne…";
  if (U.pickKeep === pid) return "Choisis d'abord les 2 cartes que tu gardes.";
  if (U.pickNum === pid) return "Choisis d'abord le chiffre à poser.";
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

// Bulle Uno (remplace les boutons UNO / Contre-Uno) : quand un joueur n'a plus qu'une carte, une bulle s'ouvre chez tout le monde
// avec les chiffres de 1 au nombre de joueurs. Le joueur à une carte en choisit un en secret ; si un autre joueur choisit le même,
// Contre-Uno : il pioche 2 cartes. S'il ne choisit rien à temps, c'est comme un Uno oublié : il pioche 2. Le jeu continue pendant la bulle.
function syncDuel(room) {
  const U = room.uno;
  if (!U || U.phase !== "play") return;
  U.duelQ = U.duelQ || [];
  if (U.vuln) { if (!U.duelQ.includes(U.vuln) && !(U.duel && U.duel.pid === U.vuln)) U.duelQ.push(U.vuln); U.called[U.vuln] = true; U.vuln = null; }
  if (U.ending) { U.duel = null; U.duelQ = []; return; }
  // La bulle s'arrête si le joueur n'a plus exactement une carte (il a pioché, ou il a gagné).
  if (U.duel && (!U.hands[U.duel.pid] || U.hands[U.duel.pid].length !== 1)) { U.duel = null; }
  U.duelQ = U.duelQ.filter(p => U.hands[p] && U.hands[p].length === 1 && !(U.out && U.out[p]));
  if (!U.duel && U.duelQ.length) {
    const pid = U.duelQ.shift(), n = U.order.filter(p => !(U.out && U.out[p])).length;
    U.duel = { pid, n, until: Date.now() + DUEL_MS, picks: {}, k: Date.now() };
  }
  if (U.duel && Date.now() >= U.duel.until) duelEnd(room);
}
function duelPick(room, pid, num) {
  const U = room.uno, D = U && U.duel;
  if (!D || U.phase !== "play") return "Trop tard !";
  num = +num;
  if (!U.order.includes(pid) || (U.out && U.out[pid])) return "Tu ne joues pas cette manche.";
  if (!(num >= 1 && num <= D.n && Number.isInteger(num))) return "Choisis un chiffre.";
  if (D.picks[pid]) return null;
  D.picks[pid] = num;
  const alive = U.order.filter(p => !(U.out && U.out[p]));
  if (alive.every(p => D.picks[p])) duelEnd(room);
  return null;
}
function duelEnd(room) {
  const U = room.uno, D = U.duel; if (!D) return;
  U.duel = null;
  const mine = D.picks[D.pid], name = nameOf(room, D.pid);
  const hit = mine ? U.order.filter(p => p !== D.pid && D.picks[p] === mine) : [];
  let k = 0;
  if (!mine) { k = give(U, D.pid, 2); say(U, `${name} n'a pas choisi de chiffre : pas de « Uno », il pioche ${k} cartes !`); }
  else if (hit.length) { k = give(U, D.pid, 2); say(U, `Contre-Uno ! ${hit.map(p => nameOf(room, p)).join(" et ")} ${hit.length > 1 ? "ont" : "a"} aussi choisi ${mine} : ${name} pioche ${k} cartes !`); }
  else say(U, `${name} a choisi ${mine} : personne n'a trouvé, Uno réussi !`);
  U.duelRes = { k: D.k, pid: D.pid, name, num: mine || null, hit: hit.map(p => nameOf(room, p)), picks: Object.fromEntries(Object.entries(D.picks).map(([p, v]) => [nameOf(room, p), v])), caught: !mine || hit.length > 0, until: Date.now() + DUEL_RES_MS };
}
function uno(room, pid) {
  const U = room.uno;
  if (!U || U.phase !== "play" || !U.hands[pid]) return null;
  // Uno se dit seulement après avoir joué, quand il ne reste plus qu'une carte.
  if (U.hands[pid].length !== 1) return "Tu dis Uno une fois ta carte posée, quand il ne t'en reste qu'une.";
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

// Pioche automatique : le joueur dont c'est le tour n'a aucune carte jouable (ni +2/+4 à renvoyer, ni +4 à contester),
// il pioche tout seul après un court instant, le temps que les autres voient la table (et puissent crier Contre-Uno).
const AUTO_MS = 1800;
function autoDraw(room) {
  syncDuel(room);
  const U = room.uno;
  if (!U || U.phase !== "play" || U.ending || U.mustSpin || U.pickColor || U.pickPeek || U.race || U.spinWait || U.pickKeep || U.pickNum || U.drawn) { if (U) U.auto = null; return; }
  const pid = cur(U);
  if (playable(U, pid).length || (U.d4 && U.stack > 0)) { U.auto = null; return; }
  const key = [U.id, U.round, pid, U.discard.length, U.deck.length, U.hands[pid].length, U.stack].join(":");
  if (U.auto === key) return;
  U.auto = key;
  U.deadline = Math.min(U.deadline || Infinity, Date.now() + AUTO_MS);
}

// Temps écoulé : pioche automatique (ou on passe si on avait déjà pioché), manche suivante en fin de manche.
function timeout(room) {
  const U = room.uno;
  if (!U) return;
  if (U.phase === "roundEnd") return void startRound(U);
  if (U.phase !== "play") return;
  if (U.ending) return void finishRound(U, U.ending);
  // Fin de la bulle Uno (son minuteur est à part de celui du tour).
  if (U.duel && Date.now() >= U.duel.until - 50) return void duelEnd(room);
  if (U.deadline && Date.now() < U.deadline - 50) return;
  if (U.mustSpin) { spin(room, U.mustSpin); return; }
  if (U.pickColor) { chooseColor(room, U.pickColor, COLORS[Math.floor(Math.random() * 4)]); return; }
  if (U.spinWait) return void spinApply(room);
  if (U.race) return void raceEnd(room);
  if (U.pickNum) { const ns = [...new Set(U.hands[U.pickNum].map(c => info(c).v).filter(v => /^\d$/.test(v)))]; return void (ns.length ? dropNumber(room, U.pickNum, ns[Math.floor(Math.random() * ns.length)]) : (U.pickNum = null)); }
  if (U.pickKeep) return void keepCards(room, U.pickKeep, shuffle(U.hands[U.pickKeep]).slice(0, 2));
  if (U.pickPeek) { const t = U.order.filter(p => p !== U.pickPeek && !(U.out && U.out[p])); if (t.length) peekAt(room, U.pickPeek, t[Math.floor(Math.random() * t.length)]); else U.pickPeek = null; return; }
  const pid = cur(U);
  if (U.drawn) return void next(U, 1);
  // Pioche obligatoire : on pioche sans passer le tour, la carte piochée peut encore être jouée.
  if (U.auto) { U.auto = null; return void draw(room, pid); }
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
    left: U.deadline ? Math.max(0, U.deadline - Date.now()) : 0, total: U.phase === "roundEnd" ? END_MS : U.auto ? AUTO_MS : TURN_MS,
    top: U.discard[U.discard.length - 1], under: U.discard.slice(-7, -1), pile: U.discard.length, color: U.color, dir: U.dir, turn: cur(U), deck: U.deck.length,
    stack: U.stack, stackType: U.stackType, ending: U.ending || null, mustSpin: U.mustSpin, pickColor: U.pickColor, pickPeek: U.pickPeek, pickKeep: U.pickKeep, pickNum: U.pickNum, spinWait: !!U.spinWait, race: U.race ? { pressed: U.race.pressed.slice(), left: Math.max(0, U.race.until - Date.now()) } : null, spin: U.spin, wheel: U.opts.wizz ? WHEEL : null, canChallenge: !!U.d4 && U.stack > 0, auto: !!U.auto, vuln: U.vuln, log: U.log.slice(),
    duel: U.duel ? { pid: U.duel.pid, name: nameOf(room, U.duel.pid), n: U.duel.n, k: U.duel.k, left: Math.max(0, U.duel.until - Date.now()), total: DUEL_MS, picked: Object.keys(U.duel.picks), mine: U.duel.picks[pid] || null } : null,
    duelRes: U.duelRes && U.duelRes.until > Date.now() ? Object.assign({}, U.duelRes, { left: U.duelRes.until - Date.now() }) : null,
    inGame: U.order.includes(pid),
    players: U.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, cards: U.hands[p].length, out: !!(U.out && U.out[p]), score: U.scores[p], called: !!U.called[p], hist: U.hist[p] })),
    winner: U.winner, roundRes: U.roundRes
  };
  if (v.inGame) {
    v.hand = U.hands[pid].slice();
    v.playable = playable(U, pid);
    v.drawn = cur(U) === pid ? U.drawn : null;
    if (U.peek && U.peek.pid === pid && U.peek.until > Date.now() && U.hands[U.peek.target]) v.peek = { n: U.peek.n, target: U.peek.target, name: nameOf(room, U.peek.target), hand: U.hands[U.peek.target].slice(), left: U.peek.until - Date.now() };
  }
  return v;
}

// Pendant la pause de fin de manche, plus aucune action.
const guard = fn => (room, ...a) => room.uno && room.uno.ending ? "La manche se termine…" : fn(room, ...a);
const settled = fn => (room, ...a) => { const r = fn(room, ...a); if (!r) settleOut(room); return r; };
module.exports = { autoDraw, newGame, play: guard(settled(play)), draw: guard(settled(draw)), pass: guard(pass), challenge: guard(settled(challenge)), uno: guard(uno), duelPick: guard(settled(duelPick)), catchUno: guard(settled(catchUno)), nextRound, spin: guard(settled(spin)), chooseColor: guard(chooseColor), peekAt: guard(peekAt), keepCards: guard(keepCards), dropNumber: guard(settled(dropNumber)), racePress: guard(settled(racePress)), timeout: settled(timeout), WHEEL, DRAW, view, buildDeck, info, points, canPlay, playable, ROUNDS, MIN_PLAYERS, MAX_PLAYERS, OPTS, COLORS, TURN_MS };
