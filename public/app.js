// Code du site côté navigateur : menu, L'Imposteur en ligne et sur un seul téléphone.
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const A = window.Avatars, av = (a, s) => A.html(a, s);
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

// Mots du mode "un seul téléphone" : chargés depuis le serveur (server/words.js), avec une petite réserve hors ligne.
let PAIRS = [["chat", "chien", "Animaux"], ["café", "thé", "Boissons"], ["pizza", "burger", "Nourriture"], ["plage", "piscine", "Loisirs"], ["guitare", "piano", "Musique"], ["train", "métro", "Transports"]];
fetch("/api/words").then(r => r.ok ? r.json() : null).then(l => { if (Array.isArray(l) && l.length) PAIRS = l.filter(p => Array.isArray(p) && p.length >= 2); }).catch(() => {});
const pick = a => a[Math.floor(Math.random() * a.length)];

// Héros du line-up de l'accueil
{
  let s = ""; for (let i = 0; i <= 6; i++) { const y = 375 - i * 55; s += `<line x1="0" x2="1000" y1="${y}" y2="${y}" stroke="#ffd23f" stroke-opacity="${i % 2 ? ".18" : ".35"}" stroke-width="${i % 2 ? 1 : 2}"/><text x="16" y="${y - 8}" fill="#ffd23f" fill-opacity=".55" font-family="Outfit" font-size="16">${140 + i * 10} cm</text>`; }
  [150, 300, 450, 600, 750, 880].forEach((x, i) => { const dy = (i % 2) * 14; s += `<svg x="${x - 75}" y="${120 + dy}" width="150" height="240" viewBox="0 0 60 70">${A.hero([0, 2, 4, 9, 1, 7][i])}</svg><rect x="${x - 26}" y="${300 + dy}" width="52" height="24" rx="4" fill="#0b1f36"/><text x="${x}" y="${317 + dy}" text-anchor="middle" fill="#f3f6fa" font-family="Outfit" font-weight="800" font-size="14">N°${i + 1}</text>`; });
  $("#lineup").innerHTML = s;
}

// ---------- État ----------
let mode = "hub"; // hub | imp | local | online
let err = "", S = null, code = "", pickAv = false;
const drafts = { pseudo: store.get("imp-name", "") };
let myAv = store.get("imp-av", "h0");
let pid = store.get("imp-pid", "");
if (!/^[a-z0-9]{8,32}$/.test(pid)) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(""); store.set("imp-pid", pid); }
let names = []; try { names = JSON.parse(store.get("imp-names", "[]")); if (!Array.isArray(names)) names = []; } catch (e) { names = []; }
names = names.filter(x => typeof x === "string").slice(0, 10);
let L = null, localWhite = store.get("imp-white", "0") === "1";

// ---------- Connexion au serveur ----------
const socket = typeof io === "function" ? io() : null;
const send = (ev, val) => socket && socket.emit(ev, val, r => { if (r && r.error) { err = esc(r.error); render(); } });
if (socket) {
  socket.on("state", st => { S = st; if (mode === "online") render(); });
  socket.on("disconnect", () => { if (mode === "online") $("#banner").hidden = false; });
  socket.on("connect", () => {
    $("#banner").hidden = true;
    // Après une coupure (téléphone verrouillé, réseau), on rejoint automatiquement la même partie.
    if (mode === "online" && code) socket.emit("join", { code, name: drafts.pseudo, pid, av: myAv }, r => { if (r && r.error) { err = esc(r.error); mode = "imp"; render(); } });
  });
}
function enter(c) {
  const name = (drafts.pseudo || "").trim().slice(0, 16);
  if (!name) { err = "Choisis un pseudo pour jouer."; return render(); }
  if (!socket || !socket.connected) { err = "Pas de connexion au serveur. Réessaie dans quelques secondes."; return render(); }
  store.set("imp-name", name);
  socket.emit(c ? "join" : "create", { code: c, name, pid, av: myAv }, r => {
    if (!r || r.error) { err = esc((r && r.error) || "Erreur inconnue."); return render(); }
    code = r.code; err = ""; mode = "online"; render();
  });
}
function leaveOnline() { if (socket && mode === "online") socket.emit("leave"); S = null; code = ""; pickAv = false; }

// ---------- Morceaux d'écran ----------
function hubHTML() {
  return `<h2>Choisis un jeu</h2>
  <div class="games">
    <button class="game" data-act="imp"><span class="ico">${av("h9", 52)}</span><h3>L'Imposteur</h3><span class="mut small">Tout le monde a le même mot, sauf un. Démasquez-le !</span></button>
    <div class="game soon"><span class="ico">${av("h4", 52)}</span><h3>Quiz culture</h3><span class="mut small">Bientôt disponible</span></div>
    <div class="game soon"><span class="ico">${av("h3", 52)}</span><h3>Géo quiz</h3><span class="mut small">Bientôt disponible</span></div>
  </div>`;
}
function impHTML() {
  return `<h2>L'Imposteur</h2><p class="mut">Chacun reçoit un mot. Un joueur a un mot proche mais différent, et à partir de 4 joueurs un Mr White peut n'avoir que le thème. Chacun donne un indice, deux tours de suite, puis on vote.</p>
  <div class="modes">
    <div class="mode"><h3>En ligne, chacun son appareil</h3>
      <label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off">
      <button class="btn" data-act="create">Créer une partie</button>
      <form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form>
      <p class="small mut" style="margin:0">Tu choisiras ton avatar dans le salon.</p>
    </div>
    <div class="mode"><h3>Sur un seul téléphone</h3><p class="mut small" style="margin:0">On se passe le téléphone pour découvrir son mot, puis on donne les indices et on vote ensemble.</p><button class="btn ghost" data-act="local">Jouer sur ce téléphone</button></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function scoreBox(sc, list, label) {
  const rows = list.map(([n, id]) => [n, +sc[id] || 0]).sort((a, b) => b[1] - a[1]);
  return `<p class="small mut" style="margin:14px 0 0">${label}</p><div class="score">${rows.map(([n, s]) => `<div><span>${n}</span><b>${s} pt${s > 1 ? "s" : ""}</b></div>`).join("")}</div>`;
}
const RULES = "Innocents : +1 chacun si l'imposteur est éliminé · Imposteur : +2 s'il s'en sort · Mr White : +3 s'il s'en sort ou devine le mot";
const clueTable = rows => `<table class="clues"><thead><tr><th>Joueur</th><th>Indice 1</th><th>Indice 2</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td class="c">${esc(r.c[0] || "")}</td><td class="c">${esc(r.c[1] || "")}</td></tr>`).join("")}</tbody></table>`;
const whiteBox = theme => `<div class="word white"><div class="small mut">Tu es</div><div class="w">Mr White</div><p style="margin:6px 0 0">Tu n'as pas de mot. Thème : <b>${esc(theme)}</b></p><p class="small mut" style="margin:4px 0 0">Écoute les indices des autres et fonds-toi dans la masse !</p></div>`;
function revealTitle(R) {
  if (R.white && R.out === R.white) return R.guessOk ? ["var(--y)", "Mr White a deviné le mot !"] : ["var(--ok)", "Mr White démasqué !"];
  if (R.found) return ["var(--ok)", "Imposteur démasqué !"];
  if (R.out) return ["var(--co)", "Raté, c'était un innocent !"];
  return ["var(--co)", "Égalité, personne n'est éliminé !"];
}

function lobbyExtras() {
  const n = S.players.filter(p => p.on).length, taken = new Set(S.players.filter(p => p.on && p.pid !== S.me).map(p => p.av));
  const meP = S.players.find(p => p.pid === S.me) || {};
  let h = `<div class="row" style="margin:6px 0 4px"><button class="btn ghost" data-act="avtoggle">${av(meP.av, 28)} ${pickAv ? "Fermer" : "Changer d'avatar"}</button></div>`;
  if (pickAv) h += `<div class="avgrid">${A.all().map(a => `<button class="avopt ${a === meP.av ? "sel" : ""}" data-act="avpick" data-av="${esc(a)}" ${taken.has(a) ? "disabled" : ""} aria-label="Avatar">${av(a, 46)}</button>`).join("")}</div>`;
  if (S.isHost) {
    h += `<div class="opts"><label class="switch"><input type="checkbox" data-act="white" ${S.opt.white ? "checked" : ""} ${n < 4 ? "disabled" : ""}> <span>Mode <b>Mr White</b> ${n < 4 ? '<span class="mut small">(à partir de 4 joueurs)</span>' : ""}</span></label>
    <details ${S.customSet ? "open" : ""}><summary>Mots personnalisés pour la prochaine manche</summary>
    ${S.custom ? `<p class="small">Prêts : <b>${esc(S.custom.civ)}</b> / <b>${esc(S.custom.iw)}</b> · thème ${esc(S.custom.theme)} <button class="linkbtn" data-act="customclear">Effacer</button></p>` : ""}
    <form data-form="custom" class="stackc"><div class="row"><input type="text" id="cciv" class="grow" maxlength="24" placeholder="Mot des innocents" aria-label="Mot des innocents"><input type="text" id="ciw" class="grow" maxlength="24" placeholder="Mot de l'imposteur" aria-label="Mot de l'imposteur"></div>
    <div class="row"><input type="text" id="ctheme" class="grow" maxlength="30" placeholder="Thème (pour Mr White)" aria-label="Thème"><button class="btn ghost">Utiliser ces mots</button></div></form></details></div>`;
  } else {
    if (S.opt.white && n >= 4) h += `<p class="note">Mode Mr White activé par l'hôte.</p>`;
    if (S.customSet) h += `<p class="note">L'hôte a choisi des mots personnalisés pour la prochaine manche.</p>`;
  }
  return h;
}

function onlineHTML() {
  const top = `<div class="row" style="justify-content:space-between"><span class="badge">L'Imposteur · partie ${esc(code)}</span><button class="btn ghost" data-act="leave">Quitter</button></div>`;
  if (!S) return top + `<p class="mut">Connexion à la partie…</p>`;
  const g = S.game, ps = S.players, name = id => esc((ps.find(p => p.pid === id) || {}).name || "?");
  const onN = ps.filter(p => p.on).length;
  const restart = S.isHost ? `<div class="row"><button class="btn" data-act="ostart" ${onN < 3 ? "disabled" : ""}>Nouvelle manche</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<p class="note">En attente de l'hôte…</p>`;
  const errBox = err ? `<div class="err">${err}</div>` : "";
  if (g.phase === "lobby") {
    return top + `<h2 style="margin-top:14px">Salon d'attente</h2><p class="mut">Donne ce code à tes amis : ils vont sur le site, choisissent L'Imposteur et le tapent.</p><div class="code">${esc(S.code)}</div>
    <div class="pls">${ps.filter(p => p.on).map(p => `<div class="pl">${av(p.av, 48)}<span class="nm">${esc(p.name)}</span><small>${[p.pid === S.me ? "toi" : "", p.host ? "hôte" : ""].filter(Boolean).join(" · ")}</small></div>`).join("")}</div>
    ${lobbyExtras()}${errBox}
    ${S.isHost ? `<button class="btn" data-act="ostart" ${onN < 3 ? "disabled" : ""}>Lancer la manche</button>${onN < 3 ? '<p class="small mut">Il faut au moins 3 joueurs.</p>' : ""}` : `<p class="note">En attente que l'hôte lance la manche…</p>`}
    ${Object.keys(S.sc || {}).length ? scoreBox(S.sc, ps.map(p => [esc(p.name), p.pid]), "Scores") : ""}`;
  }
  if (g.phase === "gone") return top + `<h2 style="margin-top:14px">L'imposteur a quitté la partie</h2><p class="mut">Cette manche est annulée.</p>${restart}`;
  if (g.phase === "few") return top + `<h2 style="margin-top:14px">Plus assez de joueurs</h2><p class="mut">Il faut au moins 3 joueurs connectés pour continuer.</p>${restart}`;
  const word = !g.inGame ? `<p class="note">Une manche est en cours. Tu joueras à la prochaine.</p>` : g.isWhite ? whiteBox(g.theme) : `<div class="word"><div class="small mut">Ton mot</div><div class="w">${esc(g.word)}</div></div>`;
  const whiteNote = g.hasWhite ? `<span class="badge">Un Mr White est dans la partie</span> ` : "";
  if (g.phase === "clues") {
    const mine = g.cur === S.me;
    return top + word + `<p>${whiteNote}<span class="badge">Tour ${g.round} sur 2</span></p>` + (mine
      ? `<form data-form="oclue" class="stackc"><label for="clue">À toi ! Écris un indice (un seul mot)</label><div class="row"><input type="text" id="clue" class="grow" maxlength="24" autocomplete="off"><button class="btn">Valider</button></div>${errBox}</form>`
      : `<p class="big">C'est au tour de ${name(g.cur)}…</p>`) + clueTable(g.table);
  }
  if (g.phase === "vote") {
    return top + word + `<h2>Qui est l'intrus&nbsp;?</h2><p class="mut">${whiteNote}Discutez, puis votez. Tu peux changer ton vote tant que tout le monde n'a pas voté. ${g.votes}/${g.act.length} votes.</p>` +
      (g.inGame ? `<div class="pls">${g.act.filter(p => p.pid !== S.me).map(p => `<button class="pl ${g.myVote === p.pid ? "sel" : ""}" data-act="ovote" data-id="${esc(p.pid)}">${av(p.av, 48)}<span class="nm">${esc(p.name)}</span><small>${g.myVote === p.pid ? "ton vote" : ""}</small></button>`).join("")}</div>` : "") + errBox + clueTable(g.table);
  }
  if (g.phase === "guess") {
    return top + `<div class="pop"><h2 style="margin-top:14px">${esc(g.whiteName)} était Mr White&nbsp;!</h2><p class="mut">Éliminé par le vote, il a une seule chance de deviner le mot des innocents.</p>` +
      (g.white === S.me ? `<form data-form="guess" class="stackc"><label for="gw">Quel est le mot des innocents ?</label><div class="row"><input type="text" id="gw" class="grow" maxlength="24" autocomplete="off"><button class="btn">Deviner</button></div>${errBox}</form>` : `<p class="big">${esc(g.whiteName)} réfléchit…</p>`) + `</div>` + clueTable(g.table);
  }
  const R = g.reveal, [tc, tt] = revealTitle(R);
  const roles = id => id === R.imp ? "imposteur" : id === R.white ? "Mr White" : "";
  return top + `<div class="pop"><h2 style="margin-top:14px;color:${tc}">${tt}</h2>
    <p class="big">L'imposteur était ${esc(R.impName)}${R.white ? `, et Mr White était ${esc(R.whiteName)}` : ""}.</p>
    <p class="mut">Mot des innocents : <b style="color:var(--ink)">${esc(R.civ)}</b> · Mot de l'imposteur : <b style="color:var(--ink)">${esc(R.iw)}</b>${R.white ? ` · Thème : <b style="color:var(--ink)">${esc(R.theme)}</b>` : ""}</p>
    ${R.white && R.guess != null ? `<p>Mr White a proposé « <b>${esc(R.guess)}</b> » : ${R.guessOk ? "bien vu !" : "raté."}</p>` : ""}
    <div class="pls">${g.act.map(p => { const n = R.tally[p.pid] || 0, r = roles(p.pid); return `<div class="pl ${r ? "out" : ""}">${av(p.av, 48)}<span class="nm">${esc(p.name)}</span><small>${r ? r + " · " : ""}${n} vote${n > 1 ? "s" : ""}</small></div>`; }).join("")}</div>
    ${scoreBox(S.sc || {}, g.act.map(p => [esc(p.name), p.pid]), "Scores · " + RULES)}</div>` + clueTable(g.table) + restart;
}

// ---------- Mode un seul téléphone ----------
function localStart() {
  const n = names.length, p = pick(PAIRS), sw = Math.random() < .5;
  const imp = Math.floor(Math.random() * n);
  let white = null;
  if (localWhite && n >= 4) { do { white = Math.floor(Math.random() * n); } while (white === imp); }
  const d = { civ: sw ? p[1] : p[0], iw: sw ? p[0] : p[1], theme: p[2] || "Mystère", imp, white };
  // Mr White ne commence jamais : l'ordre des indices démarre au joueur suivant.
  const first = white === 0 ? 1 : 0;
  L = Object.assign(L || { sc: {} }, { d, step: "reveal", i: 0, show: false, cl: names.map(() => []), t: 0, first, out: null, guess: null, guessOk: false });
}
const lAv = i => "h" + (i % A.count);
function localHTML() {
  const back = `<div class="row" style="justify-content:space-between"><span class="badge">L'Imposteur · un seul téléphone</span><button class="btn ghost" data-act="lsetup">Joueurs</button></div>`;
  if (!L || L.step === "setup") {
    return `<div class="row" style="justify-content:space-between"><span class="badge">L'Imposteur · un seul téléphone</span><button class="btn ghost" data-act="imp">Retour</button></div>
    <h2 style="margin-top:14px">Qui joue&nbsp;?</h2><p class="mut">Ajoute de 3 à 10 joueurs. Vous vous passerez le téléphone.</p>
    <form data-form="addname" class="row" style="margin-top:10px"><input type="text" id="newname" class="grow" maxlength="16" placeholder="Pseudo" autocomplete="off" aria-label="Pseudo du joueur"><button class="btn ghost" ${names.length >= 10 ? "disabled" : ""}>Ajouter</button></form>
    <div class="pls">${names.map((n, i) => `<button class="pl" data-act="rmname" data-i="${i}" aria-label="Retirer ${esc(n)}">${av(lAv(i), 44)}<span class="nm">${esc(n)}</span><small>retirer</small></button>`).join("")}</div>
    ${names.length ? "" : "<p class=\"note\">Aucun joueur pour l'instant.</p>"}
    <div class="opts"><label class="switch"><input type="checkbox" data-act="lwhite" ${localWhite ? "checked" : ""} ${names.length < 4 ? "disabled" : ""}> <span>Mode <b>Mr White</b> ${names.length < 4 ? '<span class="mut small">(à partir de 4 joueurs)</span>' : ""}</span></label></div>
    <button class="btn" data-act="lstart" ${names.length < 3 ? "disabled" : ""}>Commencer</button>`;
  }
  const n = names.length, D = L.d;
  const table = clueTable(names.map((x, i) => ({ name: x, c: L.cl[i] })));
  if (L.step === "reveal") {
    const who = esc(names[L.i]);
    const box = L.i === D.white ? whiteBox(D.theme) : `<div class="word"><div class="w">${esc(L.i === D.imp ? D.iw : D.civ)}</div></div>`;
    return back + (L.show
      ? `<div class="pop"><p class="mut" style="margin-top:14px">${who} :</p>${box}<p class="small mut">Mémorise, puis cache l'écran.</p><button class="btn" data-act="lnext">C'est bon, je passe le téléphone</button></div>`
      : `<div style="text-align:center;padding:10px 0">${av(lAv(L.i), 80)}<h2 style="margin:10px 0">Passe le téléphone à ${who}</h2><p class="mut">Joueur ${L.i + 1} sur ${n}. Les autres, ne regardez pas !</p><button class="btn" data-act="lshow">Voir mon mot</button></div>`);
  }
  if (L.step === "clues") {
    const i = (L.first + L.t) % n, r = Math.floor(L.t / n) + 1;
    return back + `<p style="margin-top:14px">${D.white != null ? '<span class="badge">Un Mr White est dans la partie</span> ' : ""}<span class="badge">Tour ${r} sur 2</span></p><form data-form="lclue" class="stackc"><label for="lclue">${esc(names[i])}, écris ton indice (un seul mot)</label><div class="row"><input type="text" id="lclue" class="grow" maxlength="24" autocomplete="off"><button class="btn">Valider</button></div>${err ? `<div class="err">${err}</div>` : ""}</form>` + table;
  }
  if (L.step === "vote") return back + `<h2 style="margin-top:14px">Qui est l'intrus&nbsp;?</h2><p class="mut">Discutez, votez à main levée, puis touchez le joueur que le groupe élimine.</p><div class="pls">${names.map((x, i) => `<button class="pl" data-act="lvote" data-i="${i}">${av(lAv(i), 48)}<span class="nm">${esc(x)}</span></button>`).join("")}</div>` + table;
  if (L.step === "guess") return back + `<div class="pop"><h2 style="margin-top:14px">${esc(names[D.white])} était Mr White&nbsp;!</h2><p class="mut">Passe-lui le téléphone : il a une seule chance de deviner le mot des innocents.</p><form data-form="lguess" class="stackc"><label for="lgw">${esc(names[D.white])}, quel est le mot des innocents ?</label><div class="row"><input type="text" id="lgw" class="grow" maxlength="24" autocomplete="off"><button class="btn">Deviner</button></div>${err ? `<div class="err">${err}</div>` : ""}</form></div>` + table;
  const R = { white: D.white == null ? null : String(D.white), out: String(L.out), found: L.out === D.imp, guessOk: L.guessOk, imp: String(D.imp) };
  const [tc, tt] = revealTitle(R);
  return back + `<div class="pop"><h2 style="margin-top:14px;color:${tc}">${tt}</h2><p class="big">L'imposteur était ${esc(names[D.imp])}${D.white != null ? `, et Mr White était ${esc(names[D.white])}` : ""}.</p>
  <p class="mut">Mot des innocents : <b style="color:var(--ink)">${esc(D.civ)}</b> · Mot de l'imposteur : <b style="color:var(--ink)">${esc(D.iw)}</b>${D.white != null ? ` · Thème : <b style="color:var(--ink)">${esc(D.theme)}</b>` : ""}</p>
  ${L.guess != null ? `<p>Mr White a proposé « <b>${esc(L.guess)}</b> » : ${L.guessOk ? "bien vu !" : "raté."}</p>` : ""}
  ${scoreBox(L.sc, names.map(x => [esc(x), x]), "Scores · " + RULES)}</div>${table}<div class="row"><button class="btn" data-act="lstart">Nouvelle manche</button><button class="btn ghost" data-act="lsetup">Changer les joueurs</button></div>`;
}
function localScore() {
  const D = L.d, add = (i, k) => { const x = names[i]; L.sc[x] = (L.sc[x] || 0) + k; };
  if (L.out === D.imp) names.forEach((_, i) => { if (i !== D.imp && i !== D.white) add(i, 1); });
  else add(D.imp, 2);
  if (D.white != null && (L.out !== D.white || L.guessOk)) add(D.white, 3);
  L.step = "result";
}

// ---------- Affichage ----------
function render() {
  const a = document.activeElement, fid = a && a.id && a.tagName === "INPUT" && a.type === "text" ? a.id : null;
  $("#hero").hidden = mode !== "hub";
  $("#app").innerHTML = mode === "hub" ? hubHTML() : mode === "imp" ? impHTML() : mode === "local" ? localHTML() : onlineHTML();
  document.querySelectorAll("#app input[type=text]").forEach(i => { if (drafts[i.id] != null) i.value = drafts[i.id]; });
  if (fid) { const i = document.getElementById(fid); if (i) { i.focus(); const l = i.value.length; try { i.setSelectionRange(l, l); } catch (e) {} } }
}
const oneWord = s => s.trim().replace(/\s+/g, " ").slice(0, 24);
A.ready.then(() => { if (pickAv) render(); });

document.addEventListener("input", e => { if (e.target.id && e.target.type === "text") drafts[e.target.id] = e.target.value; });
document.addEventListener("change", e => {
  const act = e.target.dataset && e.target.dataset.act;
  if (act === "white") send("opt", { white: e.target.checked });
  if (act === "lwhite") { localWhite = e.target.checked; store.set("imp-white", localWhite ? "1" : "0"); }
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target.dataset.form; err = "";
  if (f === "join") { const c = (drafts.joincode || "").trim().toUpperCase(); if (!/^[A-Z0-9]{3,8}$/.test(c)) { err = "Le code doit faire 3 à 8 lettres ou chiffres."; return render(); } enter(c); }
  if (f === "addname") { const n = (drafts.newname || "").trim().slice(0, 16); if (n && names.length < 10 && !names.includes(n)) { names.push(n); store.set("imp-names", JSON.stringify(names)); } drafts.newname = ""; render(); }
  if (f === "custom") {
    socket.emit("custom", { civ: drafts.cciv, iw: drafts.ciw, theme: drafts.ctheme }, r => { if (r && r.error) err = esc(r.error); else drafts.cciv = drafts.ciw = drafts.ctheme = ""; render(); });
  }
  if (f === "lclue") {
    const D = L.d, w = oneWord(drafts.lclue || ""), n = names.length, i = (L.first + L.t) % n;
    if (!w) { err = "Écris un indice."; return render(); }
    if (i !== D.white && norm(w) === norm(i === D.imp ? D.iw : D.civ)) { err = "Tu ne peux pas donner ton propre mot !"; return render(); }
    L.cl[i].push(w); L.t++; drafts.lclue = ""; if (L.t >= 2 * n) L.step = "vote"; render();
  }
  if (f === "lguess") {
    const w = oneWord(drafts.lgw || ""); if (!w) { err = "Écris un mot."; return render(); }
    L.guess = w; L.guessOk = norm(w) === norm(L.d.civ); drafts.lgw = ""; localScore(); render();
  }
  if (f === "oclue" || f === "guess") {
    const id = f === "oclue" ? "clue" : "gw", w = oneWord(drafts[id] || "");
    if (!w) { err = f === "oclue" ? "Écris un indice." : "Écris un mot."; return render(); }
    socket.emit(f === "oclue" ? "clue" : "guess", w, r => { if (r && r.error) err = esc(r.error); else { drafts[id] = ""; err = ""; } render(); });
  }
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.type === "checkbox") return; const act = b.dataset.act; err = "";
  if (act === "menu") { leaveOnline(); mode = "hub"; window.scrollTo(0, 0); render(); }
  if (act === "imp") { leaveOnline(); mode = "imp"; render(); }
  if (act === "create") enter(null);
  if (act === "leave") { leaveOnline(); mode = "imp"; render(); }
  if (act === "ostart") send("start");
  if (act === "olobby") send("lobby");
  if (act === "ovote") send("vote", b.dataset.id);
  if (act === "avtoggle") { pickAv = !pickAv; render(); }
  if (act === "avpick") { myAv = b.dataset.av; store.set("imp-av", myAv); pickAv = false; send("avatar", myAv); render(); }
  if (act === "customclear") send("custom", null);
  if (act === "local") { mode = "local"; L = L || { sc: {}, step: "setup" }; if (!L.d) L.step = "setup"; render(); }
  if (act === "rmname") { names.splice(+b.dataset.i, 1); store.set("imp-names", JSON.stringify(names)); render(); }
  if (act === "lstart") { if (names.length >= 3) { localStart(); render(); } }
  if (act === "lsetup") { L = Object.assign(L || { sc: {} }, { step: "setup", d: null }); render(); }
  if (act === "lshow") { L.show = true; render(); }
  if (act === "lnext") { L.show = false; L.i++; if (L.i >= names.length) { L.step = "clues"; L.t = 0; } render(); }
  if (act === "lvote") { L.out = +b.dataset.i; if (L.out === L.d.white) L.step = "guess"; else localScore(); render(); }
});
render();
}
