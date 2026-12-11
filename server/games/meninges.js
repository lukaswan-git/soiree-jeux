// Règles de Wajin Méninges (jeux de mots et de culture), côté serveur.
// Chaque épreuve est une série de questions que chacun enchaîne à son rythme, sur son écran, avant la fin du chrono.
// Deux familles : les séries à deux choix (masculin ou féminin, vraie ou fausse expression, dico ou pas dico,
// orthographe, le duo) et les séries à taper (titres détournés, expressions à compléter, mots à démêler, mot mystère,
// mot commun, alphabet à thème, petit bac). La dernière épreuve est la finale de A à Z, qui compte double.
const C = require("../meninges");

const CHOICE = ["genre", "expr", "dico", "ortho", "duo"];
const TYPED = ["titres", "trou", "demeler", "mystere", "commun", "alpha", "bac"];
const TYPES = [...CHOICE, ...TYPED];
const MIN_COUNT = 3, MAX_COUNT = 15;
const INTRO_MS = 4000, REVEAL_MS = 14000;
// Nombre de questions et durée de chaque épreuve.
const SET = {
  genre: [10, 40000], expr: [10, 50000], dico: [10, 40000], ortho: [10, 45000], duo: [10, 50000],
  titres: [8, 80000], trou: [10, 75000], demeler: [8, 75000], mystere: [6, 90000], commun: [6, 90000],
  alpha: [10, 90000], bac: [8, 80000], finale: [24, 100000]
};
const CLUE_MS = 5000;   // mot mystère : un nouvel indice toutes les 5 s
// Difficulté choisie dans le salon : temps de chaque manche, pause après une erreur, aides et malus.
const LEVELS = {
  facile: { t: 1.4, block: 500, hint: true },
  moyen: { t: 1, block: 1200 },
  difficile: { t: .75, block: 1500, nolen: true },
  extreme: { t: .55, block: 2000, nolen: true, malus: 10 }
};
const LEVEL_NAMES = { facile: "Facile", moyen: "Moyen", difficile: "Difficile", extreme: "Extrême" };
const lv = D => LEVELS[D.level] || LEVELS.moyen;
const dur = D => Math.round(SET[D.type][1] * lv(D).t / 1000) * 1000;
const PTS = { choice: 25, perfect: 50, typed: 50 };

const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/æ/g, "ae").toLowerCase()
  .replace(/^(l'|le |la |les |un |une |des )/, "").replace(/[^a-z0-9]/g, "");
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function defaults(room) {
  room.mnOpt = room.mnOpt || { count: 8, types: TYPES.slice(), level: "moyen" };
  if (!LEVELS[room.mnOpt.level]) room.mnOpt.level = "moyen";
  if (!(room.mnOpt.count >= MIN_COUNT)) room.mnOpt.count = 8;
  room.mnOpt.types = room.mnOpt.types.filter(t => TYPES.includes(t));
  if (!room.mnOpt.types.length) room.mnOpt.types = TYPES.slice();
  return room.mnOpt;
}
function setOpt(room, d) {
  const o = defaults(room), n = Math.round(+d.count);
  if (n >= MIN_COUNT && n <= MAX_COUNT) o.count = n;
  if (LEVELS[d.level]) o.level = d.level;
  if (Array.isArray(d.types)) { const t = TYPES.filter(x => d.types.includes(x)); if (t.length) o.types = t; }
}

// ---------- Tirage des questions ----------
// Prend n éléments pas encore vus dans cette salle (on recommence la liste quand tout a servi).
function take(type, list, n, key, used) {
  let pool = list.filter(x => !used.has(type + ":" + key(x)));
  if (pool.length < n) { for (const x of list) used.delete(type + ":" + key(x)); pool = list.slice(); }
  const out = shuffle(pool).slice(0, n);
  for (const x of out) used.add(type + ":" + key(x));
  return out;
}
const two = (good, bad) => { const g = Math.random() < .5; return { opts: g ? [good, bad] : [bad, good], a: g ? 0 : 1 }; };
function draw(type, used) {
  const [n] = SET[type];
  switch (type) {
    case "genre": return { items: take(type, C.GENRE, n, x => x[0], used).map(([w, g]) => ({ q: w, opts: ["Masculin", "Féminin"], a: g === "m" ? 0 : 1, ans: (g === "m" ? "un " : "une ") + w })) };
    case "expr": return { items: take(type, C.EXPR, n, x => x[0], used).map(([e, s, r]) => ({ q: "« " + e + " »", sub: "Pour dire : " + s, opts: ["Vraie", "Inventée"], a: r ? 0 : 1, ans: r ? "Vraie" : "Inventée" })) };
    case "dico": return { items: take(type, C.DICO, n, x => x[0], used).map(([w, r, s]) => ({ q: w, opts: ["Dico", "Pas dico"], a: r ? 0 : 1, ans: r ? "Dico : " + s : "Pas dico, mot inventé" })) };
    case "ortho": return { items: take(type, C.ORTHO, n, x => x[0], used).map(([g, b]) => Object.assign({ q: "Laquelle est bien écrite ?", ans: g, big: true }, two(g, b))) };
    case "duo": return { items: take(type, C.DUO, n, x => x[0], used).map(([q, g, b]) => Object.assign({ q, ans: g }, two(g, b))) };
    case "titres": return { items: take(type, C.TITRES, n, x => x[0], used).map(([d, t, alt, cat]) => ({ q: "« " + d + " »", tag: cat, ans: t, ok: [t, ...alt], loose: true })) };
    case "trou": return { items: take(type, C.TROU, n, x => x[0], used).map(([e, w, alt, s]) => ({ q: e, sub: "Pour dire : " + s, ans: w, ok: [w, ...alt], len: w.length, full: e.replace("___", w) })) };
    case "demeler": return { items: take(type, C.DEMELER, n, x => x[0], used).map(([w, syl, d]) => {
      let s = shuffle(syl.slice()); for (let t = 0; t < 5 && s.join() === syl.join(); t++) s = shuffle(s);
      return { syl: s, sub: d, ans: w, ok: [w], len: w.length };
    }) };
    case "mystere": return { items: take(type, C.MYSTERE, n, x => x[0], used).map(([w, alt, clues]) => ({ clues, ans: w, ok: [w, ...alt] })) };
    case "commun": return { items: take(type, C.COMMUN, n, x => x[0], used).map(([w, alt, lines]) => ({ lines: shuffle(lines.slice()), ans: w, ok: [w, ...alt, w + "s"] })) };
    case "alpha": {
      // Un thème pas encore vu, 10 mots au hasard remis dans l'ordre de l'alphabet.
      const [theme, all] = take(type, C.ALPHA, 1, x => x[0], used)[0], key = w => w.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      const words = shuffle(all.slice()).slice(0, n).sort((a, b) => key(a[0]).localeCompare(key(b[0])));
      return { theme, items: words.map(([w, d]) => ({ letter: w[0].normalize("NFD")[0].toUpperCase(), def: d, ans: w, ok: [w], len: w.length })) };
    }
    case "bac": {
      // Lettre et catégorie tirées au hasard, avec au moins 3 mots possibles ; une lettre ne revient pas deux fois.
      const cats = Object.keys(C.BAC), out = [], letters = new Set();
      for (let t = 0; out.length < n && t < 500; t++) {
        const cat = pick(cats), words = C.BAC[cat].split(", "), L = pick(words)[0].normalize("NFD")[0].toUpperCase();
        const ok = words.filter(w => w.normalize("NFD")[0].toUpperCase() === L);
        if (ok.length < 3 || letters.has(L) || (out.length && out[out.length - 1].tag === cat)) continue;
        letters.add(L);
        out.push({ letter: L, tag: cat, ok, ans: shuffle(ok.slice()).slice(0, 3).join(", "), bac: true });
      }
      return { items: out };
    }
    case "finale": return { items: Object.keys(C.FINALE).map(L => { const [w, d] = pick(C.FINALE[L]); return { letter: L, def: d, ans: w, ok: [w], len: w.length }; }).slice(0, n) };
  }
}
// Enchaînement : on fait tourner les types cochés dans un ordre mélangé, sans deux fois le même d'affilée. Finale à la fin.
function plan(types, n) {
  const out = [];
  while (out.length < n - 1) { const r = shuffle(types.slice()); if (out.length && r.length > 1 && r[0] === out[out.length - 1]) r.push(r.shift()); out.push(...r); }
  return [...out.slice(0, n - 1), "finale"];
}

function newGame(room) {
  const o = defaults(room), order = shuffle(room.players.filter(p => p.on).map(p => p.pid));
  if (!order.length) return "Il faut au moins 1 joueur.";
  room.mnUsed = room.mnUsed || new Set();
  room.mn = { id: Date.now().toString(36), order, sc: Object.fromEntries(order.map(p => [p, 0])), steps: plan(o.types, o.count), i: -1, level: o.level };
  next(room);
  return null;
}
const isOn = (room, id) => !!(room.players.find(p => p.pid === id) || {}).on;
const LABEL = {
  genre: "Masculin ou féminin ?", expr: "Vraie ou fausse expression", dico: "Dico ou pas dico ?", ortho: "Orthographe", duo: "Le duo",
  titres: "Titres détournés", trou: "Expressions à compléter", demeler: "Mots à démêler", mystere: "Mot mystère", commun: "Le mot commun",
  alpha: "Alphabet à thème", bac: "Petit bac", finale: "Finale de A à Z"
};

function next(room) {
  const D = room.mn;
  D.i++;
  if (D.i >= D.steps.length) { D.phase = "end"; D.deadline = 0; return; }
  D.type = D.steps[D.i]; D.pz = draw(D.type, room.mnUsed); D.final = D.type === "finale";
  D.P = {}; D.gained = {};
  D.phase = "intro"; D.deadline = Date.now() + INTRO_MS;
}
function play(room) {
  const D = room.mn, now = Date.now();
  D.phase = "play"; D.start = now; D.total = dur(D); D.endAt = now + D.total; D.deadline = D.endAt;
  for (const p of D.order) ps(D, p).at = now;
}
// État d'un joueur dans l'épreuve : question en cours, résultats, points.
function ps(D, pid) {
  if (!D.P[pid]) D.P[pid] = { k: 0, at: D.start || Date.now(), res: [], pts: 0, block: 0, fb: null, tries: 0, done: false };
  return D.P[pid];
}
const mult = D => D.final ? 2 : 1;
function addPts(D, pid, v) { if (!v) return; const P = ps(D, pid); P.pts += v; D.gained[pid] = (D.gained[pid] || 0) + v; D.sc[pid] = (D.sc[pid] || 0) + v; }
function advance(D, pid, r) {
  const P = ps(D, pid), n = D.pz.items.length;
  P.res.push(r); P.k++; P.at = Date.now(); P.fb = null; P.tries = 0;
  if (P.k >= n) {
    P.done = true;
    if (CHOICE.includes(D.type) && P.res.every(x => x === 1)) { addPts(D, pid, PTS.perfect * mult(D)); P.perfect = true; }
  }
}

function timeout(room) {
  const D = room.mn;
  if (!D) return;
  if (D.phase === "intro") return play(room);
  if (D.phase === "reveal") return next(room);
  if (D.phase === "play" && Date.now() >= D.endAt - 50) reveal(room);
}
function reveal(room) {
  const D = room.mn;
  D.phase = "reveal"; D.deadline = Date.now() + REVEAL_MS;
}

// Chaque mise à jour : nouveaux venus ajoutés, épreuve finie dès que tous les joueurs connectés ont fini leur série.
function check(room) {
  const D = room.mn;
  if (!D) return;
  for (const p of room.players) if (p.on && !D.order.includes(p.pid)) { D.order.push(p.pid); D.sc[p.pid] = D.sc[p.pid] || 0; }
  if (D.phase !== "play") return;
  const live = D.order.filter(p => isOn(room, p));
  if (live.length && live.every(p => D.P[p] && D.P[p].done)) reveal(room);
}

// ---------- Réponses ----------
function okText(it, t) {
  const a = norm(t);
  if (!a) return false;
  return (it.ok || [it.ans]).some(x => {
    const b = norm(x);
    if (a === b) return true;
    // Titres longs : une ou deux fautes de frappe passent.
    return it.loose && b.length >= 10 && lev(a, b) <= (b.length >= 18 ? 3 : 2);
  });
}
const close = (it, t) => { const a = norm(t); return (it.ok || [it.ans]).some(x => { const b = norm(x); return b.length >= 4 && a !== b && lev(a, b) <= (b.length >= 8 ? 2 : 1); }); };
const mysteryClues = P => Math.min(6, 1 + Math.floor((Date.now() - P.at) / CLUE_MS));
// Mot commun : une expression de plus toutes les 6 s (5 au total).
const LINE_MS = 6000;
const communLines = P => Math.min(5, 1 + Math.floor((Date.now() - P.at) / LINE_MS));

// Séries à deux choix : { k, i } (k = numéro de la question, pour ignorer un double clic).
function choose(room, pid, d) {
  const D = room.mn;
  if (!D || D.phase !== "play" || !CHOICE.includes(D.type) || !d || typeof d !== "object") return "Pas de choix à faire maintenant.";
  const P = ps(D, pid), it = D.pz.items[P.k];
  if (P.done || !it || +d.k !== P.k) return null;
  if (Date.now() < P.block) return null;
  const i = +d.i; if (i !== 0 && i !== 1) return "Choix inconnu.";
  const good = i === it.a;
  if (good) addPts(D, pid, PTS.choice * mult(D)); else { P.block = Date.now() + lv(D).block; if (lv(D).malus) addPts(D, pid, -lv(D).malus * mult(D)); }
  P.last = { k: P.k, i, good, ans: it.ans };
  advance(D, pid, good ? 1 : 0);
  return null;
}
// Séries à taper : réponse libre pour la question en cours.
function answer(room, pid, text) {
  const D = room.mn;
  if (!D || D.phase !== "play" || !(TYPED.includes(D.type) || D.type === "finale")) return "Pas de réponse à donner maintenant.";
  const P = ps(D, pid), it = D.pz.items[P.k];
  if (P.done || !it) return null;
  const t = String(text ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
  if (!t) return null;
  if (it.bac ? it.ok.some(x => norm(x) === norm(t)) : okText(it, t)) {
    const base = D.type === "mystere" ? 30 + 10 * (6 - mysteryClues(P)) : D.type === "commun" ? [100, 80, 60, 45, 30][communLines(P) - 1] : PTS.typed;
    addPts(D, pid, base * mult(D));
    if (it.bac) (P.words = P.words || [])[P.k] = t;
    P.last = { k: P.k, good: true, ans: it.bac ? t : it.ans };
    advance(D, pid, 1);
    return null;
  }
  P.tries++;
  P.fb = { t, close: close(it, t), n: P.tries };
  return null;
}
function pass(room, pid) {
  const D = room.mn;
  if (!D || D.phase !== "play" || CHOICE.includes(D.type)) return "Rien à passer.";
  const P = ps(D, pid);
  if (P.done) return null;
  if (lv(D).malus) addPts(D, pid, -lv(D).malus * mult(D));
  P.last = { k: P.k, good: false, pass: true, ans: D.pz.items[P.k].ans };
  advance(D, pid, 0);
  return null;
}

// ---------- Ce que voit chaque joueur ----------
// Question en cours, sans la réponse.
function itemView(D, it, P) {
  const o = {};
  for (const k of ["q", "sub", "opts", "tag", "syl", "lines", "letter", "def", "len", "big", "bac"]) if (it[k] !== undefined) o[k] = it[k];
  if (lv(D).nolen) delete o.len;
  // Facile : on donne la première lettre de la réponse quand elle n'est pas déjà affichée.
  if (lv(D).hint && !it.letter && !it.opts) o.first = it.ans[0].toUpperCase();
  if (D.type === "mystere") o.clues = it.clues; // affichés un par un côté client (les points, eux, sont comptés ici)
  return o;
}
// Récapitulatif de la manche : chaque question, sa réponse et ce que j'ai fait.
function recap(D, pid) {
  const P = D.P[pid] || { res: [] };
  return D.pz.items.map((it, i) => {
    const own = it.bac && P.words && P.words[i];
    if (it.bac) return { q: it.letter + " · " + it.tag, a: own ? own + "" : "ex. : " + it.ans, r: i < P.res.length ? P.res[i] : null };
    const q = it.q && !it.big ? it.q : it.letter ? it.letter + " · " + it.def : it.syl ? it.syl.join(" · ") : it.clues ? it.clues.join(", ") : it.lines ? it.lines[0] + "…" : it.tag ? it.tag : it.opts.join(" / ");
    return { q, a: it.full || it.ans, r: i < P.res.length ? P.res[i] : null };
  });
}
function view(room, pid) {
  const o = defaults(room), D = room.mn;
  if (!D) return { phase: "lobby", opt: o, types: TYPES, levels: LEVEL_NAMES, min: MIN_COUNT, max: MAX_COUNT, labels: LABEL };
  const Pl = id => room.players.find(p => p.pid === id) || {}, open = D.phase === "reveal";
  const n = D.pz ? D.pz.items.length : 0, me = D.phase === "play" ? ps(D, pid) : D.P && D.P[pid];
  const out = {
    phase: D.phase, id: D.id, i: D.i, n: D.steps.length, steps: D.steps, type: D.type, final: D.final, label: D.type ? LABEL[D.type] : "",
    left: D.deadline ? Math.max(0, D.deadline - Date.now()) : 0,
    total: D.phase === "play" ? D.total : D.phase === "intro" ? INTRO_MS : REVEAL_MS,
    count: n, dur: D.type ? dur(D) : 0, level: D.level, levelName: LEVEL_NAMES[D.level] || "Moyen", malus: lv(D).malus || 0, theme: D.pz && D.pz.theme, choice: CHOICE.includes(D.type), labels: LABEL,
    players: D.order.map(p => { const P = D.P && D.P[p]; return { pid: p, name: Pl(p).name || "?", av: Pl(p).av, on: !!Pl(p).on, score: D.sc[p] || 0, k: P ? P.k : 0, done: !!(P && P.done), gained: (D.gained && D.gained[p]) || 0 }; })
  };
  if (D.phase === "play" && me) {
    const it = D.pz.items[me.k];
    out.me = { k: me.k, res: me.res, done: me.done, pts: me.pts, perfect: !!me.perfect, block: Math.max(0, me.block - Date.now()), fb: me.fb, last: me.last || null, el: Date.now() - me.at };
    out.item = it && !me.done ? itemView(D, it, me) : null;
    if (process.env.MN_TEST && it) out.test = { a: it.a, ans: it.bac ? it.ok[0] : it.ans };
  }
  if (open) out.recap = recap(D, pid), out.me = me ? { pts: me.pts, perfect: !!me.perfect, res: me.res } : { pts: 0, res: [] };
  return out;
}

module.exports = { newGame, timeout, check, answer, choose, pass, view, setOpt, defaults, TYPES, CHOICE, TYPED, LABEL };
