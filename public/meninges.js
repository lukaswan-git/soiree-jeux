// Interface de Wajin Méninges : parcours des épreuves à gauche, épreuve au centre, classement et fil à droite.
// Les règles, le chrono et les points sont gérés par le serveur (server/games/meninges.js).
window.MeningesUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();
  const em = (c, cls = "") => `<img class="mnemo ${cls}" src="emoji/${esc(c)}.svg" alt="" draggable="false">`;
  const T = {
    enigme: ["1f989", "Énigme", "Tape ta réponse. Un indice apparaît pour tout le monde à 30 s."],
    logique: ["1f9e0", "Logique", "Une seule réponse possible : réfléchis bien avant de cliquer !"],
    images: ["1f50d", "4 images", "Trouve le mot commun aux 4 images. Une nouvelle image arrive toutes les 8 s."],
    film: ["1f3ac", "Émoji-film", "Devine le film, la série ou le dessin animé. Un émoji arrive toutes les 8 s."],
    ordre: ["1f4c5", "Bon ordre", "Fais glisser les 4 cartes dans le bon ordre, puis valide."],
    plusmoins: ["1f9ed", "Plus ou moins", "Propose un nombre : le plus proche gagne le plus de points."],
    floue: ["1f50e", "Image floue", "L'image devient nette petit à petit. Plus tu trouves tôt, plus tu marques."],
    memoire: ["1f441", "Mémoire", "Retiens bien la grille pendant 6 s : un objet va changer."]
  };
  const KIND = { enigme: "ÉNIGME DU HIBOU", logique: "LOGIQUE", images: "4 IMAGES, 1 MOT", film: "ÉMOJI-FILM", ordre: "LE BON ORDRE", plusmoins: "PLUS OU MOINS", floue: "IMAGE FLOUE", memoire: "MÉMOIRE" };
  const COLS = ["#e53935", "#1e88e5", "#43a047", "#fb8c00"];

  // État local de l'épreuve en cours (lettres choisies, ordre des cartes, nombre proposé).
  let key = "", picks = [], order = [0, 1, 2, 3], val = null, valSent = null, valT = 0, drag = null, base = { at: 0, el: 0 }, wrongAt = 0, lastFb = 0;
  const stepKey = g => g.id + ":" + g.i;
  const elapsed = () => base.el + (Date.now() - base.at);

  function shape(s, n, k, sz = 22) {
    const c = COLS[k] || COLS[0];
    const one = [`<circle r="${sz / 2}" fill="${c}"/>`, `<rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="3" fill="${c}"/>`, `<path d="M0 ${-sz / 1.7}L${sz / 1.8} ${sz / 2.4}L${-sz / 1.8} ${sz / 2.4}z" fill="${c}"/>`][s];
    const pos = [[[0, 0]], [[-16, 0], [16, 0]], [[-18, 12], [18, 12], [0, -16]]][n - 1] || [[0, 0]];
    return `<svg width="70" height="70" viewBox="-35 -35 70 70" aria-hidden="true">${pos.map(([x, y]) => `<g transform="translate(${x} ${y})">${one}</g>`).join("")}</svg>`;
  }
  const kindHead = (g, extra = "") => `<span class="mnkind">${em(T[g.type][0])}${g.type === "enigme" && g.pz && g.pz.ch ? "CHARADE DU HIBOU" : KIND[g.type]}${g.final ? ' <b class="mnx2">FINALE ×2</b>' : ""}${extra}</span>`;
  const answerForm = (ph, dis) => `<form data-form="mnans" class="mnans"><input type="text" id="mnin" maxlength="60" autocomplete="off" placeholder="${esc(ph)}" aria-label="Ta réponse" ${dis ? "disabled" : ""}><button class="btn dark" ${dis ? "disabled" : ""}>Valider</button></form>`;
  function feedback(g) {
    const m = g.me;
    if (m && m.ok) return `<div class="mnfb ok">Bravo, c'est trouvé ! Attends les autres.</div>`;
    if (m && m.fb) return m.fb.close ? `<div class="mnfb close">« ${esc(m.fb.t)} » : tu chauffes ! (toi seul le vois)</div>` : `<div class="mnfb no">« ${esc(m.fb.t)} » : ce n'est pas ça.</div>`;
    return `<div class="mnfb">&nbsp;</div>`;
  }
  // Images qui arrivent une par une : les cases suivantes attendent avec un point d'interrogation.
  function imgRow(list, cls) {
    let h = "";
    for (let i = 0; i < 4; i++) h += list[i] ? `<span class="mnimg on" data-k="${i}">${em(list[i])}</span>` : `<span class="mnimg wait"><b>?</b></span>`;
    return `<div class="mnimgs ${cls || ""}">${h}</div>`;
  }

  // ---------- Épreuves ----------
  function enigme(g) {
    const pz = g.pz, left = Math.max(0, Math.ceil((30000 - elapsed()) / 1000));
    return `${kindHead(g)}<div class="mnq">${pz.q.map(l => `<span>${esc(l)}</span>`).join("")}</div>
      ${pz.hint ? `<div class="mnhint">💡 Indice : ${esc(pz.hint)}</div>` : `<div class="mnhint lock">💡 Indice dans <span data-mncd="30000">${left}</span> s</div>`}
      ${answerForm("Ta réponse…", g.me && g.me.ok)}${feedback(g)}`;
  }
  function logique(g) {
    const pz = g.pz, mine = g.me ? g.me.v : null, locked = mine != null;
    const choice = (c, i) => `<button class="mnopt ${mine === i ? "sel" : ""}" data-act="mnpick" data-i="${i}" ${locked ? "disabled" : ""}>${pz.mx ? `<span class="c">${shape(c.s, c.n, c.k)}</span>` : `<span class="t">${esc(c)}</span>`}<b>${"ABCD"[i]}</b></button>`;
    const body = pz.mx
      ? `<div class="mnlg"><div class="mnmx">${pz.mx.map(c => `<span>${shape(c.s, c.n, c.k)}</span>`).join("")}<span class="miss">?</span></div><div class="mnopts g2">${pz.choices.map(choice).join("")}</div></div>`
      : `${pz.seq ? `<div class="mnseq">${esc(pz.seq)}</div>` : ""}<div class="mnopts">${pz.choices.map(choice).join("")}</div>`;
    return `${kindHead(g)}<div class="mnq ${pz.seq || pz.mx ? "sm" : ""}"><span>${esc(pz.q)}</span></div>${body}
      <div class="mnfb">${locked ? `Tu as choisi ${"ABCD"[mine]}. Réponse à la fin du chrono.` : "Une seule réponse, plus tu réponds vite, plus tu marques."}</div>`;
  }
  function images(g) {
    const pz = g.pz, gifts = new Map(pz.gifts.map(x => [x.i, x.l])), ok = g.me && g.me.ok;
    const slots = []; let k = 0;
    for (let i = 0; i < pz.len; i++) {
      if (ok) { slots.push(`<b class="f ok"></b>`); continue; }
      if (gifts.has(i)) { slots.push(`<b class="gv">${esc(gifts.get(i))}</b>`); continue; }
      const p = picks[k++];
      slots.push(p != null ? `<b class="f" data-act="mnunpick" data-p="${k - 1}">${esc(pz.letters[p])}</b>` : `<b></b>`);
    }
    const used = new Set(picks);
    return `${kindHead(g)}${imgRow(pz.imgs)}
      <div class="mnslots ${Date.now() - wrongAt < 600 ? "shake" : ""}">${slots.join("")}</div>
      ${ok ? `<div class="mnfb ok">Bravo, c'est trouvé ! Attends les autres.</div>` : `<div class="mnletters" style="grid-template-columns:repeat(${Math.ceil(pz.letters.length / 2)},46px)">${pz.letters.map((l, i) => `<button class="${used.has(i) ? "u" : ""}" data-act="mnletter" data-i="${i}" ${used.has(i) ? "disabled" : ""}>${esc(l)}</button>`).join("")}</div>
      <div class="mnfb small">${g.me && g.me.fb ? "Ce n'est pas ça, essaie encore ! " : ""}Clique les lettres ou tape-les au clavier. Lettres offertes à 36 s et 48 s.</div>`}`;
  }
  function film(g) {
    const pz = g.pz;
    return `${kindHead(g)}<div class="mnmeta"><span class="badge">${esc(pz.cat)}</span><span class="badge">${pz.words} mot${pz.words > 1 ? "s" : ""}</span></div>${imgRow(pz.imgs, "row")}
      ${answerForm("Le titre…", g.me && g.me.ok)}${feedback(g)}`;
  }
  function ordre(g) {
    const pz = g.pz, locked = g.me && g.me.done, list = locked && Array.isArray(g.me.v) ? g.me.v : order;
    return `${kindHead(g)}<div class="mnq sm"><span>${esc(pz.q)}</span></div>
      <div class="mnends"><span>▲ EN PREMIER</span></div>
      <div class="mnord ${locked ? "locked" : ""}">${list.map((i, pos) => { const it = pz.items[i]; return `<div class="mnoc ${drag && drag.i === i ? "drag" : ""}" data-oi="${i}"><span class="n">${pos + 1}</span>${em(it.e)}<span class="l">${esc(it.l)}</span>${locked ? "" : `<span class="arr"><button data-act="mnup" data-p="${pos}" aria-label="Monter" ${pos ? "" : "disabled"}>▲</button><button data-act="mndown" data-p="${pos}" aria-label="Descendre" ${pos < 3 ? "" : "disabled"}>▼</button></span>`}</div>`; }).join("")}</div>
      <div class="mnends"><span>▼ EN DERNIER</span>${locked ? "" : `<button class="btn dark" data-act="mnorder">Valider mon ordre</button>`}</div>
      <div class="mnfb">${locked ? "Ordre envoyé. Réponse à la fin du chrono." : "40 points par carte bien placée, 40 de bonus si tout est juste."}</div>`;
  }
  function plusmoins(g) {
    const pz = g.pz, locked = g.me && g.me.done, v = val == null ? Math.round((pz.min + pz.max) / 2 / pz.step) * pz.step : val, pct = (v - pz.min) / (pz.max - pz.min) * 100;
    return `${kindHead(g)}<div class="mnq"><span>${esc(pz.q)}</span></div>
      <div class="mnnum"><button class="mnpm" data-act="mnpm" data-d="-1" ${locked ? "disabled" : ""} aria-label="Moins">−</button><label class="mnval"><input type="number" id="mnnum" value="${v}" min="${pz.min}" max="${pz.max}" step="${pz.step}" ${locked ? "disabled" : ""} aria-label="Ton nombre"><small>${esc(pz.unit)}</small></label><button class="mnpm" data-act="mnpm" data-d="1" ${locked ? "disabled" : ""} aria-label="Plus">+</button></div>
      <input type="range" class="mnrange" id="mnrange" min="${pz.min}" max="${pz.max}" step="${pz.step}" value="${v}" style="--p:${pct}%" ${locked ? "disabled" : ""} aria-label="Ton nombre">
      <div class="mnends"><span>${pz.min.toLocaleString("fr-FR")}</span>${locked ? "" : `<button class="btn dark" data-act="mnlock">Je valide</button>`}<span>${pz.max.toLocaleString("fr-FR")}</span></div>
      <div class="mnfb">${locked ? "C'est validé ! Réponse à la fin du chrono." : g.me ? "Nombre envoyé : tu peux encore le changer jusqu'à la fin." : "Pas besoin d'être exact : le plus proche gagne le plus de points."}</div>`;
  }
  const blurPx = () => Math.max(0, 22 * (1 - elapsed() / 40000)).toFixed(1);
  function floue(g) {
    const pz = g.pz, p = Math.min(100, elapsed() / 400);
    return `${kindHead(g)}<div class="mnmeta"><span class="badge">${esc(pz.cat)}</span></div>
      <div class="mnblur">${pz.img ? em(pz.img) : ""}</div>
      <div class="mnprog"><span class="b"><i style="width:${p.toFixed(1)}%"></i></span></div>
      ${answerForm("Ta réponse…", g.me && g.me.ok)}${feedback(g)}`;
  }
  function memoire(g) {
    const pz = g.pz, mine = g.me ? g.me.v : null;
    if (!pz.grid) return kindHead(g);
    if (pz.stage === "show") return `${kindHead(g)}<div class="mnq sm"><span>Retiens bien la grille !</span></div><div class="mnmemo">${pz.grid.map(c => `<span>${em(c)}</span>`).join("")}</div>
      <div class="mnfb"><b class="mncount" data-mncd="6000">${Math.ceil(pz.showLeft / 1000)}</b> s avant qu'elle change</div>`;
    return `${kindHead(g)}<div class="mnq sm"><span>Un objet a changé. Lequel ?</span></div><div class="mnmemo find">${pz.grid.map((c, i) => `<button class="${mine === i ? "sel" : ""}" data-act="mncell" data-i="${i}" ${mine != null ? "disabled" : ""}>${em(c)}</button>`).join("")}</div>
      <div class="mnfb">${mine != null ? "Réponse envoyée. Verdict à la fin du chrono." : "Clique sur la case qui a changé. Un seul clic !"}</div>`;
  }
  const BODY = { enigme, logique, images, film, ordre, plusmoins, floue, memoire };

  // ---------- Réponse, intro et fin ----------
  function reveal(g, s) {
    const r = g.reveal, me = g.players.find(p => p.pid === s.me) || {};
    let extra = "";
    if (r.type === "images" || r.type === "film") extra = imgRow(r.imgs, "row sm");
    if (r.type === "floue") extra = `<div class="mnblur sm">${em(r.img)}</div>`;
    if (r.type === "logique") {
      const mine = g.me ? g.me.v : null;
      extra = `<div class="mnopts ${r.mx ? "" : ""}">${r.choices.map((c, i) => `<span class="mnopt ${i === r.a ? "good" : i === mine ? "bad" : "dim"}">${r.mx ? `<span class="c">${shape(c.s, c.n, c.k)}</span>` : `<span class="t">${esc(c)}</span>`}<b>${"ABCD"[i]}${i === mine ? " · toi" : ""}</b></span>`).join("")}</div>${r.expl ? `<p class="mnexpl">${esc(r.expl)}</p>` : ""}`;
    }
    if (r.type === "ordre") extra = `<div class="mnord res">${r.items.map((it, i) => `<div class="mnoc"><span class="n">${i + 1}</span>${em(it.e)}<span class="l">${esc(it.l)}</span><b class="v">${esc(it.v)}</b></div>`).join("")}</div>`;
    if (r.type === "memoire") extra = `<div class="mnmemo sm">${r.after.map((c, i) => `<span class="${i === r.a ? "hit" : ""} ${g.me && g.me.v === i && i !== r.a ? "miss" : ""}">${em(i === r.a ? r.before[i] : c)}${i === r.a ? `<i>${em(c)}</i>` : ""}</span>`).join("")}</div><p class="mnexpl">Entourée en vert : la case qui a changé (en grand, l'objet d'avant ; en petit, celui qui l'a remplacé).${g.me && g.me.v != null && g.me.v !== r.a ? " En rouge : ton choix." : ""}</p>`;
    if (r.type === "plusmoins") {
      // La ligne s'adapte aux propositions (et à la bonne réponse) pour bien les séparer.
      const vals = [r.a, ...r.guesses.map(q => q.v)], lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max(1, (hi - lo) * .12);
      const a0 = lo - pad, a1 = hi + pad, x = v => (v - a0) / (a1 - a0) * 100, P = id => g.players.find(p => p.pid === id) || {};
      const sorted = r.guesses.slice().sort((a, b) => a.v - b.v);
      extra = `<div class="mnline"><div class="bar"></div><div class="goal" style="left:${x(r.a)}%"><span>${esc(r.text)}</span></div>${sorted.map((q, i) => `<div class="gp l${i % 3}" style="left:${x(q.v)}%">${av(P(q.pid).av, 30)}<small>${esc(P(q.pid).name || "?")} · ${q.v.toLocaleString("fr-FR")}</small></div>`).join("")}</div>`;
    }
    if (r.type === "images") extra += `<p class="mnexpl">${esc(r.expl)}</p>`;
    const gains = g.players.filter(p => p.gained).sort((a, b) => b.gained - a.gained);
    const mine = me.gained ? `<div class="mnfb ok">+${me.gained} points pour toi !</div>` : `<div class="mnfb no">Pas de points pour toi cette fois.</div>`;
    return `<span class="lbl">${r.type === "memoire" ? "L'OBJET QUI A CHANGÉ" : r.type === "ordre" ? "LA RÉPONSE" : "LA RÉPONSE ÉTAIT"}</span>${r.text ? `<div class="mnans-big ${r.text.length > 22 ? "long" : ""}">${esc(r.text)}</div>` : ""}${extra}${mine}
      ${gains.length ? `<div class="mngains">${gains.map(p => `<span>${av(p.av, 26)}<b>${esc(p.name)}</b> +${p.gained}</span>`).join("")}</div>` : `<p class="mut">Personne n'a marqué de points…</p>`}
      <div class="row mnnext"><span class="mut small">${g.i + 1 < g.n ? "Épreuve suivante dans <span data-timertxt></span> s" : "Classement final dans <span data-timertxt></span> s"}</span>${s.isHost ? `<button class="btn ghost" data-act="mnskip">Passer</button>` : ""}</div>`;
  }
  function intro(g) {
    return `<div class="mnintro"><span class="lbl">ÉTAPE ${g.i + 1} / ${g.n}</span><div class="mnbigico">${em(T[g.type][0])}</div><h3>${esc(g.label.charAt(0).toUpperCase() + g.label.slice(1))}</h3>
      ${g.final ? `<div class="mnx2 big">FINALE · POINTS DOUBLÉS</div>` : ""}<p class="mut">${esc(T[g.type][2])}</p></div>`;
  }
  function end(g, s) {
    const r = [...g.players].sort((a, b) => b.score - a.score);
    return `<div class="mnend"><h3>${esc(r[0].pid === s.me ? "Tu gagnes" : r[0].name + " gagne")} la partie !</h3>
      <div class="mnpod">${r.slice(0, 3).map((p, i) => `<div class="p${i + 1}">${av(p.av, i ? 56 : 72)}<b>${esc(p.name)}</b><span>${p.score} pts</span><i>${i + 1}</i></div>`).join("")}</div>
      ${s.isHost ? `<div class="row" style="justify-content:center"><button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<span class="mut">En attente de l'hôte…</span>`}</div>`;
  }

  // ---------- Colonnes ----------
  // Pastilles des épreuves en haut (la finale est une étoile).
  function steps(g) {
    return `<div class="mnsteps">${g.steps.map((k, i) => `<i class="${i < g.i || g.phase === "end" ? "done" : i === g.i ? "cur" : ""} ${i === g.n - 1 ? "fin" : ""}" title="${i === g.n - 1 ? "Finale (points doublés)" : "Étape " + (i + 1)} : ${esc(T[k][1])}">${i === g.n - 1 ? "★" : i + 1}</i>`).join("")}</div>`;
  }
  // Joueurs à gauche, du premier au dernier, avec où ils en sont dans l'épreuve.
  function players(g, s) {
    const typed = ["enigme", "images", "film", "floue"].includes(g.type);
    return [...g.players].sort((a, b) => b.score - a.score).map((p, i) => {
      let tag = "", ok = false;
      if (g.phase === "play") tag = p.done ? (typed ? (ok = true, `<span class="tag g">trouvé</span>`) : `<span class="tag d">a répondu</span>`) : `<span class="tag">cherche…</span>`;
      if (g.phase === "reveal") tag = p.gained ? (ok = true, `<span class="tag g">+${p.gained}</span>`) : `<span class="tag">0</span>`;
      return `<div class="mnpl ${ok ? "ok" : ""} ${p.on ? "" : "off"} ${p.pid === s.me ? "me" : ""}" ${p.pid === s.me ? 'title="C\'est toi"' : ""}><span class="rk">#${i + 1}</span>${av(p.av, 40)}<span class="who"><b>${esc(p.name)}</b><span>${p.score} pts</span></span>${tag}</div>`;
    }).join("");
  }

  function lobby(s) {
    const g = s.game, o = g.opt, h = s.isHost, on = new Set(o.types);
    return ctx.lobbyTop(s, "Wajin Méninges") + `<div class="opts">
      <div class="drlopt"><b>Nombre d'épreuves</b><div class="thchips">${g.counts.map(v => `<button class="thchip ${v === o.count ? "on" : ""}" data-act="mncount" data-v="${v}" aria-pressed="${v === o.count}" ${h ? "" : "disabled"}>${v}</button>`).join("")}</div><span class="small mut">La dernière épreuve est la finale : elle compte double.</span></div>
      <div class="themes"><div class="thhead"><b>Épreuves</b><span class="small mut">${o.types.length} type${o.types.length > 1 ? "s" : ""} d'épreuve, qui s'enchaînent en alternant</span></div>
      <div class="thchips">${g.types.map(k => `<button class="thchip mnchip ${on.has(k) ? "on" : ""}" data-act="mntype" data-k="${k}" aria-pressed="${on.has(k)}" ${h ? "" : "disabled"}>${em(T[k][0])}${esc(T[k][1])} <small>${g.sizes[k]}</small></button>`).join("")}</div></div></div>` +
      (h ? `<button class="btn" data-act="ostart">Lancer la partie</button>` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }

  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    let mid;
    if (g.phase === "end") mid = end(g, s);
    else if (g.phase === "intro") mid = intro(g);
    else if (g.phase === "reveal") mid = reveal(g, s);
    else mid = BODY[g.type](g);
    const full = !!document.fullscreenElement;
    return `<div class="mngame"><div class="mntop"><div class="row"><span class="wkt-title">WAJIN MÉNINGES</span><span class="badge">${g.phase === "end" ? "Partie terminée" : `Épreuve ${g.i + 1} / ${g.n}`}</span></div>${steps(g)}
      <div class="row" style="justify-content:flex-end"><span class="badge">Partie ${esc(s.code)}</span><button class="drtb drfull" data-act="mnfull" title="${full ? "Quitter le plein écran" : "Plein écran"}" aria-label="Plein écran"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${full ? '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>' : '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'}</svg></button>${g.phase === "play" ? ctx.timerHTML() : ""}</div></div>
      <div class="mngrid"><div class="mnside">${players(g, s)}<p class="mut small mnsidehelp">Personne ne voit la réponse des autres. Plus tu trouves vite, plus tu marques.</p></div>
      <div class="mnmid"><div class="mnpz ${g.phase} t-${g.type || ""}">${mid}</div></div></div></div>`;
  }

  // ---------- Actions ----------
  function sendVal() { clearTimeout(valT); valT = 0; if (val != null && val !== valSent) { valSent = val; ctx.send("mn:submit", val); } }
  function setVal(v, pz, now) {
    val = Math.max(pz.min, Math.min(pz.max, Math.round(v / pz.step) * pz.step));
    const n = document.getElementById("mnnum"), r = document.getElementById("mnrange");
    if (n && document.activeElement !== n) n.value = val;
    if (r) { r.value = val; r.style.setProperty("--p", ((val - pz.min) / (pz.max - pz.min) * 100) + "%"); }
    clearTimeout(valT); valT = setTimeout(sendVal, now ? 0 : 300);
  }
  function tryWord(g) {
    const pz = g.pz, gifts = new Map(pz.gifts.map(x => [x.i, x.l])), need = pz.len - gifts.size;
    if (picks.length < need) return;
    let k = 0, w = "";
    for (let i = 0; i < pz.len; i++) w += gifts.has(i) ? gifts.get(i) : pz.letters[picks[k++]];
    ctx.send("mn:ans", w);
  }
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (!act || !/^mn./.test(act) || act === "mncreate") return false;
    if (act === "mnfull") { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} return true; }
    if (act === "mncount") { ctx.send("mn:opt", { count: +b.dataset.v }); return true; }
    if (act === "mntype" && g && g.opt) { const c = new Set(g.opt.types); c.has(b.dataset.k) ? c.delete(b.dataset.k) : c.add(b.dataset.k); if (c.size) ctx.send("mn:opt", { types: [...c] }); return true; }
    if (act === "mnskip") { ctx.send("mn:next"); return true; }
    if (!g || g.phase !== "play") return true;
    if (act === "mnpick") { ctx.send("mn:submit", +b.dataset.i); return true; }
    if (act === "mncell") { ctx.send("mn:submit", +b.dataset.i); return true; }
    if (act === "mnletter") { const i = +b.dataset.i; if (!picks.includes(i)) { picks.push(i); ctx.paint(); tryWord(g); } return true; }
    if (act === "mnunpick") { picks.splice(+b.dataset.p, 1); ctx.paint(); return true; }
    if (act === "mnup" || act === "mndown") { const p = +b.dataset.p, q = act === "mnup" ? p - 1 : p + 1; [order[p], order[q]] = [order[q], order[p]]; ctx.paint(); return true; }
    if (act === "mnorder") { ctx.send("mn:submit", order.slice()); return true; }
    if (act === "mnpm") { const pz = g.pz, cur = val == null ? Math.round((pz.min + pz.max) / 2 / pz.step) * pz.step : val, big = Math.max(pz.step, Math.round((pz.max - pz.min) / 100 / pz.step) * pz.step); setVal(cur + (+b.dataset.d) * big, pz); return true; }
    if (act === "mnlock") { if (val == null) { const pz = g.pz; setVal(Math.round((pz.min + pz.max) / 2 / pz.step) * pz.step, pz, true); } else sendVal(); setTimeout(() => ctx.send("mn:lock"), 80); return true; }
    return true;
  }
  function submit() {
    const i = document.getElementById("mnin"), t = i ? i.value.trim() : "";
    if (!t) return;
    ctx.send("mn:ans", t); i.value = ""; ctx.clearDraft("mnin");
  }
  // Barre et champ du nombre (plus ou moins).
  document.addEventListener("input", e => {
    const s = S(), g = s && s.kind === "mn" && s.game;
    if (!g || g.phase !== "play" || g.type !== "plusmoins") return;
    if (e.target.id === "mnrange" || e.target.id === "mnnum") { const v = +e.target.value; if (Number.isFinite(v) && e.target.value !== "") setVal(v, g.pz); }
  });
  // 4 images : on peut taper les lettres au clavier.
  document.addEventListener("keydown", e => {
    const s = S(), g = s && s.kind === "mn" && s.game;
    if (!g || g.phase !== "play" || g.type !== "images" || (g.me && g.me.ok) || /INPUT|TEXTAREA/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace") { if (picks.length) { picks.pop(); ctx.paint(); } e.preventDefault(); return; }
    const L = e.key.length === 1 ? e.key.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase() : "";
    if (!/^[A-Z]$/.test(L)) return;
    const i = g.pz.letters.findIndex((l, k) => l === L && !picks.includes(k));
    if (i >= 0) { picks.push(i); ctx.paint(); tryWord(g); }
  });
  // Le bon ordre : glisser-déposer des cartes à la souris.
  document.addEventListener("pointerdown", e => {
    const s = S(), g = s && s.kind === "mn" && s.game, c = e.target.closest && e.target.closest(".mnoc[data-oi]");
    if (!g || g.phase !== "play" || g.type !== "ordre" || !c || (g.me && g.me.done) || e.target.closest("button") || e.button > 0) return;
    e.preventDefault(); drag = { i: +c.dataset.oi }; ctx.paint();
  });
  document.addEventListener("pointermove", e => {
    if (!drag) return;
    const cards = [...document.querySelectorAll(".mnord .mnoc")];
    let to = cards.findIndex(el => { const r = el.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    if (to < 0) to = cards.length - 1;
    const from = order.indexOf(drag.i);
    if (to !== from && to >= 0) { order.splice(from, 1); order.splice(to, 0, drag.i); ctx.paint(); }
  });
  const stopDrag = () => { if (drag) { drag = null; ctx.paint(); } };
  document.addEventListener("pointerup", stopDrag);
  document.addEventListener("pointercancel", stopDrag);
  document.addEventListener("fullscreenchange", () => { const s = S(); if (s && s.kind === "mn") ctx.paint(); });

  // Animations qui suivent le temps : flou qui se dissipe, comptes à rebours.
  setInterval(() => {
    const s = S(), g = s && s.kind === "mn" && s.game;
    if (!g || g.phase !== "play") return;
    const img = document.querySelector(".mnblur:not(.sm) img"); if (img) img.style.filter = `blur(${blurPx()}px)`;
    const bar = document.querySelector(".mnprog i"); if (bar) bar.style.width = Math.min(100, elapsed() / 400).toFixed(1) + "%";
    document.querySelectorAll("[data-mncd]").forEach(x => { x.textContent = Math.max(0, Math.ceil((+x.dataset.mncd - elapsed()) / 1000)); });
  }, 100);
  setInterval(() => { const s = S(), g = s && s.kind === "mn" && s.game; if (!g || g.phase !== "reveal") return; document.querySelectorAll("[data-timertxt]").forEach(x => { const t = document.querySelector("[data-timer] b"); x.textContent = Math.max(0, Math.ceil((base.dl - Date.now()) / 1000)); }); }, 250);

  function onState(s) {
    const g = s.game;
    if (!g || g.phase === "lobby") return;
    const k = stepKey(g);
    if (k !== key) { key = k; picks = []; order = [0, 1, 2, 3]; val = null; valSent = null; drag = null; wrongAt = 0; lastFb = 0; }
    base = { at: Date.now(), el: g.elapsed || 0, dl: Date.now() + (g.left || 0) };
    // 4 images : mauvais mot, on secoue et on vide les lettres choisies.
    if (g.type === "images" && g.me && g.me.fb && g.me.fb.n !== lastFb) { lastFb = g.me.fb.n; picks = []; wrongAt = Date.now(); setTimeout(() => ctx.paint(), 650); }
    if (g.type === "plusmoins" && g.me && g.me.v != null && val == null) { val = g.me.v; valSent = val; }
  }
  function after() {
    const img = document.querySelector(".mnblur:not(.sm) img"); if (img) img.style.filter = `blur(${blurPx()}px)`;
    const s = S(), g = s && s.game;
    if (g && g.phase === "reveal") document.querySelectorAll("[data-timertxt]").forEach(x => { x.textContent = Math.max(0, Math.ceil((base.dl - Date.now()) / 1000)); });
  }
  return { game, click, onState, after, submit };
};
