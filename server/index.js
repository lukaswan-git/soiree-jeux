// Serveur du site : il sert les pages (dossier public/) et gère les parties en temps réel.
const fs = require("fs");
const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const imposteur = require("./games/imposteur");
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

const MAX_PLAYERS = 10;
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

function broadcast(room) {
  imposteur.settle(room);
  scheduleTurn(room);
  ensureHost(room);
  const players = room.players.filter(p => p.on || (room.g && room.g.o.includes(p.pid)))
    .map(p => ({ pid: p.pid, name: p.name, av: p.av, on: p.on, host: p.pid === room.host }));
  for (const p of room.players) {
    if (!p.on || !p.sid) continue;
    const isHost = p.pid === room.host;
    io.to(p.sid).emit("state", {
      code: room.code, me: p.pid, isHost, players, sc: room.sc,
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
      if (r.players.filter(x => x.on).length >= MAX_PLAYERS) return "La partie est pleine (10 joueurs maximum).";
      p = { pid, name, av: validAv(av) && !r.players.some(x => x.on && x.av === av) ? av : freeAvatar(r), on: true, sid: socket.id };
      r.players.push(p);
    } else {
      p.on = true; p.sid = socket.id; if (name) p.name = name;
    }
    if (r.timer) { clearTimeout(r.timer); r.timer = null; }
    room = r; me = p; socket.join(r.code);
    return null;
  }

  socket.on("create", (d, ack) => {
    if (typeof ack !== "function") return;
    const name = clean(d && d.name, 16), pid = d && d.pid;
    if (!name || !validPid(pid)) return ack({ error: "Choisis un pseudo." });
    const r = { code: newCode(), host: pid, players: [], g: null, sc: {}, scored: null, timer: null, opt: { white: false }, custom: null };
    rooms.set(r.code, r);
    attach(r, pid, name, d.av);
    ack({ code: r.code });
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
    ack({ code: r.code });
    broadcast(r);
  });

  const hostOnly = fn => (...args) => { if (room && me && room.host === me.pid) { const ack = args.find(a => typeof a === "function"); const err = fn(...args); if (ack) ack({ error: err || null }); broadcast(room); } };
  socket.on("start", hostOnly(() => { imposteur.start(room); }));
  socket.on("lobby", hostOnly(() => { room.g = null; }));
  socket.on("opt", hostOnly(d => { if (d && typeof d === "object" && "white" in d) room.opt.white = !!d.white; }));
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
    me.on = false; me.sid = null;
    // Dans le salon (pas de manche en cours pour lui), un joueur qui part disparaît de la liste.
    if (forget || !r.g || !r.g.o.includes(me.pid)) r.players = r.players.filter(p => p !== me || (r.g && r.g.o.includes(p.pid)));
    socket.leave(r.code);
    room = null; me = null;
    if (!r.players.some(p => p.on)) {
      // Plus personne : on garde la partie 10 minutes au cas où quelqu'un revient.
      if (r.turn) { clearTimeout(r.turn.t); r.turn = null; }
      r.timer = setTimeout(() => rooms.delete(r.code), 10 * 60 * 1000);
    } else broadcast(r);
  }
  socket.on("leave", () => leave(true));
  socket.on("disconnect", () => leave(false));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Site lancé sur http://localhost:${PORT} (${AVATARS.length} avatar(s) perso)`));
