// Interface de Wajin Mot Caché : la team qui a la main debout derrière son pupitre (avatars à la place de la tête),
// la grille du mot posée sur le pupitre, le clavier en dessous. Règles, chrono et points : server/games/motcache.js.
window.MotCacheUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  const COLORS = ["#FF6B4A", "#3B82F6", "#16A34A", "#A855F7", "#F59E0B", "#EC4899"];
  const KEYS = ["AZERTYUIOP", "QSDFGHJKLM", "<WXCVBN>"];

  // Ce que je tape quand c'est à moi (première lettre comprise), envoyé aux autres en direct.
  let rvUntil = 0, buf = "", bufTurn = -1, typedOnce = false, note = "", noteT = 0, actx = null, seenRows = -1, seenKey = "", lastPhase = "";

  // ---------- Sons (coupés si le son du site est coupé) ----------
  function audio() {
    if (window.WG_MUTED) return null;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); return actx; } catch (e) { return null; }
  }
  function tone(f, at, len, type = "triangle", vol = .16) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; o.connect(g); g.connect(a.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.start(t); o.stop(t + len + .05);
  }
  // Une note par lettre dévoilée : aiguë si bien placée, moyenne si mal placée, grave si absente.
  const revealSound = (res, ms) => res.forEach((r, i) => tone(r === 2 ? 988 : r === 1 ? 740 : 392, i * ms / 1000 + .05, r ? .26 : .16, r === 2 ? "square" : "triangle", r === 2 ? .07 : .14));
  const winSound = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .1, .5, "triangle", .15));
  const faultSound = () => { tone(150, 0, .45, "sawtooth", .09); tone(110, .12, .5, "sawtooth", .08); };

  // ---------- Morceaux ----------
  const unitName = (g, i) => { const u = g.units[i]; return !u ? "?" : u.team != null ? "Team " + (u.team + 1) : u.members[0].name; };
  const unitColor = (g, i) => { const u = g.units[i]; return COLORS[(u && u.team != null ? u.team : i) % COLORS.length]; };
  const nameOf = (g, pid) => { for (const u of g.units) for (const m of u.members) if (m.pid === pid) return m.name; return "?"; };
  // Chacun pour soi : tout le monde tape en même temps (g.race), sinon seul celui qui a la main.
  const mine = (g, s) => g.phase === "type" && (g.race ? !!g.active : g.player === s.me);

  // État de chaque lettre sur le clavier : la meilleure info connue (2 bien placée, 1 mal placée, 0 absente).
  function keyStates(g) {
    const k = {};
    for (const r of g.rows) if (!r.fault && r.res) r.res.forEach((x, i) => { const c = r.w[i]; if (k[c] == null || x > k[c]) k[c] = x; });
    return k;
  }
  // La ligne en cours : lettres tapées, sinon lettres déjà connues en indice.
  function liveRow(g, s) {
    const t = mine(g, s) ? buf : (g.draft || g.first);
    return Array.from({ length: g.len }, (_, i) => {
      if (t[i]) return `<i class="c typed ${i === 0 ? "p2" : ""}"><b>${esc(t[i])}</b></i>`;
      const h = g.known[i];
      return `<i class="c ${h ? "hint" : ""} ${i === t.length && g.phase === "type" ? "caret" : ""}">${h ? `<b>${esc(h)}</b>` : ""}</i>`;
    }).join("");
  }
  // Ligne d'attente (avant le premier essai ou après une faute) : lettres connues, la lettre bonus en vedette.
  function hintRow(g) {
    return Array.from({ length: g.len }, (_, i) => { const h = g.known[i]; return `<i class="c ${h ? (i === 0 ? "p2" : "hint") : ""} ${i === g.bonus ? "bonus" : ""}">${h ? `<b>${esc(h)}</b>` : ""}</i>`; }).join("");
  }
  function board(g, s) {
    const rows = [], n = g.rows.length, last = n - 1;
    g.rows.forEach((r, ri) => {
      const anim = ri === last && (g.phase === "reveal" || (g.race && Date.now() < rvUntil));
      if (r.fault) {
        rows.push(`<div class="mcrow fault" title="${esc(r.fault)}">${Array.from({ length: g.len }, (_, i) => `<i class="c"><b>${esc(r.w[i] || "")}</b></i>`).join("")}<span class="mcx">${esc(r.fault)}</span></div>`);
      } else {
        rows.push(`<div class="mcrow ${anim ? "rv" : ""}">${Array.from(r.w, (c, i) => `<i class="c p${r.res[i]}" style="--d:${i * g.letterMs}ms"><b>${esc(c)}</b></i>`).join("")}</div>`);
      }
    });
    const solved = n && !g.rows[last].fault && g.rows[last].res.every(x => x === 2);
    if (n < g.lines && !solved) {
      if (g.phase === "type" && (!g.race || g.active)) rows.push(`<div class="mcrow live" style="--uc:${unitColor(g, g.hand)}">${liveRow(g, s)}</div>`);
      else if (g.phase === "intro" || g.phase === "fault") rows.push(`<div class="mcrow wait">${hintRow(g)}</div>`);
    }
    while (rows.length < g.lines) rows.push(`<div class="mcrow empty">${"<i class=\"c\"></i>".repeat(g.len)}</div>`);
    return `<div class="mcboard" style="--n:${g.len}">${rows.join("")}</div>`;
  }
  // La team qui a la main, debout derrière le pupitre : un corps par joueur, l'avatar à la place de la tête.
  function crew(g, s) {
    const i = g.phase === "won" && g.won ? g.won.u : g.hand, u = g.units[i];
    if (!u || g.phase === "end") return "";
    const col = unitColor(g, i);
    return `<div class="mccrew" style="--uc:${col}">${u.members.map(m => `<div class="mcbody ${g.player === m.pid || (g.phase === "won" && g.won && g.won.by === m.pid) ? "cur" : ""} ${m.on ? "" : "off"}">${av(m.av, 92)}<span class="mctorso"></span></div>`).join("")}</div>`;
  }
  function plates(g, s) {
    const i = g.phase === "won" && g.won ? g.won.u : g.hand, u = g.units[i];
    if (!u) return "";
    return `<div class="mcplates" style="--uc:${unitColor(g, i)}">${u.members.map(m => `<span class="${g.player === m.pid ? "cur" : ""}">${esc(m.name)}${m.pid === s.me ? " (toi)" : ""}</span>`).join("")}</div>`;
  }
  // Plaques de score au pied du pupitre, quand deux teams (ou deux joueurs) s'affrontent.
  function plaques(g) {
    if (g.units.length !== 2) return "";
    return g.units.map((u, i) => `<div class="mcplaque ${i ? "r" : "l"} ${g.hand === i ? "on" : ""}" style="--uc:${unitColor(g, i)}"><b>${u.score}</b><small>${esc(unitName(g, i))}</small></div>`).join("");
  }
  function message(g, s) {
    const who = unitName(g, g.hand), solo = g.mode === "solo";
    if (g.phase === "intro" && !g.race) return `<div class="mcmsg"><b>Mot ${g.w + 1} / ${g.n}</b> · ${g.len} lettres, commence par <b class="mcl">${esc(g.first)}</b> · ${g.myUnit === g.hand ? (solo ? "Tu commences !" : "Ta team commence !") : esc(who) + " commence"}</div>`;
    if (g.race && g.phase === "intro") return `<div class="mcmsg"><b>Mot ${g.w + 1} / ${g.n}</b> · ${g.len} lettres, commence par <b class="mcl">${esc(g.first)}</b> · Tout le monde joue en même temps, le premier qui trouve marque !</div>`;
    if (g.race && g.phase === "type") {
      if (mine(g, s)) return `<div class="mcmsg me"><b>À toi !</b> Tape ton mot de ${g.len} lettres, puis Entrée. Le premier qui trouve marque.${note ? ` <span class="mcnote">${esc(note)}</span>` : ""}</div>`;
      return `<div class="mcmsg">Tu n'as plus d'essai pour ce mot. Les autres cherchent encore…</div>`;
    }
    if (g.race && g.phase === "reveal") return `<div class="mcmsg">${g.myUnit === g.hand ? "Ta proposition…" : `<b>${esc(unitName(g, g.hand))}</b> a peut-être trouvé…`}</div>`;
    if (g.phase === "type") {
      if (mine(g, s)) return `<div class="mcmsg me"><b>À toi !</b> Tape ton mot de ${g.len} lettres au clavier, puis Entrée.${note ? ` <span class="mcnote">${esc(note)}</span>` : ""}</div>`;
      return `<div class="mcmsg"><b>${esc(nameOf(g, g.player))}</b>${solo ? "" : ` (${esc(who)})`} propose un mot…</div>`;
    }
    if (g.phase === "reveal") return `<div class="mcmsg">&nbsp;</div>`;
    if (g.phase === "fault") return `<div class="mcmsg bad"><b>${esc(g.fault.why)} !</b> La main passe à ${g.myUnit === g.hand ? (solo ? "toi" : "ta team") : esc(who)}${g.bonus != null ? ", avec une lettre bonus" : ""}.</div>`;
    if (g.phase === "won") return `<div class="mcmsg ok"><b>Trouvé !</b> « ${esc(g.secret)} » · +${g.won.pts} points pour ${g.won.u === g.myUnit ? (solo ? "toi" : "ta team") : esc(unitName(g, g.won.u))}</div>`;
    if (g.phase === "lost") return `<div class="mcmsg bad">Personne n'a trouvé. Le mot était <b class="mcsol">${esc(g.secret)}</b></div>`;
    return "";
  }
  function keyboard(g, s) {
    const st = keyStates(g), on = mine(g, s);
    return `<div class="mckeys ${on ? "on" : ""}">${KEYS.map(r => `<div>${Array.from(r, c => c === "<" ? `<button class="k wide" data-act="mckey" data-k="back" ${on ? "" : "disabled"} aria-label="Effacer">⌫</button>` : c === ">" ? `<button class="k wide go" data-act="mckey" data-k="enter" ${on ? "" : "disabled"}>Entrée</button>` : `<button class="k ${st[c] != null ? "s" + st[c] : ""}" data-act="mckey" data-k="${c}" ${on ? "" : "disabled"}>${c}</button>`).join("")}</div>`).join("")}</div>`;
  }
  // Chacun pour soi : les lignes des autres en miniature, juste les couleurs.
  function mini(g, i) {
    const p = g.progress && g.progress[i];
    if (!p || g.phase === "end") return "";
    return `<span class="mcmini" style="--n:${g.len}">${Array.from({ length: g.lines }, (_, k) => p[k] === "x" ? `<i class="x"></i>` : p[k] ? `<i>${Array.from(p[k], c => `<b class="p${c}"></b>`).join("")}</i>` : `<i class="e"></i>`).join("")}</span>`;
  }
  function side(g, s) {
    return `<div class="mcside">${g.units.map((u, i) => `<div class="mcunit ${!g.race && g.hand === i && g.phase !== "end" ? "hand" : ""} ${i === g.myUnit ? "me" : ""}" style="--uc:${unitColor(g, i)}">
        <span class="avs">${u.members.map(m => av(m.av, 40)).join("")}</span>
        <span class="who"><b>${esc(unitName(g, i))}</b>${u.team != null ? `<span>${u.members.map(m => esc(m.name)).join(" & ")}</span>` : ""}${g.race ? mini(g, i) : ""}</span>
        <span class="pts">${u.score}</span></div>`).join("")}
      <p class="mut small mcsidehelp">Case pleine : lettre bien placée. Rond : lettre présente mais mal placée. ${g.mode === "solo" ? "Chacun sa grille, le premier qui trouve marque." : "Une faute fait passer la main."}</p></div>`;
  }
  function wordDots(g) {
    return `<div class="mcwords">${Array.from({ length: g.n }, (_, i) => `<i class="${i < g.w || g.phase === "end" ? "done" : i === g.w ? "cur" : ""}">${i + 1}</i>`).join("")}</div>`;
  }
  function end(g, s) {
    const r = g.units.map((u, i) => ({ u, i })).sort((a, b) => b.u.score - a.u.score), top = r[0];
    const tie = r.length > 1 && r[1].u.score === top.u.score;
    return `<div class="mcend"><h3>${tie ? "Égalité !" : top.i === g.myUnit ? (g.mode === "solo" ? "Tu gagnes la partie !" : "Ta team gagne la partie !") : esc(unitName(g, top.i)) + " gagne la partie !"}</h3>
      <div class="mcpod">${r.slice(0, 3).map(({ u, i }, k) => `<div class="p${k + 1}" style="--uc:${unitColor(g, i)}"><span class="avs">${u.members.map(m => av(m.av, k ? 52 : 66)).join("")}</span><b>${esc(unitName(g, i))}</b><span>${u.score} pts</span><i>${k + 1}</i></div>`).join("")}</div>
      ${s.isHost ? `<div class="row" style="justify-content:center"><button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<span class="mut">En attente de l'hôte…</span>`}</div>`;
  }

  // ---------- Salon ----------
  function lobby(s) {
    const g = s.game, o = g.opt, h = s.isHost, myT = g.teams.findIndex(t => t.some(m => m.pid === s.me));
    const chip = (act, v, cur, label) => `<button class="thchip ${v === cur ? "on" : ""}" data-act="${act}" data-v="${v}" aria-pressed="${v === cur}" ${h ? "" : "disabled"}>${label}</button>`;
    let teams = "";
    if (o.mode === "teams") {
      teams = `<div class="drlopt"><b>Les teams</b><span class="small mut">Clique sur la team que tu veux rejoindre. 2 joueurs par team, ${g.teams.length} teams pour ${g.n} joueur${g.n > 1 ? "s" : ""}.</span>
        <div class="mcteams">${g.teams.map((t, i) => {
          const full = t.length >= 2 && myT !== i;
          return `<button class="mcteam ${myT === i ? "mine" : ""}" data-act="mcteam" data-t="${i}" ${full ? "disabled" : ""} style="--uc:${COLORS[i % COLORS.length]}"><span class="tn">TEAM ${i + 1}</span>${[0, 1].map(k => t[k] ? `<span class="slot">${av(t[k].av, 34)}<b>${esc(t[k].name)}</b></span>` : `<span class="slot free"><i></i><b>Place libre</b></span>`).join("")}<small>${myT === i ? "Ta team" : full ? "Complète" : "Rejoindre"}</small></button>`;
        }).join("")}</div></div>`;
    }
    return ctx.lobbyTop(s, "Wajin Mot Caché") + `<div class="opts">
      <div class="drlopt"><b>Mode de jeu</b><div class="thchips">${chip("mcmode", "solo", o.mode, "Chacun pour soi")}${chip("mcmode", "teams", o.mode, "Teams de 2")}</div>
        <span class="small mut">${o.mode === "teams" ? "Les deux coéquipiers proposent chacun leur tour. À la moindre faute, la main passe à la team suivante." : "Tout le monde joue en même temps, chacun sur sa grille. Le premier qui trouve le mot gagne les points."}</span></div>
      <div class="drlopt"><b>Temps pour jouer</b><div class="thchips">${g.times.map(t => chip("mctime", t, o.time, t + " s")).join("")}</div>
        <span class="small mut">Le temps pour taper chaque ligne. Temps écoulé : la ligne est perdue.</span></div>
      <div class="drlopt"><b>Nombre de mots</b><div class="thchips">${g.counts.map(c => chip("mccount", c, o.count, c + " mots")).join("")}</div>
        <span class="small mut">Des mots de 6, 7 ou 8 lettres, tirés au hasard. Trouvé à la 1re ligne : 60 points, puis 10 de moins par ligne.</span></div>
      ${teams}</div>` +
      ctx.lobbyGo((g.problem ? `<p class="note">${esc(g.problem)}</p>` : "") +
        (h ? `<button class="btn" data-act="ostart" ${g.problem ? "disabled" : ""}>Lancer la partie</button>` : `<p class="note">En attente que l'hôte lance la partie…</p>`));
  }

  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    const full = !!document.fullscreenElement;
    const mid = g.phase === "end" ? end(g, s)
      : `<div class="mcstage">${crew(g, s)}<div class="mcdesk" style="--uc:${unitColor(g, g.phase === "won" && g.won ? g.won.u : g.hand)}">${plates(g, s)}${board(g, s)}${plaques(g)}</div></div>${message(g, s)}${keyboard(g, s)}`;
    return `<div class="mcgame ${g.phase}"><div class="mntop"><div class="row"><span class="wkt-title">WAJIN MOT CACHÉ</span><span class="badge">${g.phase === "end" ? "Partie terminée" : `Mot ${g.w + 1} / ${g.n}`}</span><span class="badge">${g.mode === "teams" ? "Teams de 2" : "Chacun pour soi"}</span></div>${wordDots(g)}
      <div class="row" style="justify-content:flex-end"><span class="badge">Partie ${esc(s.code)}</span><button class="drtb drfull" data-act="mcfull" title="${full ? "Quitter le plein écran" : "Plein écran"}" aria-label="Plein écran"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${full ? '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>' : '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'}</svg></button>${mine(g, s) ? ctx.timerHTML() : ""}</div></div>
      <div class="mcgrid">${side(g, s)}<div class="mcmid">${mid}</div></div></div>`;
  }

  // ---------- Saisie ----------
  function setNote(t) { note = t; clearTimeout(noteT); noteT = setTimeout(() => { note = ""; ctx.paint(); }, 1800); ctx.paint(); }
  function type(k) {
    const s = S(), g = s && s.kind === "mc" && s.game;
    if (!g || !mine(g, s)) return;
    if (k === "back") { if (buf.length > 1) buf = buf.slice(0, -1); }
    else if (k === "enter") {
      if (buf.length < g.len) return setNote(`Il manque ${g.len - buf.length} lettre${g.len - buf.length > 1 ? "s" : ""}.`);
      ctx.send("mc:guess", buf); return;
    } else if (/^[A-Z]$/.test(k)) {
      // La première lettre est déjà posée : si on la retape en premier, on l'ignore.
      if (!typedOnce && buf === g.first && k === g.first) { typedOnce = true; return; }
      if (buf.length < g.len) buf += k;
      typedOnce = true;
    } else return;
    ctx.emit("mc:draft", buf);
    ctx.paint();
  }
  document.addEventListener("keydown", e => {
    const s = S(), g = s && s.kind === "mc" && s.game;
    if (!g || !mine(g, s) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const k = e.key === "Backspace" ? "back" : e.key === "Enter" ? "enter" : e.key.length === 1 ? e.key.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase() : "";
    if (!k || !(k === "back" || k === "enter" || /^[A-Z]$/.test(k))) return;
    e.preventDefault(); type(k);
  });

  function click(act, b) {
    if (!act || !/^mc./.test(act) || act === "mccreate") return false;
    if (act === "mcfull") { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} return true; }
    if (act === "mcmode") { ctx.send("mc:opt", { mode: b.dataset.v }); return true; }
    if (act === "mctime") { ctx.send("mc:opt", { time: +b.dataset.v }); return true; }
    if (act === "mccount") { ctx.send("mc:opt", { count: +b.dataset.v }); return true; }
    if (act === "mcteam") { ctx.send("mc:team", +b.dataset.t); return true; }
    if (act === "mckey") { type(b.dataset.k); return true; }
    return true;
  }
  document.addEventListener("fullscreenchange", () => { const s = S(); if (s && s.kind === "mc") ctx.paint(); });

  function onState(s) {
    const g = s.game;
    if (!g || g.phase === "lobby") { seenRows = -1; seenKey = ""; return; }
    // Nouveau tour pour moi : on repart de la première lettre.
    if (mine(g, s) && g.turn !== bufTurn) { bufTurn = g.turn; buf = g.first; typedOnce = false; note = ""; }
    const key = g.id + ":" + g.w;
    if (key !== seenKey) { seenKey = key; seenRows = g.rows.length; }
    if (g.rows.length > seenRows) {
      const r = g.rows[g.rows.length - 1];
      if (r.fault) faultSound(); else revealSound(r.res, g.letterMs);
      if (g.race && g.phase === "type") {
        if (r.fault) { note = r.fault; clearTimeout(noteT); noteT = setTimeout(() => { note = ""; ctx.paint(); }, 2200); }
        else { rvUntil = Date.now() + g.len * g.letterMs + 600; setTimeout(() => ctx.paint(), g.len * g.letterMs + 650); }
      }
      seenRows = g.rows.length;
    }
    if (g.phase === "won" && lastPhase !== "won") winSound();
    lastPhase = g.phase;
  }
  // Lettres tapées par celui qui a la main, en direct.
  function onDraft(d) {
    const s = S(), g = s && s.kind === "mc" && s.game;
    if (!g || g.phase !== "type" || d.turn !== g.turn || g.player === s.me) return;
    g.draft = d.t; ctx.paint();
  }
  function after() {}
  return { game, click, onState, onDraft, after };
};
