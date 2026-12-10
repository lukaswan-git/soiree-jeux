// Règles de Wajin Croquis (jeu de dessin à deviner), côté serveur.
// Chacun son tour, un joueur choisit un mot parmi 3 et le dessine ; les autres tapent leurs réponses dans le chat.
// Plus on trouve vite, plus on marque. Des lettres du mot se dévoilent au fil du chrono.
const WORDS = require("../dessins");

const MIN_PLAYERS = 2;
const CHOOSE_MS = 15000;   // temps pour choisir le mot
const REVEAL_MS = 6000;    // affichage du mot et des points entre deux tours
const W = 800, H = 600;    // taille de la toile (les coordonnées envoyées sont dans ce repère)
const ROUNDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], TIMES = [60, 80, 100, 120];
const MAX_POINTS = 60000;  // points de tracé gardés par dessin, au-delà on ignore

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
  return room.drOpt;
}
function setOpt(room, d) {
  const o = defaults(room);
  if (ROUNDS.includes(+d.rounds)) o.rounds = +d.rounds;
  if (TIMES.includes(+d.time)) o.time = +d.time;
  if (Array.isArray(d.cats)) { const c = WORDS.CATS.filter(x => d.cats.includes(x)); if (c.length) o.cats = c; }
}

function say(D, e) { D.chat.push(Object.assign({ n: ++D.msgN }, e)); if (D.chat.length > 80) D.chat.splice(0, D.chat.length - 80); }

function newGame(room) {
  const on = room.players.filter(p => p.on).map(p => p.pid);
  if (on.length < MIN_PLAYERS) return false;
  const o = defaults(room);
  const order = on.sort(() => Math.random() - .5);
  room.dr = {
    id: Date.now().toString(36), order, rounds: o.rounds, time: o.time, cats: o.cats.slice(), round: 1, turn: -1,
    sc: Object.fromEntries(order.map(p => [p, 0])), used: new Set(), chat: [], msgN: 0, phase: "choose", tidN: 0
  };
  nextTurn(room);
  return true;
}

function pickWords(D) {
  let pool = WORDS.filter(([w, c]) => D.cats.includes(c) && !D.used.has(w));
  if (pool.length < 3) { D.used.clear(); pool = WORDS.filter(([, c]) => D.cats.includes(c)); }
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0][0]);
  return out;
}

// Tour suivant : prochain joueur connecté de la manche, sinon manche suivante, sinon fin de partie.
function nextTurn(room) {
  const D = room.dr, on = id => (room.players.find(p => p.pid === id) || {}).on;
  for (;;) {
    D.turn++;
    if (D.turn >= D.order.length) { D.turn = 0; D.round++; }
    if (D.round > D.rounds) { D.phase = "end"; D.deadline = 0; D.drawer = null; say(D, { k: "sys", t: "Partie terminée !" }); return; }
    if (on(D.order[D.turn])) break;
    if (!D.order.some(on)) { D.phase = "end"; D.deadline = 0; return; }
  }
  D.drawer = D.order[D.turn];
  D.tid = D.id + "-" + (++D.tidN);
  D.phase = "choose"; D.choices = pickWords(D); D.word = null; D.ops = []; D.pts = 0;
  D.found = {}; D.gained = {}; D.hints = []; D.endAt = 0;
  D.deadline = Date.now() + CHOOSE_MS;
  const name = (room.players.find(p => p.pid === D.drawer) || {}).name || "?";
  say(D, { k: "sys", t: `Manche ${D.round}/${D.rounds} : ${name} choisit un mot.` });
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
  const name = (room.players.find(p => p.pid === D.drawer) || {}).name || "?";
  say(D, { k: "sys", t: `${name} dessine !` });
}

function endTurn(room, why) {
  const D = room.dr;
  if (D.phase !== "draw" && D.phase !== "choose") return;
  const nf = Object.keys(D.found).length;
  if (D.phase === "draw" && nf) {
    // Le dessinateur gagne des points pour chaque joueur qui a trouvé (bonus si tout le monde a trouvé).
    const guessers = D.order.filter(p => p !== D.drawer && (room.players.find(x => x.pid === p) || {}).on).length;
    const pts = nf * 50 + (nf >= guessers ? 50 : 0);
    D.sc[D.drawer] = (D.sc[D.drawer] || 0) + pts; D.gained[D.drawer] = pts;
  }
  if (D.word) say(D, { k: "word", t: `Le mot était : ${D.word}` });
  else if (why) say(D, { k: "sys", t: why });
  D.phase = "reveal"; D.deadline = Date.now() + REVEAL_MS;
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
  const dp = room.players.find(p => p.pid === D.drawer);
  if (!dp || !dp.on) return endTurn(room, "Le dessinateur est parti, on passe au suivant.");
  const guessers = D.order.filter(p => p !== D.drawer && (room.players.find(x => x.pid === p) || {}).on);
  if (D.phase === "draw" && guessers.length && guessers.every(p => D.found[p] != null)) endTurn(room);
}

function guess(room, pid, text) {
  const D = room.dr;
  if (!D) return "Pas de partie en cours.";
  const t = String(text ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
  if (!t) return null;
  const P = room.players.find(p => p.pid === pid) || {};
  // Pendant le dessin, le dessinateur et ceux qui ont trouvé discutent entre eux (les autres ne voient pas).
  if (D.phase === "draw" && (pid === D.drawer || D.found[pid] != null)) { say(D, { k: "msg", pid, name: P.name, t, sec: true }); return null; }
  if (D.phase === "draw") {
    const a = norm(t), b = norm(D.word);
    if (a === b) {
      const left = Math.max(0, D.endAt - Date.now()) / D.total, first = !Object.keys(D.found).length;
      const pts = Math.round((100 + 200 * left + (first ? 50 : 0)) / 10) * 10;
      D.found[pid] = pts; D.gained[pid] = pts; D.sc[pid] = (D.sc[pid] || 0) + pts;
      say(D, { k: "ok", pid, name: P.name, t: `${P.name} a trouvé le mot ! +${pts}` });
      return null;
    }
    say(D, { k: "msg", pid, name: P.name, t });
    if (b.length >= 4 && lev(a, b) <= (b.length >= 8 ? 2 : 1)) say(D, { k: "close", to: pid, t: `« ${t} » : tu y es presque !` });
    return null;
  }
  say(D, { k: "msg", pid, name: P.name, t });
  return null;
}

// Un trait du dessin. Seul le dessinateur peut dessiner, pendant son tour. Renvoie l'opération nettoyée à relayer, ou null.
const clampX = v => Math.max(-20, Math.min(W + 20, Math.round(+v || 0))), clampY = v => Math.max(-20, Math.min(H + 20, Math.round(+v || 0)));
const color = c => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : "#1b1b1b");
function draw(room, pid, op) {
  const D = room.dr;
  if (!D || D.phase !== "draw" || D.drawer !== pid || !op || typeof op !== "object") return null;
  const ops = D.ops;
  D.pts = D.pts || 0;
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
  if (op.t === "x") { D.ops = []; D.pts = 0; return { t: "x" }; }
  return null;
}

function view(room, pid) {
  const o = defaults(room), D = room.dr;
  if (!D) return { phase: "lobby", opt: o, cats: WORDS.CATS, catCount: Object.fromEntries(WORDS.CATS.map(c => [c, WORDS.filter(w => w[1] === c).length])) };
  const P = id => room.players.find(p => p.pid === id) || {};
  const knows = pid === D.drawer || D.found[pid] != null || D.phase === "reveal" || D.phase === "end";
  const w = D.word || "";
  const mask = D.word ? [...w].map((c, i) => (/[\s'-]/.test(c) ? c : knows || D.hints.includes(i) ? c : "_")) : [];
  const chat = D.chat.filter(e => (!e.to || e.to === pid) && (!e.sec || knows || e.pid === pid)).slice(-60)
    .map(e => ({ n: e.n, k: e.k, name: e.name, t: e.t, mine: e.pid === pid, sec: !!e.sec }));
  return {
    phase: D.phase, id: D.id, tid: D.tid, round: D.round, rounds: D.rounds, drawer: D.drawer, mine: D.drawer === pid,
    word: knows ? D.word : null, mask, nLetters: letters(w).length, choices: D.phase === "choose" && D.drawer === pid ? D.choices : [],
    left: D.phase === "draw" ? Math.max(0, D.endAt - Date.now()) : D.deadline ? Math.max(0, D.deadline - Date.now()) : 0,
    total: D.phase === "draw" ? D.total : D.phase === "choose" ? CHOOSE_MS : REVEAL_MS,
    found: D.found[pid] != null,
    players: D.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, score: D.sc[p] || 0, found: D.found[p] != null, gained: D.gained[p] || 0 })),
    chat
  };
}

module.exports = { newGame, choose, guess, draw, timeout, check, view, setOpt, defaults, MIN_PLAYERS, W, H, ROUNDS, TIMES };
