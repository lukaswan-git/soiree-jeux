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

// Titres similaires : le « Mix » YouTube du morceau (playlist RD + id), lu via l'API interne du site
// YouTube (celle qu'utilise youtube.com, sans clé). Si YouTube change ou refuse, on n'affiche rien.
const cache = new Map(); // id -> { at, items }
const CACHE_MS = 60 * 60 * 1000;
const txt = t => t ? (t.simpleText || (t.runs || []).map(x => x.text).join("") || "") : "";

function parseRelated(j, id) {
  const out = [];
  const push = (vid, title, author) => {
    if (vid && /^[A-Za-z0-9_-]{11}$/.test(vid) && vid !== id && title && !out.some(x => x.id === vid))
      out.push({ id: vid, title: String(title).slice(0, 120), author: String(author || "").slice(0, 60) });
  };
  const w = j && j.contents && j.contents.twoColumnWatchNextResults;
  const mix = w && w.playlist && w.playlist.playlist && w.playlist.playlist.contents || [];
  for (const c of mix) { const v = c.playlistPanelVideoRenderer; if (v) push(v.videoId, txt(v.title), txt(v.shortBylineText || v.longBylineText)); }
  // Secours : la colonne « vidéos suggérées » de la page.
  if (out.length < 3) {
    const sec = w && w.secondaryResults && w.secondaryResults.secondaryResults && w.secondaryResults.secondaryResults.results || [];
    for (const c of sec) {
      const v = c.compactVideoRenderer;
      if (v) { push(v.videoId, txt(v.title), txt(v.shortBylineText || v.longBylineText)); continue; }
      const l = c.lockupViewModel;
      if (l && l.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
        const m = l.metadata && l.metadata.lockupMetadataViewModel;
        const rows = m && m.metadata && m.metadata.contentMetadataViewModel && m.metadata.contentMetadataViewModel.metadataRows || [];
        const by = rows[0] && rows[0].metadataParts && rows[0].metadataParts[0] && rows[0].metadataParts[0].text;
        push(l.contentId, m && m.title && m.title.content, by && by.content);
      }
    }
  }
  return out.slice(0, 15);
}

async function fetchRelated(id) {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.items;
  let items = [];
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch("https://www.youtube.com/youtubei/v1/next?prettyPrint=false", {
      method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" },
      body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20241201.00.00", hl: "fr", gl: "FR" } }, videoId: id, playlistId: "RD" + id })
    });
    clearTimeout(t);
    if (r.ok) items = parseRelated(await r.json(), id);
    else console.warn("Titres similaires : YouTube répond", r.status);
  } catch (e) { console.warn("Titres similaires : échec", e.message); }
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  cache.set(id, { at: items.length ? Date.now() : Date.now() - CACHE_MS + 5 * 60 * 1000, items }); // échec : on réessaie dans 5 min
  return items;
}

const M = room => room.music || (room.music = { q: [], cur: null, n: 0, auto: true, played: [], sugg: { for: null, items: [] }, busy: null });
const pos = c => c ? c.base + (c.playing ? (Date.now() - c.at) / 1000 : 0) : 0;

function start(room, item) {
  const m = M(room);
  m.cur = item ? { ...item, playing: true, base: 0, at: Date.now(), n: ++m.n } : null;
  if (item) { m.played = m.played.filter(x => x !== item.id).concat(item.id).slice(-60); }
}
// Suggestions encore utiles : ni en cours, ni dans la file, ni déjà écoutées.
function freshSugg(m) {
  const skip = new Set([...(m.cur ? [m.cur.id] : []), ...m.q.map(x => x.id), ...m.played]);
  return m.sugg.items.filter(x => !skip.has(x.id));
}
// File vide + lecture auto : on enchaîne sur le premier titre similaire.
function next(room) {
  const m = M(room);
  let item = m.q.shift() || null;
  if (!item && m.auto && m.cur) { const s = freshSugg(m)[0]; if (s) item = { id: s.id, title: s.title, by: "lecture auto" }; }
  start(room, item);
}
// Va chercher les titres similaires du morceau en cours (une seule fois par morceau), puis rappelle done.
function refresh(room, done) {
  const m = M(room), c = m.cur;
  if (!c || m.sugg.for === c.id || m.busy === c.id) return;
  m.busy = c.id;
  fetchRelated(c.id).then(items => {
    if (m.busy === c.id) m.busy = null;
    if (!m.cur || m.cur.id !== c.id) return;
    // Pas de résultat : on garde les suggestions précédentes plutôt que de tout vider.
    if (items.length || !m.sugg.items.length) m.sugg = { for: c.id, items, title: c.title };
    else m.sugg.for = c.id;
    done();
  });
}
// Ajouter (ou lancer tout de suite) un titre suggéré.
function addSugg(room, id, now, by) {
  const m = M(room), s = m.sugg.items.find(x => x.id === id);
  if (!s) return "Ce titre n'est plus proposé.";
  const item = { id: s.id, title: s.title, by: String(by || "?").slice(0, 16) };
  if (now || !m.cur) start(room, item);
  else { if (m.q.length >= MAX_QUEUE) return "La file d'attente est pleine."; m.q.push(item); }
  return null;
}
function setAuto(room, v) { M(room).auto = !!v; }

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
    sugg: freshSugg(m).slice(0, 8).map(x => ({ id: x.id, title: x.title, author: x.author })),
    suggOf: m.sugg.title || null, auto: m.auto, loading: !!m.busy,
    t: Date.now()
  };
}

module.exports = { videoId, add, toggle, next, ended, remove, view, refresh, addSugg, setAuto, parseRelated };
