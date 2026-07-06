const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const setupEl = document.getElementById("setup");
const gameEl = document.getElementById("game");
const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const modeLabelEl = document.getElementById("mode-label");
const backBtn = document.getElementById("back-btn");
const resetBtn = document.getElementById("reset-btn");

let mode = null;
let board = Array(9).fill(null);
let currentPlayer = "X";
let gameOver = false;
let winningLine = null;
let cpuTimeout = null;

const MODE_LABELS = {
  pvp: "Two-player mode",
  cpu: "You (X) vs CPU (O)",
  cvc: "CPU vs CPU — sit back and watch",
};

function initBoard() {
  boardEl.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", `Cell ${i + 1}, empty`);
    cell.dataset.index = i;
    cell.addEventListener("click", () => handleCellClick(i));
    boardEl.appendChild(cell);
  }
}

function startGame(selectedMode) {
  mode = selectedMode;
  setupEl.classList.add("hidden");
  gameEl.classList.remove("hidden");
  modeLabelEl.textContent = MODE_LABELS[mode] ?? "";
  resetGame();
}

function clearCpuTimeout() {
  if (cpuTimeout !== null) {
    clearTimeout(cpuTimeout);
    cpuTimeout = null;
  }
}

function scheduleCpuMove() {
  clearCpuTimeout();
  cpuTimeout = setTimeout(cpuMove, 400);
}

function resetGame() {
  clearCpuTimeout();
  board = Array(9).fill(null);
  currentPlayer = "X";
  gameOver = false;
  winningLine = null;
  initBoard();
  updateStatus();
  if (mode === "cvc") {
    scheduleCpuMove();
  }
}

function backToMenu() {
  clearCpuTimeout();
  gameEl.classList.add("hidden");
  setupEl.classList.remove("hidden");
  mode = null;
}

function getWinner(b) {
  for (const line of WIN_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a], line };
    }
  }
  if (b.every((cell) => cell !== null)) {
    return { winner: "draw", line: null };
  }
  return null;
}

function updateStatus(message) {
  if (message) {
    statusEl.innerHTML = message;
    return;
  }

  if (gameOver) return;

  const label = currentPlayer === "X" ? "X" : "O";
  const className = currentPlayer === "X" ? "player-x" : "player-o";
  const prefix = mode === "cvc" ? "CPU " : "";
  statusEl.innerHTML = `${prefix}<span class="${className}">${label}</span>'s turn`;
}

function renderCell(index, player) {
  const cell = boardEl.children[index];
  cell.textContent = player;
  cell.classList.add(player.toLowerCase());
  cell.disabled = true;
  cell.setAttribute("aria-label", `Cell ${index + 1}, ${player}`);
}

function highlightWin(line) {
  for (const i of line) {
    boardEl.children[i].classList.add("win");
  }
}

function endGame(result) {
  gameOver = true;
  disableAllCells();

  if (result.winner === "draw") {
    statusEl.textContent = "It's a draw!";
    return;
  }

  winningLine = result.line;
  highlightWin(result.line);

  const winner = result.winner;
  const className = winner === "X" ? "player-x" : "player-o";

  if (mode === "cvc") {
    statusEl.innerHTML = `CPU <span class="${className}">${winner}</span> wins!`;
  } else if (mode === "cpu" && winner === "O") {
    statusEl.innerHTML = `<span class="${className}">CPU</span> wins!`;
  } else if (mode === "cpu" && winner === "X") {
    statusEl.innerHTML = `<span class="${className}">You</span> win!`;
  } else {
    statusEl.innerHTML = `<span class="${className}">${winner}</span> wins!`;
  }
}

function disableAllCells() {
  for (const cell of boardEl.children) {
    cell.disabled = true;
  }
}

function handleCellClick(index) {
  if (gameOver || board[index] !== null) return;
  if (mode === "cvc") return;
  if (mode === "cpu" && currentPlayer === "O") return;

  makeMove(index, currentPlayer);
}

function makeMove(index, player) {
  board[index] = player;
  renderCell(index, player);

  const result = getWinner(board);
  if (result) {
    endGame(result);
    return;
  }

  currentPlayer = player === "X" ? "O" : "X";
  updateStatus();

  if (!gameOver && (mode === "cvc" || (mode === "cpu" && currentPlayer === "O"))) {
    scheduleCpuMove();
  }
}

function cpuMove() {
  cpuTimeout = null;
  if (gameOver) return;

  const index = findBestMove(board, currentPlayer);
  makeMove(index, currentPlayer);
}

function findBestMove(b, player) {
  const isMaximizing = player === "O";
  let bestScore = isMaximizing ? -Infinity : Infinity;
  let bestMove = null;

  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue;

    b[i] = player;
    const score = minimax(b, 0, !isMaximizing);
    b[i] = null;

    if (isMaximizing ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }

  return bestMove;
}

function minimax(b, depth, isMaximizing) {
  const result = getWinner(b);
  if (result) {
    if (result.winner === "O") return 10 - depth;
    if (result.winner === "X") return depth - 10;
    return 0;
  }

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i] !== null) continue;
      b[i] = "O";
      best = Math.max(best, minimax(b, depth + 1, false));
      b[i] = null;
    }
    return best;
  }

  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue;
    b[i] = "X";
    best = Math.min(best, minimax(b, depth + 1, true));
    b[i] = null;
  }
  return best;
}

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => startGame(btn.dataset.mode));
});

backBtn.addEventListener("click", backToMenu);
resetBtn.addEventListener("click", resetGame);
