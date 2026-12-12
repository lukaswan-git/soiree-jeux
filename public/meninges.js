// Interface de Wajin Méninges : joueurs à gauche, pastilles des épreuves en haut, épreuve au centre.
// Chaque épreuve est une série de questions que chacun enchaîne à son rythme. Règles, chrono et points : server/games/meninges.js.
window.MeningesUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  const em = (c, cls = "") => `<img class="mnemo ${cls}" src="emoji/${esc(c)}.svg" alt="" draggable="false">`;
  // [icône, nom court, explication]
  const T = {
    genre: ["1f46b", "Masc. / fém.", "Pour chaque mot : masculin ou féminin ? Des mots où tout le monde se trompe."],
    expr: ["1f4ac", "Vraie ou fausse", "Vraie expression française, ou inventée de toutes pièces ?"],
    dico: ["1f4d6", "Dico / pas dico", "Ce mot existe-t-il vraiment dans le dictionnaire ?"],
    ortho: ["270f", "Orthographe", "Deux écritures, une seule est juste."],
    duo: ["1f3af", "Le duo", "Une question de culture, deux réponses : choisis la bonne."],
    titres: ["1f3ac", "Titres détournés", "Un film, un livre ou une chanson au titre détourné : retrouve le vrai titre."],
    trou: ["1f9e9", "Expressions", "Complète l'expression avec le mot qui manque."],
    demeler: ["1f500", "Démêler", "Remets les syllabes dans l'ordre pour retrouver le mot."],
    mystere: ["1f50d", "Mot mystère", "Un nouvel indice toutes les 5 s : plus tu trouves tôt, plus tu marques."],
    commun: ["1f517", "Mot commun", "Un même mot manque dans plusieurs expressions. Une expression s'affiche, puis une autre toutes les 6 s : trouve le mot le plus tôt possible."],
    alpha: ["1f524", "Alphabet", "Un thème, une lettre, une définition : trouve le mot."],
    bac: ["1f524", "Petit bac", "Une lettre, une catégorie : trouve un mot qui commence par cette lettre. Toutes les bonnes réponses comptent."],
    finale: ["1f3c1", "Finale A à Z", "Une lettre, une définition, et le plus de mots possible avant la fin. Points doublés !"]
  };
  const CHOICE = ["genre", "expr", "dico", "ortho", "duo"];
  const PTS_TXT = t => t === "finale" ? "100 points par mot trouvé. Bloqué ? « Passer » envoie la lettre suivante."
    : CHOICE.includes(t) ? "25 points par bonne réponse, 50 de bonus si tu fais un sans-faute. Au clavier : flèches ← et →."
    : t === "commun" ? "100 points avec 1 expression, puis 80, 60, 45 et 30 avec les 5. Bloqué ? « Passer »."
    : t === "mystere" ? "De 80 points (1 indice) à 30 points (6 indices). Bloqué ? « Passer »."
    : "50 points par mot trouvé. Bloqué ? « Passer » envoie la question suivante.";

  // Temps écoulé sur la question en cours (recalé à chaque état reçu).
  let key = "", base = { at: 0, el: 0, dl: 0 }, lastK = -1, seen = 0, actx = null;
  // Petit son quand je donne une bonne réponse (coupé si le son du site est coupé).
  function goodSound() {
    if (window.WG_MUTED) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime, out = actx.createGain(); out.gain.value = .18; out.connect(actx.destination);
      [[880, 0], [1319, .08]].forEach(([f, d]) => {
        const o = actx.createOscillator(), gn = actx.createGain();
        o.type = "triangle"; o.frequency.value = f; o.connect(gn); gn.connect(out);
        gn.gain.setValueAtTime(0, t + d); gn.gain.linearRampToValueAtTime(.9, t + d + .012); gn.gain.exponentialRampToValueAtTime(.001, t + d + .35);
        o.start(t + d); o.stop(t + d + .4);
      });
    } catch (e) {}
  }
  const elapsed = () => base.el + (Date.now() - base.at);

  const kindHead = g => `<span class="mnkind">${em(T[g.type][0])}${esc(g.label.toUpperCase())}${g.theme ? ` · <b class="mnth">${esc(g.theme)}</b>` : ""}${g.final ? ' <b class="mnx2">×2</b>' : ""}</span>`;
  // Une pastille par question : verte trouvée, rouge ratée, entourée = en cours.
  const dots = (n, res, k) => `<div class="mndots">${Array.from({ length: n }, (_, i) => `<i class="${i < res.length ? (res[i] ? "ok" : "ko") : i === k ? "cur" : ""}"></i>`).join("")}</div>`;
  function lastLine(g) {
    const l = g.me.last;
    if (!l) return `<div class="mnfb">&nbsp;</div>`;
    if (l.good) return `<div class="mnfb ok">✓ Bien vu ! ${CHOICE.includes(g.type) ? "" : "« " + esc(l.ans) + " »"}</div>`;
    return `<div class="mnfb no">${l.pass ? "Passé" : "✗ Raté"} : c'était « ${esc(l.ans)} »</div>`;
  }
  const blanks = n => `<span class="mnblank">${"_".repeat(Math.min(n, 14)).split("").join(" ")}</span>`;

  // ---------- Séries à deux choix ----------
  function choice(g) {
    const it = g.item, blocked = g.me.block > 0;
    return `<div class="mncard ${blocked ? "shake" : ""}">
        ${it.big ? `<div class="mnq sm"><span>${esc(it.q)}</span></div>` : `<div class="mnq ${it.q.length > 30 ? "md" : "xl"}"><span>${esc(it.q)}</span></div>`}
        ${it.sub ? `<div class="mnsub">${esc(it.sub)}</div>` : ""}
      </div>
      <div class="mnduo ${it.big ? "words" : ""}">${it.opts.map((o, i) => `<button class="mnch c${i}" data-act="mnpick" data-k="${g.me.k}" data-i="${i}" ${blocked ? "disabled" : ""}><kbd>${i ? "→" : "←"}</kbd><span>${esc(o)}</span></button>`).join("")}</div>`;
  }
  // ---------- Séries à taper ----------
  function typedBody(g) {
    const it = g.item, t = g.type;
    if (t === "titres") return `<div class="mnmeta"><span class="badge">${esc(it.tag)}</span></div><div class="mnq md"><span>${esc(it.q)}</span></div><div class="mnsub">Quel est le vrai titre ?</div>`;
    if (t === "trou") { const [a, b] = it.q.split("___"); return `<div class="mnq md"><span>${esc(a)}${blanks(it.len || 5)}${esc(b || "")}</span></div><div class="mnsub">${esc(it.sub)}${it.len ? ` · ${it.len} lettres` : ""}</div>`; }
    if (t === "demeler") return `<div class="mnsyl">${it.syl.map(x => `<b>${esc(x)}</b>`).join("")}</div><div class="mnsub">Indice : ${esc(it.sub)}</div>`;
    if (t === "mystere") { const n = Math.min(6, 1 + Math.floor(elapsed() / 5000)); return `<div class="mnclues">${it.clues.map((c, i) => `<b class="${i < n ? "on" : ""}" data-mnclue="${i}">${i < n ? esc(c) : "?"}</b>`).join("")}</div><div class="mnsub">Points en jeu : <b data-mnpot>${30 + 10 * (6 - n)}</b>${g.final ? " ×2" : ""}</div>`; }
    if (t === "commun") { const n = Math.min(5, 1 + Math.floor(elapsed() / 6000)); return `<div class="mnlines">${it.lines.map((l, i) => `<span class="${i < n ? "on" : ""}" data-mnline="${i}">${esc(l).replace(/___/g, '<b class="mnhole">?</b>')}</span>`).join("")}</div><div class="mnsub">Points en jeu : <b data-mnlpot>${[100, 80, 60, 45, 30][n - 1]}</b>${g.final ? " ×2" : ""}</div>`; }
    if (t === "bac") return `<div class="mnletter"><b>${esc(it.letter)}</b><div><span class="mndef">${esc(it.tag)}</span><small>qui commence par ${esc(it.letter)}</small></div></div>`;
    if (t === "alpha" || t === "finale") return `<div class="mnletter"><b>${esc(it.letter)}</b><div><span class="mndef">${esc(it.def)}</span>${it.len ? `<small>${it.len} lettres</small>` : ""}</div></div>`;
    return "";
  }
  function typed(g) {
    const fb = g.me.fb;
    const line = fb ? (fb.close ? `<div class="mnfb close">« ${esc(fb.t)} » : tu chauffes ! (toi seul le vois)</div>` : `<div class="mnfb no">« ${esc(fb.t)} » : ce n'est pas ça.</div>`)
      : lastLine(g);
    return `<div class="mncard">${typedBody(g)}${g.item.first ? `<div class="mnfirst">Commence par <b>${esc(g.item.first)}</b></div>` : ""}</div>
      <form data-form="mnans" class="mnans"><input type="text" id="mnin" maxlength="80" autocomplete="off" placeholder="${g.type === "titres" ? "Le vrai titre…" : "Ta réponse…"}" aria-label="Ta réponse"><button class="btn dark">Valider</button><button type="button" class="btn ghost" data-act="mnpass">Passer</button></form>${line}`;
  }
  function playing(g) {
    const m = g.me;
    if (m.done) return `${kindHead(g)}${dots(g.count, m.res, -1)}<div class="mndone"><h3>Série terminée !</h3><p><b>${m.res.filter(x => x).length} / ${g.count}</b> trouvés${m.perfect ? " · sans-faute, +50 !" : ""}</p><div class="mnbig">+${m.pts} pts</div><p class="mut">Attends que les autres finissent…</p></div>`;
    return `${kindHead(g)}${dots(g.count, m.res, m.k)}<div class="mnqn">Question ${m.k + 1} / ${g.count} · <b>${m.pts} pts</b></div>${g.choice ? choice(g) : typed(g)}${g.choice ? lastLine(g) : ""}`;
  }

  // ---------- Fin d'épreuve, intro et fin ----------
  function reveal(g, s) {
    const m = g.me || { pts: 0, res: [] }, list = g.recap || [];
    const gains = g.players.filter(p => p.gained).sort((a, b) => b.gained - a.gained);
    return `${kindHead(g)}<div class="mnrevhead"><b class="${m.pts ? "ok" : ""}">${m.pts ? `+${m.pts} points pour toi` : "Pas de points pour toi cette fois"}</b><span>${m.res.filter(x => x).length} / ${list.length} trouvés${m.perfect ? " · sans-faute !" : ""}</span></div>
      <div class="mnrecap ${list.length > 10 ? "c3" : list.length > 6 ? "c2" : ""}">${list.map(r => `<div class="${r.r === 1 ? "ok" : r.r === 0 ? "ko" : "na"}"><i>${r.r === 1 ? "✓" : r.r === 0 ? "✗" : "–"}</i><span class="q">${esc(r.q)}</span><b>${esc(r.a)}</b></div>`).join("")}</div>
      ${gains.length ? `<div class="mngains">${gains.map(p => `<span>${av(p.av, 26)}<b>${esc(p.name)}</b> +${p.gained}</span>`).join("")}</div>` : `<p class="mut">Personne n'a marqué de points…</p>`}
      <div class="row mnnext"><span class="mut small">${g.i + 1 < g.n ? "Épreuve suivante dans <span data-timertxt></span> s" : "Classement final dans <span data-timertxt></span> s"}</span>${s.isHost ? `<button class="btn ghost" data-act="mnskip">Passer</button>` : ""}</div>`;
  }
  function intro(g) {
    return `<div class="mnintro"><span class="lbl">${g.final ? "DERNIÈRE ÉPREUVE" : `ÉPREUVE ${g.i + 1} / ${g.n}`}</span><div class="mnbigico">${em(T[g.type][0])}</div><h3>${esc(g.label)}</h3>
      ${g.theme ? `<div class="mnx2 big th">Thème : ${esc(g.theme)}</div>` : ""}${g.final ? `<div class="mnx2 big">POINTS DOUBLÉS</div>` : ""}
      <p>${esc(T[g.type][2])}</p><p class="mut small">Difficulté ${esc(g.levelName)} · ${g.count} questions, ${Math.round(g.dur / 1000)} secondes. ${esc(PTS_TXT(g.type))}${g.malus ? ` Attention : chaque erreur${g.choice ? "" : " passée"} coûte ${g.malus * (g.final ? 2 : 1)} points.` : ""}</p></div>`;
  }
  function end(g, s) {
    const r = [...g.players].sort((a, b) => b.score - a.score);
    return `<div class="mnend"><h3>${esc(r[0].pid === s.me ? "Tu gagnes" : r[0].name + " gagne")} la partie !</h3>
      <div class="mnpod">${r.slice(0, 3).map((p, i) => `<div class="p${i + 1}">${av(p.av, i ? 56 : 72)}<b>${esc(p.name)}</b><span>${p.score} pts</span><i>${i + 1}</i></div>`).join("")}</div>
      ${s.isHost ? `<div class="row" style="justify-content:center"><button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<span class="mut">En attente de l'hôte…</span>`}</div>`;
  }

  // ---------- Colonnes ----------
  function steps(g) {
    return `<div class="mnsteps">${g.steps.map((k, i) => `<i class="${i < g.i || g.phase === "end" ? "done" : i === g.i ? "cur" : ""} ${k === "finale" ? "fin" : ""}" title="${esc(g.labels[k])}">${k === "finale" ? "★" : i + 1}</i>`).join("")}</div>`;
  }
  function players(g, s) {
    return [...g.players].sort((a, b) => b.score - a.score).map((p, i) => {
      let tag = "", ok = false;
      if (g.phase === "play") tag = p.done ? (ok = true, `<span class="tag g">fini</span>`) : `<span class="tag prog"><i style="width:${Math.round(p.k / Math.max(1, g.count) * 100)}%"></i><em>${p.k}/${g.count}</em></span>`;
      if (g.phase === "reveal") tag = p.gained ? (ok = true, `<span class="tag g">+${p.gained}</span>`) : `<span class="tag">0</span>`;
      return `<div class="mnpl ${ok ? "ok" : ""} ${p.on ? "" : "off"} ${p.pid === s.me ? "me" : ""}" ${p.pid === s.me ? 'title="C\'est toi"' : ""}><span class="rk">#${i + 1}</span>${av(p.av, 40)}<span class="who"><b>${esc(p.name)}</b><span>${p.score} pts</span></span>${tag}</div>`;
    }).join("");
  }

  function lobby(s) {
    const g = s.game, o = g.opt, h = s.isHost, on = new Set(o.types);
    return ctx.lobbyTop(s, "Wajin Méninges") + `<div class="opts">
      <div class="drlopt"><b>Nombre de manches</b><div class="mnstep"><button class="mnpm" data-act="mncount" data-v="${o.count - 1}" ${h && o.count > g.min ? "" : "disabled"} aria-label="Une manche de moins">−</button><b>${o.count}</b><button class="mnpm" data-act="mncount" data-v="${o.count + 1}" ${h && o.count < g.max ? "" : "disabled"} aria-label="Une manche de plus">+</button></div>
        <span class="small mut">De ${g.min} à ${g.max}, finale de A à Z comprise (elle compte double). Environ ${Math.round(o.count * 1.25)} min.</span></div>
      <div class="drlopt"><b>Difficulté</b><div class="thchips">${Object.entries(g.levels).map(([k, v]) => `<button class="thchip ${k === o.level ? "on" : ""}" data-act="mnlevel" data-v="${k}" aria-pressed="${k === o.level}" ${h ? "" : "disabled"}>${esc(v)}</button>`).join("")}</div>
        <span class="small mut">${esc({ facile: "Plus de temps, et la première lettre est donnée.", moyen: "Le jeu normal.", difficile: "Moins de temps, sans le nombre de lettres.", extreme: "Très peu de temps, et chaque erreur fait perdre des points." }[o.level])}</span></div>
      <div class="themes"><div class="thhead"><b>Mini-jeux</b><span class="small mut">${o.types.length} sur ${g.types.length}, qui s'enchaînent en alternant</span></div>
      <div class="thchips">${g.types.map(k => `<button class="thchip mnchip ${on.has(k) ? "on" : ""}" data-act="mntype" data-k="${k}" aria-pressed="${on.has(k)}" title="${esc(T[k][2])}" ${h ? "" : "disabled"}>${em(T[k][0])}${esc(g.labels[k])}</button>`).join("")}</div></div></div>` +
      ctx.lobbyGo(h ? `<button class="btn" data-act="ostart">Lancer la partie</button>` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }

  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    let mid;
    if (g.phase === "end") mid = end(g, s);
    else if (g.phase === "intro") mid = intro(g);
    else if (g.phase === "reveal") mid = reveal(g, s);
    else mid = g.me ? playing(g) : kindHead(g);
    const full = !!document.fullscreenElement;
    return `<div class="mngame"><div class="mntop"><div class="row"><span class="wkt-title">WAJIN MÉNINGES</span><span class="badge">${g.phase === "end" ? "Partie terminée" : `Manche ${g.i + 1} / ${g.n}`}</span><span class="badge">${esc(g.levelName)}</span></div>${steps(g)}
      <div class="row" style="justify-content:flex-end"><span class="badge">Partie ${esc(s.code)}</span><button class="drtb drfull" data-act="mnfull" title="${full ? "Quitter le plein écran" : "Plein écran"}" aria-label="Plein écran"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${full ? '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>' : '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'}</svg></button>${g.phase === "play" ? ctx.timerHTML() : ""}</div></div>
      <div class="mngrid"><div class="mnside">${players(g, s)}<p class="mut small mnsidehelp">Chacun avance à son rythme dans la série. Personne ne voit les réponses des autres.</p></div>
      <div class="mnmid"><div class="mnpz ${g.phase} t-${g.type || ""} ${g.choice ? "choice" : ""}">${mid}</div></div></div></div>`;
  }

  // ---------- Actions ----------
  function pickSend(g, i) { if (!g.me || g.me.done || g.me.block > 0 || !g.item) return; ctx.send("mn:pick", { k: g.me.k, i }); }
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (!act || !/^mn./.test(act) || act === "mncreate") return false;
    if (act === "mnfull") { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} return true; }
    if (act === "mnlevel") { ctx.send("mn:opt", { level: b.dataset.v }); return true; }
    if (act === "mncount") { ctx.send("mn:opt", { count: +b.dataset.v }); return true; }
    if (act === "mntype" && g && g.opt) { const c = new Set(g.opt.types); c.has(b.dataset.k) ? c.delete(b.dataset.k) : c.add(b.dataset.k); if (c.size) ctx.send("mn:opt", { types: [...c] }); return true; }
    if (act === "mnskip") { ctx.send("mn:next"); return true; }
    if (!g || g.phase !== "play") return true;
    if (act === "mnpick") { if (+b.dataset.k === g.me.k) pickSend(g, +b.dataset.i); return true; }
    if (act === "mnpass") { ctx.send("mn:pass"); const i = document.getElementById("mnin"); if (i) { i.value = ""; i.focus(); } return true; }
    return true;
  }
  function submit() {
    const i = document.getElementById("mnin"), t = i ? i.value.trim() : "";
    if (!t) return;
    ctx.send("mn:ans", t); i.value = ""; ctx.clearDraft("mnin");
  }
  // Séries à deux choix : flèches gauche/droite (ou 1 et 2).
  document.addEventListener("keydown", e => {
    const s = S(), g = s && s.kind === "mn" && s.game;
    if (!g || g.phase !== "play" || !g.choice || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const i = e.key === "ArrowLeft" || e.key === "1" ? 0 : e.key === "ArrowRight" || e.key === "2" ? 1 : -1;
    if (i < 0) return;
    e.preventDefault(); pickSend(g, i);
  });
  document.addEventListener("fullscreenchange", () => { const s = S(); if (s && s.kind === "mn") ctx.paint(); });

  // Ce qui suit le temps : indices du mot mystère, compte à rebours.
  function tick() {
    const s = S(), g = s && s.kind === "mn" && s.game;
    if (!g) return;
    if (g.phase === "reveal") document.querySelectorAll("[data-timertxt]").forEach(x => { x.textContent = Math.max(0, Math.ceil((base.dl - Date.now()) / 1000)); });
    if (g.phase !== "play" || !g.item) return;
    const el = elapsed();
    if (g.type === "commun") {
      const n = Math.min(5, 1 + Math.floor(el / 6000));
      document.querySelectorAll("[data-mnline]").forEach(x => x.classList.toggle("on", +x.dataset.mnline < n));
      const pot = document.querySelector("[data-mnlpot]"); if (pot) pot.textContent = [100, 80, 60, 45, 30][n - 1];
    }
    if (g.type === "mystere") {
      const n = Math.min(6, 1 + Math.floor(el / 5000));
      document.querySelectorAll("[data-mnclue]").forEach(x => { const i = +x.dataset.mnclue; if (i < n && !x.classList.contains("on")) { x.classList.add("on"); x.textContent = g.item.clues[i]; } });
      const pot = document.querySelector("[data-mnpot]"); if (pot) pot.textContent = 30 + 10 * (6 - n);
    }
  }
  setInterval(tick, 80);

  function onState(s) {
    const g = s.game;
    if (!g || g.phase === "lobby") return;
    const k = g.id + ":" + g.i;
    if (k !== key) { key = k; lastK = -1; seen = 0; }
    const res = g.phase === "play" && g.me && g.me.res;
    if (res) { if (res.length > seen && res[res.length - 1] === 1) goodSound(); seen = res.length; }
    base = { at: Date.now(), el: (g.me && g.me.el) || 0, dl: Date.now() + (g.left || 0) };
    // Après une erreur dans une série à deux choix, on réaffiche les boutons à la fin de la pause.
    if (g.phase === "play" && g.me && g.me.block > 0) setTimeout(() => { const t = S(); if (t && t.game && t.game.me) { t.game.me.block = 0; ctx.paint(); } }, g.me.block + 30);
  }
  function after() {
    const s = S(), g = s && s.game;
    tick();
    if (!g || g.phase !== "play" || !g.me || g.me.done || g.choice) return;
    const i = document.getElementById("mnin");
    if (i && g.me.k !== lastK) { lastK = g.me.k; i.value = ""; }
    if (i && document.activeElement !== i && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) i.focus();
  }
  return { game, click, onState, after, submit };
};
