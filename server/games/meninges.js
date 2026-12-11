// Règles de Wajin Méninges (jeu de culture à épreuves), côté serveur.
// Tout le monde reçoit la même épreuve en même temps et répond sur son écran, sans voir les réponses des autres.
// Types d'épreuves : énigme ou charade, logique, 4 images 1 mot, émoji-film, le bon ordre, plus ou moins,
// image floue, mémoire. La dernière épreuve compte double.
const C = require("../meninges");

const TYPES = ["enigme", "logique", "images", "film", "ordre", "plusmoins", "floue", "memoire"];
const COUNTS = [6, 9, 12];
const INTRO_MS = 3500, REVEAL_MS = 9000;
const MS = { enigme: 60000, logique: 30000, images: 60000, film: 60000, ordre: 45000, plusmoins: 30000, floue: 45000, memoire: 26000 };
const STEP_IMG = 8000;        // 4 images et émoji-film : une nouvelle image toutes les 8 s
const GIFTS = [36000, 48000]; // 4 images : lettres offertes
const HINT_AT = 30000;        // énigme : indice pour tout le monde
const MEMO_SHOW = 6000;       // mémoire : temps pour retenir la grille
const RANK_PTS = [200, 150, 120, 100, 80, 60, 50, 40, 30, 20];

const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").toLowerCase()
  .replace(/^(l'|le |la |les |un |une |des |the )/, "").replace(/[^a-z0-9]/g, "");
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
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];

function defaults(room) {
  room.mnOpt = room.mnOpt || { count: 9, types: TYPES.slice() };
  return room.mnOpt;
}
function setOpt(room, d) {
  const o = defaults(room);
  if (COUNTS.includes(+d.count)) o.count = +d.count;
  if (Array.isArray(d.types)) { const t = TYPES.filter(x => d.types.includes(x)); if (t.length) o.types = t; }
}

// ---------- Tirage des épreuves ----------
// Grille logique dessinée : formes, nombres et couleurs suivent une règle, la dernière case manque.
function matrix() {
  const sh = shuffle([0, 1, 2]), col = shuffle([0, 1, 2, 3]).slice(0, 3), v = Math.random() < .5;
  const cell = (r, c) => v ? { s: sh[(r + c) % 3], n: r + 1, k: col[sh[(r + c) % 3]] } : { s: sh[c], n: (r + c) % 3 + 1, k: col[r] };
  const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(cell(r, c));
  const good = cells[8], key = x => x.s + "-" + x.n + "-" + x.k, seen = new Set([key(good)]), opts = [good];
  const tries = [x => ({ ...x, s: (x.s + 1) % 3, k: v ? col[(x.s + 1) % 3] : x.k }), x => ({ ...x, n: x.n % 3 + 1 }), x => ({ ...x, k: [0, 1, 2, 3].find(k => k !== x.k && !col.includes(k)) ?? (x.k + 1) % 4 }),
    x => ({ ...x, s: (x.s + 2) % 3 }), x => ({ ...x, n: (x.n + 1) % 3 + 1 }), x => ({ ...x, s: (x.s + 1) % 3, n: x.n % 3 + 1 })];
  for (const f of tries) { if (opts.length >= 4) break; const o = f(good); if (!seen.has(key(o))) { seen.add(key(o)); opts.push(o); } }
  const order = shuffle([0, 1, 2, 3]);
  return { mx: cells.slice(0, 8), choices: order.map(i => opts[i]), a: order.indexOf(0), expl: v ? "Chaque forme apparaît une fois par ligne, et chaque ligne a une forme de plus." : "Chaque colonne garde sa forme, chaque ligne sa couleur, et le nombre avance d'un cran." };
}
function draw(type, used) {
  const take = (list, key) => {
    let pool = list.filter(x => !used.has(type + ":" + key(x)));
    if (!pool.length) { for (const x of list) used.delete(type + ":" + key(x)); pool = list.slice(); }
    const x = pick(pool); used.add(type + ":" + key(x)); return x;
  };
  if (type === "enigme") { const [q, a, alt, hint, ch] = take(C.ENIGMES, x => x[1]); return { q: q.split("|"), a, ok: [a, ...alt], hint, ch: !!ch }; }
  if (type === "logique") {
    if (Math.random() < .4) return Object.assign({ q: "Quelle case complète la grille ?" }, matrix());
    const [q, seq, ch, a, expl] = take(C.LOGIQUE, x => x[0] + x[1]); const order = shuffle([0, 1, 2, 3]);
    return { q, seq, choices: order.map(i => ch[i]), a: order.indexOf(a), expl };
  }
  if (type === "images") {
    const [w, e, expl] = take(C.IMAGES, x => x[0]), n = Math.max(12, w.length + 6 + (w.length % 2));
    const L = [...w]; const AB = "AEIOULNRSTMCPBDG"; while (L.length < n) L.push(pick(AB));
    return { a: w, imgs: e.map(C.code), letters: shuffle(L), expl };
  }
  if (type === "film") { const [t, alt, e, cat] = take(C.FILMS, x => x[0]); return { a: t, ok: [t, ...alt], imgs: e.map(C.code), cat, words: t.split(/[\s-]+/).length }; }
  if (type === "ordre") { const [q, items] = take(C.ORDRE, x => x[1][0][1]); const order = shuffle([0, 1, 2, 3]); return { q, items: order.map(i => items[i]), good: [0, 1, 2, 3].sort((x, y) => items[order[x]][2] - items[order[y]][2]) }; }
  if (type === "plusmoins") { const [q, a, unit, min, max, step, shown] = take(C.PLUSMOINS, x => x[0]); return { q, a, unit, min, max, step, shown: shown || null }; }
  if (type === "floue") { const [a, alt, e, cat] = take(C.FLOUES, x => x[0]); return { a, ok: [a, ...alt], img: C.code(e), cat }; }
  if (type === "memoire") {
    const p = shuffle(C.MEMO.slice()), grid = p.slice(0, 12), at = Math.floor(Math.random() * 12), grid2 = grid.slice();
    grid2[at] = p[12];
    return { grid: grid.map(C.code), grid2: grid2.map(C.code), a: at };
  }
}
// Enchaînement : on fait tourner les types cochés dans un ordre mélangé, sans deux fois le même d'affilée.
function plan(types, n) {
  const out = [];
  while (out.length < n) { const r = shuffle(types.slice()); if (out.length && r.length > 1 && r[0] === out[out.length - 1]) r.push(r.shift()); out.push(...r); }
  return out.slice(0, n);
}

function newGame(room) {
  const o = defaults(room), order = shuffle(room.players.filter(p => p.on).map(p => p.pid));
  if (!order.length) return "Il faut au moins 1 joueur.";
  room.mnUsed = room.mnUsed || new Set();
  room.mn = { id: Date.now().toString(36), order, sc: Object.fromEntries(order.map(p => [p, 0])), steps: plan(o.types, o.count), i: -1, feed: [], feedN: 0 };
  next(room);
  return null;
}
const nm = (room, id) => (room.players.find(p => p.pid === id) || {}).name || "?";
const isOn = (room, id) => !!(room.players.find(p => p.pid === id) || {}).on;
function say(D, e) { D.feed.push(Object.assign({ n: ++D.feedN }, e)); if (D.feed.length > 40) D.feed.splice(0, D.feed.length - 40); }

function next(room) {
  const D = room.mn;
  D.i++;
  if (D.i >= D.steps.length) { D.phase = "end"; D.deadline = 0; say(D, { k: "sys", t: "Partie terminée !" }); return; }
  D.type = D.steps[D.i]; D.pz = draw(D.type, room.mnUsed); D.final = D.i === D.steps.length - 1;
  D.ans = {}; D.gained = {}; D.res = null;
  D.phase = "intro"; D.deadline = Date.now() + INTRO_MS;
  say(D, { k: "step", t: `Étape ${D.i + 1} : ${label(D)}${D.final ? " (finale, points doublés)" : ""}` });
}
function label(D) {
  return { enigme: D.pz && D.pz.ch ? "charade du Hibou" : "énigme du Hibou", logique: "logique", images: "4 images, 1 mot", film: "émoji-film", ordre: "le bon ordre", plusmoins: "plus ou moins", floue: "image floue", memoire: "mémoire" }[D.type];
}
function play(room) {
  const D = room.mn;
  D.phase = "play"; D.start = Date.now(); D.total = MS[D.type]; D.endAt = D.start + D.total;
  const ev = [];
  if (D.type === "images" || D.type === "film") ev.push(STEP_IMG, STEP_IMG * 2, STEP_IMG * 3);
  if (D.type === "images") ev.push(...GIFTS);
  if (D.type === "enigme") ev.push(HINT_AT);
  if (D.type === "memoire") ev.push(MEMO_SHOW);
  D.events = ev.map(t => D.start + t);
  D.deadline = D.events.length ? D.events[0] : D.endAt;
}
const el = D => Date.now() - D.start;
// Lettres offertes (4 images) : positions dévoilées à tout le monde.
function gifts(D) {
  if (D.type !== "images" || D.phase !== "play") return [];
  const n = GIFTS.filter(t => el(D) >= t - 50).length, w = D.pz.a;
  // Positions fixes pour la manche : la 2e lettre, puis l'avant-dernière.
  return [1, w.length - 2].slice(0, n).map(i => ({ i, l: w[i] }));
}
// Points d'une bonne réponse : 100, plus un bonus de vitesse jusqu'à 100. Finale : ×2.
const speedPts = (D, at) => Math.round((100 + 100 * Math.max(0, D.endAt - at) / D.total) / 10) * 10 * (D.final ? 2 : 1);

function timeout(room) {
  const D = room.mn;
  if (!D) return;
  if (D.phase === "intro") return play(room);
  if (D.phase === "reveal") return next(room);
  if (D.phase !== "play") return;
  const now = Date.now();
  while (D.events.length && D.events[0] <= now + 50) {
    const t = D.events.shift() - D.start;
    if (D.type === "enigme" && t === HINT_AT) say(D, { k: "hint", t: "💡 Indice dévoilé pour tout le monde" });
    if (D.type === "images" && GIFTS.includes(t)) say(D, { k: "hint", t: "💡 Une lettre est offerte" });
  }
  if (now >= D.endAt - 50) return reveal(room);
  D.deadline = D.events.length ? D.events[0] : D.endAt;
}

// Fin de l'épreuve : on calcule les points des réponses données une seule fois (logique, ordre, plus ou moins, mémoire).
function reveal(room) {
  const D = room.mn, pz = D.pz, mult = D.final ? 2 : 1, add = (p, v) => { if (!v) return; D.gained[p] = (D.gained[p] || 0) + v; D.sc[p] = (D.sc[p] || 0) + v; };
  if (D.type === "logique" || D.type === "memoire") for (const [p, a] of Object.entries(D.ans)) if (a.v === pz.a) add(p, speedPts(D, a.at));
  if (D.type === "ordre") for (const [p, a] of Object.entries(D.ans)) {
    const ok = a.v.filter((x, i) => x === pz.good[i]).length;
    add(p, (ok * 40 + (ok === 4 ? 40 : 0)) * mult); a.ok = ok;
  }
  if (D.type === "plusmoins") {
    const list = Object.entries(D.ans).map(([p, a]) => ({ p, v: a.v, d: Math.abs(a.v - pz.a) })).sort((x, y) => x.d - y.d);
    let rank = 0;
    list.forEach((x, i) => { if (i && x.d > list[i - 1].d) rank = i; x.rank = rank; add(x.p, ((RANK_PTS[rank] || 10) + (x.d === 0 ? 50 : 0)) * mult); });
    D.res = { guesses: list.map(x => ({ pid: x.p, v: x.v, d: x.d })) };
  }
  D.phase = "reveal"; D.deadline = Date.now() + REVEAL_MS;
  if (D.type !== "ordre" && D.type !== "memoire") say(D, { k: "sys", t: "Réponse : " + answerText(D) });
}
function answerText(D) {
  const pz = D.pz;
  if (D.type === "logique") return pz.mx ? "la case " + "ABCD"[pz.a] : pz.choices[pz.a];
  if (D.type === "ordre") return pz.good.map(i => pz.items[i][1]).join(", ");
  if (D.type === "plusmoins") return (pz.shown || pz.a.toLocaleString("fr-FR")) + (pz.unit ? " " + pz.unit : "");
  if (D.type === "memoire") return "la case " + (pz.a + 1);
  return String(pz.a);
}

// Chaque mise à jour : nouveaux venus ajoutés, épreuve finie dès que tous les joueurs connectés ont répondu.
function check(room) {
  const D = room.mn;
  if (!D) return;
  for (const p of room.players) if (p.on && !D.order.includes(p.pid)) { D.order.push(p.pid); D.sc[p.pid] = D.sc[p.pid] || 0; }
  if (D.phase !== "play") return;
  const live = D.order.filter(p => isOn(room, p));
  if (live.length && live.every(p => D.ans[p] && D.ans[p].done)) reveal(room);
}

// ---------- Réponses ----------
const okText = (D, t) => { const a = norm(t); return (D.pz.ok || [D.pz.a]).some(x => norm(x) === a); };
const close = (D, t) => { const a = norm(t); return (D.pz.ok || [D.pz.a]).some(x => { const b = norm(x); return b.length >= 4 && lev(a, b) <= (b.length >= 8 ? 2 : 1); }); };
function found(room, pid) {
  const D = room.mn, at = Date.now(), pts = speedPts(D, at);
  D.ans[pid] = { done: true, ok: true, at, fb: null };
  D.gained[pid] = pts; D.sc[pid] = (D.sc[pid] || 0) + pts;
  say(D, { k: "ok", t: `${nm(room, pid)} a trouvé en ${Math.max(1, Math.round((at - D.start) / 1000))} s ! +${pts}` });
}
// Réponse tapée (énigme, émoji-film, image floue) ou mot formé avec les lettres (4 images).
function answer(room, pid, text) {
  const D = room.mn;
  if (!D || D.phase !== "play" || !["enigme", "images", "film", "floue"].includes(D.type)) return "Pas de réponse à donner maintenant.";
  if (D.ans[pid] && D.ans[pid].done) return null;
  const t = String(text ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
  if (!t) return null;
  const ok = D.type === "images" ? norm(t).toUpperCase() === D.pz.a : okText(D, t);
  if (ok) { found(room, pid); return null; }
  const tries = ((D.ans[pid] && D.ans[pid].tries) || 0) + 1;
  D.ans[pid] = { done: false, tries, fb: { t, close: D.type !== "images" && close(D, t), n: tries } };
  return null;
}
// Réponse unique (logique : choix, mémoire : case, ordre : liste) ; plus ou moins : modifiable jusqu'à la fin.
function submit(room, pid, v) {
  const D = room.mn;
  if (!D || D.phase !== "play") return "Pas de réponse à donner maintenant.";
  const now = Date.now();
  if (D.type === "plusmoins") {
    const x = Math.round(+v);
    if (!Number.isFinite(x)) return "Nombre invalide.";
    const had = D.ans[pid];
    D.ans[pid] = { done: false, v: Math.max(D.pz.min, Math.min(D.pz.max, x)), at: now };
    if (!had) say(D, { k: "sys", t: `${nm(room, pid)} a proposé un nombre.` });
    return null;
  }
  if (D.ans[pid] && D.ans[pid].done) return "Tu as déjà répondu.";
  if (D.type === "logique") { const i = +v; if (!(i >= 0 && i < 4)) return "Choix inconnu."; D.ans[pid] = { done: true, v: i, at: now }; }
  else if (D.type === "memoire") {
    if (now - D.start < MEMO_SHOW - 100) return "Attends que la grille change.";
    const i = +v; if (!(i >= 0 && i < 12)) return "Case inconnue."; D.ans[pid] = { done: true, v: i, at: now };
  } else if (D.type === "ordre") {
    if (!Array.isArray(v) || v.length !== 4 || new Set(v.map(Number)).size !== 4 || v.some(x => !(+x >= 0 && +x < 4))) return "Ordre invalide.";
    D.ans[pid] = { done: true, v: v.map(Number), at: now };
  } else return "Pas de réponse à donner maintenant.";
  say(D, { k: "sys", t: `${nm(room, pid)} a répondu.` });
  return null;
}
// Plus ou moins : « Je valide » termine pour soi (l'épreuve s'arrête plus tôt si tout le monde a validé).
function lock(room, pid) {
  const D = room.mn;
  if (!D || D.phase !== "play" || D.type !== "plusmoins" || !D.ans[pid]) return "Propose d'abord un nombre.";
  D.ans[pid].done = true;
  return null;
}

// ---------- Ce que voit chaque joueur ----------
function puzzle(D, pid) {
  const pz = D.pz, t = D.phase === "play" ? el(D) : 0, open = D.phase === "reveal" || D.phase === "end";
  const shown = n => (open ? 4 : D.phase === "play" ? Math.min(4, 1 + Math.floor((t + 50) / STEP_IMG)) : 0);
  switch (D.type) {
    case "enigme": return { q: pz.q, ch: pz.ch, hint: open || t >= HINT_AT - 50 ? pz.hint : null };
    case "logique": return pz.mx ? { q: pz.q, mx: pz.mx, choices: pz.choices } : { q: pz.q, seq: pz.seq, choices: pz.choices };
    case "images": return { imgs: pz.imgs.slice(0, shown()), len: pz.a.length, letters: pz.letters, gifts: gifts(D) };
    case "film": return { imgs: pz.imgs.slice(0, shown()), cat: pz.cat, words: pz.words };
    case "ordre": return { q: pz.q, items: pz.items.map(x => ({ e: C.code(x[0]), l: x[1] })) };
    case "plusmoins": return { q: pz.q, unit: pz.unit, min: pz.min, max: pz.max, step: pz.step };
    case "floue": return { img: D.phase === "intro" ? null : pz.img, cat: pz.cat };
    case "memoire": { if (D.phase === "intro") return {}; const show = !open && t < MEMO_SHOW - 50; return { stage: show ? "show" : "find", grid: show ? pz.grid : pz.grid2, showLeft: show ? MEMO_SHOW - t : 0 }; }
  }
}
function revealData(D) {
  const pz = D.pz;
  const r = { text: answerText(D), type: D.type };
  if (D.type === "enigme") r.hint = pz.hint;
  if (D.type === "logique") { r.a = pz.a; r.expl = pz.expl; r.choices = pz.choices; r.mx = !!pz.mx; if (pz.mx) r.text = "La case " + "ABCD"[pz.a]; }
  if (D.type === "ordre") r.text = "Le bon ordre";
  if (D.type === "memoire") r.text = "";
  if (D.type === "images") { r.expl = pz.expl; r.imgs = pz.imgs; }
  if (D.type === "film") { r.imgs = pz.imgs; r.cat = pz.cat; }
  if (D.type === "ordre") r.items = pz.good.map(i => ({ e: C.code(pz.items[i][0]), l: pz.items[i][1], v: pz.items[i][3] }));
  if (D.type === "plusmoins") { r.a = pz.a; r.min = pz.min; r.max = pz.max; r.unit = pz.unit; r.guesses = (D.res && D.res.guesses) || []; }
  if (D.type === "floue") r.img = pz.img;
  if (D.type === "memoire") { r.a = pz.a; r.before = pz.grid; r.after = pz.grid2; }
  return r;
}
function view(room, pid) {
  const o = defaults(room), D = room.mn;
  if (!D) return { phase: "lobby", opt: o, types: TYPES, counts: COUNTS, sizes: { enigme: C.ENIGMES.length, logique: C.LOGIQUE.length, images: C.IMAGES.length, film: C.FILMS.length, ordre: C.ORDRE.length, plusmoins: C.PLUSMOINS.length, floue: C.FLOUES.length, memoire: "∞" } };
  const P = id => room.players.find(p => p.pid === id) || {}, open = D.phase === "reveal" || D.phase === "end";
  const a = D.ans && D.ans[pid];
  return {
    phase: D.phase, id: D.id, i: D.i, n: D.steps.length, steps: D.steps, type: D.type, final: D.final, label: D.type ? label(D) : "",
    left: D.phase === "play" ? Math.max(0, D.endAt - Date.now()) : D.deadline ? Math.max(0, D.deadline - Date.now()) : 0,
    total: D.phase === "play" ? D.total : D.phase === "intro" ? INTRO_MS : REVEAL_MS,
    elapsed: D.phase === "play" ? el(D) : 0,
    pz: D.phase === "end" ? null : puzzle(D, pid),
    me: a ? { done: !!a.done, ok: open || ["enigme", "images", "film", "floue"].includes(D.type) ? !!a.ok || (open && D.gained[pid] > 0) : null, v: a.v ?? null, fb: a.fb || null } : null,
    reveal: open && D.phase !== "end" ? revealData(D) : null,
    players: D.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, score: D.sc[p] || 0, done: !!(D.ans[p] && D.ans[p].done), gained: open ? D.gained[p] || 0 : (D.gained[p] || 0) })),
    feed: D.feed.slice(-14),
    // Tests automatiques seulement (MN_TEST=1) : la réponse, pour finir une épreuve sans attendre.
    test: process.env.MN_TEST && D.pz ? { a: D.pz.a, good: D.pz.good } : undefined
  };
}

module.exports = { newGame, timeout, check, answer, submit, lock, view, setOpt, defaults, TYPES, COUNTS };
