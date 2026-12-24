// Interface de Wajin Croquis : toile partagée, outils de dessin, chat des réponses (disposition « atelier » en 3 colonnes).
// Les règles et les points sont gérés par le serveur (server/games/croquis.js) ; ici on dessine et on affiche.
window.CroquisUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  const W = 800, H = 600;
  const COLORS = ["#1b1b1b", "#ffffff", "#8a8a8a", "#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa", "#f06292", "#6d4c41", "#26c6da"];
  const SIZES = [4, 10, 18, 32];
  let color = COLORS[0], size = 1, tool = "pen";
  let tid = null, L = [[], []];      // dessins du tour en cours, une liste d'opérations par toile (2 toiles en duel)
  let drawing = false, buf = [], flushT = 0, lastChat = 0;

  // ---------- Dessin sur la toile ----------
  const cv = i => document.getElementById(i ? "drcv2" : "drcv");
  const mySide = () => { const s = S(), g = s && s.game; return g && g.side > 0 ? 1 : 0; };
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
  function redraw(i = 0) {
    const el = cv(i); if (!el) return;
    const c = el.getContext("2d", { willReadFrequently: false }), ops = L[i];
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    for (const o of ops) o.t === "f" ? flood(c, o.p[0], o.p[1], o.c) : strokeSeg(c, o, 0);
    el._tid = tid; el._n = ops.length;
  }
  // Applique une opération (reçue ou faite par moi) au dessin local, sur la toile o.s (0 par défaut).
  function apply(o) {
    const i = o.s ? 1 : 0, ops = L[i], el = cv(i), c = el && el.getContext("2d", { willReadFrequently: false });
    if (o.t === "b") { const s = { t: "s", c: o.c, w: o.w, p: o.p.slice() }; ops.push(s); if (c) strokeSeg(c, s, 0); }
    else if (o.t === "m") { const s = ops[ops.length - 1]; if (!s || s.t !== "s") return; const from = s.p.length; s.p.push(...o.p); if (c) strokeSeg(c, s, from); }
    else if (o.t === "f") { ops.push({ t: "f", c: o.c, p: o.p }); if (c) flood(c, o.p[0], o.p[1], o.c); }
    else if (o.t === "u") { ops.pop(); redraw(i); }
    else if (o.t === "x") { L[i] = []; redraw(i); }
  }
  function onOps(d) { if (!d) return; tid = d.tid; L = [Array.isArray(d.ops) ? d.ops : [], Array.isArray(d.ops2) ? d.ops2 : []]; redraw(0); redraw(1); }
  function onOp(o) { if (o.tid !== tid) return; apply(o); }

  const canDraw = () => { const s = S(); return s && s.kind === "dr" && s.game && s.game.phase === "draw" && s.game.mine; };
  const pos = e => { const r = cv(mySide()).getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; };
  function flush() { clearTimeout(flushT); flushT = 0; if (buf.length) { ctx.send("dr:op", { t: "m", p: buf }); buf = []; } }
  function local(o) { apply(Object.assign({ s: mySide() }, o)); ctx.send("dr:op", o); }
  document.addEventListener("pointerdown", e => {
    if (!canDraw() || e.target !== cv(mySide()) || e.button > 0) return;
    e.preventDefault();
    const p = pos(e);
    if (tool === "fill") { if (p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H) local({ t: "f", c: color, p }); return; }
    drawing = true; e.target.setPointerCapture(e.pointerId);
    local({ t: "b", c: tool === "eraser" ? "#ffffff" : color, w: SIZES[size] * (tool === "eraser" ? 1.6 : 1), p });
  });
  document.addEventListener("pointermove", e => {
    if (!drawing || !canDraw()) return;
    const p = pos(e), ops = L[mySide()], s = ops[ops.length - 1];
    if (!s || s.t !== "s") return;
    const lx = s.p[s.p.length - 2], ly = s.p[s.p.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) < 2) return;
    apply({ t: "m", p, s: mySide() });
    buf.push(p[0], p[1]);
    if (!flushT) flushT = setTimeout(flush, 25);
  });
  const stop = () => { if (!drawing) return; drawing = false; flush(); };
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", stop);
  document.addEventListener("keydown", e => {
    if (!canDraw() || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) { e.preventDefault(); if (L[mySide()].length) local({ t: "u" }); }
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
    const dn = (g.players.find(p => p.pid === g.drawer) || {}).name || (g.duel ? "Le mot" : "?");
    if (g.phase === "choose") return `<div class="drword"><span class="lbl">${g.mine ? (g.duel ? "TON DUEL" : "À TOI DE DESSINER") : g.duel ? "NOUVEAU DUEL" : "NOUVEAU TOUR"}</span><span class="w">${g.chooser ? "Choisis ton mot" : g.duel && !g.drawer ? "Choix du mot…" : esc(dn) + " choisit…"}</span></div>`;
    if (g.phase === "end") return `<div class="drword"><span class="lbl">PARTIE TERMINÉE</span><span class="w">Classement</span></div>`;
    if (g.mine && g.phase === "draw") return `<div class="drword"><span class="lbl">${g.duel ? "TU DESSINES (MÊME MOT QUE TON ADVERSAIRE)" : "TU DESSINES"}</span><span class="w">${esc(g.word)}</span></div>`;
    const lbl = g.phase === "reveal" ? "LE MOT ÉTAIT" : g.found ? "TROUVÉ !" : `DEVINE LE MOT · ${g.nLetters} LETTRES`;
    return `<div class="drword ${g.found ? "ok" : ""}"><span class="lbl">${lbl}</span><span class="drmask">${g.mask.map(c => c === " " ? '<span class="sp"></span>' : /['-]/.test(c) ? `<span class="pu">${esc(c)}</span>` : `<span class="l ${c === "_" ? "" : "on"}">${c === "_" ? "" : esc(c)}</span>`).join("")}</span></div>`;
  }
  function players(g, s) {
    const rank = [...g.players].sort((a, b) => b.score - a.score), pos = p => rank.indexOf(p) + 1;
    return rank.map(p => {
      const dr = (p.dr || p.pid === g.drawer) && g.phase !== "end", tag = dr ? '<span class="tag" title="Dessine">✏️</span>' : p.found ? `<span class="tag g">+${p.gained}</span>` : g.phase === "reveal" && p.gained ? `<span class="tag g">+${p.gained}</span>` : "";
      return `<div class="drpl ${dr ? "dr" : ""} ${p.found ? "ok" : ""} ${p.on ? "" : "off"}"><span class="rk">#${pos(p)}</span>${av(p.av, 38)}<span class="who"><b>${esc(p.name)}${p.pid === s.me ? " <small>(toi)</small>" : ""}</b><span>${p.score} pts</span></span>${dr && g.phase === "reveal" && p.gained ? `<span class="tag g">+${p.gained}</span>` : tag}</div>`;
    }).join("");
  }
  function overlay(g, s) {
    const dp = g.players.find(p => p.pid === g.drawer) || {};
    if (g.phase === "choose" && g.duel) {
      // Duel secret : on ne voit que soi-même, l'autre (ou les deux) est un joueur mystère.
      const [a, b] = g.drawers.map(id => (id && g.players.find(p => p.pid === id)) || null);
      const face = p => (p ? av(p.av, 72) : mystery(72)), nm = p => (p ? (p.pid === s.me ? "Toi" : esc(p.name)) : "?");
      const vs = `<div class="drvs">${face(a)}<b>VS</b>${face(b)}</div><h3>${g.mine ? `${nm(a)} contre ${nm(b)}` : "Duel mystère"}</h3>`;
      const sub = g.mine ? "Ton adversaire reste secret jusqu'à la fin du duel." : "Deux joueurs dessinent en secret. Devine le mot, puis vote pour le meilleur dessin !";
      return g.chooser
        ? `<div class="drover">${vs}<p class="mut">Choisis le mot que vous allez dessiner tous les deux :</p><div class="row" style="justify-content:center">${g.choices.map((w, i) => `<button class="btn" data-act="drpick" data-i="${i}">${esc(w)}</button>`).join("")}</div><span class="mut small">${sub}</span></div>`
        : `<div class="drover">${vs}<span class="mut small">Choix du mot en cours… ${sub}</span></div>`;
    }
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
    const duel = o.mode === "duel", duelErr = n < 3 ? "Le mode duel demande au moins 3 joueurs." : "";
    const modeRow = `<div class="drlopt"><b>Mode de jeu</b><div class="thchips">${[["classic", "Classique"], ["duel", "Duel"]].map(([v, t]) => `<button class="thchip ${o.mode === v ? "on" : ""}" data-act="drmode" data-v="${v}" aria-pressed="${o.mode === v}" ${h ? "" : "disabled"}>${t}</button>`).join("")}</div>
      <span class="small mut">${duel ? "Deux joueurs dessinent le même mot en même temps. Ceux qui trouvent votent deux fois : le dessin qui les a fait deviner, et le plus beau. 3 joueurs au moins, pair ou impair." : "Un joueur dessine, les autres devinent."}</span></div>`;
    const rounds = duel
      ? `<div class="drlopt"><b>Duels</b><span class="small mut">Tout le monde affronte tout le monde une fois${n >= 3 ? ` : avec ${n} joueurs, ${n % 2 ? n : n - 1} manches de ${Math.floor(n / 2)} duel${n >= 4 ? "s" : ""}, soit ${n * (n - 1) / 2} duels en tout.${n % 2 ? " Nombre impair : à chaque manche, un joueur différent ne dessine pas et devine." : ""}` : "."}</span></div>`
      : `<div class="drlopt"><b>Manches</b><div class="thchips">${chips("rounds", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], o.rounds, v => v)}</div><span class="small mut">Chacun dessine une fois par manche : ${o.rounds} manche${o.rounds > 1 ? "s" : ""} = ${o.rounds} dessin${o.rounds > 1 ? "s" : ""} par joueur.</span></div>`;
    const bad = duel ? duelErr : n < 2 ? "Il faut au moins 2 joueurs." : "";
    return ctx.lobbyTop(s, "Wajin Croquis") + `<div class="opts">${modeRow}${rounds}
      <div class="drlopt"><b>Temps pour dessiner</b><div class="thchips">${chips("time", [60, 80, 100, 120], o.time, v => v + " s")}</div></div>
      <div class="themes"><div class="thhead"><b>Thèmes des mots</b><span class="small mut">${o.cats.length} thème${o.cats.length > 1 ? "s" : ""} · ${words} mots</span></div>
      <div class="thchips">${g.cats.map(c => `<button class="thchip ${on.has(c) ? "on" : ""}" data-act="drcat" data-c="${esc(c)}" aria-pressed="${on.has(c)}" ${h ? "" : "disabled"}>${esc(c)} <small>${g.catCount[c]}</small></button>`).join("")}</div></div></div>` +
      ctx.lobbyGo(h ? `<button class="btn" data-act="ostart" ${bad ? "disabled" : ""}>Lancer la partie</button>${bad ? `<p class="small mut">${bad}</p>` : ""}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }
  // Mode duel : deux toiles côte à côte, le nom des dessinateurs au-dessus, le vote dessous.
  function duelMid(g, s) {
    const P = id => g.players.find(p => p.pid === id) || {}, r = g.result, showRes = r && r.guess && g.phase === "reveal";
    const col = i => {
      // Tant que le duel n'est pas fini, le dessin d'un joueur mystère s'appelle « Dessin A » ou « Dessin B ».
      const known = !!g.drawers[i], p = known ? P(g.drawers[i]) : {}, me = g.side === i, hid = g.mine && !me && g.phase === "draw";
      const won = showRes && (r.guess.win === i || r.beau.win === i);
      const res = showRes ? `<span class="tag" title="M'a fait deviner">🎯 ${r.guess.v[i]}</span><span class="tag" title="Le plus beau">✨ ${r.beau.v[i]}</span>${p.gained ? `<span class="tag g">+${p.gained}</span>` : ""}${won ? '<span class="crown" title="Gagne un vote">👑</span>' : ""}` : "";
      const head = `<div class="drdn ${won ? "win" : ""}">${known ? av(p.av, 30) : mystery(30)}<b>${known ? esc(p.name || "?") : "Dessin " + "AB"[i]}${me ? " <small>(toi)</small>" : ""}</b>${res}</div>`;
      // Deux votes après avoir trouvé : « m'a fait deviner » et « le plus beau », chacun sur le dessin de son choix.
      let foot = "";
      if (g.phase === "draw" && !g.mine && g.found) {
        const one = (k, cur, txt, done) => cur == null ? `<button class="btn drvote ${k}" data-act="drvote" data-k="${k}" data-s="${i}">${txt}</button>` : cur === i ? `<span class="drvoted">${done} ✓</span>` : "";
        foot = `<div class="drvotes">${one("guess", g.voted, "🎯 M'a fait deviner", "🎯 M'a fait deviner")}${one("beau", g.votedB, "✨ Le plus beau", "✨ Le plus beau")}</div>`;
      }
      return `<div class="drcol ${g.voted === i || g.votedB === i ? "voted" : ""}">${head}<div class="drcanvas ${me && g.phase === "draw" ? "can t-" + tool : ""}"><canvas id="${i ? "drcv2" : "drcv"}" width="${W}" height="${H}"></canvas>${hid ? `<div class="drover hid">${mystery(56)}<h3>Dessin caché</h3><span class="mut small">Tu verras le dessin et le nom de ton adversaire à la fin du duel.</span></div>` : ""}</div>${foot}</div>`;
    };
    const ov = g.phase === "choose" || g.phase === "end" ? `<div class="drduelov">${overlay(g, s)}</div>` : "";
    return `<div class="drduel">${col(0)}${col(1)}${ov}</div>`;
  }
  const mystery = n => `<span class="drq" style="width:${n}px;height:${n}px;font-size:${Math.round(n * .55)}px" aria-label="Joueur mystère">?</span>`;
  function duelHelp(g) {
    if (g.phase === "draw") {
      if (g.mine) return "";
      if (!g.found) return "Tape ta réponse dans le chat. Dès que tu trouves, tu votes : le dessin qui t'a fait deviner, et le plus beau.";
      if (g.voted == null && g.votedB == null) return "Bravo ! Vote deux fois : le dessin qui t'a fait deviner, et le plus beau.";
      if (g.voted == null) return "Encore un vote : quel dessin t'a fait deviner ?";
      if (g.votedB == null) return "Encore un vote : quel est le plus beau dessin ?";
      return `Votes enregistrés (${g.nVotes} joueur${g.nVotes > 1 ? "s ont" : " a"} voté). Les résultats arrivent à la fin du duel.`;
    }
    if (g.phase === "reveal" && g.result) {
      const r = g.result, P = id => (g.players.find(p => p.pid === id) || {}).name || "?";
      if (!r.guess.pot && !r.beau.pot) return "Aucun vote : personne ne gagne ce duel.";
      const line = (x, lbl) => !x.pot ? "" : x.win >= 0 ? `${lbl} <b>${esc(P(g.drawers[x.win]))}</b> (${x.v[x.win]} à ${x.v[1 - x.win]}, +${x.pot})` : `${lbl} égalité (+${Math.round(x.pot / 20) * 10} chacun)`;
      return [line(r.guess, "🎯 A fait deviner :"), line(r.beau, "✨ Le plus beau :")].filter(Boolean).join(" · ");
    }
    return "&nbsp;";
  }
  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    if (g.duel) {
      const help = duelHelp(g);
      return `<div class="drgame duel"><div class="drtop"><div class="row"><span class="wkt-title">WAJIN CROQUIS</span><span class="badge">Duel · manche ${Math.min(g.round, g.rounds)} / ${g.rounds}</span></div>${wordBlock(g, s)}
        <div class="row" style="justify-content:flex-end"><span class="badge">Partie ${esc(s.code)}</span><button class="drtb drfull" data-act="drfull" title="${document.fullscreenElement ? "Quitter le plein écran" : "Plein écran"}" aria-label="Plein écran">${svg(document.fullscreenElement ? "unfull" : "full")}</button>${g.phase === "draw" || g.phase === "choose" ? ctx.timerHTML() : ""}</div></div>
        <div class="drgrid"><div class="drside">${players(g, s)}</div>
        <div class="drmid">${duelMid(g, s)}${g.phase === "draw" && g.mine ? toolbar() : `<p class="mut small drhelp ${g.phase === "reveal" && g.result && g.result.guess && (g.result.guess.pot || g.result.beau.pot) ? "drres" : ""}">${help}</p>`}</div>
        ${chat(g)}</div></div>`;
    }
    const tools = g.phase === "draw" && g.mine ? toolbar() : `<p class="mut small drhelp">${g.phase === "draw" ? (g.found ? "Bien joué ! Attends que les autres trouvent." : "Tape ta réponse dans le chat à droite. Plus tu trouves vite, plus tu marques de points.") : "&nbsp;"}</p>`;
    return `<div class="drgame"><div class="drtop"><div class="row"><span class="wkt-title">WAJIN CROQUIS</span><span class="badge">Manche ${Math.min(g.round, g.rounds)} / ${g.rounds}</span></div>${wordBlock(g, s)}
      <div class="row" style="justify-content:flex-end"><span class="badge">Partie ${esc(s.code)}</span><button class="drtb drfull" data-act="drfull" title="${document.fullscreenElement ? "Quitter le plein écran" : "Plein écran"}" aria-label="Plein écran">${svg(document.fullscreenElement ? "unfull" : "full")}</button>${g.phase === "draw" || g.phase === "choose" ? ctx.timerHTML() : ""}</div></div>
      <div class="drgrid"><div class="drside">${players(g, s)}</div>
      <div class="drmid"><div class="drcanvas ${g.mine && g.phase === "draw" ? "can t-" + tool : ""}"><canvas id="drcv" width="${W}" height="${H}"></canvas>${overlay(g, s)}</div>${tools}</div>
      ${chat(g)}</div></div>`;
  }
  // Après chaque mise à jour de l'écran : toile redessinée si elle vient d'être recréée, chat descendu en bas.
  function after() {
    const s = S();
    if (s && s.game && s.game.tid && s.game.tid !== tid) { tid = s.game.tid; L = [[], []]; }
    for (const i of [0, 1]) { const el = cv(i); if (el && (el._tid !== tid || el._n == null)) redraw(i); }
    const log = document.getElementById("drlog"), last = s && s.game && s.game.chat && s.game.chat.length ? s.game.chat[s.game.chat.length - 1].n : 0;
    if (log && (last !== lastChat || !log._init)) { log.scrollTop = log.scrollHeight; log._init = 1; lastChat = last; }
  }
  // Son « trouvé ! » : joué chez tout le monde dès qu'un joueur trouve le mot (même bouton « couper le son » que le reste du site).
  let actx = null, lastOk = null;
  function foundSound(mine) {
    if (window.WG_MUTED) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime, out = actx.createGain(); out.gain.value = mine ? .2 : .15; out.connect(actx.destination);
      // Petit arpège qui monte, façon pièce gagnée (plus long quand c'est moi qui trouve).
      const notes = mine ? [[784, 0], [1047, .08], [1319, .16], [1568, .24]] : [[880, 0], [1319, .09]];
      notes.forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = "triangle"; o.frequency.value = f; o.connect(g); g.connect(out);
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.9, t + d + .015); g.gain.exponentialRampToValueAtTime(.001, t + d + .5);
        o.start(t + d); o.stop(t + d + .55);
      });
    } catch (e) {}
  }
  document.addEventListener("pointerdown", () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }, { once: true });
  function onState(s) {
    const g = s.game;
    if (g && Array.isArray(g.chat)) {
      const oks = g.chat.filter(m => m.k === "ok"), last = oks.length ? oks[oks.length - 1].n : 0;
      // Pas de son au premier affichage (arrivée ou rechargement), seulement pour les nouveaux « a trouvé ».
      if (lastOk !== null && last > lastOk) { const fresh = oks.filter(m => m.n > lastOk); foundSound(fresh.some(m => m.mine)); }
      lastOk = last;
    } else lastOk = null;
    if (g && g.tid && g.tid !== tid) { tid = g.tid; L = [[], []]; drawing = false; buf = []; }
  }
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (act === "drcol") { color = b.dataset.c; if (tool === "eraser") tool = "pen"; ctx.paint(); return true; }
    if (act === "drsize") { size = +b.dataset.i; ctx.paint(); return true; }
    if (act === "drtool") { tool = b.dataset.k; ctx.paint(); return true; }
    if (act === "drundo") { if (canDraw() && L[mySide()].length) local({ t: "u" }); return true; }
    if (act === "drclear") { if (canDraw() && L[mySide()].length) local({ t: "x" }); return true; }
    if (act === "drvote") { ctx.send("dr:vote", { s: +b.dataset.s, k: b.dataset.k }); return true; }
    if (act === "drfull") {
      // Vrai plein écran du navigateur (barres et onglets cachés). Échap pour en sortir.
      try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {}
      return true;
    }
    if (act === "drpick") { ctx.send("dr:choose", +b.dataset.i); return true; }
    if (act === "drmode") { ctx.send("dr:opt", { mode: b.dataset.v }); return true; }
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
