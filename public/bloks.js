// Interface de Wajin Bloks : plateau, réserve de pièces sous le plateau, aperçu qui suit la souris.
// Les règles sont vérifiées par le serveur (server/games/bloks.js) ; ici on montre l'aperçu et on envoie le coup.
window.BloksUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  const N = 20;
  // 4 palettes de 4 couleurs, au choix de l'hôte dans le salon.
  const PALS = {
    sorbet: ["Sorbet", ["orange", "bleu", "violet", "vert-bleu"], ["#EE6A1F", "#2F6FE0", "#7C4DDB", "#0F9AA0"]],
    pastel: ["Pastel", ["pêche", "ciel", "lilas", "menthe"], ["#F29A6E", "#7FAEF0", "#B196EC", "#6CCBBA"]],
    soleil: ["Coucher de soleil", ["jaune", "orange", "corail", "prune"], ["#E9A80F", "#EE6A1F", "#E2445C", "#8E3B8E"]],
    ocean: ["Océan", ["lagon", "turquoise", "bleu", "marine"], ["#22B89F", "#1595B8", "#2F6FE0", "#26408E"]]
  };
  let NAMES = PALS.sorbet[1];
  const palStyle = k => PALS[k][2].map((c, i) => `--k${i}:${c}`).join(";");
  const PIECES = [
    [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1]], [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]
  ];
  const hoverDevice = () => matchMedia("(hover: hover)").matches;
  let sel = null, rot = 0, flip = false, hover = null, pinned = null;

  const norm = cells => { const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1])); return cells.map(([x, y]) => [x - mx, y - my]); };
  function shape(pi) {
    let c = PIECES[pi].map(([x, y]) => [flip ? -x : x, y]);
    for (let i = 0; i < rot; i++) c = c.map(([x, y]) => [-y, x]);
    return norm(c);
  }
  // Point d'accroche : la case la plus proche du centre de la pièce (la pièce est centrée sous la souris).
  function pivot(c) {
    const cx = c.reduce((s, v) => s + v[0], 0) / c.length, cy = c.reduce((s, v) => s + v[1], 0) / c.length;
    return c.reduce((b, v) => (Math.hypot(v[0] - cx, v[1] - cy) < Math.hypot(b[0] - cx, b[1] - cy) ? v : b), c[0]);
  }
  const ghostCells = at => { if (sel == null || !at) return []; const c = shape(sel), [px, py] = pivot(c); return c.map(([x, y]) => [x - px + at[0], y - py + at[1]]); };
  const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  // Couleur avec laquelle je joue (mon tour) ou je prépare mon coup en « fantôme » (pas mon tour).
  const myCol = s => { const g = s.game; if (g.mine) return g.turn; if (g.wheel && g.owner[g.wheel.color] === s.me) return g.wheel.color; const cs = g.owner.map((o, c) => o === s.me ? c : -1).filter(c => c >= 0); return cs.length ? (cs.find(c => !g.out[c]) ?? cs[0]) : null; };
  function valid(g, cells, col = g.turn) {
    const first = g.left[col].length === 21;
    let corner = false;
    for (const [x, y] of cells) {
      if (!inB(x, y) || g.board[y][x] !== -1) return false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inB(x + dx, y + dy) && g.board[y + dy][x + dx] === col) return false;
      if (first) { if (x === g.corners[col][0] && y === g.corners[col][1]) corner = true; }
      else for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (inB(x + dx, y + dy) && g.board[y + dy][x + dx] === col) corner = true;
    }
    return corner;
  }
  function hints(g, col = g.turn) {
    const out = new Set();
    if (g.left[col].length === 21) { out.add(g.corners[col].join(",")); return out; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (g.board[y][x] !== -1) continue;
      let side = false, corner = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inB(x + dx, y + dy) && g.board[y + dy][x + dx] === col) side = true;
      for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (inB(x + dx, y + dy) && g.board[y + dy][x + dx] === col) corner = true;
      if (corner && !side) out.add(x + "," + y);
    }
    return out;
  }

  // ---------- Roue d'échange (même style que la roulette du menu du site) ----------
  const WPAL = {
    sorbet: ["#EE6A1F", "#C2185B", "#F2896A", "#7C4DDB", "#E84A5F", "#D98A1F", "#B14DB8", "#F06A8A", "#B7471A", "#E05A9C", "#9A3FB0", "#F08A3A", "#D23C4E", "#C9739A", "#8E44AD", "#E0782F", "#A8325E", "#F2A04A", "#D4568C", "#6A3FC0", "#CC5A2E"],
    lagon: ["#2F6FE0", "#0E8C9E", "#1C3F99", "#4FA3F7", "#5B5FE0", "#1E88C7", "#2A4FB8", "#38B6D8", "#3A2FA8", "#5C8FF0", "#0F6E8C", "#7A6FE8", "#1B5BC4", "#2BA3B8", "#24308A", "#4A86E8", "#6F5BD8", "#1679B8", "#3550C8", "#1FA0C9", "#2C2A8F"]
  };
  const SEG = 360 / 21, SPIN_S = 4.2;
  const seen = {}; // moment où l'écran a vu chaque roue tourner / chaque résultat (pour l'animation)
  function wheelSVG(g, rotTo, delay) {
    const C = WPAL[document.documentElement.dataset.theme === "lagon" ? "lagon" : "sorbet"], rad = d => (d - 90) * Math.PI / 180, pt = (d, r) => `${(r * Math.cos(rad(d))).toFixed(2)},${(r * Math.sin(rad(d))).toFixed(2)}`;
    let h = "";
    PIECES.forEach((p, i) => {
      const a0 = i * SEG, a1 = a0 + SEG, mid = a0 + SEG / 2;
      h += `<path d="M0,0 L${pt(a0, 96)} A96,96 0 0 1 ${pt(a1, 96)} Z" fill="${C[i % C.length]}" stroke="#fff" stroke-width="1"/>`;
      // La pièce, couchée le long du rayon, en blanc.
      const w = Math.max(...p.map(v => v[0])) + 1, hh = Math.max(...p.map(v => v[1])) + 1, cs = 4.4;
      h += `<g transform="rotate(${(mid - 90).toFixed(2)}) translate(${(66 - w * cs / 2).toFixed(2)} ${(-hh * cs / 2).toFixed(2)})">${p.map(([x, y]) => `<rect x="${x * cs}" y="${y * cs}" width="${cs - .7}" height="${cs - .7}" rx=".8" fill="#fff"/>`).join("")}</g>`;
    });
    const anim = rotTo == null ? "" : `style="--a1:${rotTo}deg;animation-delay:${delay.toFixed(2)}s"`;
    return `<svg class="bkwsvg" viewBox="-100 -100 200 200" aria-hidden="true"><g class="bkwrot ${rotTo == null ? "" : "go"}" ${anim}>${h}</g><circle r="15" fill="#fff"/><circle r="96" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
  }
  function wheelBox(s) {
    const g = s.game, W = g.wheel;
    if (!W) return "";
    const who = (g.players.find(p => p.pid === g.owner[W.color]) || {}), me = who.pid === s.me, name = me ? "Tu es" : esc(who.name || "?") + " est";
    const col = `<span class="sw c${W.color}"></span> ${NAMES[W.color]}`;
    if (W.step === "offer") {
      const body = me
        ? `<p>Dernière chance : choisis dans ta réserve la pièce à donner, puis tourne la roue. Tu gagnes une des 21 pièces au hasard.</p>
           <div class="row" style="justify-content:center">${sel != null ? `<span class="bkwgive">Tu donnes ${mini(sel, W.color, 9)}</span>` : ""}<button class="btn" data-act="bkspin" ${sel == null ? "disabled" : ""}>Tourner la roue</button><button class="btn ghost" data-act="bkrefuse">J'arrête là</button></div>`
        : `<p class="mut">Il peut tenter la roue d'échange pour rester en jeu.</p>`;
      return `<div class="bkwheel glass in"><div class="bkwtop"><b>${name} bloqué</b><span class="small mut">${col}</span></div><div class="bkwwrap"><span class="bkwptr"></span>${wheelSVG(g, null)}</div>${body}</div>`;
    }
    // La roue tourne : même animation chez tout le monde, recalée sur le temps déjà écoulé.
    if (!seen[W.id]) seen[W.id] = Date.now() - Math.max(0, (g.total - g.left_ms));
    const el = (Date.now() - seen[W.id]) / 1000;
    const rotTo = 5 * 360 + (360 - (W.win * SEG + SEG / 2));
    const reveal = Math.max(0, SPIN_S - el);
    return `<div class="bkwheel glass"><div class="bkwtop"><b>${me ? "La roue tourne…" : name + " tente la roue"}</b><span class="small mut">${col} · donne ${mini(W.give, W.color, 7)}</span></div>
      <div class="bkwwrap"><span class="bkwptr"></span>${wheelSVG(g, rotTo, -el)}</div>
      <div class="bkwres" style="animation-delay:${reveal.toFixed(2)}s"><span>Pièce gagnée</span>${mini(W.win, W.color, 14)}</div></div>`;
  }
  // Après la roue : petit message (nouvelle pièce, ou aucune place = éliminé), visible quelques secondes.
  function wheelNote(s) {
    const g = s.game, R = g.wres;
    if (!R) return "";
    if (!seen["r" + R.id]) { seen["r" + R.id] = Date.now(); setTimeout(() => ctx.paint(), 4100); }
    if (Date.now() - seen["r" + R.id] > 4000) return "";
    const who = (g.players.find(p => p.pid === g.owner[R.color]) || {}), me = who.pid === s.me;
    const txt = R.ok ? (me ? "Nouvelle pièce ! À toi de la poser." : `${esc(who.name || "?")} récupère une nouvelle pièce et continue.`) : (me ? "Aucune place pour cette pièce : éliminé." : `Aucune place pour sa nouvelle pièce : ${esc(who.name || "?")} est éliminé.`);
    return `<div class="bkwnote glass ${R.ok ? "" : "ko"}">${mini(R.win, R.color, 10)}<b>${txt}</b></div>`;
  }

  // ---------- Affichage ----------
  const mini = (pi, col, cs, cells) => { const c = cells || PIECES[pi], w = Math.max(...c.map(v => v[0])) + 1, h = Math.max(...c.map(v => v[1])) + 1;
    return `<span class="bkmini" style="grid-template-columns:repeat(${w},${cs}px);grid-template-rows:repeat(${h},${cs}px)">${c.map(([x, y]) => `<i class="c${col}" style="grid-column:${x + 1};grid-row:${y + 1}"></i>`).join("")}</span>`; };
  function lobby(s) {
    const n = s.players.filter(p => p.on).length, ok = n === 2 || n === 4, cur = s.game.pal || "sorbet";
    const pals = Object.entries(PALS).map(([k, [name, , cols]]) => `<button class="bkpal ${k === cur ? "on" : ""}" data-act="bkpal" data-pal="${k}" ${s.isHost ? "" : "disabled"} aria-pressed="${k === cur}"><span class="row" style="gap:4px">${cols.map(c => `<i style="background:${c}"></i>`).join("")}</span><b>${name}</b></button>`).join("");
    return ctx.lobbyTop(s, "Wajin Bloks") + `<div class="opts"><b>Couleurs des pièces</b><span class="small mut" style="margin-top:-6px">${s.isHost ? "Choisis la palette de la partie." : "Choisie par l'hôte."}</span><div class="bkpals">${pals}</div></div><div class="opts"><b>Règles maison</b>${s.isHost
      ? `<label class="wopt"><span class="grow"><b>Roue d'échange</b><span class="small mut">Une couleur bloquée peut, une fois dans la partie, donner une pièce et tourner la roue pour en gagner une au hasard parmi les 21.</span></span><input type="checkbox" class="tgl" data-bkwheel ${s.game.wheelOn ? "checked" : ""}></label>`
      : `<div class="wopt"><span class="grow"><b>Roue d'échange</b><span class="small mut">Une couleur bloquée peut, une fois dans la partie, donner une pièce et tourner la roue pour en gagner une au hasard parmi les 21.</span></span><span class="badge">${s.game.wheelOn ? "Activée" : "Désactivée"}</span></div>`}</div><div class="opts"><b>2 ou 4 joueurs</b><span class="small mut">À 4, chacun a une couleur. À 2, chacun joue deux couleurs en alternant (la 1ʳᵉ et la 3ᵉ contre la 2ᵉ et la 4ᵉ).</span></div>` +
      ctx.lobbyGo(s.isHost ? `<button class="btn" data-act="ostart" ${ok ? "" : "disabled"}>Lancer la partie</button>${ok ? "" : `<p class="small mut">Il faut exactement 2 ou 4 joueurs (vous êtes ${n}).</p>`}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }
  function players(s) {
    const g = s.game;
    return g.players.map(p => {
      const cols = g.owner.map((o, c) => o === p.pid ? c : -1).filter(c => c >= 0);
      const cur = cols.includes(g.turn) && g.phase === "play";
      return `<div class="bkp ${cur ? "cur" : ""}">${av(p.av, 34)}<span class="grow"><b>${esc(p.pid === s.me ? "Toi" : p.name)}</b>
        <span class="bkcols">${cols.map(c => `<span class="sw c${c} ${g.out[c] ? "done" : ""}" title="${NAMES[c]}"></span><small>${g.colLeft[c]} carrés${g.out[c] && g.colLeft[c] ? " · bloqué" : ""}</small>`).join("")}</span></span></div>`;
    }).join("");
  }
  function board(s) {
    const g = s.game, mine = g.mine, mc = myCol(s), h = mine ? hints(g) : (sel != null && mc != null && g.phase === "play" ? hints(g, mc) : new Set()), last = new Set(g.lastMove ? g.lastMove.cells.map(c => c.join(",")) : []);
    let cells = "";
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = g.board[y][x], k = x + "," + y;
      cells += `<div class="bkc ${v >= 0 ? "c" + v : ""} ${last.has(k) ? "last" : ""} ${v < 0 && h.has(k) ? "hint" : ""}" data-x="${x}" data-y="${y}"></div>`;
    }
    const corners = g.corners.map((c, i) => `<span class="bkcorner c${i}" style="${c[0] ? "right" : "left"}:-7px;${c[1] ? "bottom" : "top"}:-7px"></span>`).join("");
    return `<div class="bkboard ${mine ? "mine" : sel != null ? "fantome" : ""}" id="bkboard">${corners}${cells}${g.phase === "play" ? wheelBox(s) + wheelNote(s) : ""}</div>`;
  }
  function tray(s) {
    const g = s.game;
    // Pièces affichées : celles de la couleur qui joue si c'est mon tour, sinon de ma prochaine couleur.
    const myCols = g.owner.map((o, c) => o === s.me ? c : -1).filter(c => c >= 0);
    if (!myCols.length) return `<div class="bktray"><p class="mut">Tu regardes la partie.</p></div>`;
    const col = myCol(s);
    const left = new Set(g.left[col]), cnt = i => g.left[col].filter(v => v === i).length;
    const giving = !!(g.wheel && g.wheel.step === "offer" && g.wheel.color === col);
    const pieces = PIECES.map((_, i) => `<button class="bkpiece ${sel === i ? "on" : ""} ${left.has(i) ? "" : "used"}" data-act="bksel" data-i="${i}" ${left.has(i) ? "" : "disabled"} aria-label="Pièce de ${PIECES[i].length} carré${PIECES[i].length > 1 ? "s" : ""}">${mini(i, col, 11, sel === i && !giving ? shape(i) : null)}${cnt(i) > 1 ? `<em class="bkx">×${cnt(i)}</em>` : ""}</button>`).join("");
    const touch = !hoverDevice();
    const R = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const F = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const ghostOk = g.mine && pinned && sel != null && valid(g, ghostCells(pinned));
    if (giving) return `<div class="bktray giving"><div class="bktrayhead"><b>Choisis la pièce à donner</b></div><div class="bkpieces">${pieces}</div></div>`;
    return `<div class="bktray"><div class="bktrayhead"><b>${g.mine ? `Tes pièces · <span class="sw c${col}"></span> ${NAMES[col]}` : `Tes pièces (${NAMES[col]})`}</b>
      <div class="row"><button class="btn ghost sm" data-act="bkrot" ${sel == null ? "disabled" : ""}>${R} <span class="bklbl2">Tourner</span>${touch ? "" : " <kbd>R</kbd>"}</button><button class="btn ghost sm ${flip ? "on" : ""}" data-act="bkflip" ${sel == null ? "disabled" : ""} aria-pressed="${flip}">${F} <span class="bklbl2">Miroir</span>${touch ? "" : " <kbd>F</kbd>"}</button>
      ${touch ? `<button class="btn ghost sm" data-act="bkcancel" ${pinned ? "" : "disabled"}>Annuler</button><button class="btn sm" data-act="bkput" ${ghostOk ? "" : "disabled"}>Poser la pièce</button>` : ""}</div></div>
      <div class="bkpieces">${pieces}</div>
      <p class="small mut bkhelp" style="margin:6px 0 0">${g.mine ? (touch ? "Choisis une pièce, touche une case pour la placer en aperçu, puis pose-la." : "Choisis une pièce, survole le plateau : molette ou R pour tourner, clic droit ou F pour le miroir, clic pour poser, Échap pour annuler.") : "Pas ton tour : essaie tes pièces en fantôme pour préparer ton coup."}</p></div>`;
  }
  function end(s) {
    const g = s.game, rank = [...g.players].sort((a, b) => b.score - a.score);
    return `<div class="rend pop"><h2>${esc(rank[0].pid === s.me ? "Tu gagnes" : rank[0].name + " gagne")} la partie&nbsp;!</h2>
      <div class="scroll"><table class="rtable"><thead><tr><th></th><th>Joueur</th><th>Carrés restants</th><th>Points</th></tr></thead><tbody>${rank.map((p, i) => {
        const cols = g.owner.map((o, c) => o === p.pid ? c : -1).filter(c => c >= 0);
        return `<tr><td><b>${i + 1}</b></td><td class="pn">${av(p.av, 30)}<b>${esc(p.pid === s.me ? "Toi" : p.name)}</b></td><td>${cols.map(c => `<span class="sw c${c}"></span> ${g.colLeft[c]}`).join(" · ")}</td><td><b>${p.score}</b></td></tr>`; }).join("")}</tbody></table></div>
      <p class="small mut">−1 par carré restant · +15 si toutes les pièces sont posées · +5 de plus si la dernière était le carré seul.</p>
      <div class="row" style="margin-top:12px">${s.isHost ? `<button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button>` : `<span class="mut">En attente de l'hôte…</span>`}</div></div>`;
  }
  function game(s) {
    const g = s.game;
    NAMES = PALS[g.pal || "sorbet"][1];
    return `<div class="bkpalwrap" style="${palStyle(g.pal || "sorbet")}">${inner(s)}</div>`;
  }
  function inner(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    const turnName = (g.players.find(p => p.pid === g.owner[g.turn]) || {}).name || "?";
    const wName = g.wheel ? ((g.players.find(p => p.pid === g.owner[g.wheel.color]) || {}).pid === s.me ? "Toi" : esc(turnName)) : "";
    const status = g.phase === "end" ? "Partie terminée" : g.wheel ? `Roue d'échange · ${wName} · <span class="sw c${g.wheel.color}"></span> ${NAMES[g.wheel.color]}` : g.mine ? `À toi de jouer · <span class="sw c${g.turn}"></span> ${NAMES[g.turn]}` : `Au tour de ${esc(turnName)} · <span class="sw c${g.turn}"></span> ${NAMES[g.turn]}`;
    const head = `<div class="wkhead"><div class="row"><span class="wkt-title">WAJIN BLOKS</span><span class="badge">${g.two ? "2 joueurs" : "4 joueurs"}</span><span class="badge">Coup ${g.moveNo}</span><span class="badge">Partie ${esc(s.code)}</span></div>
      <div class="row">${g.phase === "play" ? ctx.timerHTML() : ""}<b>${status}</b></div></div>`;
    if (g.phase === "end") return head + `<div class="bkwrap"><div class="bkside">${players(s)}</div><div class="bkmain">${board(s)}</div></div>` + end(s);
    return head + `<div class="bkwrap"><div class="bkside">${players(s)}</div><div class="bkmain">${board(s)}${tray(s)}</div></div>`;
  }

  // ---------- Aperçu de la pièce sur le plateau ----------
  function drawGhost() {
    const s = S(), g = s && s.game, el = document.getElementById("bkboard");
    if (!el) return;
    el.querySelectorAll(".gok,.gbad").forEach(c => c.classList.remove("gok", "gbad"));
    if (!g || g.phase !== "play" || sel == null) return;
    const col = myCol(s); if (col == null) return;
    const at = hoverDevice() ? hover : pinned || hover; if (!at) return;
    const cells = ghostCells(at), ok = valid(g, cells, col);
    for (const [x, y] of cells) { if (!inB(x, y)) continue; const c = el.children[4 + y * N + x]; if (c) c.classList.add(ok ? "gok" : "gbad"); }
  }
  function tryPlace(at) {
    const s = S(), g = s.game, cells = ghostCells(at);
    if (!valid(g, cells)) return false;
    ctx.send("bk:place", { piece: sel, cells });
    sel = null; pinned = null; hover = null;
    return true;
  }
  document.addEventListener("mouseover", e => { const c = e.target.closest && e.target.closest(".bkc"); if (!c || !hoverDevice()) return; hover = [+c.dataset.x, +c.dataset.y]; drawGhost(); });
  document.addEventListener("mouseout", e => { if (e.target.closest && e.target.closest("#bkboard") && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("#bkboard"))) { hover = null; drawGhost(); } });
  document.addEventListener("wheel", e => { if (sel == null || !(e.target.closest && e.target.closest("#bkboard"))) return; e.preventDefault(); rot = (rot + (e.deltaY > 0 ? 1 : 3)) % 4; ctx.paint(); }, { passive: false });
  // Clic droit sur le plateau : retourne la pièce en miroir.
  document.addEventListener("contextmenu", e => { if (sel == null || !(e.target.closest && e.target.closest("#bkboard"))) return; e.preventDefault(); flip = !flip; ctx.paint(); });
  document.addEventListener("keydown", e => {
    const s = S(); if (!s || s.kind !== "bk" || !s.game || s.game.phase !== "play" || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if ((e.key === "r" || e.key === "R") && sel != null) { rot = (rot + 1) % 4; ctx.paint(); }
    else if ((e.key === "f" || e.key === "F") && sel != null) { flip = !flip; ctx.paint(); }
    else if (e.key === "Escape" && sel != null) { sel = null; pinned = null; ctx.paint(); }
  });
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (act === "bkspin") { if (sel != null) { ctx.send("bk:spin", { give: sel }); sel = null; } return true; }
    if (act === "bkrefuse") { ctx.send("bk:refuse"); sel = null; return true; }
    if (act === "bkpal") { ctx.send("bk:opt", { pal: b.dataset.pal }); return true; }
    if (act === "bksel") { const i = +b.dataset.i; sel = sel === i ? null : i; rot = 0; flip = false; ctx.paint(); return true; }
    if (act === "bkrot") { rot = (rot + 1) % 4; ctx.paint(); return true; }
    if (act === "bkflip") { flip = !flip; ctx.paint(); return true; }
    if (act === "bkcancel") { pinned = null; ctx.paint(); return true; }
    if (act === "bkput") { if (pinned) tryPlace(pinned); return true; }
    return false;
  }
  // Clic (ou toucher) sur une case du plateau.
  document.addEventListener("click", e => {
    const c = e.target.closest && e.target.closest(".bkc"); if (!c) return;
    const s = S(); if (!s || !s.game || s.game.phase !== "play" || sel == null) return;
    const at = [+c.dataset.x, +c.dataset.y];
    // Pas mon tour : sur PC l'aperçu suit la souris, un clic ne doit pas le figer sur le plateau.
    if (!s.game.mine) { if (!hoverDevice()) { pinned = at; ctx.paint(); } return; }
    if (hoverDevice()) { if (!tryPlace(at)) { c.closest("#bkboard").classList.remove("shake"); void c.offsetWidth; c.closest("#bkboard").classList.add("shake"); } }
    else { pinned = at; ctx.paint(); }
  });
  document.addEventListener("change", e => { if (e.target.dataset && "bkwheel" in e.target.dataset) ctx.send("bk:opt", { wheel: e.target.checked }); });
  function onState(s) {
    const g = s.game;
    if (!g || g.phase !== "play") { sel = null; pinned = null; return; }
    const col = myCol(s);
    if (col == null || (sel != null && !g.left[col].includes(sel))) { sel = null; pinned = null; }
    if (hoverDevice()) pinned = null;
  }
  return { game, click, onState, after: drawGhost };
};
