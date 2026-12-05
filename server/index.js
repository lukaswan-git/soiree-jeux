// Serveur du site : il sert les pages (dossier public/) et gère les parties en temps réel.
const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const imposteur = require("./games/imposteur");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, "..", "public")));
app.get("/health", (req, res) => res.send("ok"));

const MAX_PLAYERS = 10;
const COLORS = 10;
const rooms = new Map(); // code -> partie

const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, n);
const validPid = s => typeof s === "string" && /^[a-z0-9]{8,32}$/.test(s);

function newCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(""); } while (rooms.has(c));
  return c;
}

function freeColor(room) {
  const used = new Set(room.players.map(p => p.col));
  for (let i = 0; i < COLORS; i++) if (!used.has(i)) return i;
  return 0;
}

function ensureHost(room) {
  const h = room.players.find(p => p.pid === room.host);
  if (!h || !h.on) { const next = room.players.find(p => p.on); if (next) room.host = next.pid; }
}

function broadcast(room) {
  imposteur.settle(room);
  ensureHost(room);
  const players = room.players.filter(p => p.on || (room.g && room.g.o.includes(p.pid)))
    .map(p => ({ pid: p.pid, name: p.name, col: p.col, on: p.on, host: p.pid === room.host }));
  for (const p of room.players) {
    if (!p.on || !p.sid) continue;
    io.to(p.sid).emit("state", {
      code: room.code, me: p.pid, isHost: p.pid === room.host,
      players, sc: room.sc, game: imposteur.view(room, p.pid)
    });
  }
}

io.on("connection", socket => {
  let room = null, me = null;

  function attach(r, pid, name) {
    let p = r.players.find(x => x.pid === pid);
    if (!p) {
      if (r.players.filter(x => x.on).length >= MAX_PLAYERS) return "La partie est pleine (10 joueurs maximum).";
      p = { pid, name, col: freeColor(r), on: true, sid: socket.id };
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
    const r = { code: newCode(), host: pid, players: [], g: null, sc: {}, scored: null, timer: null };
    rooms.set(r.code, r);
    attach(r, pid, name);
    ack({ code: r.code });
    broadcast(r);
  });

  socket.on("join", (d, ack) => {
    if (typeof ack !== "function") return;
    const code = clean(d && d.code, 8).toUpperCase(), name = clean(d && d.name, 16), pid = d && d.pid;
    if (!name || !validPid(pid)) return ack({ error: "Choisis un pseudo." });
    const r = rooms.get(code);
    if (!r) return ack({ error: "Aucune partie avec ce code." });
    const err = attach(r, pid, name);
    if (err) return ack({ error: err });
    ack({ code: r.code });
    broadcast(r);
  });

  const hostOnly = fn => () => { if (room && me && room.host === me.pid) { fn(); broadcast(room); } };
  socket.on("start", hostOnly(() => { imposteur.start(room); }));
  socket.on("lobby", hostOnly(() => { room.g = null; }));

  socket.on("clue", (w, ack) => {
    if (!room || !me) return;
    const err = imposteur.clue(room, me.pid, w);
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });

  socket.on("vote", (t, ack) => {
    if (!room || !me) return;
    const err = imposteur.vote(room, me.pid, String(t));
    if (typeof ack === "function") ack({ error: err });
    if (!err) broadcast(room);
  });

  function leave(forget) {
    if (!room || !me) return;
    const r = room;
    me.on = false; me.sid = null;
    // Dans le salon (pas de manche en cours), un joueur qui part disparaît de la liste.
    if (forget || !r.g || !r.g.o.includes(me.pid)) r.players = r.players.filter(p => p !== me || (r.g && r.g.o.includes(p.pid)));
    socket.leave(r.code);
    room = null; me = null;
    if (!r.players.some(p => p.on)) {
      // Plus personne : on garde la partie 10 minutes au cas où quelqu'un revient.
      r.timer = setTimeout(() => rooms.delete(r.code), 10 * 60 * 1000);
    } else broadcast(r);
  }
  socket.on("leave", () => leave(true));
  socket.on("disconnect", () => leave(false));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Site lancé sur http://localhost:${PORT}`));
