// Règles de Wajin King (jeu de plis inspiré de la nouvelle édition de Skull King), côté serveur.
// Le serveur est le seul à connaître toutes les mains : chaque joueur ne reçoit que la sienne.
//
// Identifiants des cartes :
//   v1..v14 (Mojito, vert), j1..j14 (Bière, jaune), p1..p14 (Vin, bordeaux), n1..n14 (Cola = atout)
//   fuite1..fuite5, pir-nav, pir-bandit, pir-parieur, pir-voyante, pir-geant, tigresse, king, sirene1, sirene2
//   Extensions (au choix de l'hôte) : kraken, baleine, raie, butin1, butin2

const ROUNDS = 10;
const MIN_PLAYERS = 2, MAX_PLAYERS = 8;
const TIME = { bid: 30000, play: 30000, power: 30000, geant: 30000, reveal: 3000, roundEnd: 25000 }; // 30 s max par joueur et par action
const PIRATES = ["nav", "bandit", "parieur", "voyante", "geant"];
const EXT = ["kraken", "baleine", "raie", "butin", "as"]; // "as" : variante où le 1 vaut 1 ou 15 au choix

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function buildDeck(opts) {
  const d = [];
  for (const s of ["v", "j", "p", "n"]) for (let n = 1; n <= 14; n++) d.push(s + n);
  for (let i = 1; i <= 5; i++) d.push("fuite" + i);
  for (const p of PIRATES) d.push("pir-" + p);
  d.push("tigresse", "king", "sirene1", "sirene2");
  if (opts.kraken) d.push("kraken");
  if (opts.baleine) d.push("baleine");
  if (opts.raie) d.push("raie");
  if (opts.butin) d.push("butin1", "butin2");
  return d;
}

// Nature d'une carte. Pour la Tigresse, « as » vaut "pirate" ou "fuite" selon le choix du joueur.
function info(id) {
  if (/^[vjpn]\d{1,2}$/.test(id)) return { t: "num", s: id[0], n: +id.slice(1) };
  if (id.startsWith("fuite")) return { t: "fuite" };
  if (id.startsWith("pir-")) return { t: "pirate", power: id.slice(4) };
  if (id.startsWith("sirene")) return { t: "sirene" };
  if (id.startsWith("butin")) return { t: "butin" };
  return { t: id }; // tigresse, king, kraken, baleine, raie
}
// Type effectif dans un pli : la Tigresse devient pirate ou fuite, le Butin se comporte comme une fuite.
// Valeur d'une carte numérotée dans le pli (variante As : un 1 peut valoir 15).
const val = e => e.v || info(e.c).n;
const eff = e => { const i = info(e.c); if (i.t === "tigresse") return e.as === "pirate" ? "pirate" : "fuite"; return i.t; };

// Couleur demandée : la première carte numérotée, sauf si un personnage (Pirate, Wajin King, Sirène) a été posé avant.
function leadSuit(trick) {
  for (const e of trick) {
    const t = eff(e);
    if (t === "pirate" || t === "king" || t === "sirene") return null;
    if (t === "num") return info(e.c).s;
  }
  return null;
}

function legal(hand, trick) {
  const s = leadSuit(trick);
  if (!s || !hand.some(c => { const i = info(c); return i.t === "num" && i.s === s; })) return hand.slice();
  return hand.filter(c => { const i = info(c); return i.t !== "num" || i.s === s; });
}

// Gagnant « normal » d'un pli (sans Kraken / Baleine / Raie). Renvoie l'index dans le pli.
function normalWinner(trick) {
  const idx = t => trick.map((e, i) => eff(e) === t ? i : -1).filter(i => i >= 0);
  const kings = idx("king"), sir = idx("sirene"), pir = idx("pirate");
  if (kings.length) return sir.length ? sir[0] : kings[0];
  if (pir.length) return pir[0];
  if (sir.length) return sir[0];
  let best = -1;
  for (let i = 0; i < trick.length; i++) {           // l'atout noir d'abord
    const c = info(trick[i].c);
    if (eff(trick[i]) === "num" && c.s === "n" && (best < 0 || val(trick[i]) > val(trick[best]))) best = i;
  }
  if (best >= 0) return best;
  const s = leadSuit(trick);
  for (let i = 0; i < trick.length; i++) {
    const c = info(trick[i].c);
    if (eff(trick[i]) === "num" && c.s === s && (best < 0 || val(trick[i]) > val(trick[best]))) best = i;
  }
  return best >= 0 ? best : 0;                       // que des fuites : le premier joueur gagne
}

function bonus14(trick) {
  let b = 0;
  for (const e of trick) { const c = info(e.c); if (eff(e) === "num" && c.n === 14) b += c.s === "n" ? 20 : 10; }
  return b;
}

// Résout un pli complet. Renvoie { winner, leader, destroyed, mode, bonus, winCard }.
function resolve(trick) {
  const first = trick.find(e => ["kraken", "baleine", "raie"].includes(eff(e)));
  if (first && eff(first) === "kraken") {
    // Kraken : pli détruit ; celui qui l'aurait gagné (Kraken compté comme une fuite) commence le suivant.
    const w = normalWinner(trick.map(e => e === first ? { ...e, c: "fuite0" } : e));
    return { winner: null, leader: trick[w].pid, destroyed: true, mode: "kraken", bonus: 0, duel: { type: "kraken", win: { pid: first.pid, c: first.c } } };
  }
  if (first) {
    // Baleine : le plus gros chiffre gagne ; Raie : le plus petit. Toutes les cartes spéciales comptent comme des fuites.
    const big = eff(first) === "baleine";
    let best = -1;
    trick.forEach((e, i) => {
      if (eff(e) !== "num") return;
      const n = val(e);
      if (best < 0 || (big ? n > val(trick[best]) : n < val(trick[best]))) best = i;
    });
    if (best < 0) return { winner: null, leader: first.pid, destroyed: true, mode: eff(first), bonus: 0 };
    return { winner: trick[best].pid, leader: trick[best].pid, destroyed: false, mode: eff(first), bonus: bonus14(trick), winCard: trick[best].c };
  }
  const w = normalWinner(trick), we = trick[w], wt = eff(we);
  let bonus = bonus14(trick);
  const count = t => trick.filter(e => eff(e) === t).length;
  if (wt === "king") bonus += 30 * count("pirate");
  if (wt === "pirate") bonus += 20 * count("sirene");
  if (wt === "sirene" && count("king")) bonus += 40;
  return { winner: we.pid, leader: we.pid, destroyed: false, mode: "normal", bonus, winCard: we.c, duel: duelOf(trick, w) };
}

// Duel spécial qui décide le pli (affiché en animation chez tous les joueurs) :
// la Sirène bat le Wajin King, un Pirate bat la Sirène, le Wajin King bat les Pirates.
function duelOf(trick, w) {
  const we = trick[w], wt = eff(we), card = e => ({ pid: e.pid, c: e.c, as: e.as });
  const lose = t => trick.filter(e => eff(e) === t).map(card);
  const pair = (type, t, pts) => { const l = lose(t); return l.length ? { type, win: card(we), lose: l, pts: pts * l.length } : null; };
  if (wt === "sirene") return pair("sirene-roi", "king", 40);
  if (wt === "pirate") return pair("pirate-sirene", "sirene", 20);
  if (wt === "king") return pair("roi-pirate", "pirate", 30);
  return null;
}

// ---------------------------------------------------------------- déroulement

function newGame(room) {
  const order = shuffle(room.players.filter(p => p.on).map(p => p.pid));
  if (order.length < MIN_PLAYERS) return false;
  const W = {
    opts: { ...room.wkOpt }, order, round: 0, start: Math.floor(Math.random() * order.length),
    scores: {}, hist: {}, phase: "bid", id: Date.now().toString(36)
  };
  order.forEach(p => { W.scores[p] = 0; W.hist[p] = []; });
  room.wk = W;
  startRound(room);
  return true;
}

function cardsThisRound(W) {
  const deck = buildDeck(W.opts).length;
  return Math.min(W.round, Math.floor(deck / W.order.length));
}

function startRound(room) {
  const W = room.wk;
  W.round++;
  const deck = shuffle(buildDeck(W.opts)), k = cardsThisRound(W);
  W.hands = {}; W.order.forEach(p => { W.hands[p] = deck.splice(0, k); });
  W.deck = deck;
  W.k = k; W.bids = {}; W.tricks = {}; W.bonus = {}; W.bets = {}; W.alliances = []; W.geantQueue = []; W.geant = {};
  W.order.forEach(p => { W.tricks[p] = 0; W.bonus[p] = 0; });
  W.trick = []; W.lastTrick = null; W.trickNo = 1; W.pending = null; W.roundRes = null;
  W.leader = W.order[(W.start + W.round - 1) % W.order.length];
  W.turn = null;
  setPhase(W, "bid");
}

function setPhase(W, ph) { W.phase = ph; W.deadline = Date.now() + (TIME[ph] || 30000); }

function bid(room, pid, n) {
  const W = room.wk;
  if (!W || W.phase !== "bid" || !W.order.includes(pid)) return "Ce n'est pas le moment de parier.";
  n = Number(n);
  if (!Number.isInteger(n) || n < 0 || n > W.k) return "Pari invalide.";
  W.bids[pid] = n;
  if (W.order.every(p => p in W.bids)) { W.turn = W.leader; setPhase(W, "play"); }
  return null;
}

function nextPlayer(W, pid) { return W.order[(W.order.indexOf(pid) + 1) % W.order.length]; }

function play(room, pid, card, as) {
  const W = room.wk;
  if (!W || W.phase !== "play" || W.turn !== pid) return "Ce n'est pas ton tour.";
  const hand = W.hands[pid];
  if (!hand.includes(card)) return "Tu n'as pas cette carte.";
  if (!legal(hand, W.trick).includes(card)) return "Tu dois suivre la couleur demandée.";
  const e = { pid, c: card };
  if (card === "tigresse") e.as = as === "pirate" ? "pirate" : "fuite";
  if (W.opts.as && /^[vjpn]1$/.test(card) && String(as) === "15") e.v = 15;
  hand.splice(hand.indexOf(card), 1);
  W.trick.push(e);
  W.lastTrick = null;
  if (W.trick.length < W.order.length) { W.turn = nextPlayer(W, pid); setPhase(W, "play"); return null; }
  finishTrick(room);
  return null;
}

function finishTrick(room) {
  const W = room.wk, r = resolve(W.trick);
  if (r.winner) { W.tricks[r.winner]++; W.bonus[r.winner] += r.bonus; }
  // Butin : alliance entre celui qui l'a joué et le gagnant du pli.
  if (r.winner) for (const e of W.trick) if (eff(e) === "butin" && e.pid !== r.winner) W.alliances.push([e.pid, r.winner]);
  W.seq = (W.seq || 0) + 1;
  W.lastTrick = { cards: W.trick, winner: r.winner, leader: r.leader, destroyed: r.destroyed, mode: r.mode, bonus: r.bonus, duel: r.duel || null, n: W.seq };
  W.trick = [];
  W.leader = r.leader;
  const handsLeft = W.hands[W.order[0]].length;
  // Pouvoir du pirate gagnant (pas la Tigresse).
  W.pending = null;
  if (r.winner && r.mode === "normal" && r.winCard && r.winCard.startsWith("pir-")) {
    const pw = r.winCard.slice(4), who = r.winner;
    if (pw === "geant") W.geantQueue.push(who);
    else if (pw === "nav" && handsLeft > 0) W.pending = { type: "nav", pid: who };
    else if (pw === "bandit" && handsLeft > 0 && W.deck.length) {
      const k = Math.min(2, W.deck.length), drawn = W.deck.splice(0, k);
      W.hands[who].push(...drawn);
      W.pending = { type: "bandit", pid: who, k, drawn };
    }
    else if (pw === "parieur") W.pending = { type: "parieur", pid: who };
    else if (pw === "voyante") W.pending = { type: "voyante", pid: who, cards: W.deck.slice() };
  }
  if (W.pending) { setPhase(W, "power"); return; }
  afterTrick(room);
}

function afterTrick(room) {
  const W = room.wk;
  W.pending = null;
  if (W.hands[W.order[0]].length > 0) { W.trickNo++; W.turn = W.leader; setPhase(W, "play"); return; }
  W.turn = null;
  const q = [...new Set(W.geantQueue)];
  if (q.length) { W.geantQueue = q; setPhase(W, "geant"); return; }
  // Dernier pli : courte pause pour le voir avant le tableau des scores (un peu plus longue après un duel animé).
  setPhase(W, "reveal");
  if (W.lastTrick && W.lastTrick.duel) W.deadline += 1500;
}

function power(room, pid, d) {
  const W = room.wk, P = W && W.pending;
  if (!P || W.phase !== "power" || P.pid !== pid) return "Ce n'est pas à toi de choisir.";
  d = d || {};
  if (P.type === "nav") {
    if (!W.order.includes(d.leader)) return "Choisis un joueur.";
    W.leader = d.leader;
  } else if (P.type === "bandit") {
    const disc = Array.isArray(d.discard) ? [...new Set(d.discard.map(String))] : [];
    if (disc.length !== P.k || !disc.every(c => W.hands[pid].includes(c))) return `Choisis ${P.k} carte${P.k > 1 ? "s" : ""} à défausser.`;
    W.hands[pid] = W.hands[pid].filter(c => !disc.includes(c));
  } else if (P.type === "parieur") {
    const b = Number(d.bet);
    if (![0, 10, 20].includes(b)) return "Mise invalide.";
    W.bets[pid] = (W.bets[pid] || 0) + b;
  }
  afterTrick(room);
  return null;
}

function geant(room, pid, delta) {
  const W = room.wk;
  if (!W || W.phase !== "geant" || !W.geantQueue.includes(pid) || pid in W.geant) return "Rien à changer.";
  delta = Number(delta);
  if (![-1, 0, 1].includes(delta)) return "Choix invalide.";
  if (W.bids[pid] + delta < 0 || W.bids[pid] + delta > W.k) return "Pari impossible.";
  W.geant[pid] = delta;
  if (W.geantQueue.every(p => p in W.geant)) endRound(room);
  return null;
}

function endRound(room) {
  const W = room.wk, res = {};
  for (const p of W.order) {
    const b = W.bids[p] + (W.geant[p] || 0), t = W.tricks[p], ok = b === t;
    let pts = b === 0 ? (ok ? 10 * W.k : -10 * W.k) : (ok ? 20 * b : -10 * Math.abs(b - t));
    const bonus = ok ? W.bonus[p] : 0;
    let extra = 0;
    if (W.bets[p]) extra += ok ? W.bets[p] : -W.bets[p];
    res[p] = { bid: W.bids[p], adj: W.geant[p] || 0, tricks: t, ok, base: pts, bonus, extra, loot: 0 };
  }
  for (const [a, b] of W.alliances) if (res[a] && res[b] && res[a].ok && res[b].ok) { res[a].loot += 20; res[b].loot += 20; }
  for (const p of W.order) {
    const r = res[p]; r.pts = r.base + r.bonus + r.extra + r.loot;
    W.scores[p] += r.pts;
    W.hist[p].push({ round: W.round, bid: r.bid + r.adj, tricks: r.tricks, bonus: r.bonus + r.extra + r.loot, pts: r.pts });
  }
  W.roundRes = res;
  setPhase(W, W.round >= ROUNDS ? "end" : "roundEnd");
  if (W.phase === "end") W.deadline = 0;
}

function next(room) {
  const W = room.wk;
  if (!W || W.phase !== "roundEnd") return "La manche n'est pas terminée.";
  startRound(room);
  return null;
}

// Temps écoulé : choix par défaut pour ceux qui n'ont pas joué.
function timeout(room) {
  const W = room.wk;
  if (!W) return;
  if (W.phase === "bid") { for (const p of W.order) if (!(p in W.bids)) W.bids[p] = 0; W.turn = W.leader; setPhase(W, "play"); }
  else if (W.phase === "play") { const c = legal(W.hands[W.turn], W.trick)[0]; play(room, W.turn, c, "fuite"); }
  else if (W.phase === "power") {
    const P = W.pending;
    if (P.type === "bandit") W.hands[P.pid] = W.hands[P.pid].filter(c => !P.drawn.includes(c));
    afterTrick(room);
  }
  else if (W.phase === "geant") { for (const p of W.geantQueue) if (!(p in W.geant)) W.geant[p] = 0; endRound(room); }
  else if (W.phase === "reveal") endRound(room);
  else if (W.phase === "roundEnd") startRound(room);
}

// ---------------------------------------------------------------- ce que voit chaque joueur

function view(room, pid) {
  const W = room.wk;
  if (!W) return { phase: "lobby" };
  const P = id => room.players.find(p => p.pid === id) || {};
  const live = W.trick.length ? resolve(W.trick) : null;  // qui remporte le pli pour l'instant
  const v = {
    phase: W.phase, id: W.id, round: W.round, rounds: ROUNDS, k: W.k, trickNo: W.trickNo, opts: W.opts,
    left: W.deadline ? Math.max(0, W.deadline - Date.now()) : 0, total: TIME[W.phase] || 30000,
    turn: W.turn, leader: W.leader, inGame: W.order.includes(pid),
    players: W.order.map(p => ({
      pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, score: W.scores[p], hist: W.hist[p],
      bid: W.phase === "bid" ? null : W.bids[p], hasBid: p in W.bids, tricks: W.tricks[p], cards: (W.hands[p] || []).length
    })),
    trick: W.trick.map(e => ({ pid: e.pid, c: e.c, as: e.as, v: e.v })),
    winning: live && !live.destroyed ? live.winner : null,
    lastTrick: W.lastTrick ? { cards: W.lastTrick.cards.map(e => ({ pid: e.pid, c: e.c, as: e.as, v: e.v })), winner: W.lastTrick.winner, destroyed: W.lastTrick.destroyed, mode: W.lastTrick.mode, leader: W.lastTrick.leader, duel: W.lastTrick.duel, n: W.lastTrick.n } : null,
    lead: leadSuit(W.trick)
  };
  if (v.inGame) {
    v.hand = W.hands[pid].slice();
    v.playable = W.phase === "play" && W.turn === pid ? legal(W.hands[pid], W.trick) : [];
    v.myBid = W.bids[pid];
  }
  if (W.phase === "power" && W.pending) {
    v.pending = { type: W.pending.type, pid: W.pending.pid };
    if (W.pending.pid === pid) { if (W.pending.type === "voyante") v.pending.cards = W.pending.cards; if (W.pending.type === "bandit") { v.pending.k = W.pending.k; v.pending.drawn = W.pending.drawn; } }
  }
  if (W.phase === "geant") v.geant = { queue: W.geantQueue, done: Object.keys(W.geant), mine: W.geantQueue.includes(pid) && !(pid in W.geant) };
  if (W.roundRes) v.roundRes = W.roundRes;
  return v;
}

module.exports = { newGame, bid, play, power, geant, next, timeout, view, resolve, legal, leadSuit, buildDeck, info, MIN_PLAYERS, MAX_PLAYERS, EXT, ROUNDS };
