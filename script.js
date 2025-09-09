// Sentient vs Dobby Checkers
// Optimized for smooth performance and clear gameplay

const boardElement = document.getElementById("board");
const startBtn = document.getElementById("startBtn");
const startScreen = document.getElementById("startScreen");
const gameContainer = document.getElementById("gameContainer");
const endScreen = document.getElementById("endScreen");
const winnerText = document.getElementById("winnerText");
const restartBtn = document.getElementById("restartBtn");
const flipBtn = document.getElementById("flipBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

let board = [];
let currentPlayer = "sentient";
let selected = null;
let flipped = false;
let sentientScore = 0;
let dobbyScore = 0;
let vsComputer = true;


startBtn.addEventListener("click", () => {
  startScreen.style.display = "none";
  gameContainer.style.display = "block";
  setupBoard();
  renderBoard();
  drawPieces();
});

restartBtn.addEventListener("click", restartGame);
if (playAgainBtn) playAgainBtn.addEventListener("click", restartGame);
flipBtn.addEventListener("click", () => {
  flipped = !flipped;
  board.reverse().forEach(row => row.reverse());
  drawPieces();
});

function setupBoard() {
  board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 8; x++) {
      if ((x + y) % 2 === 1) board[y][x] = { player: "dobby", king: false };
    }
  }

  for (let y = 5; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if ((x + y) % 2 === 1) board[y][x] = { player: "sentient", king: false };
    }
  }

  currentPlayer = "sentient";
  sentientScore = dobbyScore = 0;
  document.getElementById("SentientScore").textContent = 0;
  document.getElementById("DobbyScore").textContent = 0;
  document.getElementById("turnPlayer").textContent = "Sentient";
  selected = null;
}


function renderBoard() {
  boardElement.innerHTML = "";
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const cell = document.createElement("div");
      cell.className = "cell " + ((x + y) % 2 === 0 ? "light" : "dark");
      cell.dataset.x = x;
      cell.dataset.y = y;
      cell.addEventListener("click", () => onCellClick(x, y));
      boardElement.appendChild(cell);
    }
  }
}


function drawPieces() {
  const cells = boardElement.querySelectorAll(".cell");
  cells.forEach(cell => (cell.innerHTML = ""));

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const piece = board[y][x];
      if (!piece) continue;
      const dot = document.createElement("div");
      dot.className = "dot piece " + piece.player;
      if (piece.king) dot.classList.add("king");
      const cell = boardElement.querySelector(
        `.cell[data-x="${x}"][data-y="${y}"]`
      );
      if (cell) cell.appendChild(dot);
    }
  }

  document.getElementById("turnPlayer").textContent =
    capitalize(currentPlayer);
}


function onCellClick(x, y) {
  if (vsComputer && currentPlayer === "dobby") return;

  const piece = board[y][x];

  if (selected) {
    const [sx, sy] = selected;
    const moves = getValidMoves(sx, sy);
    const move = moves.find(m => m.x === x && m.y === y);
    if (move) {
      makeMove(sx, sy, x, y, move.capture);
    }
    selected = null;
    drawPieces();
    return;
  }

  if (piece && piece.player === currentPlayer) {
    selected = [x, y];
    highlightMoves(x, y);
  }
}


function highlightMoves(x, y) {
  boardElement
    .querySelectorAll(".cell")
    .forEach(c => c.classList.remove("highlight", "possible"));

  const moves = getValidMoves(x, y);
  const selCell = boardElement.querySelector(
    `.cell[data-x="${x}"][data-y="${y}"]`
  );
  if (selCell) selCell.classList.add("highlight");

  moves.forEach(m => {
    const c = boardElement.querySelector(
      `.cell[data-x="${m.x}"][data-y="${m.y}"]`
    );
    if (c) c.classList.add("possible");
  });
}

function getValidMoves(x, y) {
  const piece = board[y][x];
  if (!piece) return [];
  const dir = piece.player === "sentient" ? -1 : 1;
  const dirs = piece.king ? [1, -1] : [dir];
  const moves = [];

  dirs.forEach(d => {
    [-1, 1].forEach(dx => {
      const nx = x + dx,
        ny = y + d;
      if (inBounds(nx, ny)) {
        if (!board[ny][nx]) moves.push({ x: nx, y: ny });
        else if (board[ny][nx].player !== piece.player) {
          const cx = nx + dx,
            cy = ny + d;
          if (inBounds(cx, cy) && !board[cy][cx])
            moves.push({
              x: cx,
              y: cy,
              capture: { x: nx, y: ny, player: board[ny][nx].player }
            });
        }
      }
    });
  });

  return moves;
}

function inBounds(x, y) {
  return x >= 0 && x < 8 && y >= 0 && y < 8;
}

function makeMove(sx, sy, tx, ty, captured) {
  const piece = board[sy][sx];
  board[sy][sx] = null;
  board[ty][tx] = piece;

  if (captured) {
    board[captured.y][captured.x] = null;
    if (captured.player === "sentient") {
      sentientScore++;
      document.getElementById("SentientScore").textContent = sentientScore;
    } else {
      dobbyScore++;
      document.getElementById("DobbyScore").textContent = dobbyScore;
    }
  }

  if (
    (piece.player === "sentient" && ty === 0) ||
    (piece.player === "dobby" && ty === 7)
  )
    piece.king = true;

  currentPlayer = currentPlayer === "sentient" ? "dobby" : "sentient";
  drawPieces();

  if (checkGameOver()) return;


  if (vsComputer && currentPlayer === "dobby") {
    setTimeout(computerMove, 800);
  }
}


function computerMove() {
  const allMoves = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const p = board[y][x];
      if (p && p.player === "dobby") {
        const moves = getValidMoves(x, y);
        moves.forEach(m => allMoves.push({ from: [x, y], to: m }));
      }
    }
  }

  if (allMoves.length === 0) {
    endGame("Sentient Wins! (Dobby has no moves)");
    return;
  }

  const captureMoves = allMoves.filter(m => m.to.capture);
  const chosen =
    captureMoves.length > 0
      ? captureMoves[Math.floor(Math.random() * captureMoves.length)]
      : allMoves[Math.floor(Math.random() * allMoves.length)];
  makeMove(
    chosen.from[0],
    chosen.from[1],
    chosen.to.x,
    chosen.to.y,
    chosen.to.capture || null
  );
}


function checkGameOver() {
  const sentientPieces = board.flat().filter(p => p && p.player === "sentient");
  const dobbyPieces = board.flat().filter(p => p && p.player === "dobby");

  if (sentientPieces.length === 0) {
    endGame("Dobby Wins!");
    return true;
  }
  if (dobbyPieces.length === 0) {
    endGame("Sentient Wins!");
    return true;
  }

  const hasMove = board.flat().some((p, idx) => {
    if (!p) return false;
    if (p.player !== currentPlayer) return false;
    const x = idx % 8,
      y = Math.floor(idx / 8);
    return getValidMoves(x, y).length > 0;
  });
  if (!hasMove) {
    if (currentPlayer === "sentient")
      endGame("Dobby Wins! (Sentient cannot move)");
    else endGame("Sentient Wins! (Dobby cannot move)");
    return true;
  }
  return false;
}

function endGame(message) {
  winnerText.textContent = message;
  endScreen.style.display = "flex";
  drawPieces();
}

function restartGame() {
  endScreen.style.display = "none";
  startScreen.style.display = "none";
  gameContainer.style.display = "block";
  setupBoard();
  drawPieces();
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

