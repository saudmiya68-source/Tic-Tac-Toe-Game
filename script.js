const WIN_COMBINATIONS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const tiles = Array.from(document.querySelectorAll(".tile"));
const statusBanner = document.getElementById("status-banner");
const btnModeAi = document.getElementById("btn-mode-ai");
const btnModePvp = document.getElementById("btn-mode-pvp");
const selectDifficulty = document.getElementById("select-difficulty");
const btnNewRound = document.getElementById("btn-new-round");
const btnResetScores = document.getElementById("btn-reset-scores");
const labelO = document.getElementById("label-o");

const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawEl = document.getElementById("score-draw");

let gridState = Array(9).fill(null);
let activePlayer = "X";
let roundEnded = false;
let playVsAi = true;
let aiTimerId = null;

const tallies = {
  X: 0,
  O: 0,
  draw: 0,
};

function evaluateBoard(board) {
  for (const combo of WIN_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: combo };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: "draw", line: [] };
  }
  return null;
}

function renderTallies() {
  scoreXEl.textContent = tallies.X;
  scoreOEl.textContent = tallies.O;
  scoreDrawEl.textContent = tallies.draw;
}

function renderTiles(winningLine = []) {
  tiles.forEach((tile, index) => {
    const mark = gridState[index];
    tile.textContent = mark || "";
    tile.classList.remove("mark-x", "mark-o", "is-winner");

    if (mark === "X") tile.classList.add("mark-x");
    if (mark === "O") tile.classList.add("mark-o");
    if (winningLine.includes(index)) tile.classList.add("is-winner");

    tile.disabled = Boolean(mark) || roundEnded || (playVsAi && activePlayer === "O");
  });
}

function setStatusMessage(message) {
  statusBanner.textContent = message;
}

function finishRound(outcome) {
  roundEnded = true;
  if (outcome.winner === "draw") {
    tallies.draw += 1;
    setStatusMessage("Match drawn!");
  } else {
    tallies[outcome.winner] += 1;
    if (playVsAi && outcome.winner === "O") {
      setStatusMessage("AI (O) wins the round!");
    } else {
      setStatusMessage(`Player ${outcome.winner} wins the round!`);
    }
  }
  renderTallies();
  renderTiles(outcome.line);
}

function applyMove(index, player) {
  if (roundEnded || gridState[index] !== null) return;
  gridState[index] = player;

  const outcome = evaluateBoard(gridState);
  if (outcome) {
    finishRound(outcome);
    return;
  }

  activePlayer = player === "X" ? "O" : "X";
  if (playVsAi && activePlayer === "O") {
    setStatusMessage("AI (O) is choosing a move...");
    renderTiles();
    aiTimerId = setTimeout(runAiTurn, 250);
  } else {
    setStatusMessage(`Player ${activePlayer}'s turn`);
    renderTiles();
  }
}

function getOpenIndices(board) {
  return board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);
}

function minimaxSearch(board, depth, maximizingAi) {
  const outcome = evaluateBoard(board);
  if (outcome) {
    if (outcome.winner === "O") return 10 - depth;
    if (outcome.winner === "X") return depth - 10;
    return 0;
  }

  const openMoves = getOpenIndices(board);

  if (maximizingAi) {
    let best = -Infinity;
    for (const move of openMoves) {
      board[move] = "O";
      const score = minimaxSearch(board, depth + 1, false);
      board[move] = null;
      best = Math.max(best, score);
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of openMoves) {
      board[move] = "X";
      const score = minimaxSearch(board, depth + 1, true);
      board[move] = null;
      best = Math.min(best, score);
    }
    return best;
  }
}

function chooseOptimalAiMove(board) {
  const openMoves = getOpenIndices(board);
  if (openMoves.length === 9) {
    const openingSpots = [0, 2, 4, 6, 8];
    return openingSpots[Math.floor(Math.random() * openingSpots.length)];
  }

  let bestScore = -Infinity;
  let chosenMove = openMoves[0];

  for (const move of openMoves) {
    board[move] = "O";
    const score = minimaxSearch(board, 0, false);
    board[move] = null;
    if (score > bestScore) {
      bestScore = score;
      chosenMove = move;
    }
  }
  return chosenMove;
}

function runAiTurn() {
  if (roundEnded || !playVsAi || activePlayer !== "O") return;
  const openMoves = getOpenIndices(gridState);
  if (openMoves.length === 0) return;

  const move =
    selectDifficulty.value === "easy"
      ? openMoves[Math.floor(Math.random() * openMoves.length)]
      : chooseOptimalAiMove([...gridState]);

  applyMove(move, "O");
}

function resetRound() {
  if (aiTimerId) {
    clearTimeout(aiTimerId);
    aiTimerId = null;
  }
  gridState = Array(9).fill(null);
  activePlayer = "X";
  roundEnded = false;
  setStatusMessage("Player X's turn");
  renderTiles();
}

function switchGameMode(aiEnabled) {
  playVsAi = aiEnabled;
  btnModeAi.classList.toggle("is-active", playVsAi);
  btnModePvp.classList.toggle("is-active", !playVsAi);
  selectDifficulty.style.display = playVsAi ? "inline-block" : "none";
  labelO.textContent = playVsAi ? "AI (O)" : "Player O";
  resetRound();
}

tiles.forEach((tile) => {
  tile.addEventListener("click", () => {
    const index = Number(tile.dataset.cell);
    if (playVsAi && activePlayer !== "X") return;
    applyMove(index, activePlayer);
  });
});

btnModeAi.addEventListener("click", () => switchGameMode(true));
btnModePvp.addEventListener("click", () => switchGameMode(false));
btnNewRound.addEventListener("click", resetRound);
btnResetScores.addEventListener("click", () => {
  tallies.X = 0;
  tallies.O = 0;
  tallies.draw = 0;
  renderTallies();
  resetRound();
});

renderTallies();
renderTiles();
