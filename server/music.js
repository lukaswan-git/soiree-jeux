// Musique partagée du salon : une file de vidéos YouTube que tout le lobby écoute en même temps.
// Le serveur garde seulement l'état (vidéo en cours, lecture ou pause, position) ; chaque navigateur
// joue la vidéo avec le lecteur officiel YouTube et se cale sur cet état.

const MAX_QUEUE = 30;

// Extrait l'identifiant (11 caractères) d'un lien YouTube : youtu.be, watch?v=, shorts, embed, music.youtube.com…
function videoId(url) {
  if (typeof url !== "string") return null;
  const s = url.trim().slice(0, 300);
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); } catch (e) { return null; }
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1, 12);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/) || [])[1] || null;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

// Titre de la vidéo via l'oEmbed public de YouTube (sans clé). En cas d'échec, un titre générique.
async function title(id) {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}`, { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return { title: "Vidéo YouTube", ok: r.status !== 401 && r.status !== 403 };
    const j = await r.json();
    return { title: String(j.title || "Vidéo YouTube").slice(0, 120), ok: true };
  } catch (e) { return { title: "Vidéo YouTube", ok: true }; }
}

const M = room => room.music || (room.music = { q: [], cur: null, n: 0 });
const pos = c => c ? c.base + (c.playing ? (Date.now() - c.at) / 1000 : 0) : 0;

function start(room, item) {
  const m = M(room);
  m.cur = item ? { ...item, playing: true, base: 0, at: Date.now(), n: ++m.n } : null;
}
function next(room) { const m = M(room); start(room, m.q.shift() || null); }

async function add(room, url, by) {
  const id = videoId(url);
  if (!id) return "Ce lien n'est pas une vidéo YouTube.";
  const m = M(room);
  if (m.q.length >= MAX_QUEUE) return "La file d'attente est pleine.";
  const info = await title(id);
  if (!info.ok) return "Cette vidéo ne peut pas être lue en dehors de YouTube.";
  const item = { id, title: info.title, by: String(by || "?").slice(0, 16) };
  if (!m.cur) start(room, item); else m.q.push(item);
  return null;
}
function toggle(room) {
  const c = M(room).cur; if (!c) return;
  if (c.playing) { c.base = pos(c); c.playing = false; } else { c.at = Date.now(); c.playing = true; }
}
// Fin de vidéo (ou vidéo illisible) signalée par un navigateur : on passe à la suivante une seule fois.
function ended(room, n) { const c = M(room).cur; if (c && c.n === n) next(room); }
function remove(room, i) { const m = M(room); if (Number.isInteger(i) && i >= 0 && i < m.q.length) m.q.splice(i, 1); }

function view(room) {
  const m = M(room), c = m.cur;
  return {
    cur: c ? { id: c.id, title: c.title, by: c.by, playing: c.playing, pos: pos(c), n: c.n } : null,
    q: m.q.map(x => ({ id: x.id, title: x.title, by: x.by })),
    t: Date.now()
  };
}

module.exports = { videoId, add, toggle, next, ended, remove, view };
