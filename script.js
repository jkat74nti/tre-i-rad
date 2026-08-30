"use strict";

// ===== Grundläggande data =====

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rader
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // kolumner
  [0, 4, 8], [2, 4, 6]              // diagonaler
];

const LINE_NAMES = {
  "0,1,2": "rad 1 (överst)",
  "3,4,5": "rad 2 (mitten)",
  "6,7,8": "rad 3 (nederst)",
  "0,3,6": "kolumn 1 (vänster)",
  "1,4,7": "kolumn 2 (mitten)",
  "2,5,8": "kolumn 3 (höger)",
  "0,4,8": "diagonalen (uppe vänster → nere höger)",
  "2,4,6": "diagonalen (uppe höger → nere vänster)"
};

const CELL_NAMES = [
  "hörnet uppe vänster",
  "övre mittrutan",
  "hörnet uppe höger",
  "vänstra mittrutan",
  "mittenrutan",
  "högra mittrutan",
  "hörnet nere vänster",
  "nedre mittrutan",
  "hörnet nere höger"
];

const CORNERS = [0, 2, 6, 8];

// ===== Tillstånd =====

let mode = "demo";
let board = Array(9).fill("");
let aiMark = "X";
let humanMark = "O";
let gameOver = false;
let thinking = false;

// Challenge-tillstånd
const CHALLENGES = [
  { board: ["X", "X", "", "O", "O", "", "", "", ""], ai: "X" },
  { board: ["O", "O", "", "X", "", "", "", "", ""], ai: "X" },
  { board: ["X", "", "", "", "", "O", "", "", ""], ai: "X" },
  { board: ["X", "", "", "", "O", "", "", "", ""], ai: "X" }
];
let challengeIndex = 0;
let challengeScore = 0;
let challengeAnswered = false;

// ===== DOM =====

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const explanationEl = document.getElementById("explanation");
const modeHelpEl = document.getElementById("mode-help");
const optionsEl = document.getElementById("options");
const btnReset = document.getElementById("btn-reset");
const btnAction = document.getElementById("btn-action");
const ruleItems = document.querySelectorAll("#rule-list li");

// ===== Hjälpfunktioner =====

function getLineName(line) {
  return LINE_NAMES[line.join(",")] || "en rad";
}

function findWinningMove(state, player) {
  for (const line of LINES) {
    const marks = line.map((i) => state[i]);
    const playerCount = marks.filter((m) => m === player).length;
    const emptyCount = marks.filter((m) => m === "").length;
    if (playerCount === 2 && emptyCount === 1) {
      return line[marks.indexOf("")];
    }
  }
  return -1;
}

function emptyCells(state) {
  return state.map((v, i) => (v === "" ? i : -1)).filter((i) => i !== -1);
}

function checkWinner(state) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (state[a] && state[a] === state[b] && state[a] === state[c]) {
      return state[a];
    }
  }
  return null;
}

// ===== Algoritmen (kärnan i appen) =====

// Returnerar { index, rule, explanation } eller null om brädet är fullt.
function getAIMove(state, ai, human) {
  // Regel 1 – Vinn
  const winMove = findWinningMove(state, ai);
  if (winMove !== -1) {
    const line = LINES.find((l) => {
      const marks = l.map((i) => state[i]);
      return marks.filter((m) => m === ai).length === 2 && marks.includes("");
    });
    return {
      index: winMove,
      rule: 1,
      explanation:
        "Regel 1 – Vinn: AI kan få tre i rad på " +
        getLineName(line) +
        " genom att ta " +
        CELL_NAMES[winMove] +
        "."
    };
  }

  // Regel 2 – Blockera
  const blockMove = findWinningMove(state, human);
  if (blockMove !== -1) {
    const line = LINES.find((l) => {
      const marks = l.map((i) => state[i]);
      return marks.filter((m) => m === human).length === 2 && marks.includes("");
    });
    return {
      index: blockMove,
      rule: 2,
      explanation:
        "Regel 2 – Blockera: Motståndaren hotar att vinna på " +
        getLineName(line) +
        ". AI blockerar genom att ta " +
        CELL_NAMES[blockMove] +
        "."
    };
  }

  // Regel 3 – Mitten
  if (state[4] === "") {
    return {
      index: 4,
      rule: 3,
      explanation: "Regel 3 – Mitten: Mittenrutan är ledig, så AI tar den."
    };
  }

  // Regel 4 – Hörn
  const freeCorner = CORNERS.find((i) => state[i] === "");
  if (freeCorner !== undefined) {
    return {
      index: freeCorner,
      rule: 4,
      explanation:
        "Regel 4 – Hörn: Ett ledigt hörn finns (" +
        CELL_NAMES[freeCorner] +
        "), så AI tar det."
    };
  }

  // Regel 5 – Slumpa
  const empty = emptyCells(state);
  if (empty.length === 0) return null;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  return {
    index: pick,
    rule: 5,
    explanation:
      "Regel 5 – Slumpa: Ingen bättre regel gäller, så AI väljer " +
      CELL_NAMES[pick] +
      "."
  };
}

// ===== Rendering =====

function renderBoard() {
  boardEl.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.dataset.index = i;
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", CELL_NAMES[i] + (board[i] ? " (" + board[i] + ")" : " (tom)"));
    if (board[i] === "X") {
      cell.textContent = "✕";
      cell.classList.add("x");
    } else if (board[i] === "O") {
      cell.textContent = "◯";
      cell.classList.add("o");
    }
    cell.addEventListener("click", () => onCellClick(i));
    boardEl.appendChild(cell);
  }
}

function highlightRule(rule) {
  ruleItems.forEach((li) => {
    li.classList.toggle("active", Number(li.dataset.rule) === rule);
  });
}

function clearHighlight() {
  ruleItems.forEach((li) => li.classList.remove("active"));
}

function setStatus(text) {
  statusEl.textContent = text;
}

function setExplanation(text) {
  explanationEl.textContent = text;
}

function renderOptions() {
  optionsEl.innerHTML = "";

  if (mode === "demo") {
    addLabel("AI spelar som:");
    addOptionButton("AI är ✕", aiMark === "X", () => {
      aiMark = "X";
      humanMark = "O";
      renderOptions();
    });
    addOptionButton("AI är ◯", aiMark === "O", () => {
      aiMark = "O";
      humanMark = "X";
      renderOptions();
    });
  }

  if (mode === "practice") {
    addLabel("Välj ditt märke:");
    addOptionButton("Du är ✕ (börjar)", humanMark === "X", () => {
      humanMark = "X";
      aiMark = "O";
      resetModeState();
    });
    addOptionButton("Du är ◯", humanMark === "O", () => {
      humanMark = "O";
      aiMark = "X";
      resetModeState();
    });
  }

  if (mode === "challenge") {
    const score = document.createElement("div");
    score.className = "scoreboard";
    score.id = "scoreboard";
    score.textContent = "Poäng: " + challengeScore;
    optionsEl.appendChild(score);
  }
}

function addLabel(text) {
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = text;
  optionsEl.appendChild(label);
}

function addOptionButton(text, active, handler) {
  const btn = document.createElement("button");
  btn.className = "option-btn" + (active ? " active" : "");
  btn.textContent = text;
  btn.addEventListener("click", handler);
  optionsEl.appendChild(btn);
}

function renderModeHelp() {
  const help = {
    demo:
      "<strong>Demo:</strong> Klicka på en ruta för att växla: tom → ✕ → ◯ → tom. " +
      "Välj vilket märke AI spelar som. Klicka sedan på <em>Beräkna AI-drag</em> för att se vilken regel som gäller.",
    practice:
      "<strong>Övning:</strong> Du spelar mot algoritmen. Välj ditt märke och klicka på en ledig ruta. " +
      "Efter varje AI-drag visas vilken regel algoritmen använde.",
    challenge:
      "<strong>Challenge:</strong> Förutsäg var AI sätter sitt nästa drag. Klicka på rutan du tror. " +
      "Rätt svar ger poäng."
  };
  modeHelpEl.innerHTML = help[mode] || "";
}

// ===== Lägeslogik =====

function switchMode(newMode) {
  mode = newMode;
  document.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.mode === mode);
  });
  resetModeState();
}

function resetModeState() {
  board = Array(9).fill("");
  gameOver = false;
  thinking = false;
  challengeAnswered = false;
  clearHighlight();
  renderBoard();
  renderOptions();
  renderModeHelp();
  updateActionButton();

  if (mode === "demo") {
    setStatus("Ställ upp brädet och klicka på Beräkna AI-drag.");
    setExplanation("Klicka på en ruta för att placera ✕ eller ◯.");
  } else if (mode === "practice") {
    if (humanMark === "X") {
      setStatus("Du spelar som ✕. Du börjar.");
      setExplanation("Gör ditt drag genom att klicka på en ledig ruta.");
    } else {
      setStatus("Du spelar som ◯. AI (✕) börjar.");
      setExplanation("AI gör första draget…");
      doAIMove();
    }
  } else if (mode === "challenge") {
    loadChallenge();
  }
}

function updateActionButton() {
  if (mode === "demo") {
    btnAction.textContent = "Beräkna AI-drag";
    btnAction.style.display = "";
    btnAction.disabled = false;
  } else if (mode === "practice") {
    btnAction.style.display = "none";
  } else if (mode === "challenge") {
    btnAction.textContent = "Nästa scenario";
    btnAction.style.display = "";
    btnAction.disabled = false;
  }
}

function onCellClick(index) {
  if (mode === "demo") {
    // Växla: tom → X → O → tom
    if (board[index] === "") board[index] = "X";
    else if (board[index] === "X") board[index] = "O";
    else board[index] = "";
    clearHighlight();
    setExplanation("Klicka på Beräkna AI-drag för att se algoritmens val.");
    renderBoard();
  } else if (mode === "practice") {
    if (gameOver || thinking || board[index] !== "") return;
    board[index] = humanMark;
    renderBoard();
    const winner = checkWinner(board);
    if (winner) {
      endPractice(winner);
      return;
    }
    if (emptyCells(board).length === 0) {
      endPractice(null);
      return;
    }
    doAIMove();
  } else if (mode === "challenge") {
    if (challengeAnswered) return;
    const scenario = CHALLENGES[challengeIndex];
    const move = getAIMove(scenario.board, scenario.ai, scenario.ai === "X" ? "O" : "X");
    challengeAnswered = true;
    if (index === move.index) {
      challengeScore++;
      setStatus("Rätt! +1 poäng");
    } else {
      setStatus("Fel. AI valde " + CELL_NAMES[move.index] + ".");
    }
    highlightRule(move.rule);
    setExplanation(move.explanation);
    const correctCell = boardEl.querySelector('[data-index="' + move.index + '"]');
    if (correctCell) correctCell.classList.add("highlight");
    updateScore();
    updateActionButton();
  }
}

function endPractice(winner) {
  gameOver = true;
  if (winner === humanMark) {
    setStatus("Du vann! Algoritmen kunde inte stoppa dig.");
  } else if (winner === aiMark) {
    setStatus("Algoritmen vann med " + (aiMark === "X" ? "✕" : "◯") + ".");
  } else {
    setStatus("Oavgjort!");
  }
}

function doAIMove() {
  thinking = true;
  setStatus("AI tänker…");
  setTimeout(() => {
    const move = getAIMove(board, aiMark, humanMark);
    if (move) {
      board[move.index] = aiMark;
      renderBoard();
      const aiCell = boardEl.querySelector('[data-index="' + move.index + '"]');
      if (aiCell) aiCell.classList.add("highlight");
      highlightRule(move.rule);
      setExplanation(move.explanation);
    }
    thinking = false;
    const winner = checkWinner(board);
    if (winner) {
      endPractice(winner);
    } else if (emptyCells(board).length === 0) {
      endPractice(null);
    } else {
      setStatus("Din tur. Du spelar som " + humanMark + ".");
    }
  }, 500);
}

// ===== Challenge =====

function loadChallenge() {
  const scenario = CHALLENGES[challengeIndex];
  board = scenario.board.slice();
  aiMark = scenario.ai;
  humanMark = aiMark === "X" ? "O" : "X";
  challengeAnswered = false;
  clearHighlight();
  renderBoard();
  updateScore();
  updateActionButton();
  setStatus("Scenario " + (challengeIndex + 1) + " av " + CHALLENGES.length + ". Var sätter AI (" + aiMark + ") sitt drag?");
  setExplanation("Klicka på rutan du tror att AI väljer.");
}

function updateScore() {
  const score = document.getElementById("scoreboard");
  if (score) score.textContent = "Poäng: " + challengeScore;
}

function nextChallenge() {
  challengeIndex = (challengeIndex + 1) % CHALLENGES.length;
  loadChallenge();
}

// ===== Händelser =====

document.querySelectorAll(".mode-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchMode(tab.dataset.mode));
});

btnReset.addEventListener("click", () => {
  if (mode === "challenge") {
    challengeScore = 0;
    challengeIndex = 0;
  }
  resetModeState();
});

btnAction.addEventListener("click", () => {
  if (mode === "demo") {
    if (emptyCells(board).length === 0) {
      setStatus("Brädet är fullt. Återställ för att börja om.");
      return;
    }
    const move = getAIMove(board, aiMark, humanMark);
    if (!move) {
      setStatus("Brädet är fullt.");
      return;
    }
    board[move.index] = aiMark;
    highlightRule(move.rule);
    setExplanation(move.explanation);
    renderBoard();
    const cell = boardEl.querySelector('[data-index="' + move.index + '"]');
    if (cell) cell.classList.add("highlight");
    const winner = checkWinner(board);
    if (winner) {
      setStatus(winner + " har tre i rad!");
    } else if (emptyCells(board).length === 0) {
      setStatus("Brädet är fullt – oavgjort.");
    } else {
      setStatus("AI (" + aiMark + ") tog " + CELL_NAMES[move.index] + ".");
    }
  } else if (mode === "challenge") {
    nextChallenge();
  }
});

// ===== Start =====

switchMode("demo");
