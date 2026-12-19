// Règles de Wajin Mot Caché (jeu de mots à deviner lettre par lettre), côté serveur.
// Une seule grille pour tout le monde. Le mot fait 6, 7 ou 8 lettres, la première est donnée.
// L'équipe (ou le joueur) qui a la main propose des mots ; dans une équipe, les deux coéquipiers alternent.
// Un mot valide mais faux n'est pas une faute : on continue sur la ligne suivante.
// Faute (mot inconnu, mauvaise longueur, mauvaise première lettre, temps écoulé) : la main passe à la suivante,
// qui reçoit une lettre bonus. 6 lignes au plus par mot. Trouvé à la 1re ligne = 60 points, puis 10 de moins par ligne.
// Chacun pour soi : tout le monde joue en même temps sur sa propre grille (même mot), le premier qui trouve marque.
// Là, une faute coûte seulement la ligne, sans lettre bonus. Le temps pour taper une ligne est réglé dans le salon.
const fs = require("fs");
const path = require("path");
const MOTS = require("../motcache-mots");

const DICO = new Set(fs.readFileSync(path.join(__dirname, "..", "motcache-dico.txt"), "utf8").split("\n").map(s => s.trim()).filter(Boolean));
for (const k in MOTS) for (const w of MOTS[k]) DICO.add(w.toUpperCase());

const LINES = 6, INTRO_MS = 2600, FAULT_MS = 2600, WON_MS = 5500, LOST_MS = 5500, LETTER_MS = 260;
const COUNTS = [5, 10, 15], TIMES = [10, 20, 30, 45, 60];
const MIN_TEAMS_PLAYERS = 4;

const up = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toUpperCase().replace(/[^A-Z]/g, "");
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const online = room => room.players.filter(p => p.on);
const isOn = (room, id) => !!(room.players.find(p => p.pid === id) || {}).on;

// ---------- Salon : mode, nombre de mots, teams ----------
function defaults(room) {
  room.mcOpt = room.mcOpt || { mode: "solo", count: 10, time: 20 };
  if (!["solo", "teams"].includes(room.mcOpt.mode)) room.mcOpt.mode = "solo";
  if (!COUNTS.includes(room.mcOpt.count)) room.mcOpt.count = 10;
  if (!TIMES.includes(room.mcOpt.time)) room.mcOpt.time = 20;
  room.mcTeam = room.mcTeam || {};
  return room.mcOpt;
}
function setOpt(room, d) {
  const o = defaults(room);
  if (["solo", "teams"].includes(d.mode)) o.mode = d.mode;
  if (COUNTS.includes(+d.count)) o.count = +d.count;
  if (TIMES.includes(+d.time)) o.time = +d.time;
}
// Une team de 2 pour chaque paire de joueurs du salon (4 joueurs = 2 teams, 6 = 3…), au moins 2 teams.
const teamCount = n => Math.max(2, Math.ceil(n / 2));
function cleanTeams(room) {
  defaults(room);
  const on = online(room), T = teamCount(on.length), ids = new Set(on.map(p => p.pid));
  for (const pid of Object.keys(room.mcTeam)) if (!ids.has(pid) || !(room.mcTeam[pid] < T)) delete room.mcTeam[pid];
  return T;
}
function joinTeam(room, pid, idx) {
  if (room.mc) return "La partie a déjà commencé.";
  const o = defaults(room);
  if (o.mode !== "teams") return "Le mode équipes n'est pas choisi.";
  const T = cleanTeams(room), i = Math.round(+idx);
  if (!(i >= 0 && i < T)) return "Team inconnue.";
  if (room.mcTeam[pid] === i) return null;
  if (Object.entries(room.mcTeam).filter(([p, t]) => t === i && p !== pid).length >= 2) return "Cette team est déjà complète.";
  room.mcTeam[pid] = i;
  return null;
}
// Pourquoi on ne peut pas encore lancer en mode équipes (null = c'est bon).
function teamsProblem(room) {
  const on = online(room), n = on.length, T = cleanTeams(room);
  if (n < MIN_TEAMS_PLAYERS) return `Il faut au moins ${MIN_TEAMS_PLAYERS} joueurs pour jouer en teams.`;
  if (n % 2) return "Il faut un nombre pair de joueurs pour jouer en teams.";
  if (on.some(p => room.mcTeam[p.pid] == null)) return "Chacun doit choisir sa team.";
  for (let t = 0; t < T; t++) if (on.filter(p => room.mcTeam[p.pid] === t).length !== 2) return "Chaque team doit avoir 2 joueurs.";
  return null;
}

// ---------- Partie ----------
function drawWords(room, n) {
  room.mcUsed = room.mcUsed || new Set();
  const out = [];
  for (let i = 0; i < n; i++) {
    const L = pick([6, 7, 8]);
    let pool = MOTS[L].filter(w => !room.mcUsed.has(w) && !out.includes(w.toUpperCase()));
    if (!pool.length) { for (const w of MOTS[L]) room.mcUsed.delete(w); pool = MOTS[L].filter(w => !out.includes(w.toUpperCase())); }
    const w = pick(pool);
    room.mcUsed.add(w); out.push(w.toUpperCase());
  }
  return out;
}

function newGame(room) {
  const o = defaults(room), on = online(room);
  if (!on.length) return "Il faut au moins 1 joueur.";
  let units;
  if (o.mode === "teams") {
    const err = teamsProblem(room);
    if (err) return err;
    const T = teamCount(on.length);
    units = Array.from({ length: T }, (_, t) => ({ id: "t" + t, team: t, members: shuffle(on.filter(p => room.mcTeam[p.pid] === t).map(p => p.pid)), k: 0 }));
  } else units = shuffle(on.map(p => ({ id: p.pid, members: [p.pid], k: 0 })));
  room.mc = { id: Date.now().toString(36), mode: o.mode, typeMs: o.time * 1000, units, sc: Object.fromEntries(units.map(u => [u.id, 0])), words: drawWords(room, o.count), w: -1, start0: Math.floor(Math.random() * units.length) };
  nextWord(room);
  return null;
}

function nextWord(room) {
  const D = room.mc;
  D.w++;
  if (D.w >= D.words.length) { D.phase = "end"; D.deadline = 0; D.player = null; return; }
  D.secret = D.words[D.w];
  D.rows = []; D.known = Array.from(D.secret, (c, i) => i === 0);
  D.hand = (D.start0 + D.w) % D.units.length;   // la main de départ tourne à chaque mot
  D.won = null; D.bonus = null; D.fault = null; D.draft = ""; D.player = null; D.race = null; D.winner = null;
  D.phase = "intro"; D.deadline = Date.now() + INTRO_MS;
}

// Joueur qui propose : dans la team qui a la main, les coéquipiers alternent (on saute un joueur absent).
function startTurn(room) {
  const D = room.mc, u = D.units[D.hand], n = u.members.length;
  let p = u.members[u.k % n];
  if (!isOn(room, p)) { const alt = u.members.find(x => isOn(room, x)); if (alt) p = alt; }
  D.player = p; D.draft = ""; D.bonus = null; D.fault = null;
  D.phase = "type"; D.turn = (D.turn || 0) + 1; D.deadline = Date.now() + D.typeMs;
}

// ---------- Chacun pour soi : tout le monde en même temps ----------
const racer = () => ({ rows: [], known: null, draft: "", deadline: 0 });
function startRace(room) {
  const D = room.mc, now = Date.now();
  D.race = D.race || {};
  for (const u of D.units) {
    const R = D.race[u.id] = D.race[u.id] || racer();
    R.known = R.known || Array.from(D.secret, (c, i) => i === 0);
    R.deadline = now + D.typeMs;
  }
  D.phase = "type"; D.player = null; D.turn = (D.turn || 0) + 1;
  raceDeadline(room);
}
const raceActive = (room, id) => { const R = room.mc.race[id]; return R && R.rows.length < LINES && isOn(room, id); };
// La minuterie de la partie se réveille à l'échéance la plus proche ; plus personne ne joue = mot perdu.
function raceDeadline(room) {
  const D = room.mc;
  const act = D.units.filter(u => raceActive(room, u.id));
  if (!act.length) { D.phase = "lost"; D.deadline = Date.now() + LOST_MS; return; }
  D.deadline = Math.min(...act.map(u => D.race[u.id].deadline));
}
function raceRow(room, pid, row) {
  const D = room.mc, R = D.race[pid];
  R.rows.push(row); R.draft = ""; R.deadline = Date.now() + D.typeMs;
}
function raceGuess(room, pid, text) {
  const D = room.mc, R = D.race[pid];
  if (!R || R.rows.length >= LINES) return "Tu n'as plus d'essai pour ce mot.";
  const t = up(text).slice(0, 12), L = D.secret.length;
  const bad = t.length !== L ? `Il faut un mot de ${L} lettres` : t[0] !== D.secret[0] ? `Le mot doit commencer par ${D.secret[0]}` : !DICO.has(t) ? "Mot inconnu du dictionnaire" : null;
  if (bad) { raceRow(room, pid, { w: t.slice(0, L), fault: bad, by: pid }); raceDeadline(room); return null; }
  const res = score(t, D.secret);
  raceRow(room, pid, { w: t, res, by: pid });
  res.forEach((r, i) => { if (r === 2) R.known[i] = true; });
  if (t === D.secret) {
    // Premier arrivé : on laisse sa ligne se dévoiler, puis le mot est à lui.
    D.winner = pid; D.after = "won";
    D.phase = "reveal"; D.deadline = Date.now() + L * LETTER_MS + 700;
    return null;
  }
  raceDeadline(room);
  return null;
}
function raceTimeout(room) {
  const D = room.mc, now = Date.now();
  for (const u of D.units) if (raceActive(room, u.id) && D.race[u.id].deadline <= now + 50) raceRow(room, u.id, { w: D.race[u.id].draft, fault: "Temps écoulé", by: u.id });
  raceDeadline(room);
}

// Résultat d'une ligne : 2 = bien placée, 1 = présente ailleurs, 0 = absente (les doublons sont comptés juste).
function score(guess, secret) {
  const res = Array(secret.length).fill(0), left = {};
  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) res[i] = 2;
    else left[secret[i]] = (left[secret[i]] || 0) + 1;
  }
  for (let i = 0; i < secret.length; i++) if (res[i] !== 2 && left[guess[i]] > 0) { res[i] = 1; left[guess[i]]--; }
  return res;
}

function guess(room, pid, text) {
  const D = room.mc;
  if (!D || D.phase !== "type") return "Ce n'est pas le moment de proposer.";
  if (D.race) return raceGuess(room, pid, text);
  if (pid !== D.player) return "Ce n'est pas à toi de proposer.";
  const t = up(text).slice(0, 12), L = D.secret.length;
  if (t.length !== L) return fault(room, `Il faut un mot de ${L} lettres`, t);
  if (t[0] !== D.secret[0]) return fault(room, `Le mot doit commencer par ${D.secret[0]}`, t);
  if (!DICO.has(t)) return fault(room, "Mot inconnu du dictionnaire", t);
  const res = score(t, D.secret), u = D.units[D.hand];
  D.rows.push({ w: t, res, by: pid, u: D.hand });
  res.forEach((r, i) => { if (r === 2) D.known[i] = true; });
  u.k++;
  D.draft = "";
  D.after = t === D.secret ? "won" : D.rows.length >= LINES ? "lost" : "next";
  D.phase = "reveal"; D.deadline = Date.now() + L * LETTER_MS + 700;
  return null;
}

// Faute : la ligne est perdue, la main passe à la team (ou au joueur) suivante, qui reçoit une lettre bonus.
function fault(room, why, t) {
  const D = room.mc, u = D.units[D.hand];
  D.rows.push({ w: up(t || "").slice(0, D.secret.length), fault: why, by: D.player, u: D.hand });
  u.k++;
  D.draft = ""; D.player = null;
  if (D.rows.length >= LINES) { D.phase = "lost"; D.deadline = Date.now() + LOST_MS; D.fault = { why }; return null; }
  const from = D.hand;
  D.hand = (D.hand + 1) % D.units.length;
  // Lettre bonus, sauf s'il n'en reste plus que deux à trouver (on ne donne pas le mot).
  const hidden = D.known.map((k, i) => k ? -1 : i).filter(i => i >= 0);
  D.bonus = hidden.length > 2 ? pick(hidden) : null;
  if (D.bonus != null) D.known[D.bonus] = true;
  D.fault = { why, from, to: D.hand };
  D.phase = "fault"; D.deadline = Date.now() + FAULT_MS;
  return null;
}

function timeout(room) {
  const D = room.mc;
  if (!D) return;
  if (D.phase === "intro" && D.mode === "solo") return startRace(room);
  if (D.phase === "intro" || D.phase === "fault") return startTurn(room);
  if (D.phase === "type" && D.race) return raceTimeout(room);
  if (D.phase === "type") return fault(room, "Temps écoulé", D.draft);
  if (D.phase === "reveal") {
    if (D.after === "won") {
      const rows = D.race ? D.race[D.winner].rows : D.rows, ui = D.race ? D.units.findIndex(u => u.id === D.winner) : D.hand;
      const pts = Math.max(10, 60 - 10 * (rows.length - 1)), u = D.units[ui];
      D.sc[u.id] = (D.sc[u.id] || 0) + pts;
      D.won = { u: ui, pts, by: rows[rows.length - 1].by, line: rows.length };
      D.phase = "won"; D.deadline = Date.now() + WON_MS; D.player = null;
      return;
    }
    if (D.after === "lost") { D.phase = "lost"; D.deadline = Date.now() + LOST_MS; D.player = null; return; }
    return startTurn(room);
  }
  if (D.phase === "won" || D.phase === "lost") return nextWord(room);
}

// À chaque mise à jour : en mode chacun pour soi, un nouveau venu entre dans la rotation.
function check(room) {
  const D = room.mc;
  if (!D || D.mode !== "solo" || D.phase === "end") return;
  for (const p of room.players) if (p.on && !D.units.some(u => u.members.includes(p.pid))) { D.units.push({ id: p.pid, members: [p.pid], k: 0 }); D.sc[p.pid] = 0; }
  if (D.race && D.phase === "type") {
    for (const u of D.units) if (!D.race[u.id]) D.race[u.id] = Object.assign(racer(), { known: Array.from(D.secret, (c, i) => i === 0), deadline: Date.now() + D.typeMs });
    raceDeadline(room);   // un joueur parti ne bloque pas la fin du mot
  }
}

// Lettres tapées en direct par le joueur qui a la main (relayées aux autres sans renvoyer tout l'état).
function draft(room, pid, t) {
  const D = room.mc;
  if (D && D.race && D.phase === "type" && D.race[pid]) { D.race[pid].draft = up(t).slice(0, D.secret.length); return null; }   // brouillon gardé pour soi
  if (!D || D.phase !== "type" || pid !== D.player) return null;
  D.draft = up(t).slice(0, D.secret.length);
  return { turn: D.turn, t: D.draft };
}

const inGame = (room, pid) => !!(room.mc && room.mc.units.some(u => u.members.includes(pid)));

// ---------- Ce que voit chaque joueur ----------
function view(room, pid) {
  const o = defaults(room), D = room.mc;
  const Pl = id => room.players.find(p => p.pid === id) || {};
  const pv = id => ({ pid: id, name: Pl(id).name || "?", av: Pl(id).av, on: !!Pl(id).on });
  if (!D) {
    const on = online(room), T = cleanTeams(room);
    return {
      phase: "lobby", opt: o, counts: COUNTS, times: TIMES, n: on.length,
      teams: Array.from({ length: T }, (_, t) => on.filter(p => room.mcTeam[p.pid] === t).map(p => pv(p.pid))),
      problem: o.mode === "teams" ? teamsProblem(room) : null
    };
  }
  const shown = ["won", "lost", "end"].includes(D.phase);
  const out = {
    phase: D.phase, id: D.id, mode: D.mode, w: D.w, n: D.words.length, lines: LINES, letterMs: LETTER_MS,
    len: D.secret ? D.secret.length : 0, first: D.secret ? D.secret[0] : "",
    rows: D.rows || [], hand: D.hand, player: D.player, turn: D.turn || 0, draft: D.draft || "",
    known: D.secret ? D.known.map((k, i) => k ? D.secret[i] : null) : [],
    bonus: D.phase === "fault" ? D.bonus : null, fault: D.fault, won: D.won,
    secret: shown && D.secret ? D.secret : null,
    left: D.deadline ? Math.max(0, D.deadline - Date.now()) : 0,
    total: { type: D.typeMs, intro: INTRO_MS, fault: FAULT_MS, won: WON_MS, lost: LOST_MS, reveal: D.secret ? D.secret.length * LETTER_MS + 700 : 0 }[D.phase] || 0,
    units: D.units.map(u => ({ id: u.id, team: u.team, members: u.members.map(pv), score: D.sc[u.id] || 0 })),
    myUnit: D.units.findIndex(u => u.members.includes(pid))
  };
  if (D.mode === "solo" && D.phase !== "end") raceView(room, pid, out);   // aussi pendant l'annonce du mot : pas de « tour » en chacun pour soi
  if (process.env.MC_TEST && D.secret) out.test = D.secret;
  return out;
}

// Chacun pour soi : je vois ma grille ; des autres, seulement les couleurs de leurs lignes (pas les lettres).
// Quand quelqu'un trouve, tout le monde voit sa grille.
function raceView(room, pid, out) {
  const D = room.mc, RC = D.race || {}, me = RC[pid], shownId = (D.phase === "reveal" || D.phase === "won") && D.winner ? D.winner : pid, R = RC[shownId] || me;
  out.race = true;
  out.myUnit = D.units.findIndex(u => u.id === pid);
  out.hand = D.units.findIndex(u => u.id === shownId);
  out.player = null; out.draft = "";
  out.rows = R ? R.rows : [];
  if (R && R.known) out.known = R.known.map((k, i) => k ? D.secret[i] : null);
  out.active = D.phase === "type" && !!me && me.rows.length < LINES;
  out.turn = D.w + ":" + (me ? me.rows.length : 0);
  if (D.phase === "type") out.left = out.active ? Math.max(0, me.deadline - Date.now()) : 0;
  out.progress = D.units.map(u => { const X = RC[u.id]; return X ? X.rows.map(r => r.fault ? "x" : r.res.join("")) : []; });
}

module.exports = { newGame, timeout, check, guess, draft, view, setOpt, joinTeam, defaults, inGame, score, MAX_PLAYERS: 12 };
