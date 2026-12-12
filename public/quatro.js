// Interface de Wajin Quatro : grille où l'on fait tomber des pions, le premier qui en aligne 4 gagne.
// Les règles sont vérifiées par le serveur (server/games/quatro.js) ; ici on montre la grille et on envoie le coup.
window.QuatroUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  // Une couleur de pion par place autour de la table (dans l'ordre du jeu).
  const NAMES = ["Soleil", "Framboise", "Bleu", "Menthe", "Violet", "Nacre"];
  const SIZES = { 2: [7, 6], 3: [9, 7], 4: [11, 8], 5: [13, 9], 6: [15, 10] };
  let arm = false; // bombe armée : le prochain clic sur un pion adverse le fait exploser
  const seen = {};

  // tag change d'un coup à l'autre : la grille est mise à jour par comparaison, un autre élément relance l'animation.
  const pion = (k, cls = "", tag = "i") => `<${tag} class="q4pc q${k} ${cls}"></${tag}>`;
  const BOMB = '<svg class="q4bombi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="14" r="7" fill="currentColor"/><path d="M15 9l2.6-2.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18.4 3.2l.5 1.7M21.4 5.1l-1.7.5M20.8 2.4l-1.2 1.2" stroke="#FFB020" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.5" r="1.6" fill="#fff" opacity=".55"/></svg>';

  // ---------- Salon ----------
  function lobby(s) {
    const n = s.players.filter(p => p.on).length, ok = n >= 2 && n <= 6, g = s.game;
    const sizes = Object.entries(SIZES).map(([k, [c, r]]) => `<span class="q4sz ${+k === n ? "on" : ""}"><b>${k} joueurs</b><small>${c} × ${r}</small></span>`).join("");
    const bombTxt = "Une fois dans la partie, à la place de jouer, tu fais exploser un pion adverse. Les pions du dessus retombent d'une case.";
    return ctx.lobbyTop(s, "Wajin Quatro") + `<div class="opts"><b>Taille de la grille</b><span class="small mut" style="margin-top:-6px">Elle grandit avec le nombre de joueurs. Toujours 4 pions à aligner.</span><div class="q4szs">${sizes}</div></div>
      <div class="opts"><b>Règles maison</b>${s.isHost
        ? `<label class="wopt"><span class="grow"><b>Bombe</b><span class="small mut">${bombTxt}</span></span><input type="checkbox" class="tgl" data-q4bomb ${g.bombOn ? "checked" : ""}></label>`
        : `<div class="wopt"><span class="grow"><b>Bombe</b><span class="small mut">${bombTxt}</span></span><span class="badge">${g.bombOn ? "Activée" : "Désactivée"}</span></div>`}</div>` +
      ctx.lobbyGo(s.isHost ? `<button class="btn" data-act="ostart" ${ok ? "" : "disabled"}>Lancer la partie</button>${ok ? "" : `<p class="small mut">Il faut de 2 à 6 joueurs (vous êtes ${n}).</p>`}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }

  // ---------- Partie ----------
  function players(s) {
    const g = s.game;
    return g.players.map(p => {
      const cur = g.phase === "play" && g.turn === p.col, win = g.phase === "end" && g.winner === p.pid;
      return `<div class="q4p ${cur ? "cur" : ""} ${win ? "win" : ""} ${p.on ? "" : "off"}">${av(p.av, 36)}<span class="grow"><b>${esc(p.pid === s.me ? "Toi" : p.name)}</b><small>${pion(p.col, "sm")}${NAMES[p.col]}${p.wins ? ` · ${p.wins} victoire${p.wins > 1 ? "s" : ""}` : ""}</small></span>${g.bombOn ? `<span class="q4pb ${g.bombs[p.col] ? "" : "used"}" title="${g.bombs[p.col] ? "Bombe pas encore utilisée" : "Bombe utilisée"}">${BOMB}</span>` : ""}</div>`;
    }).join("");
  }
  function canBomb(g) {
    if (!g.mine || !g.bombOn || !g.bombs[g.me]) return false;
    return g.board.some(row => row.some(v => v >= 0 && v !== g.me));
  }
  function board(s) {
    const g = s.game, L = g.last, line = new Set((g.line || []).map(c => c.join(","))), tag = L && L.n % 2 ? "b" : "i";
    const bombing = arm && g.mine;
    let cols = "";
    for (let c = 0; c < g.cols; c++) {
      const full = g.board[0][c] >= 0;
      let cells = "";
      for (let r = 0; r < g.rows; r++) {
        const v = g.board[r][c];
        let cls = "", tg = "i";
        if (v >= 0 && L && L.c === c) {
          if (L.type === "drop" && L.r === r) { cls = "fall"; tg = tag; }
          if (L.type === "bomb" && r <= L.r && r > L.r - L.fell) { cls = "sink"; tg = tag; }
        }
        if (line.has(c + "," + r)) cls += " win";
        if (bombing && v >= 0 && v !== g.me) cls += " target";
        cells += `<span class="q4cell" data-c="${c}" data-r="${r}" style="--r:${r}">${v >= 0 ? pion(v, cls, tg) : ""}</span>`;
      }
      cols += `<button class="q4col ${full ? "full" : ""}" data-c="${c}" ${g.mine && !full && !bombing ? "" : 'tabindex="-1"'} aria-label="Colonne ${c + 1}${full ? " (pleine)" : ""}"><span class="q4ghost">${g.me >= 0 ? pion(g.me) : ""}</span>${cells}</button>`;
    }
    const boom = L && L.type === "bomb" ? `<${tag} class="q4boom" style="--c:${L.c};--r:${L.r}"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></${tag}>` : "";
    return `<div class="q4board ${g.phase === "end" ? "ended" : g.mine ? (bombing ? "bombing" : "myturn") : ""}" id="q4board" style="--cols:${g.cols};--rows:${g.rows}"><div class="q4grid">${cols}${boom}</div></div>`;
  }
  function status(s) {
    const g = s.game, t = g.players[g.turn] || {};
    if (g.phase === "end") {
      const w = g.players.find(p => p.pid === g.winner);
      return w ? `<b>${w.pid === s.me ? "Tu as gagné !" : esc(w.name) + " a gagné !"}</b>` : "<b>Grille pleine : égalité</b>";
    }
    if (g.mine) return arm ? "<b>Clique sur un pion adverse à faire exploser</b>" : `<b>À toi de jouer</b> ${pion(g.me, "sm")}`;
    return `Au tour de <b>${esc(t.name || "?")}</b> ${pion(g.turn, "sm")}`;
  }
  function lastNote(s) {
    const g = s.game, L = g.last;
    if (!L || g.phase !== "play") return "";
    const who = g.players[L.p] || {}, nm = who.pid === s.me ? "Tu" : esc(who.name || "?");
    if (L.type === "bomb") { const vic = g.players[L.hit] || {}; return `<p class="q4note">${BOMB}<span>${nm === "Tu" ? "Tu as fait" : nm + " a fait"} exploser un pion de ${vic.pid === s.me ? "toi" : esc(vic.name || "?")}.</span></p>`; }
    if (L.auto) return `<p class="q4note"><span>Temps écoulé : ${nm === "Tu" ? "ton" : "son"} pion est tombé au hasard.</span></p>`;
    return "";
  }
  function side(s) {
    const g = s.game, can = canBomb(g);
    const bombBtn = g.bombOn && g.me >= 0 && g.phase === "play" ? (g.bombs[g.me]
      ? `<button class="btn ${arm && g.mine ? "" : "ghost"} q4bombbtn" data-act="q4arm" ${can ? "" : "disabled"} aria-pressed="${arm && g.mine}">${BOMB}${arm && g.mine ? "Annuler la bombe" : "Utiliser ma bombe"}</button><p class="small mut">${arm && g.mine ? "Échap pour annuler." : g.mine ? "Une seule fois dans la partie, à la place de jouer." : "Utilisable à ton tour."}</p>`
      : `<p class="small mut q4used">${BOMB} Ta bombe est utilisée.</p>`) : "";
    return `<div class="q4side glass"><div class="q4title"><span class="wkt-title">WAJIN QUATRO</span><span class="row" style="gap:6px"><span class="badge">${g.cols} × ${g.rows}</span><span class="badge">Partie ${esc(s.code)}</span></span></div>
      ${g.phase === "play" ? `<div class="q4status">${ctx.timerHTML()}<span>${status(s)}</span></div>` : ""}${lastNote(s)}
      ${g.phase === "end" ? end(s) : ""}<div class="q4pls">${players(s)}</div>${bombBtn}</div>`;
  }
  function end(s) {
    const g = s.game, w = g.players.find(p => p.pid === g.winner);
    const rank = [...g.players].sort((a, b) => b.wins - a.wins);
    return `<div class="q4end pop">${w ? `${av(w.av, 64)}<h2>${w.pid === s.me ? "Tu gagnes&nbsp;!" : esc(w.name) + " gagne&nbsp;!"}</h2><p class="mut">4 pions ${NAMES[w.col].toLowerCase()} alignés ${pion(w.col, "sm")}</p>` : `<h2>Égalité&nbsp;!</h2><p class="mut">La grille est pleine, personne n'a aligné 4 pions.</p>`}
      ${rank.some(p => p.wins) ? `<div class="q4wins">${rank.map(p => `<span>${pion(p.col, "sm")}<b>${esc(p.pid === s.me ? "Toi" : p.name)}</b><em>${p.wins}</em></span>`).join("")}</div><p class="small mut" style="margin:0">Victoires depuis l'ouverture du salon</p>` : ""}
      <div class="row" style="margin-top:6px">${s.isHost ? `<button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button>` : `<span class="mut">En attente de l'hôte…</span>`}</div></div>`;
  }
  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return `<div class="q4lob">${lobby(s)}</div>`;
    if (!g.mine) arm = false;
    return `<div class="q4game fullgame"><div class="q4wrap">${side(s)}<div class="q4main">${board(s)}</div></div></div>`;
  }

  // ---------- Actions ----------
  function click(act) {
    if (act === "q4arm") { arm = !arm; ctx.paint(); return true; }
    return false;
  }
  document.addEventListener("click", e => {
    const s = S(); if (!s || s.kind !== "q4" || !s.game || s.game.phase !== "play" || !s.game.mine) return;
    const col = e.target.closest && e.target.closest(".q4col"); if (!col) return;
    const g = s.game;
    if (arm) {
      const cell = e.target.closest(".q4cell"); if (!cell) return;
      const c = +cell.dataset.c, r = +cell.dataset.r, v = g.board[r][c];
      if (v < 0 || v === g.me) return;
      arm = false; ctx.send("q4:bomb", { c, r });
      return;
    }
    const c = +col.dataset.c;
    if (g.board[0][c] >= 0) { col.classList.remove("nope"); void col.offsetWidth; col.classList.add("nope"); return; }
    ctx.send("q4:drop", c);
  });
  document.addEventListener("keydown", e => {
    const s = S(); if (!s || s.kind !== "q4" || !s.game || s.game.phase !== "play") return;
    if (e.key === "Escape" && arm) { arm = false; ctx.paint(); }
  });
  document.addEventListener("change", e => { if (e.target.dataset && "q4bomb" in e.target.dataset) ctx.send("q4:opt", { bomb: e.target.checked }); });
  function onState(s) {
    const g = s.game;
    if (!g || g.phase !== "play") { arm = false; return; }
    if (!g.mine) arm = false;
  }
  return { game, click, onState, after() {} };
};
