// Règles de Wajin Tarot (Tarot français, règlement FFT), côté serveur, à 3, 4 ou 5 joueurs.
// Le serveur est le seul à connaître toutes les mains : chaque joueur ne reçoit que la sienne.
//
// Identifiants des cartes : s (pique), h (cœur), d (carreau), c (trèfle) + 1..14 (11 Valet, 12 Cavalier, 13 Dame, 14 Roi),
// a1..a21 (atouts), ex (Excuse). Les points sont comptés en demi-points (91 points = 182) pour rester en nombres entiers.

const MIN_PLAYERS = 3, MAX_PLAYERS = 5;
const TIME = { bid: 30000, call: 30000, ecart: 60000, play: 30000, reveal: 3500, roundEnd: 40000 };
const OFF_MS = 6000;                       // joueur déconnecté : on ne l'attend pas 30 secondes à chaque carte
const COUNTS = [3, 5, 10, 0];              // nombre de donnes au choix (0 = sans limite)
const BIDS = ["petite", "garde", "sans", "contre"], MULT = { petite: 1, garde: 2, sans: 4, contre: 6 };
const DEAL = { 3: { hand: 24, dog: 6 }, 4: { hand: 18, dog: 6 }, 5: { hand: 15, dog: 3 } };
const HANDFUL = { 3: [13, 15, 18], 4: [10, 13, 15], 5: [8, 10, 13] }, HPTS = [20, 30, 40];
const NEED = [56, 51, 41, 36];             // points à faire selon le nombre de bouts
const SUITS = ["s", "h", "c", "d"], SNAME = { s: "pique", h: "cœur", c: "trèfle", d: "carreau" };

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const suit = c => c === "ex" ? "ex" : c[0];
const num = c => c === "ex" ? 0 : +c.slice(1);
const isTrump = c => suit(c) === "a";
const isBout = c => c === "ex" || c === "a1" || c === "a21";
const isKing = c => !isTrump(c) && num(c) === 14;
const half = c => isBout(c) ? 9 : isTrump(c) ? 1 : { 14: 9, 13: 7, 12: 5, 11: 3 }[num(c)] || 1;   // valeur en demi-points
const buildDeck = () => { const d = ["ex"]; for (const s of SUITS) for (let n = 1; n <= 14; n++) d.push(s + n); for (let n = 1; n <= 21; n++) d.push("a" + n); return d; };

// Couleur demandée : celle de la première carte, ou de la deuxième si l'Excuse a été posée en premier.
function leadSuit(trick) { const e = trick.find(x => x.c !== "ex"); return e ? suit(e.c) : null; }
const topTrump = trick => Math.max(0, ...trick.filter(e => isTrump(e.c)).map(e => num(e.c)));

// Cartes jouables et, si le choix est limité, la raison à afficher.
function rule(hand, trick, banned) {
  const ex = c => c === "ex", s = leadSuit(trick);
  if (!s) {
    // À 5, première entame : pas dans la couleur du roi appelé, sauf cette carte elle-même.
    if (banned && !trick.length) { const ok = hand.filter(c => suit(c) !== suit(banned) || c === banned); if (ok.length && ok.length < hand.length) return { cards: ok, why: `Première carte : pas de ${SNAME[suit(banned)]}, c'est la couleur appelée.` }; }
    return { cards: hand.slice(), why: "" };
  }
  const trumps = hand.filter(isTrump), up = trumps.filter(c => num(c) > topTrump(trick));
  if (s !== "a") {
    const same = hand.filter(c => suit(c) === s);
    if (same.length) return { cards: hand.filter(c => suit(c) === s || ex(c)), why: `Tu as du ${SNAME[s]} : tu dois en jouer.` };
  }
  if (!trumps.length) return { cards: hand.slice(), why: "" };
  const t = up.length ? up : trumps, high = up.length && up.length < trumps.length;
  const why = s === "a" ? (high ? `Atout demandé : tu dois monter au-dessus du ${topTrump(trick)}.` : "Atout demandé : tu dois en jouer.")
    : high ? `Tu n'as pas de ${SNAME[s]} : tu dois couper au-dessus du ${topTrump(trick)}.` : `Tu n'as pas de ${SNAME[s]} : tu dois couper à l'atout.`;
  return { cards: hand.filter(c => t.includes(c) || ex(c)), why };
}

// Indice de la carte gagnante du pli. L'Excuse ne gagne jamais (sauf au dernier pli d'un chelem, géré dans finishTrick).
function winnerOf(trick) {
  const s = leadSuit(trick); let best = -1;
  trick.forEach((e, i) => {
    if (e.c === "ex") return;
    if (best < 0) { best = i; return; }
    const b = trick[best].c;
    if (isTrump(e.c) ? !isTrump(b) || num(e.c) > num(b) : suit(e.c) === s && !isTrump(b) && num(e.c) > num(b)) best = i;
  });
  return best < 0 ? 0 : best;
}

// Cartes qu'on peut mettre à l'écart : ni roi ni bout, et des atouts seulement si on n'a pas assez d'autres cartes.
function discardable(hand, need) {
  const plain = hand.filter(c => !isTrump(c) && c !== "ex" && !isKing(c)), tr = hand.filter(c => isTrump(c) && !isBout(c));
  return { plain, trumps: plain.length >= need ? [] : tr };
}

// ---------------------------------------------------------------- déroulement

const defaults = () => ({ count: 5 });
const optOf = room => room.taOpt || (room.taOpt = defaults());
function setOpt(room, d) { if (COUNTS.includes(d.count)) optOf(room).count = d.count; }

function newGame(room) {
  const on = room.players.filter(p => p.on).map(p => p.pid);
  if (on.length < MIN_PLAYERS) return `Il faut au moins ${MIN_PLAYERS} joueurs.`;
  if (on.length > MAX_PLAYERS) return `Trop de joueurs (${MAX_PLAYERS} maximum).`;
  const order = shuffle(on);
  const T = { id: Date.now().toString(36), order, n: order.length, count: optOf(room).count, round: 1, dealer: Math.floor(Math.random() * order.length), scores: {}, hist: {}, seq: 0, deals: 0, notice: "" };
  order.forEach(p => { T.scores[p] = 0; T.hist[p] = []; });
  room.ta = T;
  deal(room);
  return null;
}

const nameOf = (room, pid) => (room.players.find(p => p.pid === pid) || {}).name || "?";
const nextOf = (T, pid) => T.order[(T.order.indexOf(pid) + 1) % T.n];

function setPhase(room, ph, turn) {
  const T = room.ta; T.phase = ph; T.turn = turn || null;
  const p = T.turn && room.players.find(x => x.pid === T.turn);
  T.total = p && !p.on ? OFF_MS : TIME[ph];
  T.deadline = T.total ? Date.now() + T.total : 0;
}

function deal(room) {
  const T = room.ta, D = DEAL[T.n];
  // Petit sec (le 1 comme seul atout, sans l'Excuse) : la donne est annulée et on redistribue.
  for (let guard = 0; guard < 50; guard++) {
    const deck = shuffle(buildDeck());
    T.hands = {}; T.order.forEach(p => { T.hands[p] = deck.splice(0, D.hand); });
    T.dog = deck; T.deals++;
    const sec = T.order.find(p => T.hands[p].includes("a1") && !T.hands[p].includes("ex") && T.hands[p].filter(isTrump).length === 1);
    if (!sec) break;
    T.notice = `Petit sec chez ${nameOf(room, sec)} : la donne est annulée, on a redistribué.`;
    T.dealer = (T.dealer + 1) % T.n;
  }
  Object.assign(T, { bids: {}, taker: null, bid: null, called: null, partner: null, partnerKnown: false, slam: false, discard: [], shown: [], dogSeen: false,
    trick: [], lastTrick: null, trickNo: 1, tricks: {}, won: { att: [], def: [] }, log: [], handfuls: [], res: null, exWins: false, owed: 0 });
  T.order.forEach(p => { T.tricks[p] = 0; });
  setPhase(room, "bid", T.order[(T.dealer + 1) % T.n]);
}

function bid(room, pid, v) {
  const T = room.ta;
  if (T.phase !== "bid" || T.turn !== pid) return "Ce n'est pas à toi d'annoncer.";
  if (v !== "passe") {
    const i = BIDS.indexOf(v);
    if (i < 0) return "Enchère inconnue.";
    if (T.bid && i <= BIDS.indexOf(T.bid)) return "Il faut annoncer plus haut, ou passer.";
    T.bid = v; T.taker = pid;
  }
  T.bids[pid] = v;
  T.notice = "";
  if (v !== "contre" && T.order.some(p => !T.bids[p])) { setPhase(room, "bid", nextOf(T, pid)); return null; }
  if (!T.taker) { T.dealer = (T.dealer + 1) % T.n; T.notice = "Tout le monde a passé : on redistribue."; deal(room); return null; }
  if (T.n === 5) setPhase(room, "call", T.taker); else openDog(room);
  return null;
}

// À 5 : le preneur appelle un roi (une dame s'il a les 4 rois, un cavalier s'il a aussi les 4 dames…).
function callable(T) {
  const h = T.hands[T.taker];
  for (const n of [14, 13, 12, 11]) if (n === 11 || !SUITS.every(s => h.includes(s + n))) return SUITS.map(s => s + n);
}
function call(room, pid, c) {
  const T = room.ta;
  if (T.phase !== "call" || T.turn !== pid) return "Ce n'est pas à toi d'appeler.";
  if (!callable(T).includes(c)) return "Choisis une des cartes proposées.";
  T.called = c;
  T.partner = T.order.find(p => p !== T.taker && T.hands[p].includes(c)) || null;
  openDog(room);
  return null;
}

// Petite et garde : le chien est montré à tous, puis le preneur le prend et met autant de cartes à l'écart.
// Garde sans et garde contre : personne ne voit le chien avant la fin. Le preneur peut seulement annoncer le chelem.
function openDog(room) {
  const T = room.ta;
  T.need = 0;
  if (T.bid === "petite" || T.bid === "garde") { T.need = T.dog.length; T.dogSeen = true; T.hands[T.taker].push(...T.dog); if (T.called && T.dog.includes(T.called)) T.partnerKnown = true; }
  setPhase(room, "ecart", T.taker);
  if (!T.need) { T.total = Math.min(T.total, 15000); T.deadline = Date.now() + T.total; }
}

function ecart(room, pid, d) {
  const T = room.ta;
  if (T.phase !== "ecart" || T.turn !== pid) return "Ce n'est pas le moment.";
  const cards = Array.isArray(d && d.cards) ? [...new Set(d.cards.map(String))] : [], hand = T.hands[pid];
  if (T.need) {
    if (cards.length !== T.need || !cards.every(c => hand.includes(c))) return `Choisis ${T.need} cartes à mettre à l'écart.`;
    const D = discardable(hand, T.need), tr = cards.filter(isTrump);
    if (cards.some(c => isKing(c) || isBout(c))) return "Les rois et les bouts ne vont pas à l'écart.";
    if (tr.length && (!D.trumps.length || tr.length > T.need - D.plain.length)) return "Un atout ne va à l'écart que si tu n'as pas le choix.";
    T.hands[pid] = hand.filter(c => !cards.includes(c));
    T.discard = cards; T.shown = tr;       // les atouts écartés sont montrés à tout le monde
  }
  T.slam = !!(d && d.slam);
  // Celui qui annonce le chelem entame ; sinon c'est le joueur après le donneur.
  setPhase(room, "play", T.slam ? T.taker : T.order[(T.dealer + 1) % T.n]);
  return null;
}

const isAtt = (T, pid) => pid === T.taker || pid === T.partner;

// Poignée : à annoncer avant de jouer sa première carte. L'Excuse n'est montrée que si elle est nécessaire.
function handfulLevel(T, pid) {
  const k = (T.hands[pid] || []).filter(c => isTrump(c) || c === "ex").length;
  return HANDFUL[T.n].filter(x => k >= x).length;
}
const canHandful = (T, pid) => T.phase === "play" && T.trickNo === 1 && T.turn === pid && !T.handfuls.some(h => h.pid === pid) && handfulLevel(T, pid) > 0;
function handful(room, pid, lvl) {
  const T = room.ta; lvl = +lvl;
  if (!canHandful(T, pid)) return "Tu ne peux pas montrer de poignée maintenant.";
  if (![1, 2, 3].includes(lvl) || lvl > handfulLevel(T, pid)) return "Tu n'as pas assez d'atouts.";
  const k = HANDFUL[T.n][lvl - 1], tr = T.hands[pid].filter(isTrump).sort((a, b) => num(b) - num(a));
  const cards = tr.length >= k ? tr.slice(0, k) : [...tr, "ex"];
  T.handfuls.push({ pid, lvl, pts: HPTS[lvl - 1], cards });
  return null;
}

const ruleFor = (T, pid) => rule(T.hands[pid], T.trick, T.trickNo === 1 ? T.called : null);

function play(room, pid, card) {
  const T = room.ta;
  if (T.phase !== "play" || T.turn !== pid) return "Ce n'est pas ton tour.";
  if (!T.hands[pid].includes(card)) return "Tu n'as pas cette carte.";
  const R = ruleFor(T, pid);
  if (!R.cards.includes(card)) return R.why;
  T.hands[pid] = T.hands[pid].filter(c => c !== card);
  T.trick.push({ pid, c: card });
  T.lastTrick = null;
  if (card === T.called) T.partnerKnown = true;
  if (T.trick.length < T.n) { setPhase(room, "play", nextOf(T, pid)); return null; }
  finishTrick(room);
  return null;
}

function finishTrick(room) {
  const T = room.ta, last = !T.hands[T.order[0]].length, side = p => isAtt(T, p) ? "att" : "def";
  const exE = T.trick.find(e => e.c === "ex");
  let w = T.trick[winnerOf(T.trick)].pid;
  // Dernier pli : l'Excuse ne l'emporte que si son camp a déjà fait tous les plis (chelem).
  let exWins = false;
  if (last && exE && T.log.every(t => side(t.w) === side(exE.pid))) { w = exE.pid; exWins = true; }
  const ws = side(w);
  for (const e of T.trick) if (e.c !== "ex") T.won[ws].push(e.c);
  if (exE) {
    // L'Excuse reste à son camp, qui donne une carte à un demi-point en échange. Au dernier pli, elle change de camp.
    const xs = side(exE.pid), to = last && !exWins ? (xs === "att" ? "def" : "att") : xs;
    T.won[to].push("ex");
    if (to !== ws) T.owed = to === "att" ? 1 : -1;               // 1 : l'attaque doit un demi-point à la défense
  }
  T.tricks[w]++; T.seq++;
  T.log.push({ w, petit: T.trick.some(e => e.c === "a1") });
  T.lastTrick = { cards: T.trick, winner: w, n: T.seq };
  T.trick = [];
  if (!last) { T.trickNo++; setPhase(room, "play", w); return; }
  T.exWins = exWins;
  setPhase(room, "reveal");
}

// Calcul d'une donne. V = ce que chaque défenseur paie (ou reçoit si V est négatif).
function score(T) {
  const side = p => isAtt(T, p) ? "att" : "def";
  const att = [...T.won.att, ...T.discard], def = [...T.won.def];
  if (!T.need) (T.bid === "contre" ? def : att).push(...T.dog);
  const pts2 = att.reduce((s, c) => s + half(c), 0) - T.owed, bouts = att.filter(isBout).length, need = NEED[bouts];
  const diff = pts2 / 2 - need, ok = diff >= 0, sg = ok ? 1 : -1, m = MULT[T.bid];
  const gap = Math.ceil(Math.abs(diff));                           // à 3 et 5, le demi-point va au camp gagnant
  const all = s => T.log.every(t => side(t.w) === s), slamAtt = all("att"), slamDef = all("def");
  // Petit au bout : au dernier pli, ou à l'avant-dernier quand l'Excuse termine un chelem.
  const L = T.log.length, pt = T.log[L - 1].petit ? T.log[L - 1] : T.exWins && T.log[L - 2].petit ? T.log[L - 2] : null;
  const petit = pt ? (side(pt.w) === "att" ? 10 : -10) : 0;
  const hand = T.handfuls.reduce((s, h) => s + h.pts, 0);
  const slam = slamAtt ? (T.slam ? 400 : 200) : (T.slam ? -200 : 0) - (slamDef ? 200 : 0);
  const V = sg * (25 + gap) * m + petit * m + sg * hand + slam;
  const deltas = {}, nDef = T.n - 1 - (T.partner ? 1 : 0);
  for (const p of T.order) deltas[p] = p === T.taker ? V * (nDef - (T.partner ? 1 : 0)) : p === T.partner ? V : -V;
  return { ok, pts: pts2 / 2, need, bouts, gap, mult: m, base: sg * (25 + gap) * m, petit: petit * m, handful: sg * hand, slam, slamBy: slamAtt ? "att" : slamDef ? "def" : null, V, deltas };
}

function endRound(room) {
  const T = room.ta, R = score(T);
  for (const p of T.order) { T.scores[p] += R.deltas[p]; T.hist[p].push({ round: T.round, pts: R.deltas[p], bid: T.bid, role: p === T.taker ? "taker" : p === T.partner ? "partner" : "def" }); }
  T.res = R; T.partnerKnown = true; T.dogSeen = true;
  setPhase(room, T.count && T.round >= T.count ? "end" : "roundEnd");
}
function next(room) {
  const T = room.ta;
  if (T.phase !== "roundEnd") return "La donne n'est pas terminée.";
  T.round++; T.dealer = (T.dealer + 1) % T.n; T.notice = "";
  deal(room);
  return null;
}
// Sans limite de donnes : l'hôte arrête la partie quand il veut, à la fin d'une donne.
function finish(room) { if (room.ta.phase !== "roundEnd") return "Attends la fin de la donne."; setPhase(room, "end"); return null; }

// ---------------------------------------------------------------- temps écoulé : le site joue à la place

// Petite carte autorisée : on garde les bouts et les grosses cartes tant qu'on peut.
const cheap = (a, b) => half(a) - half(b) || isTrump(a) - isTrump(b) || num(a) - num(b);
function autoEcart(T) {
  const D = discardable(T.hands[T.taker], T.need);
  return [...D.plain.sort(cheap), ...D.trumps.sort(cheap)].slice(0, T.need);
}
function timeout(room) {
  const T = room.ta; if (!T) return;
  if (T.phase === "bid") bid(room, T.turn, "passe");
  else if (T.phase === "call") { const c = callable(T), h = T.hands[T.taker]; call(room, T.turn, c.find(x => !h.includes(x)) || c[0]); }
  else if (T.phase === "ecart") ecart(room, T.turn, { cards: autoEcart(T) });
  else if (T.phase === "play") play(room, T.turn, [...ruleFor(T, T.turn).cards].sort(cheap)[0]);
  else if (T.phase === "reveal") endRound(room);
  else if (T.phase === "roundEnd") next(room);
}
// Le joueur attendu se déconnecte en plein tour : on raccourcit son chrono.
function check(room) {
  const T = room.ta; if (!T || !T.turn || !T.deadline) return;
  const p = room.players.find(x => x.pid === T.turn);
  if (p && !p.on && T.deadline - Date.now() > OFF_MS) { T.total = OFF_MS; T.deadline = Date.now() + OFF_MS; }
}

// ---------------------------------------------------------------- ce que voit chaque joueur

function view(room, pid) {
  const T = room.ta;
  if (!T) return { phase: "lobby", opt: optOf(room), counts: COUNTS };
  const P = id => room.players.find(p => p.pid === id) || {}, over = T.phase === "roundEnd" || T.phase === "end", inGame = T.order.includes(pid);
  const known = T.partnerKnown || over;
  const v = {
    phase: T.phase, id: T.id, round: T.round, rounds: T.count, n: T.n, deals: T.deals, trickNo: T.trickNo, k: DEAL[T.n].hand,
    left: T.deadline ? Math.max(0, T.deadline - Date.now()) : 0, total: T.total || 30000,
    turn: T.turn, inGame, notice: T.notice, dealer: T.order[T.dealer], taker: T.phase === "bid" ? null : T.taker, best: T.taker, bid: T.bid, called: T.called,
    partnerKnown: known, partner: known ? T.partner : null, alone: T.n === 5 && known && !T.partner && !!T.called, slam: T.slam,
    players: T.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, score: T.scores[p], hist: T.hist[p], bid: T.bids[p] || null, tricks: T.tricks[p], cards: T.hands[p].length })),
    trick: T.trick, winning: T.trick.length ? T.trick[winnerOf(T.trick)].pid : null, lastTrick: T.lastTrick, lead: leadSuit(T.trick),
    dog: T.dogSeen ? T.dog : null, dogN: T.dog.length, need: T.phase === "ecart" ? T.need : 0, shown: T.shown, handfuls: T.handfuls, res: T.res, discard: over ? T.discard : null
  };
  if (inGame) {
    v.hand = T.hands[pid].slice();
    v.secret = !known && pid === T.partner && T.called ? true : false;      // « tu es avec le preneur », affiché à lui seul
    if (T.phase === "play") {
      // Même quand ce n'est pas mon tour, rien n'est grisé : seules mes cartes jouables à mon tour comptent.
      const R = T.turn === pid ? ruleFor(T, pid) : { cards: [], why: "" };
      v.playable = R.cards; v.why = R.why;
      v.handful = canHandful(T, pid) ? HANDFUL[T.n].slice(0, handfulLevel(T, pid)).map((x, i) => ({ lvl: i + 1, n: x, pts: HPTS[i] })) : [];
    }
    if (T.turn === pid && T.phase === "call") v.callable = callable(T);
    if (T.turn === pid && T.phase === "ecart" && T.need) { const D = discardable(T.hands[pid], T.need); v.canDiscard = [...D.plain, ...D.trumps]; v.maxTrumps = D.trumps.length ? T.need - D.plain.length : 0; }
  }
  return v;
}

const inGame = (room, pid) => !!room.ta && room.ta.order.includes(pid);
module.exports = { newGame, bid, call, ecart, handful, play, next, finish, timeout, check, view, setOpt, defaults, inGame, rule, winnerOf, score, half, buildDeck, discardable, callable, MIN_PLAYERS, MAX_PLAYERS };
