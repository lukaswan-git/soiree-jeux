// Code du site côté navigateur : menu, L'Imposteur en ligne et sur un seul téléphone.
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COLS = ["#ffd23f", "#ff6b5b", "#5ad1a8", "#7cb7ff", "#f59ad3", "#ffa94d", "#b8e986", "#c9a7ff", "#4fd1e8", "#ff8fa3"];
const col = i => COLS[(Number.isInteger(i) && i >= 0 && i < COLS.length) ? i : 0];
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

// Les mots du mode "un seul téléphone" (le mode en ligne utilise ceux du serveur).
const PAIRS = ("chat|chien;café|thé;plage|piscine;pizza|burger;avion|hélicoptère;football|rugby;guitare|piano;vélo|trottinette;lune|soleil;pomme|poire;ski|snowboard;train|métro;hiver|automne;pirate|viking;vampire|zombie;croissant|pain au chocolat;mer|lac;médecin|infirmier;sorcière|fée;crayon|stylo;lit|canapé;pluie|neige;lion|tigre;fourchette|cuillère;école|université;gâteau|tarte;télévision|cinéma;rap|rock;basket|handball;policier|pompier;château|palais;requin|dauphin;mariage|anniversaire;chocolat|caramel;banane|mangue;sushi|kebab;tennis|ping-pong;chaussette|chaussure;téléphone|tablette;hôpital|pharmacie;roi|président;désert|savane;fantôme|monstre;abeille|guêpe;Paris|Marseille;Noël|Halloween;frites|chips;bougie|lampe;miroir|fenêtre;clown|magicien;boxe|judo;montagne|colline;sirène|licorne;glace|sorbet;ordinateur|console;moto|scooter;forêt|jungle;dentiste|coiffeur;parapluie|imperméable;cheval|âne").split(";").map(p => p.split("|"));
const pick = a => a[Math.floor(Math.random() * a.length)];
const deal = n => { const p = pick(PAIRS), sw = Math.random() < .5; return { civ: sw ? p[1] : p[0], iw: sw ? p[0] : p[1], imp: Math.floor(Math.random() * n) }; };

// Personnages
function body(c, hat) { return `<ellipse cx="30" cy="67" rx="21" ry="3.5" fill="#000" opacity=".28"/><path d="M8 67Q8 38 30 38Q52 38 52 67Z" fill="${c}"/><path d="M14 60Q16 44 30 42" stroke="#fff" stroke-opacity=".3" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="30" cy="25" r="15" fill="${c}"/><circle cx="25" cy="24" r="3" fill="#0f2a47"/><circle cx="35" cy="24" r="3" fill="#0f2a47"/><path d="M25 31Q30 34 35 31" stroke="#0f2a47" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M21 15Q30 8 39 15" stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none" stroke-linecap="round"/>${hat ? '<path d="M12 15h36l-5-3h-6l-2-10h-10l-2 10h-6z" fill="#0b1f36"/><rect x="21" y="9" width="18" height="3" fill="#ff6b5b"/>' : ""}`; }
const sprite = (c, hat, s = 52) => `<svg viewBox="0 0 60 70" width="${s}" height="${Math.round(s * 70 / 60)}" aria-hidden="true">${body(c, hat)}</svg>`;
{
  let s = ""; for (let i = 0; i <= 6; i++) { const y = 375 - i * 55; s += `<line x1="0" x2="1000" y1="${y}" y2="${y}" stroke="#ffd23f" stroke-opacity="${i % 2 ? ".18" : ".35"}" stroke-width="${i % 2 ? 1 : 2}"/><text x="16" y="${y - 8}" fill="#ffd23f" fill-opacity=".55" font-family="Outfit" font-size="16">${140 + i * 10} cm</text>`; }
  [150, 300, 450, 600, 750, 880].forEach((x, i) => { const dy = (i % 2) * 14; s += `<svg x="${x - 75}" y="${120 + dy}" width="150" height="240" viewBox="0 0 60 70">${body(COLS[[3, 2, 0, 4, 1, 6][i]], i === 3)}</svg><rect x="${x - 26}" y="${300 + dy}" width="52" height="24" rx="4" fill="#0b1f36"/><text x="${x}" y="${317 + dy}" text-anchor="middle" fill="#f3f6fa" font-family="Outfit" font-weight="800" font-size="14">N°${i + 1}</text>`; });
  $("#lineup").innerHTML = s;
}

// ---------- État ----------
let mode = "hub"; // hub | imp | local | online
let err = "", S = null, code = "";
const drafts = { pseudo: store.get("imp-name", "") };
let pid = store.get("imp-pid", "");
if (!/^[a-z0-9]{8,32}$/.test(pid)) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(""); store.set("imp-pid", pid); }
let names = []; try { names = JSON.parse(store.get("imp-names", "[]")); if (!Array.isArray(names)) names = []; } catch (e) { names = []; }
names = names.filter(x => typeof x === "string").slice(0, 10);
let L = null;

// ---------- Connexion au serveur ----------
const socket = typeof io === "function" ? io() : null;
if (socket) {
  socket.on("state", st => { S = st; if (mode === "online") render(); });
  socket.on("disconnect", () => { if (mode === "online") $("#banner").hidden = false; });
  socket.on("connect", () => {
    $("#banner").hidden = true;
    // Après une coupure (téléphone verrouillé, réseau), on rejoint automatiquement la même partie.
    if (mode === "online" && code) socket.emit("join", { code, name: drafts.pseudo, pid }, r => { if (r && r.error) { err = esc(r.error); mode = "imp"; render(); } });
  });
}
function enter(c) {
  const name = (drafts.pseudo || "").trim().slice(0, 16);
  if (!name) { err = "Choisis un pseudo pour jouer."; return render(); }
  if (!socket || !socket.connected) { err = "Pas de connexion au serveur. Réessaie dans quelques secondes."; return render(); }
  store.set("imp-name", name);
  const ev = c ? "join" : "create";
  socket.emit(ev, { code: c, name, pid }, r => {
    if (!r || r.error) { err = esc((r && r.error) || "Erreur inconnue."); return render(); }
    code = r.code; err = ""; mode = "online"; render();
  });
}
function leaveOnline() { if (socket && mode === "online") socket.emit("leave"); S = null; code = ""; }

// ---------- Écrans ----------
function hubHTML() {
  return `<h2>Choisis un jeu</h2>
  <div class="games">
    <button class="game" data-act="imp"><span class="ico">${sprite(COLS[1], true, 52)}</span><h3>L'Imposteur</h3><span class="mut small">Tout le monde a le même mot, sauf un. Démasquez-le !</span></button>
    <div class="game soon"><span class="ico">${sprite(COLS[3], false, 52)}</span><h3>Quiz culture</h3><span class="mut small">Bientôt disponible</span></div>
    <div class="game soon"><span class="ico">${sprite(COLS[2], false, 52)}</span><h3>Géo quiz</h3><span class="mut small">Bientôt disponible</span></div>
  </div>`;
}
function impHTML() {
  return `<h2>L'Imposteur</h2><p class="mut">Chacun reçoit un mot. Un joueur a un mot proche mais différent. Chacun donne un indice, deux tours de suite, puis on vote.</p>
  <div class="modes">
    <div class="mode"><h3>En ligne, chacun son appareil</h3>
      <label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off">
      <button class="btn" data-act="create">Créer une partie</button>
      <form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form>
    </div>
    <div class="mode"><h3>Sur un seul téléphone</h3><p class="mut small" style="margin:0">On se passe le téléphone pour découvrir son mot, puis on donne les indices et on vote ensemble.</p><button class="btn ghost" data-act="local">Jouer sur ce téléphone</button></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function scoreBox(sc, list, label) {
  const rows = list.map(([n, id]) => [n, +sc[id] || 0]).sort((a, b) => b[1] - a[1]);
  return `<p class="small mut" style="margin:14px 0 0">${label}</p><div class="score">${rows.map(([n, s]) => `<div><span>${n}</span><b>${s} pt${s > 1 ? "s" : ""}</b></div>`).join("")}</div>`;
}
const clueTable = rows => `<table class="clues"><thead><tr><th>Joueur</th><th>Indice 1</th><th>Indice 2</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td class="c">${esc(r.c[0] || "")}</td><td class="c">${esc(r.c[1] || "")}</td></tr>`).join("")}</tbody></table>`;

function onlineHTML() {
  const top = `<div class="row" style="justify-content:space-between"><span class="badge">L'Imposteur · partie ${esc(code)}</span><button class="btn ghost" data-act="leave">Quitter</button></div>`;
  if (!S) return top + `<p class="mut">Connexion à la partie…</p>`;
  const g = S.game, ps = S.players, name = id => esc((ps.find(p => p.pid === id) || {}).name || "?");
  const restart = S.isHost ? `<div class="row"><button class="btn" data-act="ostart" ${ps.filter(p => p.on).length < 3 ? "disabled" : ""}>Nouvelle manche</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<p class="note">En attente de l'hôte…</p>`;
  const errBox = err ? `<div class="err">${err}</div>` : "";
  if (g.phase === "lobby") {
    const n = ps.filter(p => p.on).length;
    return top + `<h2 style="margin-top:14px">Salon d'attente</h2><p class="mut">Donne ce code à tes amis : ils vont sur le site, choisissent L'Imposteur et le tapent.</p><div class="code">${esc(S.code)}</div>
    <div class="pls">${ps.filter(p => p.on).map(p => `<div class="pl">${sprite(col(p.col), false, 48)}<span class="nm">${esc(p.name)}</span><small>${[p.pid === S.me ? "toi" : "", p.host ? "hôte" : ""].filter(Boolean).join(" · ")}</small></div>`).join("")}</div>
    ${S.isHost ? `<button class="btn" data-act="ostart" ${n < 3 ? "disabled" : ""}>Lancer la manche</button>${n < 3 ? '<p class="small mut">Il faut au moins 3 joueurs.</p>' : ""}` : `<p class="note">En attente que l'hôte lance la manche…</p>`}
    ${Object.keys(S.sc || {}).length ? scoreBox(S.sc, ps.map(p => [esc(p.name), p.pid]), "Scores") : ""}`;
  }
  if (g.phase === "gone") return top + `<h2 style="margin-top:14px">L'imposteur a quitté la partie</h2><p class="mut">Cette manche est annulée.</p>${restart}`;
  if (g.phase === "few") return top + `<h2 style="margin-top:14px">Plus assez de joueurs</h2><p class="mut">Il faut au moins 3 joueurs connectés pour continuer.</p>${restart}`;
  const word = g.inGame ? `<div class="word"><div class="small mut">Ton mot</div><div class="w">${esc(g.word)}</div></div>` : `<p class="note">Une manche est en cours. Tu joueras à la prochaine.</p>`;
  if (g.phase === "clues") {
    const mine = g.cur === S.me;
    return top + word + `<p><span class="badge">Tour ${g.round} sur 2</span></p>` + (mine
      ? `<form data-form="oclue" class="stackc"><label for="clue">À toi ! Écris un indice (un seul mot)</label><div class="row"><input type="text" id="clue" class="grow" maxlength="24" autocomplete="off"><button class="btn">Valider</button></div>${errBox}</form>`
      : `<p class="big">C'est au tour de ${name(g.cur)}…</p>`) + clueTable(g.table);
  }
  if (g.phase === "vote") {
    return top + word + `<h2>Qui est l'imposteur&nbsp;?</h2><p class="mut">Discutez, puis votez. Tu peux changer ton vote tant que tout le monde n'a pas voté. ${g.votes}/${g.act.length} votes.</p>` +
      (g.inGame ? `<div class="pls">${g.act.filter(p => p.pid !== S.me).map(p => `<button class="pl ${g.myVote === p.pid ? "sel" : ""}" data-act="ovote" data-id="${esc(p.pid)}">${sprite(col(p.col), false, 48)}<span class="nm">${esc(p.name)}</span><small>${g.myVote === p.pid ? "ton vote" : ""}</small></button>`).join("")}</div>` : "") + errBox + clueTable(g.table);
  }
  const R = g.reveal;
  return top + `<div class="pop"><h2 style="margin-top:14px;color:${R.found ? "var(--ok)" : "var(--co)"}">${R.found ? "Imposteur démasqué !" : R.out ? "Raté, c'était un innocent !" : "Égalité, l'imposteur s'en sort !"}</h2>
    <p class="big">L'imposteur était ${esc(R.impName)}.</p><p class="mut">Mot des innocents : <b style="color:var(--ink)">${esc(R.civ)}</b> · Mot de l'imposteur : <b style="color:var(--ink)">${esc(R.iw)}</b></p>
    <div class="pls">${g.act.map(p => { const n = R.tally[p.pid] || 0; return `<div class="pl ${p.pid === R.imp ? "out" : ""}">${sprite(col(p.col), p.pid === R.imp, 48)}<span class="nm">${esc(p.name)}</span><small>${n} vote${n > 1 ? "s" : ""}</small></div>`; }).join("")}</div>
    ${scoreBox(S.sc || {}, g.act.map(p => [esc(p.name), p.pid]), "Scores (innocents : +1 chacun si l'imposteur est trouvé, imposteur : +2 sinon)")}</div>` + clueTable(g.table) + restart;
}

// Mode un seul téléphone
function localStart() { L = Object.assign(L || { sc: {} }, { d: deal(names.length), step: "reveal", i: 0, show: false, cl: names.map(() => []), t: 0, out: null }); }
function localHTML() {
  const back = `<div class="row" style="justify-content:space-between"><span class="badge">L'Imposteur · un seul téléphone</span><button class="btn ghost" data-act="lsetup">Joueurs</button></div>`;
  if (!L || L.step === "setup") {
    return `<div class="row" style="justify-content:space-between"><span class="badge">L'Imposteur · un seul téléphone</span><button class="btn ghost" data-act="imp">Retour</button></div>
    <h2 style="margin-top:14px">Qui joue&nbsp;?</h2><p class="mut">Ajoute de 3 à 10 joueurs. Vous vous passerez le téléphone.</p>
    <form data-form="addname" class="row" style="margin-top:10px"><input type="text" id="newname" class="grow" maxlength="16" placeholder="Pseudo" autocomplete="off" aria-label="Pseudo du joueur"><button class="btn ghost" ${names.length >= 10 ? "disabled" : ""}>Ajouter</button></form>
    <div class="pls">${names.map((n, i) => `<button class="pl" data-act="rmname" data-i="${i}" aria-label="Retirer ${esc(n)}">${sprite(COLS[i % 10], false, 44)}<span class="nm">${esc(n)}</span><small>retirer</small></button>`).join("")}</div>
    ${names.length ? "" : "<p class=\"note\">Aucun joueur pour l'instant.</p>"}
    <button class="btn" data-act="lstart" ${names.length < 3 ? "disabled" : ""}>Commencer</button>`;
  }
  const n = names.length, wordOf = i => i === L.d.imp ? L.d.iw : L.d.civ;
  const table = clueTable(names.map((x, i) => ({ name: x, c: L.cl[i] })));
  if (L.step === "reveal") {
    const who = esc(names[L.i]);
    return back + (L.show
      ? `<div class="pop"><p class="mut" style="margin-top:14px">${who}, ton mot est :</p><div class="word"><div class="w">${esc(wordOf(L.i))}</div></div><p class="small mut">Mémorise-le, puis cache l'écran.</p><button class="btn" data-act="lnext">C'est bon, je passe le téléphone</button></div>`
      : `<div style="text-align:center;padding:10px 0">${sprite(COLS[L.i % 10], false, 80)}<h2 style="margin:10px 0">Passe le téléphone à ${who}</h2><p class="mut">Joueur ${L.i + 1} sur ${n}. Les autres, ne regardez pas !</p><button class="btn" data-act="lshow">Voir mon mot</button></div>`);
  }
  if (L.step === "clues") {
    const i = L.t % n, r = Math.floor(L.t / n) + 1;
    return back + `<p style="margin-top:14px"><span class="badge">Tour ${r} sur 2</span></p><form data-form="lclue" class="stackc"><label for="lclue">${esc(names[i])}, écris ton indice (un seul mot)</label><div class="row"><input type="text" id="lclue" class="grow" maxlength="24" autocomplete="off"><button class="btn">Valider</button></div>${err ? `<div class="err">${err}</div>` : ""}</form>` + table;
  }
  if (L.step === "vote") return back + `<h2 style="margin-top:14px">Qui est l'imposteur&nbsp;?</h2><p class="mut">Discutez, votez à main levée, puis touchez le joueur que le groupe élimine.</p><div class="pls">${names.map((x, i) => `<button class="pl" data-act="lvote" data-i="${i}">${sprite(COLS[i % 10], false, 48)}<span class="nm">${esc(x)}</span></button>`).join("")}</div>` + table;
  const found = L.out === L.d.imp;
  return back + `<div class="pop"><h2 style="margin-top:14px;color:${found ? "var(--ok)" : "var(--co)"}">${found ? "Imposteur démasqué !" : "Raté, c'était un innocent !"}</h2><p class="big">L'imposteur était ${esc(names[L.d.imp])}.</p><p class="mut">Mot des innocents : <b style="color:var(--ink)">${esc(L.d.civ)}</b> · Mot de l'imposteur : <b style="color:var(--ink)">${esc(L.d.iw)}</b></p>
  ${scoreBox(L.sc, names.map(x => [esc(x), x]), "Scores")}</div>${table}<div class="row"><button class="btn" data-act="lstart">Nouvelle manche</button><button class="btn ghost" data-act="lsetup">Changer les joueurs</button></div>`;
}

function render() {
  const a = document.activeElement, fid = a && a.id && a.tagName === "INPUT" ? a.id : null;
  $("#hero").hidden = mode !== "hub";
  $("#app").innerHTML = mode === "hub" ? hubHTML() : mode === "imp" ? impHTML() : mode === "local" ? localHTML() : onlineHTML();
  document.querySelectorAll("#app input[type=text]").forEach(i => { if (drafts[i.id] != null) i.value = drafts[i.id]; });
  if (fid) { const i = document.getElementById(fid); if (i) { i.focus(); const l = i.value.length; try { i.setSelectionRange(l, l); } catch (e) {} } }
}
const oneWord = s => s.trim().replace(/\s+/g, " ").slice(0, 24);

document.addEventListener("input", e => { if (e.target.id) drafts[e.target.id] = e.target.value; });
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target.dataset.form; err = "";
  if (f === "join") { const c = (drafts.joincode || "").trim().toUpperCase(); if (!/^[A-Z0-9]{3,8}$/.test(c)) { err = "Le code doit faire 3 à 8 lettres ou chiffres."; return render(); } enter(c); }
  if (f === "addname") { const n = (drafts.newname || "").trim().slice(0, 16); if (n && names.length < 10 && !names.includes(n)) { names.push(n); store.set("imp-names", JSON.stringify(names)); } drafts.newname = ""; render(); }
  if (f === "lclue") {
    const w = oneWord(drafts.lclue || ""), n = names.length, i = L.t % n;
    if (!w) { err = "Écris un indice."; return render(); }
    if (w.toLowerCase() === (i === L.d.imp ? L.d.iw : L.d.civ).toLowerCase()) { err = "Tu ne peux pas donner ton propre mot !"; return render(); }
    L.cl[i].push(w); L.t++; drafts.lclue = ""; if (L.t >= 2 * n) L.step = "vote"; render();
  }
  if (f === "oclue") {
    const w = oneWord(drafts.clue || ""); if (!w) { err = "Écris un indice."; return render(); }
    socket.emit("clue", w, r => { if (r && r.error) { err = esc(r.error); render(); } else { drafts.clue = ""; err = ""; render(); } });
  }
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const act = b.dataset.act; err = "";
  if (act === "menu") { leaveOnline(); mode = "hub"; window.scrollTo(0, 0); render(); }
  if (act === "imp") { leaveOnline(); mode = "imp"; render(); }
  if (act === "create") enter(null);
  if (act === "leave") { leaveOnline(); mode = "imp"; render(); }
  if (act === "ostart" && socket) socket.emit("start");
  if (act === "olobby" && socket) socket.emit("lobby");
  if (act === "ovote" && socket) socket.emit("vote", b.dataset.id, r => { if (r && r.error) { err = esc(r.error); render(); } });
  if (act === "local") { mode = "local"; L = L || { sc: {}, step: "setup" }; if (!L.d) L.step = "setup"; render(); }
  if (act === "rmname") { names.splice(+b.dataset.i, 1); store.set("imp-names", JSON.stringify(names)); render(); }
  if (act === "lstart") { if (names.length >= 3) { localStart(); render(); } }
  if (act === "lsetup") { L = Object.assign(L || { sc: {} }, { step: "setup", d: null }); render(); }
  if (act === "lshow") { L.show = true; render(); }
  if (act === "lnext") { L.show = false; L.i++; if (L.i >= names.length) { L.step = "clues"; L.t = 0; } render(); }
  if (act === "lvote") {
    L.out = +b.dataset.i;
    if (L.out === L.d.imp) names.forEach((x, i) => { if (i !== L.d.imp) L.sc[x] = (L.sc[x] || 0) + 1; });
    else { const k = names[L.d.imp]; L.sc[k] = (L.sc[k] || 0) + 2; }
    L.step = "result"; render();
  }
});
render();
}
