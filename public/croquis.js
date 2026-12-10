// Interface de Wajin Croquis : toile partagée, outils de dessin, chat des réponses (disposition « atelier » en 3 colonnes).
// Les règles et les points sont gérés par le serveur (server/games/croquis.js) ; ici on dessine et on affiche.
window.CroquisUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  const W = 800, H = 600;
  const COLORS = ["#1b1b1b", "#ffffff", "#8a8a8a", "#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa", "#f06292", "#6d4c41", "#26c6da"];
  const SIZES = [4, 10, 18, 32];
  let color = COLORS[0], size = 1, tool = "pen";
  let tid = null, ops = [];          // dessin du tour en cours (mêmes opérations que le serveur)
  let drawing = false, buf = [], flushT = 0, lastChat = 0;

  // ---------- Dessin sur la toile ----------
  const cv = () => document.getElementById("drcv");
  function strokeSeg(c, s, from) {
    const p = s.p;
    c.strokeStyle = c.fillStyle = s.c; c.lineWidth = s.w; c.lineCap = "round"; c.lineJoin = "round";
    if (p.length <= 2) { c.beginPath(); c.arc(p[0], p[1], s.w / 2, 0, Math.PI * 2); c.fill(); return; }
    c.beginPath();
    const i0 = Math.max(0, from - 2);
    c.moveTo(p[i0], p[i0 + 1]);
    for (let i = i0 + 2; i + 1 < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.stroke();
  }
  // Pot de peinture : remplit la zone de couleur proche autour du point.
  function flood(c, x, y, hex) {
    const img = c.getImageData(0, 0, W, H), d = img.data, i0 = (y * W + x) * 4;
    const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2];
    const nr = parseInt(hex.slice(1, 3), 16), ng = parseInt(hex.slice(3, 5), 16), nb = parseInt(hex.slice(5, 7), 16);
    if (Math.abs(tr - nr) + Math.abs(tg - ng) + Math.abs(tb - nb) < 8) return;
    const near = i => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) < 90;
    const seen = new Uint8Array(W * H), st = [x, y];
    while (st.length) {
      const yy = st.pop(); let xx = st.pop();
      while (xx >= 0 && !seen[yy * W + xx] && near((yy * W + xx) * 4)) xx--;
      xx++;
      let up = false, dn = false;
      while (xx < W && !seen[yy * W + xx] && near((yy * W + xx) * 4)) {
        const k = yy * W + xx, i = k * 4;
        seen[k] = 1; d[i] = nr; d[i + 1] = ng; d[i + 2] = nb; d[i + 3] = 255;
        if (yy > 0) { const ok = !seen[k - W] && near(i - W * 4); if (ok && !up) { st.push(xx, yy - 1); up = true; } else if (!ok) up = false; }
        if (yy < H - 1) { const ok = !seen[k + W] && near(i + W * 4); if (ok && !dn) { st.push(xx, yy + 1); dn = true; } else if (!ok) dn = false; }
        xx++;
      }
    }
    c.putImageData(img, 0, 0);
  }
  function redraw() {
    const el = cv(); if (!el) return;
    const c = el.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    for (const o of ops) o.t === "f" ? flood(c, o.p[0], o.p[1], o.c) : strokeSeg(c, o, 0);
    el._tid = tid; el._n = ops.length;
  }
  // Applique une opération (reçue ou faite par moi) au dessin local.
  function apply(o) {
    const el = cv(), c = el && el.getContext("2d", { willReadFrequently: true });
    if (o.t === "b") { const s = { t: "s", c: o.c, w: o.w, p: o.p.slice() }; ops.push(s); if (c) strokeSeg(c, s, 0); }
    else if (o.t === "m") { const s = ops[ops.length - 1]; if (!s || s.t !== "s") return; const from = s.p.length; s.p.push(...o.p); if (c) strokeSeg(c, s, from); }
    else if (o.t === "f") { ops.push({ t: "f", c: o.c, p: o.p }); if (c) flood(c, o.p[0], o.p[1], o.c); }
    else if (o.t === "u") { ops.pop(); redraw(); }
    else if (o.t === "x") { ops = []; redraw(); }
  }
  function onOps(d) { tid = d.tid; ops = Array.isArray(d.ops) ? d.ops : []; redraw(); }
  function onOp(o) { if (o.tid !== tid) return; apply(o); }

  const canDraw = () => { const s = S(); return s && s.kind === "dr" && s.game && s.game.phase === "draw" && s.game.mine; };
  const pos = e => { const r = cv().getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; };
  function flush() { clearTimeout(flushT); flushT = 0; if (buf.length) { ctx.send("dr:op", { t: "m", p: buf }); buf = []; } }
  function local(o) { apply(o); ctx.send("dr:op", o); }
  document.addEventListener("pointerdown", e => {
    if (e.target.id !== "drcv" || !canDraw() || e.button > 0) return;
    e.preventDefault();
    const p = pos(e);
    if (tool === "fill") { if (p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H) local({ t: "f", c: color, p }); return; }
    drawing = true; e.target.setPointerCapture(e.pointerId);
    local({ t: "b", c: tool === "eraser" ? "#ffffff" : color, w: SIZES[size] * (tool === "eraser" ? 1.6 : 1), p });
  });
  document.addEventListener("pointermove", e => {
    if (!drawing || !canDraw()) return;
    const p = pos(e), s = ops[ops.length - 1];
    if (!s || s.t !== "s") return;
    const lx = s.p[s.p.length - 2], ly = s.p[s.p.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) < 2) return;
    apply({ t: "m", p });
    buf.push(p[0], p[1]);
    if (!flushT) flushT = setTimeout(flush, 40);
  });
  const stop = () => { if (!drawing) return; drawing = false; flush(); };
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", stop);
  document.addEventListener("keydown", e => {
    if (!canDraw() || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) { e.preventDefault(); if (ops.length) local({ t: "u" }); }
  });

  // ---------- Affichage ----------
  const ICON = {
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    eraser: '<path d="M3 15l9-9 8 8-6 6H8z"/><path d="M8 20h12"/>',
    fill: '<path d="M5 11l7-7 7 7-7 7z"/><path d="M20 15s2 3 0 4-2-4 0-4z" fill="currentColor"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    clear: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    unfull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'
  };
  const svg = k => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const TOOLN = { pen: "Crayon", eraser: "Gomme", fill: "Pot de peinture" };
  function toolbar() {
    return `<div class="drtools glass">${COLORS.map(c => `<button class="drsw ${c === color ? "on" : ""}" style="background:${c}" data-act="drcol" data-c="${c}" aria-label="Couleur ${c}" aria-pressed="${c === color}"></button>`).join("")}<span class="drsep"></span>
      ${SIZES.map((w, i) => `<button class="drsz ${i === size ? "on" : ""}" data-act="drsize" data-i="${i}" aria-label="Épaisseur ${i + 1}" aria-pressed="${i === size}"><i style="width:${Math.min(24, w * .75 + 3)}px;height:${Math.min(24, w * .75 + 3)}px"></i></button>`).join("")}<span class="drsep"></span>
      ${["pen", "eraser", "fill"].map(k => `<button class="drtb ${tool === k ? "on" : ""}" data-act="drtool" data-k="${k}" title="${TOOLN[k]}" aria-label="${TOOLN[k]}" aria-pressed="${tool === k}">${svg(k)}</button>`).join("")}<span class="drsep"></span>
      <button class="drtb" data-act="drundo" title="Annuler (Ctrl+Z)" aria-label="Annuler le dernier trait">${svg("undo")}</button><button class="drtb" data-act="drclear" title="Tout effacer" aria-label="Tout effacer">${svg("clear")}</button></div>`;
  }
  function wordBlock(g, s) {
    const dn = (g.players.find(p => p.pid === g.drawer) || {}).name || "?";
    if (g.phase === "choose") return `<div class="drword"><span class="lbl">${g.mine ? "À TOI DE DESSINER" : "NOUVEAU TOUR"}</span><span class="w">${g.mine ? "Choisis ton mot" : esc(dn) + " choisit…"}</span></div>`;
    if (g.phase === "end") return `<div class="drword"><span class="lbl">PARTIE TERMINÉE</span><span class="w">Classement</span></div>`;
    if (g.mine && g.phase === "draw") return `<div class="drword"><span class="lbl">TU DESSINES</span><span class="w">${esc(g.word)}</span></div>`;
    const lbl = g.phase === "reveal" ? "LE MOT ÉTAIT" : g.found ? "TROUVÉ !" : `DEVINE LE MOT · ${g.nLetters} LETTRES`;
    return `<div class="drword ${g.found ? "ok" : ""}"><span class="lbl">${lbl}</span><span class="drmask">${g.mask.map(c => c === " " ? '<span class="sp"></span>' : /['-]/.test(c) ? `<span class="pu">${esc(c)}</span>` : `<span class="l ${c === "_" ? "" : "on"}">${c === "_" ? "" : esc(c)}</span>`).join("")}</span></div>`;
  }
  function players(g, s) {
    const rank = [...g.players].sort((a, b) => b.score - a.score), pos = p => rank.indexOf(p) + 1;
    return rank.map(p => {
      const dr = p.pid === g.drawer && g.phase !== "end", tag = dr ? '<span class="tag" title="Dessine">✏️</span>' : p.found ? `<span class="tag g">+${p.gained}</span>` : g.phase === "reveal" && p.gained ? `<span class="tag g">+${p.gained}</span>` : "";
      return `<div class="drpl ${dr ? "dr" : ""} ${p.found ? "ok" : ""} ${p.on ? "" : "off"}"><span class="rk">#${pos(p)}</span>${av(p.av, 38)}<span class="who"><b>${esc(p.name)}${p.pid === s.me ? " <small>(toi)</small>" : ""}</b><span>${p.score} pts</span></span>${dr && g.phase === "reveal" && p.gained ? `<span class="tag g">+${p.gained}</span>` : tag}</div>`;
    }).join("");
  }
  function overlay(g, s) {
    const dp = g.players.find(p => p.pid === g.drawer) || {};
    if (g.phase === "choose") return g.mine
      ? `<div class="drover"><h3>Choisis le mot à dessiner</h3><div class="row" style="justify-content:center">${g.choices.map((w, i) => `<button class="btn" data-act="drpick" data-i="${i}">${esc(w)}</button>`).join("")}</div><span class="mut small">Sinon un mot est choisi au hasard à la fin du chrono.</span></div>`
      : `<div class="drover">${av(dp.av, 72)}<h3>${esc(dp.name || "?")} choisit un mot…</h3><span class="mut small">Prépare-toi à deviner !</span></div>`;
    if (g.phase === "reveal") {
      const l = g.players.filter(p => p.gained).sort((a, b) => b.gained - a.gained);
      return `<div class="drover"><span class="lbl">LE MOT ÉTAIT</span><h3 class="big">${esc(g.word || "")}</h3>${l.length ? `<div class="drgain">${l.map(p => `<span>${av(p.av, 26)}<b>${esc(p.name)}</b> +${p.gained}</span>`).join("")}</div>` : `<p class="mut">Personne n'a trouvé…</p>`}</div>`;
    }
    if (g.phase === "end") {
      const r = [...g.players].sort((a, b) => b.score - a.score);
      return `<div class="drover end"><h3>${esc(r[0].pid === s.me ? "Tu gagnes" : r[0].name + " gagne")} la partie !</h3>
        <div class="drpod">${r.slice(0, 3).map((p, i) => `<div class="p${i + 1}">${av(p.av, i ? 54 : 70)}<b>${esc(p.name)}</b><span>${p.score} pts</span><i>${i + 1}</i></div>`).join("")}</div>
        ${s.isHost ? `<div class="row" style="justify-content:center"><button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<span class="mut">En attente de l'hôte…</span>`}</div>`;
    }
    return "";
  }
  function chat(g) {
    const ph = g.phase === "draw" ? (g.mine ? "Tu dessines : discute avec ceux qui ont trouvé" : g.found ? "Bravo ! Discute avec ceux qui ont trouvé" : "Écris ta réponse…") : "Écris un message…";
    return `<div class="drchat"><div class="drlog" id="drlog">${g.chat.map(m => m.k === "msg" ? `<div class="m ${m.sec ? "sec" : ""}"><b>${esc(m.name)}</b> ${esc(m.t)}</div>` : `<div class="m ${m.k}">${esc(m.t)}${m.k === "close" ? ' <small>(toi seul le vois)</small>' : ""}</div>`).join("")}</div>
      <form data-form="drguess" class="drin"><input type="text" id="drmsg" maxlength="80" autocomplete="off" placeholder="${esc(ph)}" aria-label="Ta réponse"></form></div>`;
  }
  function lobby(s) {
    const g = s.game, o = g.opt, n = s.players.filter(p => p.on).length, h = s.isHost;
    const chips = (k, list, cur, f) => list.map(v => `<button class="thchip ${v === cur ? "on" : ""}" data-act="dropt" data-k="${k}" data-v="${v}" aria-pressed="${v === cur}" ${h ? "" : "disabled"}>${f(v)}</button>`).join("");
    const on = new Set(o.cats), words = o.cats.reduce((t, c) => t + (g.catCount[c] || 0), 0);
    return ctx.lobbyTop(s, "Wajin Croquis") + `<div class="opts">
      <div class="drlopt"><b>Manches</b><div class="thchips">${chips("rounds", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], o.rounds, v => v)}</div><span class="small mut">Chacun dessine une fois par manche : ${o.rounds} manche${o.rounds > 1 ? "s" : ""} = ${o.rounds} dessin${o.rounds > 1 ? "s" : ""} par joueur.</span></div>
      <div class="drlopt"><b>Temps pour dessiner</b><div class="thchips">${chips("time", [60, 80, 100, 120], o.time, v => v + " s")}</div></div>
      <div class="themes"><div class="thhead"><b>Thèmes des mots</b><span class="small mut">${o.cats.length} thème${o.cats.length > 1 ? "s" : ""} · ${words} mots</span></div>
      <div class="thchips">${g.cats.map(c => `<button class="thchip ${on.has(c) ? "on" : ""}" data-act="drcat" data-c="${esc(c)}" aria-pressed="${on.has(c)}" ${h ? "" : "disabled"}>${esc(c)} <small>${g.catCount[c]}</small></button>`).join("")}</div></div></div>` +
      (h ? `<button class="btn" data-act="ostart" ${n < 2 ? "disabled" : ""}>Lancer la partie</button>${n < 2 ? '<p class="small mut">Il faut au moins 2 joueurs.</p>' : ""}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }
  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    const tools = g.phase === "draw" && g.mine ? toolbar() : `<p class="mut small drhelp">${g.phase === "draw" ? (g.found ? "Bien joué ! Attends que les autres trouvent." : "Tape ta réponse dans le chat à droite. Plus tu trouves vite, plus tu marques de points.") : "&nbsp;"}</p>`;
    return `<div class="drgame"><div class="drtop"><div class="row"><span class="wkt-title">WAJIN CROQUIS</span><span class="badge">Manche ${Math.min(g.round, g.rounds)} / ${g.rounds}</span></div>${wordBlock(g, s)}
      <div class="row" style="justify-content:flex-end"><span class="badge">Partie ${esc(s.code)}</span><button class="drtb drfull" data-act="drfull" title="${document.fullscreenElement ? "Quitter le plein écran" : "Plein écran"}" aria-label="Plein écran">${svg(document.fullscreenElement ? "unfull" : "full")}</button>${g.phase === "draw" || g.phase === "choose" ? ctx.timerHTML() : ""}</div></div>
      <div class="drgrid"><div class="drside">${players(g, s)}</div>
      <div class="drmid"><div class="drcanvas ${g.mine && g.phase === "draw" ? "can t-" + tool : ""}"><canvas id="drcv" width="${W}" height="${H}"></canvas>${overlay(g, s)}</div>${tools}</div>
      ${chat(g)}</div></div>`;
  }
  // Après chaque mise à jour de l'écran : toile redessinée si elle vient d'être recréée, chat descendu en bas.
  function after() {
    const s = S(), el = cv();
    if (s && s.game && s.game.tid && s.game.tid !== tid) { tid = s.game.tid; ops = []; }
    if (el && (el._tid !== tid || el._n == null)) redraw();
    const log = document.getElementById("drlog"), last = s && s.game && s.game.chat && s.game.chat.length ? s.game.chat[s.game.chat.length - 1].n : 0;
    if (log && (last !== lastChat || !log._init)) { log.scrollTop = log.scrollHeight; log._init = 1; lastChat = last; }
  }
  function onState(s) {
    const g = s.game;
    if (g && g.tid && g.tid !== tid) { tid = g.tid; ops = []; drawing = false; buf = []; }
  }
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (act === "drcol") { color = b.dataset.c; if (tool === "eraser") tool = "pen"; ctx.paint(); return true; }
    if (act === "drsize") { size = +b.dataset.i; ctx.paint(); return true; }
    if (act === "drtool") { tool = b.dataset.k; ctx.paint(); return true; }
    if (act === "drundo") { if (canDraw() && ops.length) local({ t: "u" }); return true; }
    if (act === "drclear") { if (canDraw() && ops.length) local({ t: "x" }); return true; }
    if (act === "drfull") {
      // Vrai plein écran du navigateur (barres et onglets cachés). Échap pour en sortir.
      try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {}
      return true;
    }
    if (act === "drpick") { ctx.send("dr:choose", +b.dataset.i); return true; }
    if (act === "dropt") { ctx.send("dr:opt", { [b.dataset.k]: +b.dataset.v }); return true; }
    if (act === "drcat" && g && g.opt) {
      const c = b.dataset.c, cur = new Set(g.opt.cats);
      cur.has(c) ? cur.delete(c) : cur.add(c);
      if (cur.size) ctx.send("dr:opt", { cats: [...cur] });
      return true;
    }
    return false;
  }
  document.addEventListener("fullscreenchange", () => { const s = S(); if (s && s.kind === "dr") ctx.paint(); });
  return { game, click, onState, onOps, onOp, after };
};
