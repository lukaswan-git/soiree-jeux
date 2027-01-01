// Code du site côté navigateur : menu, L'Imposteur en ligne et sur un seul téléphone.
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const A = window.Avatars, av = (a, s) => A.html(a, s);
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

// Mots du mode "un seul téléphone" : chargés depuis le serveur (server/words.js), avec une petite réserve hors ligne.
let PAIRS = [["chat", "chien", "Animaux"], ["café", "thé", "Boissons"], ["pizza", "burger", "Nourriture"], ["plage", "piscine", "Loisirs"], ["guitare", "piano", "Musique"], ["train", "métro", "Transports"]];
fetch("/api/words").then(r => r.ok ? r.json() : null).then(l => { if (Array.isArray(l) && l.length) { PAIRS = l.filter(p => Array.isArray(p) && p.length >= 2); if (mode === "online" || mode === "local") render(); } }).catch(() => {});
const pick = a => a[Math.floor(Math.random() * a.length)];
// Thèmes des mots : l'hôte coche ceux de la partie. Les thèmes viennent de server/words.js (4e case de chaque paire).
const POP = ["Anime", "Super-héros", "Cinéma", "Jeux vidéo", "Séries"];
const allCats = () => [...new Set(PAIRS.map(p => p[3]).filter(Boolean))];
const catGroups = () => { const c = allCats(); return [["Classiques", c.filter(x => !POP.includes(x))], ["Pop culture", c.filter(x => POP.includes(x))]].filter(g => g[1].length); };
let localCats = null; try { localCats = JSON.parse(store.get("imp-cats", "null")); if (!Array.isArray(localCats)) localCats = null; } catch (e) { localCats = null; }
// Bloc de cases à cocher. sel = thèmes cochés ; edit = peut modifier (hôte).
function themesBlock(sel, edit) {
  const cats = allCats(); if (!cats.length) return "";
  const on = new Set(sel || cats), n = cats.filter(c => on.has(c)).length;
  const count = c => PAIRS.filter(p => p[3] === c).length;
  const words = cats.filter(c => on.has(c)).reduce((t, c) => t + count(c), 0);
  return `<div class="themes"><div class="thhead"><b>Thèmes des mots</b><span class="small mut">${n} thème${n > 1 ? "s" : ""} · ${words} paires</span></div>` +
    catGroups().map(([g, l]) => { const all = l.every(c => on.has(c));
      return `<div class="thgrp"><div class="thgname"><span>${g}</span>${edit ? `<button class="linkbtn" data-act="catgrp" data-g="${esc(g)}" data-on="${all ? 0 : 1}">${all ? "Tout décocher" : "Tout cocher"}</button>` : ""}</div>
      <div class="thchips">${l.map(c => `<button class="thchip ${on.has(c) ? "on" : ""}" data-act="cat" data-c="${esc(c)}" aria-pressed="${on.has(c)}" ${edit ? "" : "disabled"}>${esc(c)} <small>${count(c)}</small></button>`).join("")}</div></div>`; }).join("") +
    `</div>`;
}
// Coche / décoche un thème ou un groupe ; garde toujours au moins un thème.
function toggleCats(sel, list, on) {
  const cur = new Set(sel || allCats());
  list.forEach(c => on ? cur.add(c) : cur.delete(c));
  const out = allCats().filter(c => cur.has(c));
  return out.length ? out : [...(sel || allCats())];
}

// ---------- État ----------
let mode = "hub"; // hub | imp | local | online
let err = "", S = null, code = "", pickAv = false, previewAv = null;
// Lien d'invitation : https://ton-site/?partie=CODE
let copied = false, linkFallback = false, copyTimer = 0;
let inviteCode = (() => { try { const c = new URLSearchParams(location.search).get("partie"); return c && /^[A-Za-z0-9]{3,8}$/.test(c) ? c.toUpperCase() : ""; } catch (e) { return ""; } })();
if (inviteCode) { mode = "imp"; try { history.replaceState(null, "", location.pathname); } catch (e) {} }
const inviteUrl = () => location.origin + "/?partie=" + encodeURIComponent((S && S.code) || code);
function copyInvite() {
  const url = inviteUrl();
  const ok = () => { copied = true; linkFallback = false; clearTimeout(copyTimer); copyTimer = setTimeout(() => { copied = false; if (mode === "online") paint(); }, 2000); paint(); };
  const fallback = () => { try { const t = document.createElement("textarea"); t.value = url; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); const r = document.execCommand("copy"); t.remove(); if (r) return ok(); } catch (e) {} linkFallback = true; paint(); const i = $(".linkbox"); if (i) { i.focus(); i.select(); } };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(ok, fallback); else fallback();
}
const drafts = { pseudo: store.get("imp-name", "") };
let myAv = store.get("imp-av", "");
let pid = store.get("imp-pid", "");
if (!/^[a-z0-9]{8,32}$/.test(pid)) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(""); store.set("imp-pid", pid); }
let names = []; try { names = JSON.parse(store.get("imp-names", "[]")); if (!Array.isArray(names)) names = []; } catch (e) { names = []; }
names = names.filter(x => typeof x === "string").slice(0, 10);
let L = null, localWhite = store.get("imp-white", "0") === "1";

// ---------- Connexion au serveur ----------
const socket = typeof io === "function" ? io() : null;
// Musique partagée du salon (en bas à gauche).
const MU = window.MusicUI ? window.MusicUI({ esc: v => esc(v), send: (ev, val, cb) => socket && socket.emit(ev, val, cb || (() => {})) }) : null;
const send = (ev, val) => socket && socket.emit(ev, val, r => { if (r && r.error) { err = esc(r.error); render(); } });
if (socket) {
  socket.on("state", st => {
    S = st;
    if (st.kind === "wk") { WK.onState(st); if (st.game && st.game.left) startTimer(st.game.left, st.game.total); }
    else if (st.kind === "bk") { BK.onState(st); if (st.game && st.game.left_ms) startTimer(st.game.left_ms, st.game.total); }
    else if (st.kind === "uno") { UN.onState(st); if (st.game && st.game.left) startTimer(st.game.left, st.game.total); }
    else if (st.kind === "dr") { DR.onState(st); if (st.game && st.game.left) startTimer(st.game.left, st.game.total); }
    else if (st.kind === "mn") { MN.onState(st); if (st.game && st.game.left) startTimer(st.game.left, st.game.total); }
    else if (st.kind === "mc") { MC.onState(st); if (st.game && st.game.left) startTimer(st.game.left, st.game.total); }
    else if (st.kind === "ta") { TA.onState(st); if (st.game && st.game.left) startTimer(st.game.left, st.game.total); }
    else if (st.game && st.game.phase === "clues") startTimer(st.game.left, st.game.turnMs);
    if (mode === "online") render();
    if (mode === "online" || peek) turnAlert(st);
  });
  socket.on("music", m => MU && MU.set(m));
  socket.on("dr:ops", d => DR.onOps(d));
  socket.on("dr:op", o => DR.onOp(o));
  socket.on("mc:draft", d => MC.onDraft(d));
  window.addEventListener("wg-mute", () => MU && MU.mute(window.WG_MUTED));
  socket.on("disconnect", () => { if (mode === "online") $("#banner").hidden = false; });
  socket.on("connect", () => {
    $("#banner").hidden = true;
    // Après une coupure (téléphone verrouillé, réseau), on rejoint automatiquement la même partie.
    if (inviteCode && mode === "imp" && (drafts.pseudo || "").trim()) { const c = inviteCode; inviteCode = ""; return enter(c); }
    if (mode === "online" && code) socket.emit("join", { code, name: drafts.pseudo, pid, av: myAv }, r => { if (r && r.error) { err = esc(r.error); mode = "imp"; code = ""; setRoomUrl(""); render(); } });
  });
}
function enter(c, kind) {
  const name = (drafts.pseudo || "").trim().slice(0, 16);
  if (!name) { err = "Choisis un pseudo pour jouer."; return render(); }
  if (!socket || !socket.connected) { err = "Pas de connexion au serveur. Réessaie dans quelques secondes."; return render(); }
  store.set("imp-name", name);
  socket.emit(c ? "join" : "create", { code: c, name, pid, av: myAv, kind }, r => {
    if (!r || r.error) { err = esc((r && r.error) || "Erreur inconnue."); if (c && !code) { mode = "imp"; setRoomUrl(""); } return render(); }
    code = r.code; err = ""; mode = "online"; render(); setRoomUrl(code);
  });
}
// peek : on lit les règles depuis un salon, sans le quitter.
let peek = false;
// Pendant une partie, son code reste dans l'adresse : recharger la page (ou revenir sur le lien) remet le joueur à sa place.
function setRoomUrl(c) { try { history.replaceState(history.state, "", c ? location.pathname + "?partie=" + encodeURIComponent(c) : location.pathname); } catch (e) {} }
function leaveOnline() { if (code) setRoomUrl(""); if (socket && (mode === "online" || peek)) socket.emit("leave"); peek = false; if (MU) MU.reset(); S = null; code = ""; pickAv = false; previewAv = null; }

// ---------- Morceaux d'écran ----------
function hubHTML() {
  return `<div class="dotsrow"><i class="on"></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span>01 / 08 · LES JEUX</span></div>
  <h2>TOUS LES JEUX</h2>
  <div class="games">
    <button class="game glass" data-act="imp"><span class="n">01</span><h3>L'IMPOSTEUR</h3><p>3 à 10 joueurs · en ligne ou sur un seul téléphone</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="wk"><span class="n">02</span><h3>WAJIN KING</h3><p>Le jeu de plis des pirates : annonce combien de plis tu vas remporter, puis tiens ton pari. 2 à 8 joueurs.</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="bk"><span class="n">03</span><h3>WAJIN BLOKS</h3><p>Place tes pièces coin contre coin et bloque les autres. 2 ou 4 joueurs.</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="uno"><span class="n">04</span><h3>WAJIN UNO</h3><p>Même couleur ou même symbole, et le premier à vider sa main gagne la manche. 2 à 10 joueurs, 7 manches.</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="dr"><span class="n">05</span><h3>WAJIN CROQUIS</h3><p>Un joueur dessine un mot secret, les autres devinent le plus vite possible dans le chat. 2 à 12 joueurs.</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="mn"><span class="n">06</span><h3>WAJIN MÉNINGES</h3><p>Masculin ou féminin, vraie ou fausse expression, titres détournés, mot mystère… des mini-jeux de mots et de culture. 1 à 12 joueurs.</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="mc"><span class="n">07</span><h3>WAJIN MOT CACHÉ</h3><p>Trouve le mot lettre par lettre, chacun pour soi ou en teams de 2. À la moindre faute, la main passe. 1 à 12 joueurs.</p><span class="go">Jouer</span></button>
    <button class="game glass" data-act="ta"><span class="n">08</span><h3>WAJIN TAROT</h3><p>Le vrai Tarot français : enchères, chien, atouts et bouts. À 5, le partenaire du preneur reste secret. 3 à 5 joueurs.</p><span class="go">Jouer</span></button>
  </div>`;
}
function wkHTML() {
  return `<div class="ghead"><h2>Wajin King</h2>${rulesBtn("wk")}</div><p class="mut">Le jeu de plis des pirates, de 2 à 8 joueurs, en ligne. À chaque manche, annonce combien de plis tu vas remporter, puis tiens ton pari : 10 manches, une carte de plus à chaque fois.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="wkcreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
let rulesGame = "imp";
function bkHTML() {
  return `<div class="ghead"><h2>Wajin Bloks</h2>${rulesBtn("bk")}</div><p class="mut">Pose tes pièces sur le plateau : chacune doit toucher ta couleur par un coin, jamais par un côté. Celui à qui il reste le moins de carrés gagne. 2 ou 4 joueurs, en ligne.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="bkcreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function unoHTML() {
  return `<div class="ghead"><h2>Wajin Uno</h2>${rulesBtn("uno")}</div><p class="mut">Pose une carte de la même couleur ou du même symbole que celle du dessus. Le premier qui vide sa main gagne la manche et marque les cartes des autres. 2 à 10 joueurs, en ligne, 7 manches.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="unocreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function drHTML() {
  return `<div class="ghead"><h2>Wajin Croquis</h2>${rulesBtn("dr")}</div><p class="mut">Chacun son tour, un joueur dessine un mot secret pendant que les autres tapent leurs réponses. Plus tu trouves vite, plus tu marques de points, et le dessinateur gagne aussi quand on trouve. 2 à 12 joueurs, en ligne.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="drcreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function mnHTML() {
  return `<div class="ghead"><h2>Wajin Méninges</h2>${rulesBtn("mn")}</div><p class="mut">Des mini-jeux de mots et de culture générale, pour les grands : masculin ou féminin, vraie ou fausse expression, dico ou pas dico, orthographe, titres détournés, expressions à compléter, mot mystère, mot commun, alphabet à thème… et une finale de A à Z. Tout le monde joue la même série en même temps, chacun à son rythme sur son écran. 1 à 12 joueurs, en ligne.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="mncreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function mcHTML() {
  return `<div class="ghead"><h2>Wajin Mot Caché</h2>${rulesBtn("mc")}</div><p class="mut">Un mot de 6, 7 ou 8 lettres à trouver, dont on connaît la première. À chaque essai, les lettres bien placées et mal placées s'allument. Chacun pour soi ou en teams de 2 : tant que tu ne fais pas de faute, tu gardes la main. 1 à 12 joueurs, en ligne.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="mccreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
function taHTML() {
  return `<div class="ghead"><h2>Wajin Tarot</h2>${rulesBtn("ta")}</div><p class="mut">Le vrai Tarot français à 78 cartes, en ligne. Annonce petite ou garde, prends le chien, puis marque assez de points avec tes bouts. Le site bloque les coups interdits et compte les points. À 5, le preneur appelle un roi et son partenaire reste secret. 3 à 5 joueurs.</p>
  <div class="modes">
    <div class="mode"><h3>Créer une partie</h3><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn" data-act="tacreate">Créer une partie</button></div>
    <div class="mode"><h3>Rejoindre</h3><p class="mut small" style="margin:0">Tape le code donné par l'hôte, ou ouvre directement son lien d'invitation.</p><form data-form="join" class="row"><input type="text" id="joincode" class="grow" maxlength="8" placeholder="Code" autocomplete="off" aria-label="Code de la partie" style="text-transform:uppercase"><button class="btn ghost">Rejoindre</button></form></div>
  </div>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
}
// Règles de chaque jeu : elles s'ouvrent dans un panneau latéral, depuis la page du jeu ou le salon.
function rulesOf(k) {
  const imp = `<h2>RÈGLES DE L'IMPOSTEUR</h2>
  <p>De 3 à 10 joueurs, en ligne (chacun sur son appareil) ou sur un seul téléphone qu'on se passe.</p>
  <h3>Le principe</h3><p>Tout le monde reçoit le même mot secret, sauf l'imposteur, qui reçoit un mot proche (par exemple « pizza » et « burger »). L'imposteur ne sait pas qu'il est l'imposteur.</p>
  <h3>Mr White</h3><p>À partir de 4 joueurs, l'hôte peut ajouter un Mr White : il n'a pas de mot, seulement le thème (par exemple « Nourriture »). Il ne commence jamais.</p>
  <h3>Les indices</h3><p>Chacun son tour, chaque joueur écrit un indice d'un seul mot, deux tours de suite. Il a 40 secondes, sinon il passe son tour. Interdit de donner son propre mot.</p>
  <h3>Le vote</h3><p>Chacun désigne l'imposteur, et s'il y a un Mr White, un autre joueur comme Mr White. Chaque joueur choisit puis valide son vote ; un contour vert montre qui a déjà voté. Mr White doit toujours proposer le mot des innocents (pendant la manche ou juste après le vote), une seule fois.</p>
  <h3>Les points</h3><ul><li>Innocents : +1 chacun si l'imposteur est démasqué, et +1 si Mr White est démasqué sans deviner le mot.</li><li>Imposteur : +2 s'il s'en sort.</li><li>Mr White : +3 seulement s'il trouve le mot des innocents, démasqué ou non. Sans le bon mot : 0 point.</li></ul>`;
  const wk = `  <h2>RÈGLES DE WAJIN KING</h2>
  <p>De 2 à 8 joueurs, en ligne. 10 manches : 1 carte chacun à la première, 2 à la deuxième, et ainsi de suite.</p>
  <h3>Les paris</h3><p>Au début de chaque manche, chacun annonce en secret combien de plis il pense remporter. Les paris sont révélés en même temps.</p>
  <h3>Les plis</h3><p>Il faut suivre la couleur demandée si on peut ; une carte spéciale peut toujours être jouée. Le Cola est l'atout : il bat toutes les cartes Mojito, Bière et Vin. Les Pirates battent les chiffres, le Wajin King bat les Pirates, les Sirènes battent le Wajin King mais perdent contre les Pirates. La Fuite perd toujours. La Tigresse se joue au choix en Pirate ou en Fuite.</p>
  <h3>Les pouvoirs des pirates</h3><ul><li>La Navigatrice : choisit qui commence le pli suivant.</li><li>Le Bandit : pioche 2 cartes puis en défausse 2.</li><li>Le Parieur : mise 0, 10 ou 20 points sur son pari.</li><li>La Voyante : regarde les cartes non distribuées.</li><li>Le Géant : en fin de manche, peut changer son pari de 1.</li></ul>
  <h3>Les extensions (au choix de l'hôte)</h3><ul><li>Kraken : le pli est détruit.</li><li>Baleine blanche : le plus gros chiffre gagne.</li><li>Raie : le plus petit chiffre gagne.</li><li>Butin : alliance avec le gagnant du pli, +20 chacun si vos deux paris sont réussis.</li></ul>
  <h3>Variante As (au choix de l'hôte)</h3><p>Le 1 de chaque couleur devient un As : au moment de le jouer, tu choisis s'il vaut 1 ou 15.</p>
  <h3>Les points</h3><ul><li>Pari réussi : +20 par pli, plus les bonus (14 capturé +10, 14 noir +20, Pirate capturé par le Wajin King +30, Sirène capturée par un Pirate +20, Wajin King capturé par une Sirène +40).</li><li>Pari raté : −10 par pli d'écart, sans bonus.</li><li>Pari de 0 : +10 × le numéro de la manche s'il est réussi, −10 × le numéro de la manche sinon.</li></ul>`;
  const bk = `<h2>RÈGLES DE WAJIN BLOKS</h2>
  <p>2 ou 4 joueurs, en ligne, sur un plateau de 20 × 20 cases. 4 couleurs (orange, bleu, violet, vert-bleu), 21 pièces par couleur. À 4, chacun a une couleur ; à 2, chacun en joue deux en alternant.</p>
  <h3>Poser une pièce</h3><p>La première pièce de chaque couleur doit couvrir son coin de départ. Ensuite, chaque pièce doit toucher au moins une pièce de la même couleur <b>par un coin</b>, et jamais par un côté. Contre les autres couleurs, on peut se coller comme on veut.</p>
  <h3>Tourner et retourner</h3><p>Sur ordinateur : molette ou R pour tourner, clic droit ou F pour le miroir, clic pour poser. Sur téléphone : boutons Tourner et Miroir, puis « Poser la pièce ».</p>
  <h3>Qui commence</h3><p>La couleur qui joue en premier est tirée au hasard, puis on tourne dans l'ordre des couleurs.</p>
  <h3>Chrono et fin de partie</h3><p>40 secondes par tour, sinon on passe son tour. Une couleur qui ne peut plus rien poser est bloquée jusqu'à la fin. Avec la règle maison « Roue d'échange » (au choix de l'hôte), elle a droit une seule fois dans la partie à la roue : tu donnes une de tes pièces et la roue t'en rend une au hasard parmi les 21 du jeu. Si elle se pose, tu continues ; sinon (ou si tu refuses), ta couleur est bloquée jusqu'à la fin. La partie s'arrête quand plus personne ne peut jouer.</p>
  <h3>Les points</h3><ul><li>−1 par carré qui reste dans ta réserve.</li><li>+15 si tu as posé toutes tes pièces.</li><li>+5 de plus si ta dernière pièce était le carré seul.</li></ul>`;
  const un = `<h2>RÈGLES DE WAJIN UNO</h2>
  <p>De 2 à 10 joueurs, en ligne. 110 cartes : 4 couleurs (rouge, jaune, vert, bleu) avec des chiffres de 0 à 9 et des cartes action, plus les Jokers. Chacun reçoit 7 cartes.</p>
  <h3>Jouer une carte</h3><p>À ton tour, pose une carte de la <b>même couleur</b> ou du <b>même chiffre ou symbole</b> que la carte du dessus. Un Joker se pose sur tout, et tu choisis la nouvelle couleur. Si tu ne peux pas (ou ne veux pas) jouer, tu pioches une carte : si elle se pose, tu peux la jouer tout de suite, sinon tu passes.</p>
  <h3>Les cartes action</h3><ul><li>Passe : le joueur suivant passe son tour.</li><li>Inversion : le sens du jeu change (à 2 joueurs, tu rejoues).</li><li>+2 : le suivant pioche 2 cartes et passe son tour.</li><li>Joker : tu choisis la couleur.</li><li>7 échange (un 7 sur deux, avec deux flèches en haut à droite) : tu échanges ta main avec le joueur de ton choix, ou tu gardes ton jeu.</li><li>Joker Shield (2 dans le paquet, avec un bouclier) : posé quand des + s'accumulent sur toi, il bloque le cumul et renvoie toutes les cartes à piocher au dernier joueur qui a posé un +. Sinon, il sert de Joker normal. Tu choisis la couleur.</li><li>+4 : tu choisis la couleur, et le suivant pioche 4 cartes et passe son tour.</li></ul>
  <h3>Uno !</h3><p>Une fois ta carte posée, s'il ne t'en reste plus qu'une, appuie vite sur <b>UNO !</b> (pas avant d'avoir joué). Si tu oublies, un autre joueur peut appuyer sur <b>Contre-Uno !</b> avant que le jeu continue : tu pioches 2 cartes.</p>
  <h3>Les règles maison (au choix de l'hôte)</h3><ul><li>Cumul des +2 et +4 : on peut renvoyer un +2 sur un +2, et un +4 sur un +2 ou un +4. Le premier qui ne peut pas renvoyer pioche le total.</li><li>Contester un +4 : celui qui reçoit un +4 peut contester. Si le poseur avait une carte de la couleur demandée (bluff), c'est lui qui pioche 4 et tu joues normalement. Sinon, tu pioches 6.</li><li>Règle du 0 : un 0 fait passer toutes les mains au joueur suivant.</li><li>Pioche jusqu'à jouer : quand tu pioches, tu continues jusqu'à tomber sur une carte jouable.</li></ul>
  <h3>Version Show (au choix de l'hôte)</h3><p>Le paquet reçoit 4 jokers <b>+6</b>, 2 jokers <b>+10</b> et un +2 de plus par couleur. Avec le cumul, on peut renvoyer une carte « + » de valeur égale ou supérieure : +2 sur +2, +4 sur +2 ou +4, +6 sur +6 ou moins, +10 sur tout. <b>Règle de pitié</b> : un joueur qui atteint 25 cartes est éliminé de la manche, et ses cartes comptent pour le gagnant.</p>
  <h3>Version Wizz (au choix de l'hôte)</h3><p>À chaque partie, 12 cartes numérotées tirées au hasard portent un <b>tourbillon</b> (petite spirale en haut à droite). Quand une de ces cartes est posée, le joueur suivant doit d'abord tourner la roue : la flèche du centre fait plusieurs tours et s'arrête sur une des cases de la roue. Malus : +2, +4, passe ton tour. Bonus : choisis la couleur, inversion, étoile (rien du tout). Il joue ensuite normalement, sauf s'il doit passer son tour.</p>
  <h3>Chrono</h3><p>25 secondes par tour. Sans action, tu pioches automatiquement et tu passes.</p>
  <h3>Les points</h3><p>La partie dure 7 manches. Le gagnant d'une manche marque les cartes restées dans les mains des autres : un chiffre vaut sa valeur, Passe, Inversion et +2 valent 20, les Jokers (+4, +6, +10 compris) valent 50. Après la 7ᵉ manche, le total le plus haut gagne.</p>`;
  const dr = `<h2>RÈGLES DE WAJIN CROQUIS</h2>
  <p>De 2 à 12 joueurs, en ligne. L'hôte choisit le nombre de manches (1 à 10), le temps pour dessiner et les thèmes des mots.</p>
  <h3>Le principe</h3><p>À chaque manche, chaque joueur dessine une fois. Le dessinateur choisit un mot parmi 3, puis le dessine sur la toile. Les autres voient le dessin se faire en direct et tapent leurs réponses dans le chat.</p>
  <h3>Dessiner</h3><p>Crayon, gomme et pot de peinture, 12 couleurs et 4 épaisseurs. Ctrl+Z annule le dernier trait. Interdit d'écrire le mot ou des lettres sur le dessin !</p>
  <h3>Deviner</h3><p>Tape ta réponse dans le chat (les accents et majuscules ne comptent pas). Si tu es tout près, le jeu te le dit, à toi seul. Au fil du chrono, des lettres du mot se dévoilent pour aider. Une fois le mot trouvé, tu ne discutes plus qu'avec le dessinateur et ceux qui ont trouvé, pour ne rien dévoiler.</p>
  <h3>Les points</h3><ul><li>Trouver le mot : plus tu trouves vite, plus tu marques. 500 points si tu trouves tout de suite, puis ça baisse avec le chrono jusqu'à 50 points à la dernière seconde. +50 pour le premier qui trouve.</li><li>Dessinateur : plus les joueurs trouvent vite, plus il gagne. Pour chaque joueur qui trouve, 50 points + jusqu'à 100 selon sa vitesse. Si tout le monde trouve, un bonus de 50 + jusqu'à 150 selon la vitesse moyenne (jusqu'à 200).</li><li>Le tour s'arrête quand tout le monde a trouvé ou à la fin du chrono. Après la dernière manche, le plus gros total gagne.</li></ul>
  <h3>Mode duel (au choix de l'hôte)</h3><p>Avec un nombre pair de joueurs, 4 au moins. À chaque tour, deux joueurs dessinent <b>le même mot</b> en même temps, chacun sur sa toile, sans voir le dessin de l'autre. Les autres regardent les deux dessins et devinent dans le chat. Dès que tu trouves, tu votes deux fois : pour <b>le dessin qui t'a fait deviner</b> et pour <b>le plus beau dessin</b> (ça peut être le même ou pas). Chaque vote vaut 100 points. Dans chacun des deux votes, le dessin qui a le plus de voix remporte tous les points de ce vote (en cas d'égalité, les deux se les partagent). Ceux qui trouvent marquent leurs points comme d'habitude. Pendant le duel, personne ne sait qui dessine : les dessins s'appellent « Dessin A » et « Dessin B », et les noms sont dévoilés à la fin. Les duos ne se répètent jamais : tout le monde affronte tout le monde une fois.</p>`;
  const mn = `<h2>RÈGLES DE WAJIN MÉNINGES</h2>
  <p>De 1 à 12 joueurs, en ligne. L'hôte choisit le nombre de manches (de 3 à 15), la difficulté (de facile à extrême) et les mini-jeux. À chaque manche, tout le monde reçoit la même série de questions et l'enchaîne à son rythme avant la fin du chrono. Personne ne voit les réponses des autres. La dernière manche est toujours la finale de A à Z.</p>
  <h3>Les mini-jeux à deux choix</h3><ul><li><b>Masculin ou féminin ?</b> : un obélisque ou une obélisque ?</li><li><b>Vraie ou fausse expression</b> : l'expression existe-t-elle, ou est-elle inventée ?</li><li><b>Dico ou pas dico ?</b> : le mot est-il dans le dictionnaire ?</li><li><b>Orthographe</b> : deux écritures, une seule est juste.</li><li><b>Le duo</b> : une question de culture, deux réponses.</li></ul>
  <h3>Les mini-jeux à taper</h3><ul><li><b>Titres détournés</b> : retrouve le vrai titre d'un film, d'un livre ou d'une chanson.</li><li><b>Expressions à compléter</b> : le mot qui manque.</li><li><b>Mots à démêler</b> : remets les syllabes dans l'ordre.</li><li><b>Mot mystère</b> : un indice toutes les 5 s.</li><li><b>Le mot commun</b> : le mot qui manque dans plusieurs expressions, qui apparaissent une à une (plus tu trouves tôt, plus tu marques).</li><li><b>Alphabet à thème</b> : une lettre et une définition sur un thème.</li><li><b>Petit bac</b> : une lettre et une catégorie (pays, animal, métier…), trouve un mot qui commence par cette lettre.</li><li><b>Finale de A à Z</b> : une lettre, une définition, le plus de mots possible.</li></ul>
  <h3>Les points</h3><ul><li>Deux choix : 25 points par bonne réponse, 50 de bonus pour un sans-faute. Une erreur bloque les boutons un court instant.</li><li>À taper : 50 points par mot trouvé. Mot mystère : de 80 points (1 indice) à 30 points (6 indices). « Passer » envoie la question suivante.</li><li>La finale compte double.</li></ul>`;
  const mc = `<h2>RÈGLES DE WAJIN MOT CACHÉ</h2>
  <p>De 1 à 12 joueurs, en ligne. L'hôte choisit le mode (chacun pour soi ou teams de 2), le nombre de mots (5, 10 ou 15) et le temps pour jouer chaque ligne (de 10 à 60 secondes).</p>
  <h3>Le principe</h3><p>Un mot de 6, 7 ou 8 lettres est caché, et sa première lettre est donnée. On a 6 lignes pour le trouver. On tape un mot de la bonne longueur qui commence par la bonne lettre, puis on valide avec Entrée. Les lettres se dévoilent une à une : <b>case pleine</b> = lettre bien placée, <b>rond</b> = lettre présente dans le mot mais ailleurs, rien = lettre absente.</p>
  <h3>Garder la main</h3><p>Un mot qui existe mais qui n'est pas le bon n'est pas une faute : on continue sur la ligne suivante. En teams, les deux coéquipiers proposent chacun leur tour.</p>
  <h3>Les fautes</h3><p>Mot inconnu du dictionnaire, mauvaise longueur, mauvaise première lettre ou temps écoulé : la ligne est perdue et la main passe à la team suivante, qui reçoit une lettre bonus. Après 6 lignes sans trouver, le mot est révélé et personne ne marque.</p>
  <h3>Chacun pour soi</h3><p>Tout le monde joue en même temps sur le même mot, chacun sur sa grille. On voit seulement les couleurs des lignes des autres, pas leurs lettres. Une faute fait juste perdre la ligne. Le premier qui trouve le mot gagne les points ; si personne ne trouve en 6 lignes, le mot est révélé.</p>
  <h3>Les teams</h3><p>Des teams de 2 : 4 joueurs = 2 teams, 6 joueurs = 3 teams, et ainsi de suite. Chacun clique sur sa team dans le salon. Il faut un nombre pair de joueurs.</p>
  <h3>Les points</h3><ul><li>Mot trouvé à la 1re ligne : 60 points, puis 10 de moins par ligne (10 points à la 6e).</li><li>À chaque mot, ce n'est pas la même team qui commence.</li><li>Après le dernier mot, le plus gros total gagne.</li></ul>`;
  const ta = `<h2>RÈGLES DE WAJIN TAROT</h2>
  <p>De 3 à 5 joueurs, en ligne, avec les règles officielles du Tarot français. 78 cartes : 4 couleurs de 14 cartes (du 1 au 10, Valet, Cavalier, Dame, Roi), 21 atouts et l'Excuse. L'hôte choisit 3, 5 ou 10 donnes, ou sans limite.</p>
  <h3>Le but</h3><p>Un joueur, le preneur, joue contre les autres. Il doit faire assez de points dans ses plis, et il lui en faut moins s'il a des <b>bouts</b> (le 1 d'atout, appelé le Petit, le 21 d'atout et l'Excuse) :</p><ul><li>Sans bout : 56 points</li><li>1 bout : 51 points</li><li>2 bouts : 41 points</li><li>3 bouts : 36 points</li></ul>
  <h3>La valeur des cartes</h3><ul><li>Bout ou Roi : 4,5 points</li><li>Dame : 3,5 points</li><li>Cavalier : 2,5 points</li><li>Valet : 1,5 point</li><li>Toutes les autres, atouts compris : 0,5 point</li></ul><p>Il y a 91 points en tout.</p>
  <h3>Les enchères</h3><p>Chacun parle une fois : passer, ou annoncer plus haut que le précédent. Si tout le monde passe, on redistribue.</p><ul><li><b>Petite</b> : tu prends le chien. Points × 1.</li><li><b>Garde</b> : tu prends le chien. Points × 2.</li><li><b>Garde sans</b> : le chien reste caché, mais compte pour toi. Points × 4.</li><li><b>Garde contre</b> : le chien reste caché et compte pour la défense. Points × 6.</li></ul>
  <h3>Le chien et l'écart</h3><p>En petite et en garde, tout le monde voit le chien (6 cartes, ou 3 à 5 joueurs). Le preneur le prend, puis met autant de cartes à l'écart : elles comptent pour lui. Les rois et les bouts ne vont jamais à l'écart, et les atouts seulement s'il n'a pas le choix.</p>
  <h3>À 5 joueurs</h3><p>Avant de voir le chien, le preneur appelle un roi (ou une dame s'il a les 4 rois). Celui qui l'a devient son partenaire, sans le dire. Il est dévoilé quand la carte appelée est jouée. Si le preneur a lui-même cette carte, ou si elle est dans le chien, il joue seul contre quatre. À la première carte de la donne, on ne peut pas jouer la couleur appelée, sauf la carte appelée elle-même.</p>
  <h3>Jouer une carte</h3><ul><li>Il faut jouer la couleur demandée.</li><li>Si tu n'en as pas, tu dois couper à l'atout.</li><li>À l'atout, tu dois monter au-dessus du plus gros atout déjà posé si tu peux.</li><li>Sans couleur ni atout, tu joues ce que tu veux.</li><li>L'Excuse se joue quand tu veux. Elle ne gagne pas le pli, mais ton camp la garde. Jouée au dernier pli, elle passe à l'autre camp.</li></ul><p>Les cartes interdites sont grisées : passe la souris dessus pour savoir pourquoi.</p>
  <h3>Les bonus</h3><ul><li><b>Petit au bout</b> : le Petit joué au dernier pli donne 10 points (multipliés par le contrat) au camp qui gagne ce pli.</li><li><b>Poignée</b> : avec beaucoup d'atouts, tu peux les montrer avant de jouer ta première carte. Simple +20, double +30, triple +40, pour le camp qui gagne la donne. Il en faut 10, 13 ou 15 à 4 joueurs, 13, 15 ou 18 à 3 joueurs, et 8, 10 ou 13 à 5 joueurs.</li><li><b>Chelem</b> : tous les plis pour le même camp. +400 si le preneur l'a annoncé, +200 sinon, et −200 s'il est annoncé mais raté.</li></ul>
  <h3>Le score</h3><p>(25 + l'écart avec les points à faire) × le contrat, plus les bonus. Chaque défenseur perd ou gagne ce total, et le preneur reçoit ou paie pour tous. À 5, il en laisse un tiers à son partenaire.</p>
  <h3>Cas particuliers</h3><p>Petit sec (le Petit comme seul atout, sans l'Excuse) : la donne est annulée et on redistribue. Chrono : 30 secondes par carte, 60 pour l'écart. Ensuite, le site passe l'enchère ou joue une petite carte autorisée à ta place.</p>`;
  return k === "ta" ? ta : k === "wk" ? wk : k === "bk" ? bk : k === "uno" ? un : k === "dr" ? dr : k === "mn" ? mn : k === "mc" ? mc : imp;
}
let rulesOpen = null;
function rulesBtn(k) { return `<button class="btn ghost rulesbtn" data-act="rulesopen" data-g="${k}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z M5 16a4 4 0 0 1 4-4h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>Règles du jeu</button>`; }
function openRules(k) {
  rulesOpen = k;
  let d = document.getElementById("rulesdrawer");
  if (!d) {
    d = document.createElement("div"); d.id = "rulesdrawer"; d.className = "rdrawer";
    d.innerHTML = `<div class="rdback" data-act="rulesclose"></div><aside class="rdpanel" role="dialog" aria-modal="true" aria-label="Règles du jeu"><button class="rdclose" data-act="rulesclose" aria-label="Fermer les règles">✕</button><div class="rdbody rules"></div></aside>`;
    document.body.appendChild(d);
  }
  d.querySelector(".rdbody").innerHTML = `<div class="rulesbody">${rulesOf(k)}</div>`;
  d.querySelector(".rdpanel").scrollTop = 0;
  requestAnimationFrame(() => d.classList.add("open"));
  setTimeout(() => { const c = d.querySelector(".rdclose"); if (c) c.focus(); }, 50);
}
function closeRules() { rulesOpen = null; const d = document.getElementById("rulesdrawer"); if (d) d.classList.remove("open"); }
document.addEventListener("keydown", e => { if (e.key === "Escape" && rulesOpen) closeRules(); });
function impHTML() {
  if (inviteCode) return `<h2>Tu es invité&nbsp;!</h2><p class="mut">Une partie t'attend (code <b>${esc(inviteCode)}</b>). Choisis ton pseudo pour la rejoindre.</p>
    <form data-form="invitejoin" class="stackc" style="margin-top:14px"><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="16" autocomplete="off"><button class="btn">Rejoindre la partie</button>
    <button type="button" class="linkbtn" data-act="noinvite" style="justify-self:start">Non merci, voir les autres options</button></form>${err ? `<div class="err" style="margin-top:14px">${err}</div>` : ""}`;
  return `<div class="ghead"><h2>L'Imposteur</h2>${rulesBtn("imp")}</div><p class="mut">Chacun reçoit un mot. Un joueur a un mot proche mais différent, et à partir de 4 joueurs un Mr White peut n'avoir que le thème. Chacun donne un indice, deux tours de suite, puis on vote.</p>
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
const RULES = "Innocents : +1 chacun si l'imposteur est démasqué, +1 si Mr White est démasqué sans deviner · Imposteur : +2 s'il s'en sort · Mr White : +3 seulement s'il trouve le mot, sinon 0";

// ---------- Écran de jeu (disposition du schéma) ----------
// En haut : le mot (ou Mr White + thème). Au milieu : une colonne par joueur (avatar + pseudo, indice 1, indice 2).
// En bas : la zone d'action (saisie + chrono, ou vote) et, à droite, le retour au menu.
let deadline = 0, turnMs = 40000;
function roleBox(o) {
  if (o.spectator) return `<div class="role"><p class="mut" style="margin:0">Une manche est en cours. Tu joueras à la prochaine.</p></div>`;
  if (o.white) return `<div class="role white"><div class="small mut">Tu es</div><div class="w">Mr White</div><div>Pas de mot. Thème : <b>${esc(o.theme)}</b></div></div>`;
  return `<div class="role"><div class="small mut">${o.label || "Ton mot"}</div><div class="w">${esc(o.word)}</div></div>`;
}
// cols : [{id, name, av, c:[i1,i2], cur, tag, voteBtns}]
function board(cols) {
  return `<div class="board">${cols.map(p => `<div class="col ${p.cur ? "cur" : ""} ${p.cls || ""}">
    <div class="who">${av(p.av, 54)}<span class="nm">${esc(p.name)}</span>${p.tag ? `<small>${p.tag}</small>` : ""}</div>
    <div class="chip r1 ${p.c[0] === "—" ? "skip" : ""}">${p.c[0] ? esc(p.c[0]) : p.cur && !p.c[0] ? '<span class="dots">…</span>' : ""}</div>
    <div class="chip r2 ${p.c[1] === "—" ? "skip" : ""}">${p.c[1] ? esc(p.c[1]) : p.cur && p.c[0] ? '<span class="dots">…</span>' : ""}</div>
    ${p.btns || ""}</div>`).join("")}</div>`;
}
const timerHTML = () => `<div class="timer" data-timer><span class="ring"></span><b>40</b></div>`;
function foot(center) { return `<div class="foot"><div class="act">${center}</div></div>`; }
function clueZone(mine, who, id, round, white) {
  return mine
    ? `<form data-form="${id === "clue" ? "oclue" : "lclue"}" class="stackc"><label for="${id}">${who ? esc(who) + ", à" : "À"} toi ! Ton indice (un seul mot) · tour ${round} sur 2</label><div class="row">${timerHTML()}<input type="text" id="${id}" class="grow" maxlength="24" autocomplete="off"><button class="btn">Valider</button></div>${err ? `<div class="err">${err}</div>` : ""}</form>`
    : `<div class="row" style="justify-content:center">${timerHTML()}<p class="big" style="margin:0">C'est au tour de ${esc(who)}…</p></div>`;
}
function startTimer(leftMs, total) { deadline = Date.now() + leftMs; turnMs = total || 40000; }
function tick() {
  const els = document.querySelectorAll("[data-timer]");
  if (!els.length || !deadline) return;
  const left = Math.max(0, deadline - Date.now()), s = Math.ceil(left / 1000);
  els.forEach(el => { el.querySelector("b").textContent = s; el.style.setProperty("--p", (left / turnMs * 100).toFixed(1)); el.classList.toggle("low", s <= 10); });
  // Plus que 5 secondes et c'est à moi : petit tremblement pour presser le joueur.
  if (left > 0 && s <= 5 && (mode === "online" || peek)) { const k = turnKey(S); if (k && k !== lowShakeKey) { lowShakeKey = k; shake(); } }
  // Mode un seul téléphone : temps écoulé, le joueur passe son tour.
  if (mode === "local" && L && L.step === "clues" && left === 0) { const n = names.length, i = (L.first + L.t) % n; L.cl[i].push("—"); nextLocalTurn(); render(); }
}
setInterval(tick, 250);
// Vote en ligne : on choisit (imposteur, et Mr White s'il y en a un), puis on valide une fois.
let vsel = { imp: null, white: null, key: "" };
function voteBtns(id, myI, myW, needW, locked) {
  const dis = locked ? "disabled" : "";
  return `<div class="vbtns"><button class="vb ${myI === id ? "on" : ""}" data-act="ovote" data-id="${esc(id)}" ${dis}>Imposteur</button>${needW ? `<button class="vb w ${myW === id ? "on" : ""}" data-act="ovotew" data-id="${esc(id)}" ${dis}>Mr White</button>` : ""}</div>`;
}
// Mr White : une case pour proposer le mot des innocents à tout moment de la manche.
function whiteGuessBox(g) {
  if (!g.isWhite) return "";
  if (g.myGuess != null) return `<p class="note wguess">Ton mot proposé : <b>${esc(g.myGuess)}</b>. Réponse à la fin de la manche.</p>`;
  return `<form data-form="guess" class="wguess stackc"><label for="gw"><b>Mr White</b> : propose le mot des innocents dès que tu penses l'avoir. Sans le bon mot, tu fais 0 point.</label><div class="row"><input type="text" id="gw" class="grow" maxlength="24" autocomplete="off" placeholder="Le mot des innocents"><button class="btn">Proposer</button></div></form>`;
}
function resultLines(R) {
  const l = [];
  l.push(R.found ? ["var(--ok)", `Imposteur démasqué : c'était ${esc(R.impName)} !`] : ["var(--bad)", `L'imposteur s'en sort : c'était ${esc(R.impName)}.`]);
  if (R.white) l.push(R.guessOk ? ["var(--bad)", `Mr White (${esc(R.whiteName)}) a trouvé le mot : +3 pour lui !`] : ["var(--ok)", `Mr White (${esc(R.whiteName)}) n'a pas trouvé le mot : 0 point${R.whiteFound ? ", et il a été démasqué" : ""}.`]);
  return l.map(([c, t], i) => i ? `<p class="big" style="color:${c};margin:8px 0 0">${t}</p>` : `<h2 style="margin-top:6px;color:${c}">${t}</h2>`).join("");
}

// Haut du salon commun aux jeux : retour, code, lien d'invitation, joueurs et avatar.
function lobbyTop(s, gameName) {
  // Salon en panneau vertical : en-tête (Quitter, titre, ligne du jeu) fixe, le reste défile, « Lancer » reste collé en bas (.lobgo).
  return `<div class="lobv"><div class="lobhead"><div class="row" style="justify-content:space-between"><button class="back" data-act="leave"><span aria-hidden="true">←</span> Quitter la partie</button><span class="row" style="gap:10px">${rulesBtn(LOBBY_KINDS.includes(s.kind) ? s.kind : "imp")}<span class="badge">${esc(gameName)} · partie ${esc(s.code)}</span></span></div><h2 style="margin-top:14px">Salon d'attente</h2></div><div class="lobmid">${gamePicker(s)}<div class="lobl"><p class="mut">Envoie le lien d'invitation à tes amis, ou donne-leur le code à taper sur la page du jeu.</p><div class="coderow"><div class="code">${esc(s.code)}</div><button class="invite ${copied ? "done" : ""}" data-act="invite"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>${copied ? "Lien copié ✓" : "Copier le lien d'invitation"}</span></button></div>${linkFallback ? `<input type="text" class="linkbox" readonly value="${esc(inviteUrl())}" aria-label="Lien d'invitation">` : ""}
    <div class="lobplh"><b>Joueurs</b><span class="small mut">${s.players.filter(p => p.on).length} dans le salon</span></div><div class="pls">${s.players.filter(p => p.on).map(p => `<div class="pl">${av(p.av, 48)}<span class="nm">${esc(p.name)}</span><small>${[p.pid === s.me ? "toi" : "", p.host ? "hôte" : ""].filter(Boolean).join(" · ")}</small></div>`).join("")}</div>
    ` + avatarSection() + `</div><div class="lobr">`;
  // .lobr reste ouverte : les options du jeu puis « Lancer la partie » (dans .lobgo, via lobbyGo) ajoutés après lobbyTop s'y rangent.
}
// Bas du salon : bouton « Lancer » (ou l'attente des invités), collé en bas du panneau sur PC.
// Ferme .lobr et .lobmid (ouvertes par lobbyTop) : « Lancer » sort de la zone qui défile et ne recouvre plus rien.
function lobbyGo(html) { return `</div></div><div class="lobgo">${html}</div>`; }
// Pendant le défilement du salon, la barre du bas devient plus transparente.
let lobScrollT = 0;
document.addEventListener("scroll", e => {
  if (!e.target.classList || !e.target.classList.contains("lobmid")) return;
  const bar = e.target.parentElement && e.target.parentElement.querySelector(":scope > .lobgo");
  if (!bar) return;
  bar.classList.add("scrolling"); clearTimeout(lobScrollT);
  lobScrollT = setTimeout(() => bar.classList.remove("scrolling"), 700);
}, true);
// Le salon garde ses joueurs et son code : l'hôte choisit ici le jeu, puis un autre après la partie.
const LOBBY_GAMES = [["imp", "Imposteur", "3 à 10", 10], ["wk", "King", "2 à 8", 8], ["bk", "Bloks", "2 ou 4", 4], ["uno", "Uno", "2 à 10", 10], ["dr", "Croquis", "2 à 12", 12], ["mn", "Méninges", "1 à 12", 12], ["mc", "Mot Caché", "1 à 12", 12], ["ta", "Tarot", "3 à 5", 5]];
const LOBBY_KINDS = ["wk", "bk", "uno", "dr", "mn", "mc", "ta"];
let gpOpen = false; // tuiles des jeux dépliées (hôte, après « Changer »)
function gamePicker(s) {
  const n = s.players.filter(p => p.on).length, cur = LOBBY_KINDS.includes(s.kind) ? s.kind : "imp";
  const g = LOBBY_GAMES.find(x => x[0] === cur);
  const open = s.isHost && gpOpen;
  const line = `<div class="gline"><span class="glbl">Jeu</span><b>${esc(g[1])}</b><span class="small mut">${g[2]} joueurs</span>${s.isHost ? `<button class="linkbtn gchg" data-act="gpopen" aria-expanded="${open}">${open ? "Fermer" : "Changer"}</button>` : ""}</div>`;
  if (!open) return `<div class="gpickwrap small1">${line}</div>`;
  const tiles = LOBBY_GAMES.map(([k, name, cnt, max], i) => {
    const on = k === cur, full = n > max, dis = on || full;
    return `<button class="gpick ${on ? "on" : ""}" data-act="okind" data-k="${k}" ${dis ? "disabled" : ""} aria-pressed="${on}"><span class="n">0${i + 1}</span><b>${esc(name)}</b><small>${full && !on ? `${max} joueurs max` : cnt + " joueurs"}</small></button>`;
  }).join("");
  return `<div class="gpickwrap">${line}<span class="small mut">Après la partie, « Retour au salon » vous ramène ici pour en lancer un autre, sans recréer de partie.</span><div class="gpicks">${tiles}</div></div>`;
}
function avatarSection() {
  const taken = new Set(S.players.filter(p => p.on && p.pid !== S.me).map(p => p.av));
  const meP = S.players.find(p => p.pid === S.me) || {};
  let h = `<div class="row" style="margin:6px 0 4px"><button class="btn ghost" data-act="avtoggle">${av(meP.av, 28)} ${pickAv ? "Fermer" : "Changer d'avatar"}</button></div>`;
  if (pickAv) {
    // Aperçu : un clic choisit l'avatar à prévisualiser, « Appliquer » le valide.
    const pv = previewAv || meP.av, name = A.name(pv);
    h += `<div class="avpreview"><div class="avbig">${av(pv, 96)}</div><div class="avinfo"><b>${esc(name)}</b><span class="small mut">${pv === meP.av ? "Ton avatar actuel" : "Aperçu"}</span></div>
    <div class="row"><button class="btn" data-act="avapply" ${pv === meP.av || taken.has(pv) ? "disabled" : ""}>Appliquer</button><button class="btn ghost" data-act="avcancel">Annuler</button></div></div>`;
    h += `<div class="avgrid">${A.all().map(a => `<button class="avopt ${a === pv ? "sel" : ""} ${a === meP.av ? "mine" : ""}" data-act="avpick" data-av="${esc(a)}" ${taken.has(a) ? "disabled" : ""} aria-label="${esc(A.name(a))}" aria-pressed="${a === pv}">${av(a, 46)}</button>`).join("")}</div>`;
  }
  return h;
}
function lobbyExtras() {
  const n = S.players.filter(p => p.on).length;
  let h = "";
  if (S.isHost) {
    h += `<div class="opts"><label class="switch"><input type="checkbox" class="tgl" data-act="white" ${S.opt.white ? "checked" : ""} ${n < 4 ? "disabled" : ""}> <span>Mode <b>Mr White</b> ${n < 4 ? '<span class="mut small">(à partir de 4 joueurs)</span>' : ""}</span></label>
    ${themesBlock(S.opt.cats, true)}
    <details ${S.customSet ? "open" : ""}><summary>Mots personnalisés pour la prochaine manche</summary>
    ${S.custom ? `<p class="small">Prêts : <b>${esc(S.custom.civ)}</b> / <b>${esc(S.custom.iw)}</b> · thème ${esc(S.custom.theme)} <button class="linkbtn" data-act="customclear">Effacer</button></p>` : ""}
    <form data-form="custom" class="stackc"><div class="row"><input type="text" id="cciv" class="grow" maxlength="24" placeholder="Mot des innocents" aria-label="Mot des innocents"><input type="text" id="ciw" class="grow" maxlength="24" placeholder="Mot de l'imposteur" aria-label="Mot de l'imposteur"></div>
    <div class="row"><input type="text" id="ctheme" class="grow" maxlength="30" placeholder="Thème (pour Mr White)" aria-label="Thème"><button class="btn ghost">Utiliser ces mots</button></div></form></details></div>`;
  } else {
    if (S.opt.white && n >= 4) h += `<p class="note">Mode Mr White activé par l'hôte.</p>`;
    h += themesBlock(S.opt.cats, false);
    if (S.customSet) h += `<p class="note">L'hôte a choisi des mots personnalisés pour la prochaine manche.</p>`;
  }
  return h;
}

function onlineHTML() {
  if (S && S.kind === "wk") return WK.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (S && S.kind === "bk") return BK.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (S && S.kind === "uno") return UN.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (S && S.kind === "dr") return DR.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (S && S.kind === "mn") return MN.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (S && S.kind === "ta") return TA.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (S && S.kind === "mc") return MC.game(S) + (err ? `<div class="err" style="margin-top:12px">${err}</div>` : "");
  if (!S) return `<p class="mut">Connexion à la partie…</p>`;
  const g = S.game, ps = S.players, name = id => (ps.find(p => p.pid === id) || {}).name || "?";
  const onN = ps.filter(p => p.on).length;
  const badge = `<span class="badge">L'Imposteur · partie ${esc(code)}</span>`;
  const restart = S.isHost ? `<div class="row" style="justify-content:center"><button class="btn" data-act="ostart" ${onN < 3 ? "disabled" : ""}>Nouvelle manche</button><button class="btn ghost" data-act="olobby">Retour au salon</button></div>` : `<p class="note">En attente de l'hôte…</p>`;
  const errBox = err ? `<div class="err">${err}</div>` : "";
  if (g.phase === "lobby") {
    return lobbyTop(S, "L'Imposteur") + `${lobbyExtras()}${errBox}
    ${Object.keys(S.sc || {}).length ? scoreBox(S.sc, ps.map(p => [esc(p.name), p.pid]), "Scores") : ""}` +
    lobbyGo(S.isHost ? `<button class="btn" data-act="ostart" ${onN < 3 ? "disabled" : ""}>Lancer la manche</button>${onN < 3 ? '<p class="small mut">Il faut au moins 3 joueurs.</p>' : ""}` : `<p class="note">En attente que l'hôte lance la manche…</p>`);
  }
  if (g.phase === "gone") return badge + `<h2 style="margin-top:14px">L'imposteur a quitté la partie</h2><p class="mut">Cette manche est annulée.</p>${restart}` + foot("");
  if (g.phase === "few") return badge + `<h2 style="margin-top:14px">Plus assez de joueurs</h2><p class="mut">Il faut au moins 3 joueurs connectés pour continuer.</p>${restart}` + foot("");
  const role = roleBox({ spectator: !g.inGame, white: g.isWhite, theme: g.theme, word: g.word });
  const whiteNote = g.hasWhite ? `<span class="badge">Un Mr White est dans la partie</span>` : "";
  const cols = (extra) => g.table.map(p => Object.assign({ id: p.pid, name: p.name, av: p.av, c: p.c, tag: p.pid === S.me ? "toi" : "" }, extra ? extra(p) : {}));
  if (g.phase === "clues") {
    return `<div class="row" style="justify-content:space-between">${badge}${whiteNote}</div>` + role + board(cols(p => ({ cur: p.pid === g.cur }))) + foot(clueZone(g.cur === S.me, g.cur === S.me ? "" : name(g.cur), "clue", g.round) + whiteGuessBox(g));
  }
  if (g.phase === "vote") {
    const vk = code + "-" + g.round + "-" + g.act.map(p => p.pid).join("");
    if (vsel.key !== vk) vsel = { imp: null, white: null, key: vk };
    const done = new Set(g.doneIds || []), locked = !!g.myDone;
    const selI = locked ? g.myVote : vsel.imp, selW = locked ? g.myVoteW : vsel.white;
    const ready = selI && (!g.needW || selW);
    const head = `<p class="vhead"><b>Votez !</b> ${g.needW ? "Désigne un imposteur <u>et</u> un Mr White (deux joueurs différents), puis valide." : "Désigne l'imposteur, puis valide."} · ${g.votes}/${g.act.length} ont voté. <span class="small mut">Contour vert : a déjà voté.</span></p>`;
    const action = !g.inGame ? "" : locked ? `<p class="note">Vote envoyé ✓ On attend les autres…</p>` : `<button class="btn" data-act="ovalid" ${ready ? "" : "disabled"}>Valider mon vote</button>`;
    return `<div class="row" style="justify-content:space-between">${badge}${whiteNote}</div>` + role + board(cols(p => ({ btns: g.inGame && p.pid !== S.me ? voteBtns(p.pid, selI, selW, g.needW, locked) : "", cls: [selI === p.pid ? "vi" : selW === p.pid ? "vw" : "", done.has(p.pid) ? "voted" : ""].join(" ") }))) + foot(head + action + errBox + whiteGuessBox(g));
  }
  if (g.phase === "guess") {
    const center = g.isWhite
      ? `<form data-form="guess" class="stackc"><label for="gw">${g.whiteFound ? "Tu as été démasqué ! " : ""}Dernière chance : quel est le mot des innocents ? Sans le bon mot, tu fais 0 point.</label><div class="row"><input type="text" id="gw" class="grow" maxlength="24" autocomplete="off"><button class="btn">Proposer</button></div>${errBox}</form>`
      : `<p class="big" style="margin:0">${g.whiteFound ? `${esc(g.whiteName)} était Mr White ! ` : ""}Mr White propose son mot pour les innocents…</p>`;
    return badge + role + board(cols(p => ({ cls: g.whiteFound && p.pid === g.white ? "vw" : "" }))) + foot(center);
  }
  const R = g.reveal;
  const tag = p => [p.pid === R.imp ? "imposteur" : p.pid === R.white ? "Mr White" : "", `${R.tally[p.pid] || 0} vote(s) imposteur`, R.white ? `${R.tallyW[p.pid] || 0} vote(s) Mr White` : ""].filter(Boolean).join(" · ");
  return badge + `<div class="pop">${resultLines(R)}
    <p class="mut">Mot des innocents : <b style="color:var(--ink)">${esc(R.civ)}</b> · Mot de l'imposteur : <b style="color:var(--ink)">${esc(R.iw)}</b>${R.white ? ` · Thème : <b style="color:var(--ink)">${esc(R.theme)}</b>` : ""}</p>
    ${R.white && R.guess != null ? `<p>Mr White a proposé « <b>${esc(R.guess)}</b> » : ${R.guessOk ? "bien vu !" : "raté."}</p>` : ""}</div>` +
    board(cols(p => ({ tag: tag(p), cls: p.pid === R.imp ? "vi" : p.pid === R.white ? "vw" : "" }))) +
    scoreBox(S.sc || {}, g.act.map(p => [esc(p.name), p.pid]), "Scores · " + RULES) + foot(restart);
}

// ---------- Mode un seul téléphone ----------
function localStart() {
  const pool = PAIRS.filter(p => !localCats || localCats.includes(p[3]));
  const n = names.length, p = pick(pool.length ? pool : PAIRS), sw = Math.random() < .5;
  const imp = Math.floor(Math.random() * n);
  let white = null;
  if (localWhite && n >= 4) { do { white = Math.floor(Math.random() * n); } while (white === imp); }
  const d = { civ: sw ? p[1] : p[0], iw: sw ? p[0] : p[1], theme: p[2] || "Mystère", imp, white };
  // Mr White ne commence jamais : l'ordre des indices démarre au joueur suivant.
  const first = white === 0 ? 1 : 0;
  L = Object.assign(L || { sc: {} }, { d, step: "reveal", i: 0, show: false, cl: names.map(() => []), t: 0, first, out: null, outW: null, guess: null, guessOk: false });
}
function nextLocalTurn() { L.t++; drafts.lclue = ""; err = ""; if (L.t >= 2 * names.length) L.step = "vote"; else startTimer(turnMs, 40000); }
const lOff = Math.floor(Math.random() * 100); // avatars différents d'une session à l'autre
const lAv = i => A.at(i + lOff);
function localHTML() {
  const badge = `<span class="badge">L'Imposteur · un seul téléphone</span>`;
  if (!L || L.step === "setup") {
    return `<div class="row">${badge}</div>
    <h2 style="margin-top:14px">Qui joue&nbsp;?</h2><p class="mut">Ajoute de 3 à 10 joueurs. Vous vous passerez le téléphone.</p>
    <form data-form="addname" class="row" style="margin-top:10px"><input type="text" id="newname" class="grow" maxlength="16" placeholder="Pseudo" autocomplete="off" aria-label="Pseudo du joueur"><button class="btn ghost" ${names.length >= 10 ? "disabled" : ""}>Ajouter</button></form>
    <div class="pls">${names.map((n, i) => `<button class="pl" data-act="rmname" data-i="${i}" aria-label="Retirer ${esc(n)}">${av(lAv(i), 44)}<span class="nm">${esc(n)}</span><small>retirer</small></button>`).join("")}</div>
    ${names.length ? "" : "<p class=\"note\">Aucun joueur pour l'instant.</p>"}
    <div class="opts"><label class="switch"><input type="checkbox" class="tgl" data-act="lwhite" ${localWhite ? "checked" : ""} ${names.length < 4 ? "disabled" : ""}> <span>Mode <b>Mr White</b> ${names.length < 4 ? '<span class="mut small">(à partir de 4 joueurs)</span>' : ""}</span></label>${themesBlock(localCats, true)}</div>
    <button class="btn" data-act="lstart" ${names.length < 3 ? "disabled" : ""}>Commencer</button>`;
  }
  const n = names.length, D = L.d;
  const head = `<div class="row" style="justify-content:space-between">${badge}${D.white != null ? '<span class="badge">Un Mr White est dans la partie</span>' : ""}</div>`;
  const cols = extra => names.map((x, i) => Object.assign({ id: i, name: x, av: lAv(i), c: L.cl[i] }, extra ? extra(i) : {}));
  if (L.step === "reveal") {
    const who = esc(names[L.i]);
    const box = L.i === D.white ? roleBox({ white: true, theme: D.theme }) : roleBox({ word: L.i === D.imp ? D.iw : D.civ, label: who + ", ton mot" });
    return head + (L.show
      ? `<div class="pop">${box}<p class="small mut" style="text-align:center">Mémorise, puis cache l'écran.</p><div class="row" style="justify-content:center"><button class="btn" data-act="lnext">C'est bon, je passe le téléphone</button></div></div>`
      : `<div style="text-align:center;padding:10px 0">${av(lAv(L.i), 80)}<h2 style="margin:10px 0">Passe le téléphone à ${who}</h2><p class="mut">Joueur ${L.i + 1} sur ${n}. Les autres, ne regardez pas !</p><button class="btn" data-act="lshow">Voir mon mot</button></div>`) + foot("");
  }
  if (L.step === "clues") {
    const i = (L.first + L.t) % n, r = Math.floor(L.t / n) + 1;
    return head + `<div class="role"><div class="small mut">Chacun a vu son mot</div><div class="w" style="font-size:24px">Gardez-le secret !</div></div>` + board(cols(j => ({ cur: j === i }))) + foot(clueZone(true, names[i], "lclue", r));
  }
  if (L.step === "vote" || L.step === "vote2") {
    const w = L.step === "vote2";
    const q = w ? "Qui est Mr White ?" : "Qui est l'imposteur ?";
    return head + `<div class="role"><div class="w" style="font-size:26px">${q}</div><div class="small mut">Discutez, votez à main levée, puis touchez le joueur choisi par le groupe.</div></div>` +
      board(cols(j => ({ btns: (w && j === L.out) ? "" : `<div class="vbtns"><button class="vb ${w ? "w" : ""}" data-act="lvote" data-i="${j}">C'est lui</button></div>`, cls: w && j === L.out ? "vi" : "" }))) + foot("");
  }
  if (L.step === "guess") {
    return head + roleBox({ white: true, theme: D.theme }) + board(cols(j => ({ cls: L.outW === D.white && j === D.white ? "vw" : "" }))) +
      foot(`<form data-form="lguess" class="stackc"><label for="lgw">${L.outW === D.white ? `${esc(names[D.white])} était Mr White ! Passe-lui le téléphone` : "Passez le téléphone à Mr White (sans le montrer aux autres)"} : quel est le mot des innocents ? Sans le bon mot, 0 point.</label><div class="row"><input type="text" id="lgw" class="grow" maxlength="24" autocomplete="off"><button class="btn">Deviner</button></div>${err ? `<div class="err">${err}</div>` : ""}</form>`);
  }
  const R = { found: L.out === D.imp, impName: names[D.imp], white: D.white != null, whiteName: D.white != null ? names[D.white] : "", whiteFound: D.white != null && L.outW === D.white, guessOk: L.guessOk };
  return head + `<div class="pop">${resultLines(R)}
  <p class="mut">Mot des innocents : <b style="color:var(--ink)">${esc(D.civ)}</b> · Mot de l'imposteur : <b style="color:var(--ink)">${esc(D.iw)}</b>${D.white != null ? ` · Thème : <b style="color:var(--ink)">${esc(D.theme)}</b>` : ""}</p>
  ${L.guess != null ? `<p>Mr White a proposé « <b>${esc(L.guess)}</b> » : ${L.guessOk ? "bien vu !" : "raté."}</p>` : ""}</div>` +
    board(cols(j => ({ tag: j === D.imp ? "imposteur" : j === D.white ? "Mr White" : "", cls: j === D.imp ? "vi" : j === D.white ? "vw" : "" }))) +
    scoreBox(L.sc, names.map(x => [esc(x), x]), "Scores · " + RULES) +
    foot(`<div class="row" style="justify-content:center"><button class="btn" data-act="lstart">Nouvelle manche</button><button class="btn ghost" data-act="lsetup">Changer les joueurs</button></div>`);
}
function localScore() {
  const D = L.d, add = (i, k) => { const x = names[i]; L.sc[x] = (L.sc[x] || 0) + k; };
  const civils = names.map((_, i) => i).filter(i => i !== D.imp && i !== D.white);
  const whiteFound = D.white != null && L.outW === D.white;
  if (L.out === D.imp) civils.forEach(i => add(i, 1)); else add(D.imp, 2);
  if (whiteFound && !L.guessOk) civils.forEach(i => add(i, 1));
  if (D.white != null && L.guessOk) add(D.white, 3);
  L.step = "result";
}

// ---------- Affichage ----------
let lastKey = "", lastMode = "", lastNav = "", fromPop = false;
// Bouton « précédent » du navigateur ou du téléphone : on revient à l'écran d'avant.
try { history.replaceState({ mode: "hub" }, ""); if (mode !== "hub") history.pushState({ mode }, ""); } catch (e) {}
window.addEventListener("popstate", e => {
  let target = (e.state && e.state.mode) || "hub";
  if (peek && target === "online") { peek = false; fromPop = true; mode = "online"; render(); fromPop = false; return; }
  if (target === "online") target = "imp";             // une partie quittée ne se reprend pas par « précédent »
  if (target === "local" && !L) target = "imp";
  leaveOnline(); fromPop = true; mode = target; render(); fromPop = false;
});
const NAVI = { hub: 0, imp: 1, local: 1, wk: 2, bk: 3, uno: 4, dr: 5, mn: 6, mc: 7, ta: 8 };
const navKey = () => mode === "online" ? (S && ["wk", "bk", "uno", "dr", "mn", "mc", "ta"].includes(S.kind) ? S.kind : "imp") : mode === "local" ? "imp" : mode;
function setNav() {
  const bb = $("#backbtn"); if (bb) { bb.classList.toggle("hide", mode === "hub"); bb.tabIndex = mode === "hub" ? -1 : 0; }
  const nav = navKey();
  document.querySelectorAll(":is(.navpill,.sidenav) [data-nav]").forEach(b => { const on = b.dataset.nav === nav; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  placeNavInd();
}
let slideTok = 0;
// Bulle de nav PC : elle prend la largeur de ses onglets (elle s'élargit à chaque jeu ajouté).
// Les préfixes « Wajin » / « L' » ne s'affichent que s'il reste la place entre le logo et les boutons.
function fitNav() {
  const nav = $(".navpill"), top = $(".top");
  if (!nav || !top || innerWidth <= 760) return;
  const l = $(".lefthead"), r = $(".righthead"), cs = getComputedStyle(top);
  const room = top.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 24;
  // Côtés égaux pour garder la bulle centrée : chaque côté prend la largeur du plus large des deux.
  const side = Math.max(l ? l.scrollWidth : 0, r ? r.scrollWidth : 0);
  const fits = () => nav.scrollWidth + 2 * side <= room;
  nav.classList.remove("short", "tight");
  if (fits()) return;
  nav.classList.add("short");
  if (!fits()) nav.classList.add("tight");
}
function placeNavInd() {
  fitNav();
  const ind = $(".navind"), on = document.querySelector(".navpill button.on");
  if (!ind) return;
  if (!on) { ind.style.width = "0px"; return; }
  ind.style.transform = `translate3d(${on.offsetLeft - 6}px,0,0)`; ind.style.width = on.offsetWidth + "px";
}
window.addEventListener("resize", placeNavInd);
document.fonts && document.fonts.ready.then(placeNavInd);
function screenKey() {
  if (mode === "online" && S && S.kind === "wk") { const p = S.game.phase; return "online:wk:" + (p === "power" || p === "geant" || p === "reveal" ? "play" : p) + ":" + (S.game.round || 0); }
  if (mode === "online" && S && S.kind === "bk") return "online:bk:" + S.game.phase;
  if (mode === "online" && S && S.kind === "dr") return "online:dr:" + (S.game.phase === "lobby" ? "lobby" : "game");
  if (mode === "online" && S && S.kind === "mn") return "online:mn:" + (S.game.phase === "lobby" ? "lobby" : "game");
  if (mode === "online" && S && S.kind === "ta") { const p = S.game.phase; return "online:ta:" + (["lobby", "roundEnd", "end"].includes(p) ? p : "play") + ":" + (S.game.round || 0); }
  if (mode === "online" && S && S.kind === "mc") return "online:mc:" + (S.game.phase === "lobby" ? "lobby" : "game");
  if (mode === "online" && S && S.kind === "uno") { const p = S.game.phase; return "online:uno:" + (p === "play" ? "play" : p) + ":" + (S.game.round || 0); }
  if (mode === "online") return "online:" + (S ? S.game.phase : "wait");
  if (mode === "local") return "local:" + (L ? L.step : "setup") + (L && L.step === "reveal" ? L.i + ":" + L.show : "");
  return mode;
}
// Mise à jour « douce » de l'écran : au lieu de tout reconstruire à chaque message du serveur, on compare
// l'ancien et le nouveau contenu et on ne touche qu'à ce qui a changé. Les animations ne se rejouent plus,
// les images ne clignotent plus, les transitions CSS (joueur actif, cartes…) peuvent enfin jouer.
const tpl = document.createElement("template");
function morphAttrs(a, b) {
  // Un volet (<details>) ouvert par le joueur reste ouvert quand quelqu'un d'autre agit.
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === "open" && a.tagName === "DETAILS")) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.tagName === "INPUT" && (a.type === "checkbox" || a.type === "radio")) a.checked = b.hasAttribute("checked");
}
// Cartes (data-mk) : chaque carte garde son propre élément. Sans ça, une carte jouée décalait les suivantes sur la place
// de leur voisine, et elles revenaient avant de repartir.
function morphKeyed(a, b) {
  const old = new Map(), want = new Set([...b.children].map(y => y.dataset.mk));
  for (const x of [...a.childNodes]) { if (x.nodeType === 1 && want.has(x.dataset.mk) && !old.has(x.dataset.mk)) old.set(x.dataset.mk, x); else x.remove(); }
  let at = a.firstChild;
  for (const y of [...b.children]) {
    const x = old.get(y.dataset.mk);
    if (!x) { a.insertBefore(y, at); continue; }
    if (x === at) at = at.nextSibling; else a.insertBefore(x, at);
    morphAttrs(x, y); morphKids(x, y);
  }
}
function morphKids(a, b) {
  if (b.firstElementChild && b.firstElementChild.dataset.mk) return morphKeyed(a, b);
  const na = [...a.childNodes], nb = [...b.childNodes];
  for (let i = 0; i < nb.length; i++) {
    const x = na[i], y = nb[i];
    if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(y, x); continue; }
    if (x.nodeType === 1) { morphAttrs(x, y); morphKids(x, y); }
    else if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
  }
  for (let i = na.length - 1; i >= nb.length; i--) na[i].remove();
}
function morph(el, html) {
  if (!el.firstChild) { el.innerHTML = html; return; }
  tpl.innerHTML = html;
  // Une animation JS est en cours dans l'écran (cartes qui volent vers la défausse…) : on reconstruit comme avant.
  let busy = false;
  try { busy = document.getAnimations().some(an => !(window.CSSAnimation && an instanceof CSSAnimation) && !(window.CSSTransition && an instanceof CSSTransition) && an.effect && an.effect.target && an.id !== "deco" && el.contains(an.effect.target)); } catch (e) {}
  if (busy) { el.innerHTML = html; return; }
  morphKids(el, tpl.content);
}
function paint() {
  const a = document.activeElement, fid = a && a.id && a.tagName === "INPUT" && a.type === "text" ? a.id : null;
  $("#hero").hidden = mode !== "hub";
  const card = $("#app");
  // Le contenu vit dans un « écran » (.scr) : pendant un glissement, l'ancien écran reste affiché à côté.
  let cur = card.querySelector(".scr.cur");
  if (!cur) { card.innerHTML = ""; cur = document.createElement("div"); cur.className = "scr cur"; card.appendChild(cur); }
  morph(cur, mode === "hub" ? hubHTML() : mode === "rules" ? hubHTML() : mode === "wk" ? wkHTML() : mode === "bk" ? bkHTML() : mode === "uno" ? unoHTML() : mode === "dr" ? drHTML() : mode === "mn" ? mnHTML() : mode === "mc" ? mcHTML() : mode === "ta" ? taHTML() : mode === "imp" ? impHTML() : mode === "local" ? localHTML() : onlineHTML());
  card.classList.toggle("bare", mode === "hub");
  document.body.classList.toggle("ingame", mode === "online");
  card.classList.toggle("wide", !!cur.querySelector(".board,.wkt,.rend,.bkwrap,.drgame,.mngame,.mcgame"));
  setNav();
  if (MU) MU.show((mode === "online" || peek) && !!S);
  cur.querySelectorAll("input[type=text]").forEach(i => { if (drafts[i.id] != null) i.value = drafts[i.id]; });
  tick();
  if (mode === "online" && S && S.kind === "bk") BK.after();
  if (mode === "online" && S && S.kind === "wk") WK.after();
  if (mode === "online" && S && S.kind === "uno") UN.after();
  if (mode === "online" && S && S.kind === "dr") DR.after();
  if (mode === "online" && S && S.kind === "mn") MN.after();
  if (mode === "online" && S && S.kind === "mc") MC.after();
  if (mode === "online" && S && S.kind === "ta") TA.after();
  if (fid) { const i = cur.querySelector("#" + CSS.escape(fid)); if (i) { i.focus({ preventScroll: true }); const l = i.value.length; try { i.setSelectionRange(l, l); } catch (e) {} } }
}
let goBack = false, pushTok = 0;
const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
// Glissement façon iOS à l'intérieur de la carte : le nouvel écran arrive de la droite et pousse l'ancien
// (l'inverse pour « retour »). Seuls transform et opacity bougent, le flou des panneaux est coupé pendant
// le mouvement et la hauteur de la carte suit en douceur : c'est ce qui évite les saccades.
function pushSlide(back) {
  const card = $("#app"), old = card.querySelector(".scr.cur");
  if (!old) return paint();
  const tok = ++pushTok;
  card.querySelectorAll(".scr.leaving").forEach(n => n.remove());
  const h0 = card.offsetHeight;
  old.classList.remove("cur", "in-n", "in-p"); old.classList.add("leaving");
  old.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
  paint();
  const nu = card.querySelector(".scr.cur");
  card.prepend(nu);                       // le nouvel écran reste dans le flux, l'ancien passe par-dessus en absolu
  const h1 = card.offsetHeight;
  card.classList.add("sliding");
  card.style.height = h0 + "px"; void card.offsetHeight;
  card.style.height = h1 + "px";
  old.classList.add(back ? "out-p" : "out-n");
  nu.classList.add(back ? "in-p" : "in-n");
  setTimeout(() => {
    if (tok !== pushTok) return;
    old.remove(); nu.classList.remove("in-n", "in-p");
    card.classList.remove("sliding"); card.style.height = "";
  }, 520);
}
function render() {
  if (!fromPop && mode !== lastMode && lastMode !== "") { try { history.pushState({ mode }, ""); } catch (e) {} }
  // Changement de jeu dans le salon (salon → salon) : pas de glissement, la page se met à jour sur place.
  const isLob = k => /^online:(?:[a-z]+:)?lobby(?::|$)/.test(k);
  const key = screenKey(), changed = key !== lastKey && lastKey !== "" && !(isLob(key) && isLob(lastKey));
  // Onglet différent : glissement de toute la page selon l'ordre du menu ; même onglet : glissement iOS dans la carte.
  const a = NAVI[lastNav], b = NAVI[navKey()];
  const tab = changed && a !== undefined && a !== b;
  const back = goBack || fromPop; goBack = false;
  lastKey = key; lastMode = mode; lastNav = navKey();
  const els = () => [$("#app"), $("#hero")];
  const clear = el => el.classList.remove("slide-next", "slide-prev", "out-next", "out-prev");
  if (!changed || reduced()) { slideTok++; els().forEach(clear); document.body.classList.remove("sliding"); return paint(); }
  if (tab) {
    const dir = b > a ? "next" : "prev", tok = ++slideTok;
    setNav();
    document.body.classList.add("sliding");
    els().forEach(el => { clear(el); void el.offsetWidth; el.classList.add("out-" + dir); });
    setTimeout(() => {
      if (tok !== slideTok) return;
      window.scrollTo(0, 0); paint();
      els().forEach(el => { clear(el); void el.offsetWidth; el.classList.add("slide-" + dir); });
      setTimeout(() => { if (tok === slideTok) document.body.classList.remove("sliding"); }, 560);
    }, 260);
    return;
  }
  slideTok++; els().forEach(clear);
  const top = $("#app").getBoundingClientRect().top;
  // On remonte juste sous l'en-tête (plus haut sur téléphone, où le menu passe sur une 2e ligne).
  const hd = document.querySelector(".top"), off = (hd ? hd.offsetHeight : 80) + 10;
  if (top < off - 10) window.scrollTo({ top: Math.max(0, window.scrollY + top - off), behavior: "smooth" });
  pushSlide(back);
}
const oneWord = s => s.trim().replace(/\s+/g, " ").slice(0, 24);
A.ready.then(() => { if (pickAv || mode === "local") paint(); });
// Wajin King : l'interface vit dans wajin.js, on lui passe ce dont elle a besoin.
const WK = window.WajinUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => send(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo });
const UN = window.UnoUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => send(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo });
const DR = window.CroquisUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => ev === "dr:op" ? socket && socket.emit(ev, v) : send(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo });
const MN = window.MeningesUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => send(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo, clearDraft: id => { drafts[id] = ""; } });
const MC = window.MotCacheUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => send(ev, v), emit: (ev, v) => socket && socket.emit(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo });
const TA = window.TarotUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => send(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo });
const BK = window.BloksUI({ esc, av, state: () => S, paint: () => paint(), send: (ev, v) => send(ev, v), timerHTML: () => timerHTML(), lobbyTop: (s, n) => lobbyTop(s, n), lobbyGo });

// ---------- Affiche de l'accueil : alterne entre les jeux ----------
// Pour ajouter un jeu : ajoute une entrée dans HERO (numéro, grand mot, résumés à gauche, illustration au centre, texte et bouton).
const IMP_SETS = [["PIZZA", "four", "italie", "fromage"], ["CHAT", "moustaches", "croquettes", "ronronne"], ["PLAGE", "sable", "serviette", "vagues"]];
const WK_CARDS = [["king", "Pari : 2", "+30 pirate capturé", "Pli 3 / 5"], ["sirene2", "+40 Wajin King capturé", "Pari : 1", "Manche 4 / 10"], ["kraken", "Pli détruit !", "Pari : 0", "Pli 2 / 3"]];
let impSet = 0, wkSet = 0, bkSet = 0, unoSet = 0, drSet = 0, mnSet = 0, mcSet = 0, taSet = 0;
// Affiche de Wajin Tarot : les trois bouts, puis d'autres belles cartes.
const TA_SETS = [["a1", "a21", "ex"], ["h14", "s13", "d12"], ["c11", "a21", "h13"]];
// Affiche de Wajin Mot Caché : une petite grille avec trois essais, le dernier est le bon.
const MC_SETS = [["JARDIN", "JAMBON", "JARGON", "+40 points", "Team 2 a la main"], ["CHAPEAU", "CHAMEAU", "CHATEAU", "Mot inconnu !", "Lettre bonus"], ["PAPILLON", "PANTALON", "PAVILLON", "+40 points", "Trouvé en 3 lignes"]];
function mcRes(g, w) {
  const r = Array(w.length).fill(0), left = {};
  for (let i = 0; i < w.length; i++) { if (g[i] === w[i]) r[i] = 2; else left[w[i]] = (left[w[i]] || 0) + 1; }
  for (let i = 0; i < w.length; i++) if (r[i] !== 2 && left[g[i]] > 0) { r[i] = 1; left[g[i]]--; }
  return r;
}
// Affiche de Wajin Méninges : une question à deux choix, la bonne réponse allumée.
const MN_SETS = [["obélisque", "Masculin", "Féminin", 0, "Masculin ou féminin ?"], ["« Peigner la girafe »", "Vraie", "Inventée", 0, "Vraie ou fausse expression"], ["callipyge", "Dico", "Pas dico", 0, "Dico ou pas dico ?"]];
// Affiche de Wajin Croquis : petits dessins d'exemple, avec le mot à moitié dévoilé et des réponses.
const DR_SETS = [["S O _ _ _ _", "une fleur ?", "Trouvé ! +260", "Indice : 6 lettres"], ["M _ _ S _ N", "un château ?", "Presque !", "Trouvé ! +180"], ["P _ _ S S _ N", "un requin ?", "Trouvé ! +300", "+50 premier !"]];
const DR_DOODLES = [
  '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="400" cy="280" r="110" fill="#fdd835" stroke="#1b1b1b" stroke-width="9"/><path d="M400 120V60M400 440v60M240 280h-60M560 280h60M287 167l-42-42M513 393l42 42M287 393l-42 42M513 167l42-42" stroke="#fb8c00" stroke-width="12"/><circle cx="360" cy="260" r="10" fill="#1b1b1b"/><circle cx="440" cy="260" r="10" fill="#1b1b1b"/><path d="M350 310q50 45 100 0" stroke="#1b1b1b" stroke-width="9"/></g>',
  '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M220 300L400 150L580 300" fill="#e53935" stroke="#1b1b1b" stroke-width="9"/><rect x="250" y="300" width="300" height="200" fill="#fff3e0" stroke="#1b1b1b" stroke-width="9"/><rect x="370" y="390" width="60" height="110" fill="#6d4c41" stroke="#1b1b1b" stroke-width="8"/><rect x="285" y="340" width="55" height="50" fill="#90caf9" stroke="#1b1b1b" stroke-width="7"/><rect x="460" y="340" width="55" height="50" fill="#90caf9" stroke="#1b1b1b" stroke-width="7"/><path d="M500 210v-60h40v95" fill="#8a8a8a" stroke="#1b1b1b" stroke-width="8"/><path d="M80 500h640" stroke="#43a047" stroke-width="10"/></g>',
  '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M180 300q170-150 380 0q-210 150-380 0z" fill="#26c6da" stroke="#1b1b1b" stroke-width="9"/><path d="M560 300l90-70v140z" fill="#26c6da" stroke="#1b1b1b" stroke-width="9"/><circle cx="270" cy="285" r="12" fill="#1b1b1b"/><path d="M370 250q20 50 0 100M430 250q20 50 0 100" stroke="#1b1b1b" stroke-width="6"/><circle cx="150" cy="230" r="14" stroke="#1e88e5" stroke-width="6"/><circle cx="120" cy="170" r="9" stroke="#1e88e5" stroke-width="6"/><path d="M100 480q100-30 200 0t200 0t200 0" stroke="#1e88e5" stroke-width="9"/></g>'
];
const UNO_SETS = [["r-7-1", "b-d2-1", "w-d4-1"], ["g-skip-1", "y-3-1", "w-wild-1"], ["b-rev-1", "r-9-1", "w-d4-2"]];
// Petits plateaux d'exemple pour l'affiche de Wajin Bloks (3 positions qui tournent).
const BK_DEMO = [
  [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0], [3, 2, 0], [3, 3, 0], [4, 3, 0], [7, 0, 1], [6, 0, 1], [6, 1, 1], [5, 2, 1], [5, 3, 1], [7, 7, 2], [6, 7, 2], [6, 6, 2], [5, 5, 2], [0, 7, 3], [0, 6, 3], [1, 6, 3], [2, 5, 3], [2, 4, 3]],
  [[0, 0, 0], [0, 1, 0], [1, 2, 0], [2, 2, 0], [2, 3, 0], [7, 0, 1], [7, 1, 1], [7, 2, 1], [6, 3, 1], [7, 7, 2], [7, 6, 2], [6, 5, 2], [5, 5, 2], [4, 4, 2], [0, 7, 3], [1, 7, 3], [2, 6, 3], [3, 6, 3], [3, 5, 3]],
  [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 1, 0], [3, 2, 0], [4, 3, 0], [7, 0, 1], [7, 1, 1], [6, 2, 1], [6, 3, 1], [5, 4, 1], [7, 7, 2], [6, 7, 2], [5, 6, 2], [4, 5, 2], [0, 7, 3], [0, 6, 3], [0, 5, 3], [1, 4, 3], [2, 4, 3], [2, 3, 3]]
];
const HERO = [
  {
    act: "imp", num: "01", big: "IMPOSTEUR", btn: "Jouer à L'Imposteur",
    text: "Un mot pour tous, un mot différent pour l'intrus, et un Mr White qui n'a que le thème.",
    side: [["Comment jouer", "Chacun reçoit un mot secret. Un joueur, l'imposteur, a un mot proche mais différent, sans le savoir. Chacun donne un indice, deux tours de suite, puis on vote."],
      ["Mode Mr White", "À partir de 4 joueurs, un Mr White n'a que le thème. S'il est démasqué, il a une chance de deviner le mot des innocents."],
      ["Les points", "Innocents +1 si l'imposteur est démasqué, +1 si Mr White l'est sans deviner. Imposteur +2 s'il s'en sort. Mr White +3 s'il s'en sort ou devine."]],
    stage: () => { const [w, a, b, c] = IMP_SETS[impSet]; return `<div class="glass wordcard"><span class="lbl">TON MOT</span><span class="w">${w}</span><span class="sub">Garde-le secret</span></div><span class="glass bubble float b1">« ${a} »</span><span class="glass bubble float2 b2">« ${b} »</span><span class="glass bubble float b3">« ${c} »</span>`; }
  },
  {
    act: "wk", num: "02", big: "WAJIN KING", btn: "Jouer à Wajin King",
    text: "Annonce combien de plis tu vas remporter, puis tiens ton pari : 10 manches, une carte de plus à chaque fois.",
    side: [["Comment jouer", "À chaque manche, chacun parie en secret sur le nombre de plis qu'il va gagner, puis on joue les cartes une par une. Il faut suivre la couleur demandée."],
      ["Les cartes spéciales", "Les Pirates battent les chiffres, le Wajin King bat les Pirates, les Sirènes battent le Wajin King. Et les extensions : Kraken, Baleine, Raie, Butin."],
      ["Les points", "Pari réussi : +20 par pli et des bonus. Pari raté : −10 par pli d'écart. Pari de 0 : ±10 × la manche."]],
    stage: () => { const [c, a, b, d] = WK_CARDS[wkSet]; return `<div class="wkhero">${WK.cardHTML(c, { w: 170 })}</div><span class="glass bubble float b1">${a}</span><span class="glass bubble float2 b2">${b}</span><span class="glass bubble float b3">${d}</span>`; }
  },
  {
    act: "bk", num: "03", big: "BLOKS", btn: "Jouer à Wajin Bloks",
    text: "Place tes pièces coin contre coin, prends de la place et bloque les autres. 2 ou 4 joueurs.",
    side: [["Comment jouer", "Chaque pièce doit toucher ta couleur par un coin, jamais par un côté. La première couvre ton coin de départ."],
      ["2 ou 4 joueurs", "À 4, une couleur chacun. À 2, chacun joue deux couleurs en alternant."],
      ["Les points", "−1 par carré restant, +15 si tout est posé, +5 si la dernière pièce était le carré seul."]],
    stage: () => { const cells = new Map(BK_DEMO[bkSet].map(([x, y, c]) => [x + "," + y, c])); let g = ""; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = cells.get(x + "," + y); g += `<i class="${c != null ? "c" + c : ""}"></i>`; }
      return `<div class="bkhero glass">${g}</div><span class="glass bubble float b1">Coin contre coin</span><span class="glass bubble float2 b2">−3 carrés</span><span class="glass bubble float b3">+15 tout posé !</span>`; }
  },
  {
    act: "uno", num: "04", big: "UNO", btn: "Jouer à Wajin Uno",
    text: "Même couleur ou même symbole : vide ta main avant les autres, et n'oublie pas de crier « Uno ! ». 2 à 10 joueurs.",
    side: [["Comment jouer", "Pose une carte de la même couleur ou du même chiffre que celle du dessus, sinon pioche. Passe, Inversion, +2, Joker et +4 pimentent la partie."],
      ["Règles maison", "Cumul des +2 et +4, contestation du +4, règle du 0, pioche jusqu'à jouer : l'hôte active celles qu'il veut."],
      ["Les points", "7 manches. Le gagnant de chaque manche marque les cartes des autres : chiffre = sa valeur, action = 20, Joker = 50."]],
    stage: () => { const [a, b, c] = UNO_SETS[unoSet]; return `<div class="unhero">${UN.cardHTML(a, { w: 120, cls: "h1" })}${UN.cardHTML(b, { w: 120, cls: "h2" })}${UN.cardHTML(c, { w: 120, cls: "h3", chosen: "g" })}</div><span class="glass bubble float b1">UNO !</span><span class="glass bubble float2 b2">+4 cumulé</span><span class="glass bubble float b3">Manche 3 / 7</span>`; }
  },
  {
    act: "dr", num: "05", big: "CROQUIS", btn: "Jouer à Wajin Croquis",
    text: "Un joueur dessine, les autres devinent : le plus rapide marque le plus de points. 2 à 12 joueurs.",
    side: [["Comment jouer", "Le dessinateur choisit un mot parmi 3 et le dessine en direct. Les autres tapent leurs réponses dans le chat."],
      ["Les indices", "Au fil du chrono, des lettres du mot se dévoilent. Si tu es tout près, le jeu te le souffle, à toi seul."],
      ["Les points", "De 100 à 300 points selon ta vitesse, +50 pour le premier. Le dessinateur gagne 50 points par joueur qui trouve."]],
    stage: () => { const [w, a, b, c] = DR_SETS[drSet]; return `<div class="drhero glass"><svg viewBox="0 0 800 600" aria-hidden="true">${DR_DOODLES[drSet]}</svg><span class="drhmask">${w}</span></div><span class="glass bubble float b1">« ${a} »</span><span class="glass bubble float2 b2">${b}</span><span class="glass bubble float b3">${c}</span>`; }
  },
  {
    act: "mn", num: "06", big: "MÉNINGES", btn: "Jouer à Wajin Méninges",
    text: "Énigmes, logique, 4 images 1 mot, émoji-film… un parcours d'épreuves où le plus rapide marque le plus. 1 à 12 joueurs.",
    side: [["Comment jouer", "Tout le monde reçoit la même série de questions et l'enchaîne à son rythme. L'hôte choisit le nombre de manches et les mini-jeux."],
      ["Les mini-jeux", "Masculin ou féminin, vraie ou fausse expression, dico ou pas dico, orthographe, titres détournés, mot mystère, mot commun, alphabet à thème…"],
      ["La finale", "Une lettre, une définition, le plus de mots possible : la finale de A à Z compte double."]],
    stage: () => { const [q, a, b, ok, t] = MN_SETS[mnSet]; return `<div class="mnhero glass"><small>Question 3 / 10</small><b>${esc(q)}</b><div>${[a, b].map((x, i) => `<span class="${i === ok ? "on" : ""}">${esc(x)}</span>`).join("")}</div></div><span class="glass bubble float b1">${esc(t)}</span><span class="glass bubble float2 b2">Sans-faute ! +50</span><span class="glass bubble float b3">Manche 4 / 8</span>`; }
  },
  {
    act: "mc", num: "07", big: "MOT CACHÉ", btn: "Jouer à Wajin Mot Caché",
    text: "Trouve le mot lettre par lettre, chacun pour soi ou en teams de 2. À la moindre faute, la main passe !",
    side: [["Comment jouer", "Un mot de 6 à 8 lettres, la première est donnée. Propose un mot : les lettres bien placées et mal placées s'allument."],
      ["Garder la main", "Tant que tu proposes des mots qui existent, tu gardes la main. Mot inconnu ou trop lent : la main passe, avec une lettre bonus."],
      ["Les points", "60 points si tu trouves à la 1re ligne, puis 10 de moins par ligne. En teams de 2, les coéquipiers proposent chacun leur tour."]],
    stage: () => { const [w, a, b, t1, t2] = MC_SETS[mcSet]; return `<div class="mchero glass" style="--n:${w.length}">${[a, b, w].map(g => `<div>${Array.from(g, (c, i) => `<i class="p${mcRes(g, w)[i]}"><b>${c}</b></i>`).join("")}</div>`).join("")}</div><span class="glass bubble float b1">${esc(t1)}</span><span class="glass bubble float2 b2">${esc(t2)}</span><span class="glass bubble float b3">Mot ${mcSet + 3} / 10</span>`; }
  },
  {
    act: "ta", num: "08", big: "TAROT", btn: "Jouer à Wajin Tarot",
    text: "Le vrai Tarot français : annonce, prends le chien et protège tes bouts. 3 à 5 joueurs.",
    side: [["Comment jouer", "Un preneur joue contre les autres. Il annonce petite ou garde, prend le chien, puis doit faire assez de points dans ses plis."],
      ["Les bouts", "Le Petit, le 21 et l'Excuse. Plus tu en as, moins il te faut de points : 56, 51, 41 ou 36."],
      ["À 5 joueurs", "Le preneur appelle un roi. Celui qui l'a joue avec lui, et personne d'autre ne le sait avant que ce roi soit joué."]],
    stage: () => { const [a, b, c] = TA_SETS[taSet]; return `<div class="unhero tahero"><div class="h1">${TA.cardHTML(a, { w: 120 })}</div><div class="h2">${TA.cardHTML(b, { w: 120 })}</div><div class="h3">${TA.cardHTML(c, { w: 120 })}</div></div><span class="glass bubble float b1">Garde !</span><span class="glass bubble float2 b2">Petit au bout +10</span><span class="glass bubble float b3">Donne 2 / 5</span>`; }
  }
];
let heroIdx = 0, heroTok = 0, heroPaused = false;
function heroHTML(i) {
  const h = HERO[i];
  return `<div class="hero-side">${h.side.map(([t, d]) => `<details><summary>${t} <span aria-hidden="true">+</span></summary><p>${d}</p></details>`).join("")}</div>
    <div class="stage" aria-hidden="true"><div class="bigword">${h.big}</div>${h.stage()}</div>
    <div class="hero-intro"><div class="num">${h.num}</div><span class="rule"></span><p>${h.text}</p><button class="btn" data-act="${h.act}">${h.btn}</button></div>`;
}
function heroDots() {
  $("#herodots").innerHTML = HERO.map((h, i) => `<button class="${i === heroIdx ? "on" : ""}" data-act="herogo" data-i="${i}" aria-label="Afficher ${esc(h.big)}" aria-current="${i === heroIdx}"></button>`).join("");
}
function heroShow(i, dir) {
  const box = $("#heroslide"), tok = ++heroTok;
  if (i === 0) impSet = (impSet + 1) % IMP_SETS.length;   // nouveau lot de mots à chaque retour de L'Imposteur
  if (i === 1) wkSet = (wkSet + 1) % WK_CARDS.length;
  if (i === 2) bkSet = (bkSet + 1) % BK_DEMO.length;
  if (i === 3) unoSet = (unoSet + 1) % UNO_SETS.length;
  if (i === 4) drSet = (drSet + 1) % DR_SETS.length;
  if (i === 5) mnSet = (mnSet + 1) % MN_SETS.length;
  if (i === 7) taSet = (taSet + 1) % TA_SETS.length;
  if (i === 6) mcSet = (mcSet + 1) % MC_SETS.length;
  const swap = () => { if (tok !== heroTok) return; heroIdx = i; box.innerHTML = heroHTML(i); heroDots(); if (!reduced()) { box.classList.remove("out-next", "out-prev"); void box.offsetWidth; box.classList.add("slide-" + dir); } };
  if (reduced() || $("#hero").hidden) return swap();
  box.classList.remove("slide-next", "slide-prev"); void box.offsetWidth; box.classList.add("out-" + dir);
  setTimeout(swap, 260);
}
$("#heroslide").innerHTML = heroHTML(0); heroDots();
// Changement automatique toutes les 8 secondes (en pause quand la souris est sur l'affiche ou qu'un résumé est ouvert).
setInterval(() => {
  if (mode !== "hub" || heroPaused || document.hidden || document.querySelector("#hero details[open]")) return;
  heroShow((heroIdx + 1) % HERO.length, "next");
}, 8000);
// Pause au survol uniquement sur ordinateur (sur téléphone, un toucher déclencherait une pause sans fin).
$("#hero").addEventListener("mouseenter", () => { if (matchMedia("(hover: hover)").matches) heroPaused = true; });
$("#hero").addEventListener("mouseleave", () => { heroPaused = false; });

document.addEventListener("input", e => { if (e.target.id && e.target.type === "text") drafts[e.target.id] = e.target.value; });
document.addEventListener("change", e => {
  const act = e.target.dataset && e.target.dataset.act;
  if (act === "white") send("opt", { white: e.target.checked });
  if (act === "lwhite") { localWhite = e.target.checked; store.set("imp-white", localWhite ? "1" : "0"); }
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target.dataset.form; err = "";
  if (f === "invitejoin") { const c = inviteCode; if (!(drafts.pseudo || "").trim()) { err = "Choisis un pseudo pour jouer."; return render(); } inviteCode = ""; enter(c); return; }
  if (f === "join") { const c = (drafts.joincode || "").trim().toUpperCase(); if (!/^[A-Z0-9]{3,8}$/.test(c)) { err = "Le code doit faire 3 à 8 lettres ou chiffres."; return render(); } enter(c); }
  if (f === "addname") { const n = (drafts.newname || "").trim().slice(0, 16); if (n && names.length < 10 && !names.includes(n)) { names.push(n); store.set("imp-names", JSON.stringify(names)); } drafts.newname = ""; render(); }
  if (f === "custom") {
    socket.emit("custom", { civ: drafts.cciv, iw: drafts.ciw, theme: drafts.ctheme }, r => { if (r && r.error) err = esc(r.error); else drafts.cciv = drafts.ciw = drafts.ctheme = ""; render(); });
  }
  if (f === "lclue") {
    const D = L.d, w = oneWord(drafts.lclue || ""), n = names.length, i = (L.first + L.t) % n;
    if (!w) { err = "Écris un indice."; return render(); }
    if (i !== D.white && norm(w) === norm(i === D.imp ? D.iw : D.civ)) { err = "Tu ne peux pas donner ton propre mot !"; return render(); }
    L.cl[i].push(w); nextLocalTurn(); render();
  }
  if (f === "lguess") {
    const w = oneWord(drafts.lgw || ""); if (!w) { err = "Écris un mot."; return render(); }
    L.guess = w; L.guessOk = norm(w) === norm(L.d.civ); drafts.lgw = ""; localScore(); render();
  }
  if (f === "mnans") { MN.submit(); return; }
  if (f === "drguess") { const t = (drafts.drmsg || "").trim(); if (t) { send("dr:guess", t); drafts.drmsg = ""; const i = $("#drmsg"); if (i) i.value = ""; } return; }
  if (f === "oclue" || f === "guess") {
    const id = f === "oclue" ? "clue" : "gw", w = oneWord(drafts[id] || "");
    if (!w) { err = f === "oclue" ? "Écris un indice." : "Écris un mot."; return render(); }
    socket.emit(f === "oclue" ? "clue" : "guess", w, r => { if (r && r.error) err = esc(r.error); else { drafts[id] = ""; err = ""; } render(); });
  }
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.type === "checkbox") return; const act = b.dataset.act; err = "";
  if (["leave", "lsetup", "olobby"].includes(act) || (act === "imp" && (mode === "local" || mode === "online"))) goBack = true;
  if (act === "ctamenu") { ctaToggle(); return; }
  if (act === "ctago") { ctaGo(b.dataset.k); return; }
  if (act === "menu") { leaveOnline(); mode = "hub"; render(); }
  if (act === "back") { if (mode !== "hub") { try { history.back(); } catch (x) { leaveOnline(); mode = "hub"; render(); } } }
  if (act === "rulesopen") { openRules(b.dataset.g); return; }
  if (act === "rulesclose") { closeRules(); return; }
  if (act === "rules") {
    if (mode === "online" && S) { peek = true; rulesGame = ["wk", "bk", "uno", "dr", "mn", "mc", "ta"].includes(S.kind) ? S.kind : "imp"; mode = "rules"; render(); }
    else if (!(mode === "rules" && peek)) { leaveOnline(); mode = "rules"; render(); }
  }
  if (act === "backroom") { peek = false; mode = "online"; render(); }
  if (act === "imp") { leaveOnline(); mode = "imp"; render(); }
  if (act === "create") enter(null);
  if (act === "leave") { const k = S && S.kind; leaveOnline(); mode = ["wk", "bk", "uno", "dr", "mn", "mc", "ta"].includes(k) ? k : "imp"; render(); }
  if (act === "ostart") send("start");
  if (act === "olobby") send("lobby");
  if (act === "okind") { err = ""; gpOpen = false; send("kind", b.dataset.k); }
  if (act === "gpopen") { gpOpen = !gpOpen; render(); }
  if (act === "ovote") { const id = b.dataset.id; vsel.imp = vsel.imp === id ? null : id; if (vsel.white === id) vsel.white = null; err = ""; render(); }
  if (act === "ovotew") { const id = b.dataset.id; vsel.white = vsel.white === id ? null : id; if (vsel.imp === id) vsel.imp = null; err = ""; render(); }
  if (act === "ovalid") socket.emit("voteall", { imp: vsel.imp, white: vsel.white }, r => { err = r && r.error ? esc(r.error) : ""; render(); });
  if (WK.click(act, b) || BK.click(act, b) || UN.click(act, b) || DR.click(act, b) || MN.click(act, b) || MC.click(act, b) || TA.click(act, b)) return;
  if (act === "ta") { leaveOnline(); mode = "ta"; render(); }
  if (act === "tacreate") enter(null, "ta");
  if (act === "dr") { leaveOnline(); mode = "dr"; render(); }
  if (act === "drcreate") enter(null, "dr");
  if (act === "mn") { leaveOnline(); mode = "mn"; render(); }
  if (act === "mncreate") enter(null, "mn");
  if (act === "mc") { leaveOnline(); mode = "mc"; render(); }
  if (act === "mccreate") enter(null, "mc");
  if (act === "uno") { leaveOnline(); mode = "uno"; render(); }
  if (act === "unocreate") enter(null, "uno");
  if (act === "bk") { leaveOnline(); mode = "bk"; render(); }
  if (act === "bkcreate") enter(null, "bk");
  if (act === "herogo") { const i = +b.dataset.i; if (i !== heroIdx) heroShow(i, i > heroIdx ? "next" : "prev"); return; }
  if (act === "wk") { leaveOnline(); mode = "wk"; render(); }
  if (act === "wkcreate") enter(null, "wk");
  if (act === "rulesgame") {
    // Changement de jeu dans les règles : glissement latéral, comme entre les onglets du menu.
    if (rulesGame === b.dataset.g) return;
    const ORD = ["imp", "wk", "bk", "uno", "dr", "mn", "mc", "ta"], dir = ORD.indexOf(b.dataset.g) > ORD.indexOf(rulesGame) ? "next" : "prev", body = document.querySelector(".rulesbody");
    rulesGame = b.dataset.g;
    const ind = document.querySelector(".segind"); if (ind) ind.style.transform = `translateX(${ORD.indexOf(rulesGame) * 100}%)`;
    document.querySelectorAll(".seg2 button").forEach(x => { const on = x.dataset.g === rulesGame; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
    const tok = (window.__rulesTok = (window.__rulesTok || 0) + 1);
    const done = () => {
      if (tok !== window.__rulesTok) return;
      paint();
      const nb = document.querySelector(".rulesbody"); if (nb && !reduced()) { void nb.offsetWidth; nb.classList.add("slide-" + dir); }
    };
    if (body && !reduced()) { body.classList.add("out-" + dir); setTimeout(done, 260); } else done();
    return;
  }
  if (act === "invite") copyInvite();
  if (act === "noinvite") { inviteCode = ""; render(); }
  if (act === "avtoggle") { pickAv = !pickAv; previewAv = null; render(); if (pickAv) requestAnimationFrame(() => { const e = document.querySelector(".scr.cur .avpreview"); if (e) e.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); }); }
  if (act === "avpick") { previewAv = b.dataset.av; render(); }
  if (act === "avapply" && previewAv) { myAv = previewAv; store.set("imp-av", myAv); pickAv = false; previewAv = null; send("avatar", myAv); render(); }
  if (act === "avcancel") { pickAv = false; previewAv = null; render(); }
  if (act === "customclear") send("custom", null);
  if (act === "cat" || act === "catgrp") {
    const list = act === "cat" ? [b.dataset.c] : (catGroups().find(g => g[0] === b.dataset.g) || [0, []])[1];
    if (mode === "local") {
      const on = act === "cat" ? !(localCats || allCats()).includes(b.dataset.c) : b.dataset.on === "1";
      localCats = toggleCats(localCats, list, on); store.set("imp-cats", JSON.stringify(localCats)); render();
    } else if (mode === "online" && S && S.isHost) {
      const on = act === "cat" ? !(S.opt.cats || allCats()).includes(b.dataset.c) : b.dataset.on === "1";
      const c = toggleCats(S.opt.cats, list, on); if (c) send("opt", { cats: c });
    }
  }
  if (act === "local") { mode = "local"; L = L || { sc: {}, step: "setup" }; if (!L.d) L.step = "setup"; render(); }
  if (act === "rmname") { names.splice(+b.dataset.i, 1); store.set("imp-names", JSON.stringify(names)); render(); }
  if (act === "lstart") { if (names.length >= 3) { localStart(); render(); } }
  if (act === "lsetup") { L = Object.assign(L || { sc: {} }, { step: "setup", d: null }); render(); }
  if (act === "lshow") { L.show = true; render(); }
  if (act === "lnext") { L.show = false; L.i++; if (L.i >= names.length) { L.step = "clues"; L.t = 0; startTimer(40000, 40000); } render(); }
  if (act === "lvote") {
    const i = +b.dataset.i;
    if (L.step === "vote") { L.out = i; if (L.d.white != null) L.step = "vote2"; else localScore(); }
    else if (L.step === "vote2") { L.outW = i; L.step = "guess"; }
    render();
  }
});
// Menu « Créer une partie » de l'en-tête : on tape son pseudo, on choisit le jeu, et la partie est créée tout de suite.
function ctaToggle(open) {
  const m = $("#ctamenu"), btn = document.querySelector('[data-act="ctamenu"]'); if (!m) return;
  if (open === undefined) open = !m.classList.contains("open");
  if (open === m.classList.contains("open")) return;
  m.classList.toggle("open", open); if (btn) btn.setAttribute("aria-expanded", open);
  if (open) {
    const i = $("#ctapseudo"); i.value = drafts.pseudo || ""; m.querySelector(".ctaerr").hidden = true;
    setTimeout(() => (i.value.trim() ? m.querySelector("[data-act=ctago]") : i).focus(), 60);
  }
}
function ctaGo(kind) {
  const m = $("#ctamenu"), e = m.querySelector(".ctaerr"), i = $("#ctapseudo"), name = i.value.trim().slice(0, 16);
  const say = t => { e.textContent = t; e.hidden = false; };
  if (!name) { say("Choisis d'abord un pseudo."); i.focus(); return; }
  if (!socket || !socket.connected) return say("Pas de connexion au serveur. Réessaie dans quelques secondes.");
  drafts.pseudo = name; ctaToggle(false); leaveOnline(); err = "";
  mode = kind; enter(null, kind === "imp" ? undefined : kind);
}
document.addEventListener("click", e => { if (!e.target.closest(".ctawrap")) ctaToggle(false); });
document.addEventListener("input", e => { if (e.target.id === "ctapseudo") $("#ctamenu .ctaerr").hidden = true; });
document.addEventListener("keydown", e => {
  if (!e.target.closest || !e.target.closest(".ctawrap")) return;
  if (e.key === "Escape") { ctaToggle(false); document.querySelector('[data-act="ctamenu"]').focus(); }
  if (e.key === "Enter" && e.target.id === "ctapseudo") { e.preventDefault(); const f = $("#ctamenu [data-act=ctago]"); if (f) f.focus(); }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const l = [...document.querySelectorAll("#ctamenu [data-act=ctago]")], k = l.indexOf(document.activeElement);
    e.preventDefault();
    l[k < 0 ? 0 : (k + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus();
  }
});

render();
}

// En-tête qui se cache en descendant et revient en remontant.
(() => {
  let lastY = scrollY, ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, top = document.querySelector(".top");
      if (top && Math.abs(y - lastY) > 6) { top.classList.toggle("away", y > lastY && y > 80); lastY = y; }
      if (y < 10 && top) top.classList.remove("away");
      ticking = false;
    });
  }, { passive: true });
})();

// ---------- Alerte « à toi de jouer » : petit tremblement de l'écran + son doux ----------
let lastTurnKey = null, actx = null, lowShakeKey = null;
function shake() { const m = document.querySelector("main"); if (m && !matchMedia("(prefers-reduced-motion: reduce)").matches) { m.classList.remove("turnshake"); void m.offsetWidth; m.classList.add("turnshake"); } }
function turnKey(st) {
  const g = st && st.game, me = st && st.me;
  if (!g) return null;
  if (st.kind === "wk") {
    if (g.phase === "bid" && g.inGame && !(g.players.find(p => p.pid === me) || {}).hasBid) return "wkb" + g.id + g.round;
    if (g.phase === "play" && g.turn === me) return "wkp" + g.id + g.round + "-" + g.trickNo + "-" + g.trick.length;
    if (g.phase === "power" && g.pending && g.pending.pid === me) return "wkw" + g.id + g.round + g.trickNo;
    if (g.phase === "geant" && g.geant && g.geant.mine) return "wkg" + g.id + g.round;
    return null;
  }
  if (st.kind === "bk") return g.mine ? "bk" + g.id + "-" + g.moveNo : null;
  if (st.kind === "dr") return g.phase === "choose" && g.chooser ? "dr" + g.tid : null;
  if (st.kind === "ta") return g.turn === me ? "ta" + g.id + g.deals + g.phase + "-" + g.trickNo : null;
  if (st.kind === "mc") return g.phase === "type" && g.player === me ? "mc" + g.id + "-" + g.turn : null;
  if (st.kind === "uno") return g.phase === "play" && g.turn === me ? "un" + g.id + g.round + "-" + g.deck + "-" + g.top + "-" + g.stack : null;
  if (g.phase === "clues" && g.cur === me) return "im" + g.round + "-" + me;
  if (g.phase === "vote") return "imv" + g.round;
  return null;
}
function chime() {
  if (window.WG_MUTED) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime, out = actx.createGain(); out.gain.value = .14; out.connect(actx.destination);
    [[659.25, 0], [987.77, .14], [1318.5, .28]].forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(out);
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.8, t + d + .03); g.gain.exponentialRampToValueAtTime(.001, t + d + 1.1);
      o.start(t + d); o.stop(t + d + 1.2);
    });
  } catch (e) {}
}
function turnAlert(st) {
  const k = turnKey(st);
  if (k && k !== lastTurnKey) {
    chime(); shake();
  }
  lastTurnKey = k;
}
// Les navigateurs n'autorisent le son qu'après un premier geste : on prépare l'audio au premier clic.
addEventListener("pointerdown", () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }, { once: true });
