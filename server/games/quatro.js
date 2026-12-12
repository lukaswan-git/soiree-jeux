// Règles de Wajin Quatro (jeu d'alignement : on fait tomber des pions, le premier qui en aligne 4 gagne), côté serveur.
// 2 à 6 joueurs : la grille grandit avec le nombre de joueurs.
// Règle maison (cochée par défaut dans le salon) : une bombe par joueur et par partie pour faire exploser un pion adverse.

const MIN_PLAYERS = 2, MAX_PLAYERS = 6;
const TURN_MS = 15000;
// Nombre de joueurs -> [colonnes, lignes]
const SIZES = { 2: [7, 6], 3: [9, 7], 4: [11, 8], 5: [13, 9], 6: [15, 10] };
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

function newGame(room) {
  const players = room.players.filter(p => p.on).map(p => p.pid);
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) return false;
  const order = players.sort(() => Math.random() - .5);
  const [cols, rows] = SIZES[order.length];
  const bombOn = !(room.q4Opt && room.q4Opt.bomb === false);
  room.q4 = {
    id: Date.now().toString(36), order, cols, rows, board: Array.from({ length: rows }, () => Array(cols).fill(-1)),
    bombOn, bombs: order.map(() => bombOn), turn: 0, moveNo: 1, last: null, phase: "play", winner: null, line: null, deadline: Date.now() + TURN_MS
  };
  if (!room.q4sc) room.q4sc = {};
  return true;
}

// Toutes les lignes de 4 (ou plus) d'un joueur passant par la case (c, r).
function linesAt(Q, c, r) {
  const p = Q.board[r][c];
  if (p < 0) return [];
  const out = [];
  for (const [dc, dr] of DIRS) {
    const cells = [[c, r]];
    for (const s of [1, -1]) {
      let x = c + dc * s, y = r + dr * s;
      while (x >= 0 && y >= 0 && x < Q.cols && y < Q.rows && Q.board[y][x] === p) { cells.push([x, y]); x += dc * s; y += dr * s; }
    }
    if (cells.length >= 4) out.push(cells);
  }
  return out;
}
// Après une explosion, les pions retombent : on cherche les alignements partout sur la grille.
function allLines(Q) {
  const per = {};
  for (let r = 0; r < Q.rows; r++) for (let c = 0; c < Q.cols; c++) for (const l of linesAt(Q, c, r)) {
    const p = Q.board[r][c];
    if (!per[p]) per[p] = new Map();
    for (const [x, y] of l) per[p].set(x + "," + y, [x, y]);
  }
  return per;
}

function win(room, p, cells) {
  const Q = room.q4;
  Q.phase = "end"; Q.winner = Q.order[p]; Q.line = cells; Q.deadline = 0;
  room.q4sc[Q.winner] = (room.q4sc[Q.winner] || 0) + 1;
}
function next(Q) {
  if (Q.board[0].every(v => v >= 0)) { Q.phase = "end"; Q.winner = null; Q.deadline = 0; return; }
  Q.turn = (Q.turn + 1) % Q.order.length; Q.moveNo++; Q.deadline = Date.now() + TURN_MS;
}

function doDrop(room, c, auto) {
  const Q = room.q4, p = Q.turn;
  let r = Q.rows - 1;
  while (r >= 0 && Q.board[r][c] >= 0) r--;
  Q.board[r][c] = p;
  Q.last = { type: "drop", c, r, p, auto: !!auto, n: Q.moveNo };
  const lines = linesAt(Q, c, r);
  if (lines.length) return win(room, p, [].concat(...lines));
  next(Q);
}

function drop(room, pid, col) {
  const Q = room.q4;
  if (!Q || Q.phase !== "play" || Q.order[Q.turn] !== pid) return "Ce n'est pas ton tour.";
  const c = Number(col);
  if (!Number.isInteger(c) || c < 0 || c >= Q.cols) return "Colonne inconnue.";
  if (Q.board[0][c] >= 0) return "Cette colonne est pleine.";
  doDrop(room, c, false);
  return null;
}

// Bombe : à la place de jouer, on fait exploser un pion adverse ; les pions du dessus retombent d'une case.
function bomb(room, pid, d) {
  const Q = room.q4;
  if (!Q || Q.phase !== "play" || Q.order[Q.turn] !== pid) return "Ce n'est pas ton tour.";
  const p = Q.turn;
  if (!Q.bombOn || !Q.bombs[p]) return "Tu n'as plus de bombe.";
  const c = Number(d && d.c), r = Number(d && d.r);
  if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || r < 0 || c >= Q.cols || r >= Q.rows) return "Case inconnue.";
  const v = Q.board[r][c];
  if (v < 0) return "Il n'y a pas de pion ici.";
  if (v === p) return "Choisis un pion adverse.";
  for (let y = r; y > 0; y--) Q.board[y][c] = Q.board[y - 1][c];
  Q.board[0][c] = -1;
  Q.bombs[p] = false;
  let fell = 0;
  for (let y = r; y >= 0 && Q.board[y][c] >= 0; y--) fell++;
  Q.last = { type: "bomb", c, r, p, hit: v, fell, n: Q.moveNo };
  // Des pions qui retombent peuvent former un alignement : le poseur de la bombe gagne s'il en a un,
  // sinon le premier joueur concerné dans l'ordre du jeu.
  const per = allLines(Q);
  for (let k = 0; k < Q.order.length; k++) {
    const q = (p + k) % Q.order.length;
    if (per[q]) return win(room, q, [...per[q].values()]), null;
  }
  next(Q);
  return null;
}

// Temps écoulé : le pion tombe dans une colonne au hasard.
function timeout(room) {
  const Q = room.q4;
  if (!Q || Q.phase !== "play") return;
  const free = [];
  for (let c = 0; c < Q.cols; c++) if (Q.board[0][c] < 0) free.push(c);
  if (!free.length) return next(Q);
  doDrop(room, free[Math.floor(Math.random() * free.length)], true);
}

function setOpt(room, d) {
  if (!room.q4Opt) room.q4Opt = { bomb: true };
  if (typeof d.bomb === "boolean") room.q4Opt.bomb = d.bomb;
}

function view(room, pid) {
  const Q = room.q4, sc = room.q4sc || {};
  const bombOn = !(room.q4Opt && room.q4Opt.bomb === false);
  if (!Q) return { phase: "lobby", bombOn, sizes: SIZES };
  const P = id => room.players.find(p => p.pid === id) || {};
  return {
    phase: Q.phase, id: Q.id, cols: Q.cols, rows: Q.rows, board: Q.board, turn: Q.turn, moveNo: Q.moveNo, last: Q.last,
    winner: Q.winner, line: Q.line, bombOn: Q.bombOn, bombs: Q.bombs,
    players: Q.order.map((p, i) => ({ pid: p, name: P(p).name || "?", av: P(p).av, on: !!P(p).on, col: i, wins: sc[p] || 0 })),
    me: Q.order.indexOf(pid), mine: Q.phase === "play" && Q.order[Q.turn] === pid,
    left: Q.deadline ? Math.max(0, Q.deadline - Date.now()) : 0, total: TURN_MS
  };
}

module.exports = { newGame, drop, bomb, timeout, setOpt, view, SIZES, MIN_PLAYERS, MAX_PLAYERS, TURN_MS };
