// Règles de Wajin Croquis (jeu de dessin à deviner), côté serveur.
// Chacun son tour, un joueur choisit un mot parmi 3 et le dessine ; les autres tapent leurs réponses dans le chat.
// Plus on trouve vite, plus on marque. Des lettres du mot se dévoilent au fil du chrono.
// Mode duel (nombre pair de joueurs, 4 au moins) : deux joueurs dessinent le même mot en même temps ; qui trouve
// vote pour le dessin qui l'a fait deviner, et le dessin qui a le plus de votes remporte les points du duel.
// Les duos ne se répètent jamais : tout le monde affronte tout le monde une fois.
// Pendant un duel, personne ne sait qui dessine (ni les autres, ni l'adversaire) : les noms sont dévoilés à la fin du duel.
const WORDS = require("../dessins");

const MIN_PLAYERS = 2;
const CHOOSE_MS = 15000;   // temps pour choisir le mot
const REVEAL_MS = 6000;    // affichage du mot et des points entre deux tours
const W = 800, H = 600;    // taille de la toile (les coordonnées envoyées sont dans ce repère)
const ROUNDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], TIMES = [60, 80, 100, 120];
const MAX_POINTS = 60000;  // points de tracé gardés par dessin, au-delà on ignore
const VOTE_PTS = 100;      // mode duel : chaque vote vaut 100 points pour le dessin gagnant

const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").toLowerCase().replace(/[^a-z0-9]/g, "");
// Distance d'édition (nombre de lettres à changer) pour repérer les réponses « presque » justes.
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const letters = w => [...w].map((c, i) => (/[\s'-]/.test(c) ? -1 : i)).filter(i => i >= 0);
const hintCount = w => { const n = letters(w).length; return n <= 3 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : 3; };

function defaults(room) {
  room.drOpt = room.drOpt || { rounds: 3, time: 80, cats: [...WORDS.CATS] };
  if (!room.drOpt.mode) room.drOpt.mode = "classic";
  return room.drOpt;
}
function setOpt(room, d) {
  const o = defaults(room);
  if (ROUNDS.includes(+d.rounds)) o.rounds = +d.rounds;
  if (TIMES.includes(+d.time)) o.time = +d.time;
  if (d.mode === "classic" || d.mode === "duel") o.mode = d.mode;
  if (Array.isArray(d.cats)) { const c = WORDS.CATS.filter(x => d.cats.includes(x)); if (c.length) o.cats = c; }
}

function say(D, e) { D.chat.push(Object.assign({ n: ++D.msgN }, e)); if (D.chat.length > 80) D.chat.splice(0, D.chat.length - 80); }

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Tournoi « chacun contre chacun » (méthode du cercle) : n-1 manches, chaque joueur dessine une fois par manche
// et ne retrouve jamais le même adversaire.
// Nombre impair : on ajoute une place vide, celui qui tombe dessus ne dessine pas cette manche (il devine).
function roundRobin(ps) {
  const a = ps.length % 2 ? [...ps, null] : ps.slice(), n = a.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) if (a[i] != null && a[n - 1 - i] != null) pairs.push(r % 2 ? [a[n - 1 - i], a[i]] : [a[i], a[n - 1 - i]]);
    out.push(shuffle(pairs));
    a.splice(1, 0, a.pop());
  }
  return shuffle(out);
}
// Vérifie qu'on peut lancer : renvoie un message d'erreur, ou null.
function canStart(room) {
  const n = room.players.filter(p => p.on).length, o = defaults(room);
  if (o.mode === "duel") {
    if (n < 3) return "Le mode duel demande au moins 3 joueurs.";
    return null;
  }
  return n < MIN_PLAYERS ? `Il faut au moins ${MIN_PLAYERS} joueurs.` : null;
}

function newGame(room) {
  const err = canStart(room);
  if (err) return err;
  const o = defaults(room), duel = o.mode === "duel";
  const order = shuffle(room.players.filter(p => p.on).map(p => p.pid));
  room.dr = {
    id: Date.now().toString(36), order, rounds: duel ? order.length - 1 + (order.length % 2) : o.rounds, time: o.time, cats: o.cats.slice(), round: 1, turn: -1,
    sc: Object.fromEntries(order.map(p => [p, 0])), used: new Set(), chat: [], msgN: 0, phase: "choose", tidN: 0,
    duel, sched: duel ? roundRobin(order) : null, drawers: [], cv: [], votes: {}
  };
  if (duel) say(room.dr, { k: "sys", t: `Mode duel : ${order.length * (order.length - 1) / 2} duels, tout le monde affronte tout le monde.` });
  nextTurn(room);
  return null;
}
const isDrawer = (D, pid) => D.drawers.includes(pid);

// 3 mots au choix. Si un thème classique est coché, il y a toujours au moins un mot simple et connu
// (thème classique) parmi les 3 ; les autres viennent de tous les thèmes cochés.
function pickWords(D) {
  let pool = WORDS.filter(([w, c]) => D.cats.includes(c) && !D.used.has(w));
  if (pool.length < 3) { D.used.clear(); pool = WORDS.filter(([, c]) => D.cats.includes(c)); }
  const take = list => list.length ? pool.splice(pool.indexOf(list[Math.floor(Math.random() * list.length)]), 1)[0][0] : null;
  const out = [];
  const easy = take(pool.filter(([, c]) => !WORDS.POP.includes(c)));
  if (easy) out.push(easy);
  while (out.length < 3 && pool.length) out.push(take(pool));
  return out.sort(() => Math.random() - .5);
}

// Tour suivant : prochain joueur connecté de la manche, sinon manche suivante, sinon fin de partie.
function nextTurn(room) {
  const D = room.dr, on = id => (room.players.find(p => p.pid === id) || {}).on;
  const size = () => (D.duel ? D.sched[D.round - 1].length : D.order.length);
  const end = () => { D.phase = "end"; D.deadline = 0; D.drawer = null; D.drawers = []; say(D, { k: "sys", t: "Partie terminée !" }); };
  for (;;) {
    D.turn++;
    if (D.turn >= size()) { D.turn = 0; D.round++; }
    if (D.round > D.rounds) return end();
    if (D.duel ? D.sched[D.round - 1][D.turn].every(on) : on(D.order[D.turn])) break;
    if (!D.order.some(on)) return end();
  }
  if (D.duel) {
    // Les deux dessinent ; celui qui choisit le mot change d'un duel à l'autre.
    D.drawers = D.sched[D.round - 1][D.turn].slice();
    D.drawer = D.drawers[(D.round + D.turn) % 2];
    D.cv = [{ ops: [], pts: 0 }, { ops: [], pts: 0 }];
  } else { D.drawer = D.order[D.turn]; D.drawers = [D.drawer]; D.cv = [{ ops: [], pts: 0 }]; }
  D.tid = D.id + "-" + (++D.tidN);
  D.phase = "choose"; D.choices = pickWords(D); D.word = null; D.votes = {}; D.beauty = {}; D.result = null; D.speed = {};
  D.found = {}; D.gained = {}; D.hints = []; D.endAt = 0;
  D.deadline = Date.now() + CHOOSE_MS;
  const nm = id => (room.players.find(p => p.pid === id) || {}).name || "?";
  if (D.duel) say(D, { k: "sys", t: `Manche ${D.round}/${D.rounds} : nouveau duel, deux joueurs mystères vont dessiner.` });
  else say(D, { k: "sys", t: `Manche ${D.round}/${D.rounds} : ${nm(D.drawer)} choisit un mot.` });
}

function choose(room, pid, i) {
  const D = room.dr;
  if (!D || D.phase !== "choose" || D.drawer !== pid) return "Ce n'est pas à toi de choisir.";
  const w = D.choices[+i];
  if (!w) return "Mot inconnu.";
  startDraw(room, w);
  return null;
}
function startDraw(room, w) {
  const D = room.dr;
  D.word = w; D.used.add(w); D.phase = "draw"; D.choices = [];
  D.start = Date.now(); D.total = D.time * 1000; D.endAt = D.start + D.total;
  // Moments où une lettre se dévoile : dans la 2e moitié du chrono.
  const n = hintCount(w);
  D.hintAt = Array.from({ length: n }, (_, k) => D.start + D.total * (0.5 + 0.4 * k / Math.max(1, n)));
  D.deadline = D.hintAt.length ? D.hintAt[0] : D.endAt;
  const nm = id => (room.players.find(p => p.pid === id) || {}).name || "?";
  say(D, { k: "sys", t: D.duel ? "Les deux dessinateurs mystères dessinent le même mot !" : `${nm(D.drawer)} dessine !` });
}

function endTurn(room, why) {
  const D = room.dr;
  if (D.phase !== "draw" && D.phase !== "choose") return;
  const nf = Object.keys(D.found).length;
  const drew = D.phase === "draw";
  if (!D.duel && drew && nf) {
    // Le dessinateur gagne plus quand on trouve vite : pour chaque joueur qui trouve, 50 points + jusqu'à 100 selon la
    // vitesse ; si tout le monde a trouvé, un bonus de 50 + jusqu'à 150 selon la vitesse moyenne.
    const guessers = D.order.filter(p => p !== D.drawer && (room.players.find(x => x.pid === p) || {}).on).length;
    const speeds = Object.keys(D.found).map(p => D.speed[p] || 0), avg = speeds.reduce((a, b) => a + b, 0) / nf;
    const pts = Math.round((speeds.reduce((t, v) => t + 50 + 100 * v, 0) + (nf >= guessers ? 50 + 150 * avg : 0)) / 10) * 10;
    D.sc[D.drawer] = (D.sc[D.drawer] || 0) + pts; D.gained[D.drawer] = pts;
  }
  if (D.word) say(D, { k: "word", t: `Le mot était : ${D.word}` });
  else if (why) say(D, { k: "sys", t: why });
  if (D.duel) duelResult(room, drew);
  D.phase = "reveal"; D.deadline = Date.now() + REVEAL_MS;
  if (D.duel) { D.flushOps = true; D.deadline += 2000; }
}
// Fin d'un duel : deux votes séparés, « m'a fait deviner » et « le plus beau ». Dans chaque vote, le dessin qui a
// le plus de voix remporte tous les points de ce vote (100 par voix), partagés en cas d'égalité.
function tally(votes) {
  const v = [0, 0];
  for (const s of Object.values(votes)) v[s]++;
  return { v, win: v[0] > v[1] ? 0 : v[1] > v[0] ? 1 : -1, pot: (v[0] + v[1]) * VOTE_PTS };
}
function duelResult(room, drew) {
  const D = room.dr, nm = id => (room.players.find(p => p.pid === id) || {}).name || "?";
  const g = tally(D.votes), b = tally(D.beauty);
  D.result = { guess: g, beau: b };
  if (!drew) return;
  if (!g.pot && !b.pot) { say(D, { k: "sys", t: "Aucun vote : personne ne gagne ce duel." }); return; }
  const give = (p, n) => { D.sc[p] = (D.sc[p] || 0) + n; D.gained[p] = (D.gained[p] || 0) + n; };
  for (const [r, what] of [[g, "a le plus fait deviner"], [b, "a fait le plus beau dessin"]]) {
    if (!r.pot) continue;
    if (r.win >= 0) { give(D.drawers[r.win], r.pot); say(D, { k: "sys", t: `${nm(D.drawers[r.win])} ${what} (${r.v[r.win]} contre ${r.v[1 - r.win]}) : +${r.pot}` }); }
    else { const half = Math.round(r.pot / 20) * 10; D.drawers.forEach(p => give(p, half)); say(D, { k: "sys", t: `Égalité pour « ${what === "a le plus fait deviner" ? "m'a fait deviner" : "le plus beau"} » : +${half} chacun.` }); }
  }
}
// Mode duel : après avoir trouvé, on vote deux fois (une fois chacun, définitif) :
// kind "guess" = le dessin qui m'a fait deviner, kind "beau" = le plus beau dessin. side = 0 ou 1.
function vote(room, pid, side, kind) {
  const D = room.dr;
  if (!D || !D.duel || D.phase !== "draw") return "Pas de vote en cours.";
  if (isDrawer(D, pid)) return "Tu ne peux pas voter pendant ton duel.";
  if (D.found[pid] == null) return "Trouve d'abord le mot.";
  const box = kind === "beau" ? D.beauty : D.votes;
  if (box[pid] != null) return "Tu as déjà voté.";
  if (side !== 0 && side !== 1) return "Dessin inconnu.";
  box[pid] = side;
  if (D.votes[pid] != null && D.beauty[pid] != null) {
    const P = room.players.find(p => p.pid === pid) || {};
    say(D, { k: "sys", t: `${P.name} a voté.` });
  }
  return null;
}

function timeout(room) {
  const D = room.dr;
  if (!D) return;
  const now = Date.now();
  if (D.phase === "choose") return startDraw(room, D.choices[Math.floor(Math.random() * D.choices.length)]);
  if (D.phase === "reveal") return nextTurn(room);
  if (D.phase !== "draw") return;
  if (now >= D.endAt - 50) return endTurn(room);
  // Indice : une lettre au hasard se dévoile.
  while (D.hintAt.length && D.hintAt[0] <= now + 50) {
    D.hintAt.shift();
    const hidden = letters(D.word).filter(i => !D.hints.includes(i));
    if (hidden.length > 1) D.hints.push(hidden[Math.floor(Math.random() * hidden.length)]);
  }
  D.deadline = D.hintAt.length ? D.hintAt[0] : D.endAt;
}

// À chaque mise à jour : nouveaux venus ajoutés à la partie, tour fini si le dessinateur part ou si tout le monde a trouvé.
function check(room) {
  const D = room.dr;
  if (!D) return;
  for (const p of room.players) if (p.on && !D.order.includes(p.pid)) { D.order.push(p.pid); D.sc[p.pid] = D.sc[p.pid] || 0; }
  if (D.phase !== "draw" && D.phase !== "choose") return;
  const gone = D.drawers.find(id => !(room.players.find(p => p.pid === id) || {}).on);
  if (gone) return endTurn(room, D.duel ? "Un dessinateur est parti, on passe au duel suivant." : "Le dessinateur est parti, on passe au suivant.");
  const guessers = D.order.filter(p => !isDrawer(D, p) && (room.players.find(x => x.pid === p) || {}).on);
  // Le tour se termine quand tout le monde a trouvé (et, en duel, a voté).
  if (D.phase === "draw" && guessers.length && guessers.every(p => D.found[p] != null && (!D.duel || (D.votes[p] != null && D.beauty[p] != null)))) endTurn(room);
}

function guess(room, pid, text) {
  const D = room.dr;
  if (!D) return "Pas de partie en cours.";
  const t = String(text ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
  if (!t) return null;
  const P = room.players.find(p => p.pid === pid) || {};
  // Pendant le dessin, le dessinateur et ceux qui ont trouvé discutent entre eux (les autres ne voient pas).
  // En duel, un message d'un dessinateur reste anonyme jusqu'à la fin du duel.
  if (D.phase === "draw" && (isDrawer(D, pid) || D.found[pid] != null)) { say(D, { k: "msg", pid, name: P.name, t, sec: true, anon: D.duel && isDrawer(D, pid) ? D.tid : null }); return null; }
  if (D.phase === "draw") {
    const a = norm(t), b = norm(D.word);
    if (a === b) {
      // Points selon la vitesse : 500 en trouvant tout de suite, puis ça descend avec le chrono jusqu'à 50 (+50 pour le premier).
      const left = Math.max(0, D.endAt - Date.now()) / D.total, first = !Object.keys(D.found).length;
      const pts = Math.round((50 + 450 * left + (first ? 50 : 0)) / 10) * 10;
      D.found[pid] = pts; D.speed[pid] = left; D.gained[pid] = pts; D.sc[pid] = (D.sc[pid] || 0) + pts;
      say(D, { k: "ok", pid, name: P.name, t: `${P.name} a trouvé le mot ! +${pts}` });
      if (D.duel) say(D, { k: "close", to: pid, t: "Vote maintenant : le dessin qui t'a fait deviner, et le plus beau." });
      return null;
    }
    say(D, { k: "msg", pid, name: P.name, t });
    if (b.length >= 4 && lev(a, b) <= (b.length >= 8 ? 2 : 1)) say(D, { k: "close", to: pid, t: `« ${t} » : tu y es presque !` });
    return null;
  }
  say(D, { k: "msg", pid, name: P.name, t });
  return null;
}

// Un trait du dessin. Seuls les dessinateurs dessinent, pendant leur tour, chacun sur sa toile.
// Renvoie l'opération nettoyée à relayer (avec s = numéro de la toile en duel), ou null.
const clampX = v => Math.max(-20, Math.min(W + 20, Math.round(+v || 0))), clampY = v => Math.max(-20, Math.min(H + 20, Math.round(+v || 0)));
const color = c => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : "#1b1b1b");
function draw(room, pid, op) {
  const D = room.dr;
  if (!D || D.phase !== "draw" || !op || typeof op !== "object") return null;
  const side = D.drawers.indexOf(pid);
  if (side < 0) return null;
  const out = draw1(D.cv[side], op);
  if (out && D.duel) out.s = side;
  return out;
}
function draw1(C, op) {
  const ops = C.ops, D = C;
  if (op.t === "b") {
    if (D.pts > MAX_POINTS || ops.length > 3000) return null;
    const s = { t: "s", c: color(op.c), w: Math.max(1, Math.min(60, Math.round(+op.w || 6))), p: [clampX(op.p && op.p[0]), clampY(op.p && op.p[1])] };
    ops.push(s); D.pts++;
    return { t: "b", c: s.c, w: s.w, p: s.p };
  }
  if (op.t === "m") {
    const last = ops[ops.length - 1];
    if (!last || last.t !== "s" || !Array.isArray(op.p) || D.pts > MAX_POINTS) return null;
    const p = [];
    for (let i = 0; i + 1 < op.p.length && i < 400; i += 2) p.push(clampX(op.p[i]), clampY(op.p[i + 1]));
    last.p.push(...p); D.pts += p.length / 2;
    return { t: "m", p };
  }
  if (op.t === "f") {
    if (ops.length > 3000) return null;
    const f = { t: "f", c: color(op.c), p: [Math.max(0, Math.min(W - 1, clampX(op.p && op.p[0]))), Math.max(0, Math.min(H - 1, clampY(op.p && op.p[1])))] };
    ops.push(f);
    return f;
  }
  if (op.t === "u") { ops.pop(); return { t: "u" }; }
  if (op.t === "x") { C.ops = []; C.pts = 0; return { t: "x" }; }
  return null;
}

function view(room, pid) {
  const o = defaults(room), D = room.dr;
  if (!D) return { phase: "lobby", opt: o, cats: WORDS.CATS, catCount: Object.fromEntries(WORDS.CATS.map(c => [c, WORDS.filter(w => w[1] === c).length])) };
  const P = id => room.players.find(p => p.pid === id) || {};
  const knows = isDrawer(D, pid) || D.found[pid] != null || D.phase === "reveal" || D.phase === "end";
  const w = D.word || "";
  const mask = D.word ? [...w].map((c, i) => (/[\s'-]/.test(c) ? c : knows || D.hints.includes(i) ? c : "_")) : [];
  // Duel en cours (choix du mot ou dessin) : on n'envoie pas qui dessine, sauf à soi-même.
  const secret = D.duel && (D.phase === "choose" || D.phase === "draw");
  const chat = D.chat.filter(e => (!e.to || e.to === pid) && (!e.sec || knows || e.pid === pid)).slice(-60)
    .map(e => ({ n: e.n, k: e.k, name: secret && e.anon === D.tid && e.pid !== pid ? "Dessinateur mystère" : e.name, t: e.t, mine: e.pid === pid, sec: !!e.sec }));
  return {
    phase: D.phase, id: D.id, tid: D.tid, round: D.round, rounds: D.rounds, drawer: secret && D.drawer !== pid ? null : D.drawer, mine: isDrawer(D, pid), chooser: D.drawer === pid,
    duel: D.duel, drawers: secret ? D.drawers.map(p => (p === pid ? p : null)) : D.drawers, side: D.drawers.indexOf(pid), voted: D.votes[pid] ?? null, votedB: D.beauty[pid] ?? null, nVotes: Object.keys(D.votes).filter(p => D.beauty[p] != null).length,
    result: D.phase === "reveal" || D.phase === "end" ? D.result : null,
    word: knows ? D.word : null, mask, nLetters: letters(w).length, choices: D.phase === "choose" && D.drawer === pid ? D.choices : [],
    left: D.phase === "draw" ? Math.max(0, D.endAt - Date.now()) : D.deadline ? Math.max(0, D.deadline - Date.now()) : 0,
    total: D.phase === "draw" ? D.total : D.phase === "choose" ? CHOOSE_MS : REVEAL_MS,
    found: D.found[pid] != null,
    players: D.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, score: D.sc[p] || 0, found: D.found[p] != null, gained: D.gained[p] || 0, dr: isDrawer(D, p) && (!secret || p === pid), voted: D.votes[p] != null && D.beauty[p] != null })),
    chat
  };
}

// Dessins à envoyer à un joueur qui arrive (ou à tous à la fin d'un duel). Pendant un duel,
// un dessinateur ne voit pas le dessin de son adversaire.
function opsFor(room, pid) {
  const D = room.dr;
  if (!D) return null;
  const hide = D.duel && (D.phase === "draw" || D.phase === "choose") ? D.drawers.indexOf(pid) : -1;
  const get = i => (D.cv[i] && (hide < 0 || hide === i) ? D.cv[i].ops : []);
  return D.duel ? { tid: D.tid, ops: get(0), ops2: get(1) } : { tid: D.tid, ops: get(0) };
}
// Pendant un duel : l'adversaire de ce dessinateur (à qui on ne relaie pas ses traits).
const opponent = (room, pid) => { const D = room.dr; return D && D.duel && D.phase === "draw" && isDrawer(D, pid) ? D.drawers.find(p => p !== pid) : null; };

module.exports = { newGame, vote, opsFor, opponent, canStart, choose, guess, draw, timeout, check, view, setOpt, defaults, MIN_PLAYERS, W, H, ROUNDS, TIMES };
