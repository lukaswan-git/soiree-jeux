// Avatars : uniquement les images du dossier public/avatars/ (ajoutées automatiquement par le serveur).
// Pour en ajouter une, dépose simplement l'image dans ce dossier sur GitHub.
window.Avatars = (() => {
  let list = [];
  const ok = f => typeof f === "string" && /^[\w.-]+$/.test(f);
  const ready = fetch("/api/avatars").then(r => r.ok ? r.json() : []).then(l => { list = Array.isArray(l) ? l.filter(ok) : []; }).catch(() => {});
  // Nom affiché au survol : le nom du fichier sans l'extension.
  const label = f => f.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ");
  function html(av, size = 52) {
    const f = typeof av === "string" && av.startsWith("img:") ? av.slice(4) : null;
    if (f && ok(f)) return `<img class="avimg" src="/avatars/${encodeURIComponent(f)}" width="${size}" height="${size}" style="width:${size}px;height:${size}px" alt="" title="${label(f)}" loading="lazy">`;
    return `<span class="avimg avnone" style="width:${size}px;height:${size}px" aria-hidden="true"></span>`;
  }
  const all = () => list.map(f => "img:" + f);
  const at = i => list.length ? "img:" + list[((i % list.length) + list.length) % list.length] : null;
  const name = av => typeof av === "string" && av.startsWith("img:") ? label(av.slice(4)) : "";
  return { html, all, at, ready, name, count: () => list.length };
})();
