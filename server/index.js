// Serveur du site : il sert les pages (dossier public/) et gère les parties en temps réel.
const fs = require("fs");
const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const imposteur = require("./games/imposteur");
const wajin = require("./games/wajin");
const bloks = require("./games/bloks");
const uno = require("./games/uno");
const croquis = require("./games/croquis");
const meninges = require("./games/meninges");
const motcache = require("./games/motcache");
const tarot = require("./games/tarot");
const music = require("./music");
const WORDS = require("./words");

const PUBLIC = path.join(__dirname, "..", "public");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(PUBLIC));
app.get("/health", (req, res) => res.send("ok"));

// Avatars personnalisés : toutes les images déposées dans public/avatars/ sont proposées automatiquement.
const AV_DIR = path.join(PUBLIC, "avatars");
function customAvatars() {
  try { return fs.readdirSync(AV_DIR).filter(f => /^[\w.-]+\.(png|jpe?g|webp|gif)$/i.test(f)).sort(); } catch (e) { return []; }
}
const AVATARS = customAvatars();
const validAv = a => typeof a === "string" && a.startsWith("img:") && AVATARS.includes(a.slice(4));
app.get("/api/avatars", (req, res) => res.json(AVATARS));
app.get("/api/words", (req, res) => res.json(WORDS));

const MAX_PLAYERS = { imp: 10, wk: wajin.MAX_PLAYERS, bk: 4, uno: uno.MAX_PLAYERS, dr: 12, mn: 12, mc: motcache.MAX_PLAYERS, ta: tarot.MAX_PLAYERS };
const rooms = new Map(); // code -> partie

const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, n);
const validPid = s => typeof s === "string" && /^[a-z0-9]{8,32}$/.test(s);

function newCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(""); } while (rooms.has(c));
  return c;
}

// Un avatar libre au hasard parmi les images (si toutes sont prises, on en réutilise une).
function freeAvatar(room) {
  const used = new Set(room.players.filter(p => p.on).map(p => p.av));
  const free = AVATARS.filter(f => !used.has("img:" + f));
  const pool = free.length ? free : AVATARS;
  return pool.length ? "img:" + pool[Math.floor(Math.random() * pool.length)] : null;
}

function ensureHost(room) {
  const h = room.players.find(p => p.pid === room.host);
  if (!h || !h.on) { const next = room.players.find(p => p.on); if (next) room.host = next.pid; }
}

// Chrono du tour : 40 secondes par indice, sinon le joueur passe son tour.
function scheduleTurn(room) {
  const c = imposteur.compute(room);
  const cur = c.phase === "clues" ? c.cur + ":" + c.round + ":" + room.g.id : null;
  if (room.turn && room.turn.key === cur) return;
  if (room.turn) clearTimeout(room.turn.t);
  room.turn = null;
  if (!cur) return;
  const pid = c.cur;
  room.turn = { key: cur, pid, deadline: Date.now() + imposteur.TURN_MS, t: setTimeout(() => { room.turn = null; if (imposteur.skip(room, pid)) broadcast(room); }, imposteur.TURN_MS) };
}

// Wajin King : une seule minuterie par partie, recalée à chaque changement.
function scheduleWk(room) {
  clearTimeout(room.wkT);
  const field = room.kind === "bk" ? "bk" : room.kind === "uno" ? "uno" : room.kind === "dr" ? "dr" : room.kind === "mn" ? "mn" : room.kind === "mc" ? "mc" : room.kind === "ta" ? "ta" : "wk", eng = room.kind === "bk" ? bloks : room.kind === "uno" ? uno : room.kind === "dr" ? croquis : room.kind === "mn" ? meninges : room.kind === "mc" ? motcache : room.kind === "ta" ? tarot : wajin;
  const W = room[field];
  // Uno : la bulle à chiffres a son propre minuteur, on se réveille au plus tôt des deux.
  const at = () => Math.min(W.deadline || Infinity, (W.duel && W.duel.until) || Infinity);
  if (!W || at() === Infinity) return;
  room.wkT = setTimeout(() => {
    if (room[field] !== W || at() === Infinity) return;
    if (Date.now() < at() - 50) return scheduleWk(room);
    eng.timeout(room); broadcast(room);
  }, Math.max(0, at() - Date.now()) + 150);
}

function broadcast(room) {
  if (room.kind === "uno") uno.autoDraw(room);
  if (room.kind === "dr") croquis.check(room);
  if (room.kind === "mn") meninges.check(room);
  if (room.kind === "mc") motcache.check(room);
  if (room.kind === "ta") tarot.check(room);
  if (room.kind === "wk" || room.kind === "bk" || room.kind === "uno" || room.kind === "dr" || room.kind === "mn" || room.kind === "mc" || room.kind === "ta") scheduleWk(room);
  else { imposteur.settle(room); scheduleTurn(room); }
  ensureHost(room);
  const players = room.players.filter(p => p.on || (room.g && room.g.o.includes(p.pid)) || (room.wk && room.wk.order.includes(p.pid)) || (room.bk && room.bk.order.includes(p.pid)) || (room.uno && room.uno.order.includes(p.pid)) || (room.dr && room.dr.order.includes(p.pid)) || (room.mn && room.mn.order.includes(p.pid)) || motcache.inGame(room, p.pid) || tarot.inGame(room, p.pid))
    .map(p => ({ pid: p.pid, name: p.name, av: p.av, on: p.on, host: p.pid === room.host }));
  if (room.kind === "uno") {
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "uno", code: room.code, me: p.pid, isHost: p.pid === room.host, players, unoOpt: room.unoOpt, game: uno.view(room, p.pid) });
    }
    return;
  }
  if (room.kind === "dr") {
    // Fin d'un duel : tout le monde reçoit les deux dessins (les dessinateurs ne voyaient que le leur).
    if (room.dr && room.dr.flushOps) { room.dr.flushOps = false; io.to(room.code).emit("dr:ops", croquis.opsFor(room, null)); }
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "dr", code: room.code, me: p.pid, isHost: p.pid === room.host, players, game: croquis.view(room, p.pid) });
    }
    return;
  }
  if (room.kind === "mn") {
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "mn", code: room.code, me: p.pid, isHost: p.pid === room.host, players, game: meninges.view(room, p.pid) });
    }
    return;
  }
  if (room.kind === "mc") {
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "mc", code: room.code, me: p.pid, isHost: p.pid === room.host, players, game: motcache.view(room, p.pid) });
    }
    return;
  }
  if (room.kind === "ta") {
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "ta", code: room.code, me: p.pid, isHost: p.pid === room.host, players, game: tarot.view(room, p.pid) });
    }
    return;
  }
  if (room.kind === "bk") {
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "bk", code: room.code, me: p.pid, isHost: p.pid === room.host, players, game: bloks.view(room, p.pid) });
    }
    return;
  }
  if (room.kind === "wk") {
    for (const p of room.players) {
      if (!p.on || !p.sid) continue;
      io.to(p.sid).emit("state", { kind: "wk", code: room.code, me: p.pid, isHost: p.pid === room.host, players, wkOpt: room.wkOpt, game: wajin.view(room, p.pid) });
    }
    return;
  }
  for (const p of room.players) {
    if (!p.on || !p.sid) continue;
    const isHost = p.pid === room.host;
    io.to(p.sid).emit("state", {
      kind: "imp", code: room.code, me: p.pid, isHost, players, sc: room.sc,
      opt: room.opt, customSet: !!room.custom, custom: isHost ? room.custom : null,
      game: imposteur.view(room, p.pid)
    });
  }
}

io.on("connection", socket => {
  let room = null, me = null;

  function attach(r, pid, name, av) {
    let p = r.players.find(x => x.pid === pid);
    if (!p) {
      const max = MAX_PLAYERS[r.kind] || 10;
      if (r.players.filter(x => x.on).length >= max) return `La partie est pleine (${max} joueurs maximum).`;
      p = { pid, name, av: validAv(av) && !r.players.some(x => x.on && x.av === av) ? av : freeAvatar(r), on: true, sid: socket.id };
      r.players.push(p);
    } else {
      p.on = true; p.sid = socket.id; if (name) p.name = name;
    }
    if (r.timer) { clearTimeout(r.timer); r.timer = null; }
    // Le créateur de la partie retrouve son rôle d'hôte quand il revient.
    if (r.owner === pid) r.host = pid;
    room = r; me = p; socket.join(r.code);
    socket.emit("music", music.view(r));
    // Wajin Croquis : le dessin en cours, pour qui arrive ou recharge la page.
    if (r.kind === "dr" && r.dr) socket.emit("dr:ops", croquis.opsFor(r, pid));
    return null;
  }

  socket.on("create", (d, ack) => {
    if (typeof ack !== "function") return;
    const name = clean(d && d.name, 16), pid = d && d.pid;
    if (!name || !validPid(pid)) return ack({ error: "Choisis un pseudo." });
    const kind = d && ["wk", "bk", "uno", "dr", "mn", "mc", "ta"].includes(d.kind) ? d.kind : "imp";
    const r = { kind, code: newCode(), host: pid, owner: pid, players: [], g: null, sc: {}, scored: null, timer: null, opt: { white: false, cats: [...WORDS.CATS] }, custom: null, wk: null, bk: null, wkOpt: { kraken: true, baleine: true, raie: true, butin: true, as: false }, bkOpt: { pal: "sorbet" }, uno: null, unoOpt: { stack: true, challenge: true, sevenZero: false, drawUntil: false, show: false, wizz: false } };
    rooms.set(r.code, r);
    attach(r, pid, name, d.av);
    ack({ code: r.code, kind: r.kind });
    broadcast(r);
  });

  socket.on("join", (d, ack) => {
    if (typeof ack !== "function") return;
    const code = clean(d && d.code, 8).toUpperCase(), name = clean(d && d.name, 16), pid = d && d.pid;
    if (!name || !validPid(pid)) return ack({ error: "Choisis un pseudo." });
    const r = rooms.get(code);
    if (!r) return ack({ error: "Aucune partie avec ce code." });
    const err = attach(r, pid, name, d.av);
    if (err) return ack({ error: err });
    ack({ code: r.code, kind: r.kind });
    broadcast(r);
  });

  const hostOnly = fn => (...args) => { if (room && me && room.host === me.pid) { const ack = args.find(a => typeof a === "function"); const err = fn(...args); if (ack) ack({ error: err || null }); broadcast(room); } };
  socket.on("start", hostOnly(() => {
    if (room.kind === "wk") { if (!wajin.newGame(room)) return `Il faut au moins ${wajin.MIN_PLAYERS} joueurs.`; }
    else if (room.kind === "bk") { if (!bloks.newGame(room)) return "Il faut exactement 2 ou 4 joueurs."; }
    else if (room.kind === "uno") { if (!uno.newGame(room)) return `Il faut au moins ${uno.MIN_PLAYERS} joueurs.`; }
    else if (room.kind === "dr") { const err = croquis.newGame(room); if (err) return err; }
    else if (room.kind === "mn") { const err = meninges.newGame(room); if (err) return err; }
    else if (room.kind === "mc") { const err = motcache.newGame(room); if (err) return err; }
    else if (room.kind === "ta") { const err = tarot.newGame(room); if (err) return err; }
    else imposteur.start(room);
  }));
  socket.on("lobby", hostOnly(() => { room.g = null; room.wk = null; room.bk = null; room.uno = null; room.dr = null; room.mn = null; room.mc = null; room.ta = null; clearTimeout(room.wkT); if (room.turn) { clearTimeout(room.turn.t); room.turn = null; } }));
  // Le salon garde ses joueurs et son code : depuis le salon d'attente, l'hôte choisit le jeu suivant.
  socket.on("kind", hostOnly(k => {
    if (!Object.keys(MAX_PLAYERS).includes(k)) return "Jeu inconnu.";
    if (room.g || room.wk || room.bk || room.uno || room.dr || room.mn || room.mc || room.ta) return "Reviens d'abord au salon.";
    const n = room.players.filter(p => p.on).length;
    if (n > MAX_PLAYERS[k]) return `Trop de joueurs pour ce jeu (${MAX_PLAYERS[k]} maximum).`;
    room.kind = k;
  }));
  // Wajin Croquis
  socket.on("dr:opt", hostOnly(d => { if (room.kind === "dr" && !room.dr && d && typeof d === "object") croquis.setOpt(room, d); }));
  socket.on("dr:choose", (i, ack) => {
    if (!room || !me || room.kind !== "dr" || !room.dr) return;
    const err = croquis.choose(room, me.pid, i);
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  socket.on("dr:guess", (t, ack) => {
    if (!room || !me || room.kind !== "dr" || !room.dr) return;
    const err = croquis.guess(room, me.pid, t);
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  // Traits du dessin : relayés tout de suite aux autres joueurs, sans renvoyer tout l'état.
  socket.on("dr:op", op => {
    if (!room || !me || room.kind !== "dr" || !room.dr) return;
    const out = croquis.draw(room, me.pid, op);
    if (!out) return;
    // Duel : l'adversaire ne voit pas les traits de l'autre avant la fin du duel.
    const opp = croquis.opponent(room, me.pid), os = opp && (room.players.find(p => p.pid === opp) || {}).sid;
    (os ? socket.to(room.code).except(os) : socket.to(room.code)).emit("dr:op", Object.assign({ tid: room.dr.tid }, out));
  });
  socket.on("dr:vote", (side, ack) => {
    if (!room || !me || room.kind !== "dr" || !room.dr) return;
    const v = side && typeof side === "object" ? side : { s: side };
    const err = croquis.vote(room, me.pid, +v.s, v.k === "beau" ? "beau" : "guess");
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  // Wajin Méninges
  socket.on("mn:opt", hostOnly(d => { if (room.kind === "mn" && !room.mn && d && typeof d === "object") meninges.setOpt(room, d); }));
  socket.on("mn:next", hostOnly(() => { if (room.kind === "mn" && room.mn && room.mn.phase === "reveal") meninges.timeout(room); }));
  for (const [ev, fn] of [["mn:ans", meninges.answer], ["mn:pick", meninges.choose], ["mn:pass", (r, p) => meninges.pass(r, p)]]) {
    socket.on(ev, (val, ack) => {
      if (!room || !me || room.kind !== "mn" || !room.mn) return;
      const err = fn(room, me.pid, val);
      if (typeof ack === "function") ack({ error: err });
      if (!err) broadcast(room);
    });
  }
  // Wajin Mot Caché
  socket.on("mc:opt", hostOnly(d => { if (room.kind === "mc" && !room.mc && d && typeof d === "object") motcache.setOpt(room, d); }));
  socket.on("mc:team", (t, ack) => {
    if (!room || !me || room.kind !== "mc") return;
    const err = motcache.joinTeam(room, me.pid, t);
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  socket.on("mc:guess", (t, ack) => {
    if (!room || !me || room.kind !== "mc" || !room.mc) return;
    const err = motcache.guess(room, me.pid, t);
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  // Lettres tapées en direct : relayées aux autres joueurs, sans renvoyer tout l'état.
  socket.on("mc:draft", t => {
    if (!room || !me || room.kind !== "mc" || !room.mc) return;
    const out = motcache.draft(room, me.pid, t);
    if (out) socket.to(room.code).emit("mc:draft", out);
  });
  // Wajin Tarot
  socket.on("ta:opt", hostOnly(d => { if (room.kind === "ta" && !room.ta && d && typeof d === "object") tarot.setOpt(room, d); }));
  socket.on("ta:next", hostOnly(() => { if (room.kind === "ta" && room.ta) return tarot.next(room); }));
  socket.on("ta:finish", hostOnly(() => { if (room.kind === "ta" && room.ta) return tarot.finish(room); }));
  for (const [ev, fn] of [["ta:bid", tarot.bid], ["ta:call", tarot.call], ["ta:ecart", tarot.ecart], ["ta:handful", tarot.handful], ["ta:play", tarot.play]]) {
    socket.on(ev, (val, ack) => {
      if (!room || !me || room.kind !== "ta" || !room.ta || !room.ta.order.includes(me.pid)) return;
      const err = fn(room, me.pid, ev === "ta:ecart" ? val : String(val ?? ""));
      if (typeof ack === "function") ack({ error: err });
      if (!err) broadcast(room);
    });
  }
  // Wajin Uno
  socket.on("uno:opt", hostOnly(d => { if (room.kind === "uno" && !room.uno && d && uno.OPTS.includes(d.key)) room.unoOpt[d.key] = !!d.on; }));
  socket.on("uno:next", hostOnly(() => uno.nextRound(room)));
  for (const [ev, fn] of [["uno:play", (r, p, v) => uno.play(r, p, String(v && v.card), { color: v && v.color, target: v && v.target })], ["uno:draw", (r, p) => uno.draw(r, p)],
    ["uno:pass", (r, p) => uno.pass(r, p)], ["uno:challenge", (r, p) => uno.challenge(r, p)], ["uno:call", (r, p) => uno.uno(r, p)], ["uno:catch", (r, p, v) => uno.catchUno(r, p, String(v || ""))],
    ["uno:spin", (r, p) => uno.spin(r, p)], ["uno:color", (r, p, v) => uno.chooseColor(r, p, String(v || ""))],
    ["uno:peek", (r, p, v) => uno.peekAt(r, p, String(v || ""))], ["uno:race", (r, p) => uno.racePress(r, p)], ["uno:keep", (r, p, v) => uno.keepCards(r, p, v)], ["uno:num", (r, p, v) => uno.dropNumber(r, p, v)], ["uno:duel", (r, p, v) => uno.duelPick(r, p, v)]]) {
    socket.on(ev, (val, ack) => {
      if (!room || !me || room.kind !== "uno" || !room.uno) return;
      const err = fn(room, me.pid, val);
      if (typeof ack === "function") ack({ error: err });
      if (!err) broadcast(room);
    });
  }
  // Wajin Bloks
  socket.on("bk:opt", hostOnly(d => { if (room.kind !== "bk" || room.bk || !d) return; if (!room.bkOpt) room.bkOpt = { pal: "sorbet" }; if (["sorbet", "pastel", "soleil", "ocean"].includes(d.pal)) room.bkOpt.pal = d.pal; if (typeof d.wheel === "boolean") room.bkOpt.wheel = d.wheel; }));
  socket.on("bk:place", (val, ack) => {
    if (!room || !me || room.kind !== "bk" || !room.bk) return;
    const err = bloks.place(room, me.pid, val);
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  for (const [ev, fn] of [["bk:spin", (r, p, v) => bloks.spin(r, p, v)], ["bk:refuse", (r, p) => bloks.refuse(r, p)]]) {
    socket.on(ev, (val, ack) => {
      if (!room || !me || room.kind !== "bk" || !room.bk) return;
      const err = fn(room, me.pid, val);
      if (typeof ack === "function") ack({ error: err });
      if (!err) broadcast(room);
    });
  }
  // Wajin King
  socket.on("wk:opt", hostOnly(d => { if (room.kind === "wk" && !room.wk && d && wajin.EXT.includes(d.key)) room.wkOpt[d.key] = !!d.on; }));
  socket.on("wk:next", hostOnly(() => wajin.next(room)));
  for (const [ev, fn] of [["wk:bid", (r, p, v) => wajin.bid(r, p, v)], ["wk:play", (r, p, v) => wajin.play(r, p, String(v && v.card), v && v.as)],
    ["wk:power", (r, p, v) => wajin.power(r, p, v)], ["wk:geant", (r, p, v) => wajin.geant(r, p, v)]]) {
    socket.on(ev, (val, ack) => {
      if (!room || !me || room.kind !== "wk" || !room.wk) return;
      const err = fn(room, me.pid, val);
      if (typeof ack === "function") ack({ error: err });
      if (!err) broadcast(room);
    });
  }
  socket.on("opt", hostOnly(d => {
    if (!d || typeof d !== "object") return;
    if ("white" in d) room.opt.white = !!d.white;
    // Thèmes de mots cochés par l'hôte (au moins un).
    if (Array.isArray(d.cats)) { const c = WORDS.CATS.filter(x => d.cats.includes(x)); if (c.length) room.opt.cats = c; }
  }));
  socket.on("custom", hostOnly(d => {
    if (!d) { room.custom = null; return; }
    const civ = clean(d.civ, 24), iw = clean(d.iw, 24), theme = clean(d.theme, 30);
    if (!civ || !iw) return "Remplis les deux mots.";
    if (civ.toLowerCase() === iw.toLowerCase()) return "Les deux mots doivent être différents.";
    room.custom = { civ, iw, theme: theme || "Mystère" };
  }));

  socket.on("avatar", (a, ack) => {
    if (!room || !me) return;
    const taken = room.players.some(p => p !== me && p.on && p.av === a);
    const err = !validAv(a) ? "Avatar inconnu." : taken ? "Cet avatar est déjà pris." : null;
    if (!err) me.av = a;
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });

  socket.on("voteall", (d, ack) => {
    if (!room || !me) return;
    const err = imposteur.voteAll(room, me.pid, String((d && d.imp) ?? ""), String((d && d.white) ?? ""));
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });
  for (const [ev, fn] of [["clue", imposteur.clue], ["guess", imposteur.guess], ["vote", (r, p, v) => imposteur.vote(r, p, v, "imp")], ["votew", (r, p, v) => imposteur.vote(r, p, v, "white")]]) {
    socket.on(ev, (val, ack) => {
      if (!room || !me) return;
      const err = fn(room, me.pid, String(val ?? ""));
      if (typeof ack === "function") ack({ error: err });
      if (!err) broadcast(room);
    });
  }

  function leave(forget) {
    if (!room || !me) return;
    const r = room;
    // Page rechargée : la nouvelle connexion a déjà repris ce joueur, l'ancienne ne doit pas le marquer absent
    // (sinon il ne reçoit plus rien : plus de tour ni de pièces posées).
    if (me.sid && me.sid !== socket.id) { socket.leave(r.code); room = null; me = null; return; }
    me.on = false; me.sid = null;
    // Dans le salon (pas de manche en cours pour lui), un joueur qui part disparaît de la liste.
    const inGame = id => (r.g && r.g.o.includes(id)) || (r.wk && r.wk.order.includes(id)) || (r.bk && r.bk.order.includes(id)) || (r.uno && r.uno.order.includes(id)) || (r.dr && r.dr.order.includes(id)) || (r.mn && r.mn.order.includes(id)) || motcache.inGame(r, id) || tarot.inGame(r, id);
    if (forget || !inGame(me.pid)) r.players = r.players.filter(p => p !== me || inGame(p.pid));
    socket.leave(r.code);
    room = null; me = null;
    if (!r.players.some(p => p.on)) {
      // Plus personne : on garde la partie 10 minutes au cas où quelqu'un revient.
      if (r.turn) { clearTimeout(r.turn.t); r.turn = null; }
      clearTimeout(r.wkT);
      r.timer = setTimeout(() => rooms.delete(r.code), 10 * 60 * 1000);
    } else broadcast(r);
  }
  // Musique partagée : tout joueur du salon peut proposer, mettre en pause ou passer un morceau.
  const sendMusic = r => { music.refresh(r, () => io.to(r.code).emit("music", music.view(r))); io.to(r.code).emit("music", music.view(r)); };
  socket.on("mu:add", async (d, ack) => {
    const r = room; if (!r || !me) return;
    const err = await music.add(r, d && d.url, me.name);
    if (typeof ack === "function") ack({ error: err });
    if (!err) sendMusic(r);
  });
  socket.on("mu:toggle", () => { if (room) { music.toggle(room); sendMusic(room); } });
  socket.on("mu:skip", () => { if (room) { music.next(room); sendMusic(room); } });
  socket.on("mu:ended", n => { if (room) { music.ended(room, n); sendMusic(room); } });
  socket.on("mu:sugg", (d, ack) => {
    const r = room; if (!r || !me || !d) return;
    const err = music.addSugg(r, String(d.id || ""), !!d.now, me.name);
    if (typeof ack === "function") ack({ error: err });
    if (!err) sendMusic(r);
  });
  socket.on("mu:auto", v => { if (room) { music.setAuto(room, v); sendMusic(room); } });
  socket.on("mu:remove", i => { if (room) { music.remove(room, i); sendMusic(room); } });
  socket.on("leave", () => leave(true));
  socket.on("disconnect", () => leave(false));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Site lancé sur http://localhost:${PORT} (${AVATARS.length} avatar(s) perso)`));
