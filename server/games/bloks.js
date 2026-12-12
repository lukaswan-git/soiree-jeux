// Règles de Wajin Bloks (jeu de placement de pièces inspiré du Blokus), côté serveur.
// Plateau 20 × 20, 4 couleurs, 21 pièces par couleur. 2 joueurs (2 couleurs chacun) ou 4 joueurs (1 couleur chacun).

const N = 20;
const TURN_MS = 40000;
// Roue d'échange : durée de l'animation (la roue tourne puis montre la pièce gagnée).
const SPIN_MS = 5600;
const COLORS = ["orange", "bleu", "violet", "vertbleu"];
const CORNERS = [[0, 0], [N - 1, 0], [N - 1, N - 1], [0, N - 1]];
// Les 21 pièces (1 à 5 carrés).
const PIECES = [
  [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1]], [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]
];

const norm = cells => {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const key = cells => norm(cells).map(c => c.join(",")).join(";");
// Les 8 orientations possibles (4 rotations × retournement), sans doublons.
const ORIENTS = PIECES.map(p => {
  const out = [], seen = new Set();
  let cur = p;
  for (let f = 0; f < 2; f++) {
    for (let r = 0; r < 4; r++) {
      cur = cur.map(([x, y]) => [-y, x]);
      const k = key(cur);
      if (!seen.has(k)) { seen.add(k); out.push(norm(cur)); }
    }
    cur = cur.map(([x, y]) => [-x, y]);
  }
  return out;
});
const ORIENT_KEYS = ORIENTS.map(os => new Set(os.map(o => key(o))));

const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

function canPlace(B, color, cells) {
  const first = !B.placed[color];
  let corner = false;
  for (const [x, y] of cells) {
    if (!inB(x, y) || B.board[y][x] !== -1) return false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inB(x + dx, y + dy) && B.board[y + dy][x + dx] === color) return false;
    if (first) { if (x === CORNERS[color][0] && y === CORNERS[color][1]) corner = true; }
    else for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (inB(x + dx, y + dy) && B.board[y + dy][x + dx] === color) corner = true;
  }
  return corner;
}

// Cases d'où une pièce peut partir : coin de départ, ou cases vides touchant la couleur par un coin seulement.
function anchors(B, color) {
  if (!B.placed[color]) return [CORNERS[color]];
  const out = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (B.board[y][x] !== -1) continue;
    let side = false, corner = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inB(x + dx, y + dy) && B.board[y + dy][x + dx] === color) side = true;
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (inB(x + dx, y + dy) && B.board[y + dy][x + dx] === color) corner = true;
    if (corner && !side) out.push([x, y]);
  }
  return out;
}

function hasMove(B, color) {
  const an = anchors(B, color);
  for (const pi of B.left[color]) for (const o of ORIENTS[pi]) for (const [ax, ay] of an) for (const [cx, cy] of o) {
    const cells = o.map(([x, y]) => [x - cx + ax, y - cy + ay]);
    if (canPlace(B, color, cells)) return true;
  }
  return false;
}

function newGame(room) {
  const players = room.players.filter(p => p.on).map(p => p.pid);
  if (players.length !== 2 && players.length !== 4) return false;
  const order = players.sort(() => Math.random() - .5);
  // 4 joueurs : une couleur chacun. 2 joueurs : couleurs 1 et 3 pour le premier, 2 et 4 pour le second (on alterne).
  const owner = order.length === 4 ? order.slice() : [order[0], order[1], order[0], order[1]];
  room.bk = {
    id: Date.now().toString(36), order, owner, board: Array.from({ length: N }, () => Array(N).fill(-1)),
    left: COLORS.map(() => PIECES.map((_, i) => i)), placed: COLORS.map(() => 0), out: COLORS.map(() => false),
    pal: (room.bkOpt && room.bkOpt.pal) || "sorbet", wheelOn: !(room.bkOpt && room.bkOpt.wheel === false), last: COLORS.map(() => null), lastMove: null, spun: COLORS.map(() => false), wheel: null, wres: null, turn: Math.floor(Math.random() * 4), moveNo: 1, phase: "play", deadline: Date.now() + TURN_MS
  };
  return true;
}

// Passe à la prochaine couleur qui peut encore jouer ; une couleur bloquée est éliminée pour le reste de la partie.
function advance(B) {
  for (let k = 1; k <= 4; k++) {
    const c = (B.turn + k) % 4;
    if (B.out[c]) continue;
    if (!hasMove(B, c)) {
      // Bloquée : dernière chance avec la roue d'échange (une seule fois par couleur), sinon éliminée.
      if (B.wheelOn && !B.spun[c] && B.left[c].length) { B.turn = c; B.moveNo++; B.wheel = { id: Date.now().toString(36) + c, color: c, step: "offer" }; B.deadline = Date.now() + TURN_MS; return; }
      B.out[c] = true; continue;
    }
    B.turn = c; B.moveNo++; B.deadline = Date.now() + TURN_MS;
    return;
  }
  B.phase = "end"; B.deadline = 0;
}

function place(room, pid, d) {
  const B = room.bk;
  if (!B || B.phase !== "play" || B.owner[B.turn] !== pid) return "Ce n'est pas ton tour.";
  if (B.wheel) return "La roue d'échange est en cours.";
  const pi = Number(d && d.piece), cells = d && Array.isArray(d.cells) ? d.cells.map(c => [Number(c[0]), Number(c[1])]) : null;
  const c = B.turn;
  if (!B.left[c].includes(pi) || !cells || cells.length !== PIECES[pi].length || cells.some(v => !Number.isInteger(v[0]) || !Number.isInteger(v[1]))) return "Pièce invalide.";
  if (!ORIENT_KEYS[pi].has(key(cells))) return "Forme invalide.";
  if (!canPlace(B, c, cells)) return B.placed[c] ? "La pièce doit toucher ta couleur par un coin, jamais par un côté." : "Ta première pièce doit couvrir ton coin de départ.";
  for (const [x, y] of cells) B.board[y][x] = c;
  B.left[c].splice(B.left[c].indexOf(pi), 1);
  B.placed[c]++; B.last[c] = pi; B.lastMove = { color: c, cells };
  if (!B.left[c].length) B.out[c] = true;
  advance(B);
  return null;
}

// Roue d'échange : le joueur bloqué donne une de ses pièces (give) et la roue tire une des 21 pièces du jeu.
function spin(room, pid, d) {
  const B = room.bk, W = B && B.wheel;
  if (!W || W.step !== "offer" || B.owner[W.color] !== pid) return "Pas de roue pour toi maintenant.";
  const give = Number(d && d.give);
  if (!B.left[W.color].includes(give)) return "Choisis une de tes pièces à échanger.";
  const win = Math.floor(Math.random() * PIECES.length);
  B.spun[W.color] = true;
  Object.assign(W, { step: "spin", give, win });
  B.deadline = Date.now() + SPIN_MS;
  return null;
}
// « J'arrête là » : la couleur est éliminée comme avant.
function refuse(room, pid) {
  const B = room.bk, W = B && B.wheel;
  if (!W || W.step !== "offer" || B.owner[W.color] !== pid) return "Pas de roue pour toi maintenant.";
  B.spun[W.color] = true; B.out[W.color] = true; B.wheel = null;
  advance(B);
  return null;
}
// Fin de l'animation : on échange la pièce, puis on joue dans le même tour si elle peut se poser.
function settleSpin(B) {
  const W = B.wheel, c = W.color, L = B.left[c];
  L.splice(L.indexOf(W.give), 1); L.push(W.win);
  B.wheel = null;
  const ok = hasMove(B, c);
  B.wres = { id: W.id, color: c, give: W.give, win: W.win, ok };
  if (ok) { B.deadline = Date.now() + TURN_MS; return; }
  B.out[c] = true;
  advance(B);
}

// Temps écoulé : le joueur passe son tour (il pourra rejouer au tour suivant).
// Roue proposée sans réponse = refus ; roue qui a fini de tourner = échange.
function timeout(room) {
  const B = room.bk;
  if (!B || B.phase !== "play") return;
  if (B.wheel && B.wheel.step === "spin") return settleSpin(B);
  if (B.wheel) { B.spun[B.wheel.color] = true; B.out[B.wheel.color] = true; B.wheel = null; }
  advance(B);
}

function scores(B) {
  const col = COLORS.map((_, c) => {
    const left = B.left[c].reduce((s, i) => s + PIECES[i].length, 0);
    let pts = -left;
    if (!left) { pts += 15; if (B.last[c] === 0) pts += 5; }
    return { left, pts };
  });
  const per = {};
  B.order.forEach(p => { per[p] = 0; });
  B.owner.forEach((p, c) => { per[p] += col[c].pts; });
  return { col, per };
}

function view(room, pid) {
  const B = room.bk;
  if (!B) return { phase: "lobby", pal: (room.bkOpt && room.bkOpt.pal) || "sorbet", wheelOn: !(room.bkOpt && room.bkOpt.wheel === false) };
  const P = id => room.players.find(p => p.pid === id) || {};
  const sc = scores(B);
  const v = {
    phase: B.phase, id: B.id, pal: B.pal, board: B.board, turn: B.turn, moveNo: B.moveNo, owner: B.owner, out: B.out, lastMove: B.lastMove,
    left: B.left, colors: COLORS, wheel: B.wheel, wres: B.wres, spun: B.spun, corners: CORNERS, two: B.order.length === 2,
    players: B.order.map(p => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, score: sc.per[p] })),
    colLeft: sc.col.map(c => c.left), colPts: sc.col.map(c => c.pts),
    left_ms: B.deadline ? Math.max(0, B.deadline - Date.now()) : 0, total: B.wheel && B.wheel.step === "spin" ? SPIN_MS : TURN_MS, mine: B.owner[B.turn] === pid && B.phase === "play" && !B.wheel
  };
  return v;
}

module.exports = { newGame, place, spin, refuse, timeout, SPIN_MS, view, PIECES, ORIENTS, canPlace, hasMove, anchors, N, COLORS, TURN_MS, scores };
