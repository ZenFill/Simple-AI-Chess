/**
 * Pixel Chess - Main Game Module
 * Complete chess game with all rules and smooth animations
 */

(function () {
  "use strict";

  // ==========================================
  // CONSTANTS
  // ==========================================

  const PIECES = {
    white: {
      king: "♔",
      queen: "♕",
      rook: "♖",
      bishop: "♗",
      knight: "♘",
      pawn: "♙",
    },
    black: {
      king: "♚",
      queen: "♛",
      rook: "♜",
      bishop: "♝",
      knight: "♞",
      pawn: "♟",
    },
  };

  const PIECE_TYPES = {
    k: "king",
    q: "queen",
    r: "rook",
    b: "bishop",
    n: "knight",
    p: "pawn",
  };

  const INITIAL_BOARD = [
    ["r", "n", "b", "q", "k", "b", "n", "r"],
    ["p", "p", "p", "p", "p", "p", "p", "p"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["P", "P", "P", "P", "P", "P", "P", "P"],
    ["R", "N", "B", "Q", "K", "B", "N", "R"],
  ];

  // ==========================================
  // GAME STATE
  // ==========================================

  let board = [];
  let currentTurn = "white";
  let selectedSquare = null;
  let validMoves = [];
  let moveHistory = [];
  let capturedPieces = { white: [], black: [] };
  let gameMode = "ai"; // 'ai' or 'pvp'
  let difficulty = "medium";
  let gameOver = false;
  let castlingRights = {
    white: { kingSide: true, queenSide: true },
    black: { kingSide: true, queenSide: true },
  };
  let enPassantTarget = null;
  let lastMove = null;
  let isAIThinking = false;

  // ==========================================
  // DOM ELEMENTS
  // ==========================================

  const elements = {
    welcomeScreen: document.getElementById("welcome-screen"),
    gameScreen: document.getElementById("game-screen"),
    chessBoard: document.getElementById("chess-board"),
    turnIndicator: document.getElementById("turn-indicator"),
    gameStatus: document.getElementById("game-status"),
    whiteCaptured: document.getElementById("white-captured"),
    blackCaptured: document.getElementById("black-captured"),
    undoBtn: document.getElementById("undo-btn"),
    newGameBtn: document.getElementById("new-game-btn"),
    menuBtn: document.getElementById("menu-btn"),
    gameOverModal: document.getElementById("game-over-modal"),
    promotionModal: document.getElementById("promotion-modal"),
    promotionPieces: document.getElementById("promotion-pieces"),
    modalIcon: document.getElementById("modal-icon"),
    modalTitle: document.getElementById("modal-title"),
    modalMessage: document.getElementById("modal-message"),
    playAgainBtn: document.getElementById("play-again-btn"),
    mainMenuBtn: document.getElementById("main-menu-btn"),
  };

  // ==========================================
  // SOUND SYSTEM
  // ==========================================

  const SoundManager = (function () {
    let audioContext = null;

    function getContext() {
      if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
      return audioContext;
    }

    function playTone(frequency, duration, type = "sine", volume = 0.3) {
      try {
        const ctx = getContext();
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

        gainNode.gain.setValueAtTime(volume, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
          0.01,
          ctx.currentTime + duration
        );

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration);
      } catch (e) {
        // Audio not supported, fail silently
      }
    }

    function playMove() {
      playTone(440, 0.1, "sine", 0.2);
      setTimeout(() => playTone(520, 0.08, "sine", 0.15), 50);
    }

    function playCapture() {
      playTone(300, 0.15, "sawtooth", 0.25);
      setTimeout(() => playTone(200, 0.1, "square", 0.2), 80);
    }

    function playCheck() {
      playTone(600, 0.1, "square", 0.3);
      setTimeout(() => playTone(800, 0.1, "square", 0.25), 100);
      setTimeout(() => playTone(600, 0.15, "square", 0.2), 200);
    }

    function playCastle() {
      playTone(350, 0.1, "sine", 0.2);
      setTimeout(() => playTone(440, 0.1, "sine", 0.2), 80);
      setTimeout(() => playTone(520, 0.1, "sine", 0.2), 160);
    }

    function playGameOver(isWin) {
      if (isWin) {
        // Victory fanfare
        playTone(523, 0.15, "sine", 0.3);
        setTimeout(() => playTone(659, 0.15, "sine", 0.3), 150);
        setTimeout(() => playTone(784, 0.15, "sine", 0.3), 300);
        setTimeout(() => playTone(1047, 0.3, "sine", 0.35), 450);
      } else {
        // Defeat sound
        playTone(400, 0.2, "sine", 0.3);
        setTimeout(() => playTone(350, 0.2, "sine", 0.25), 200);
        setTimeout(() => playTone(300, 0.3, "sine", 0.2), 400);
      }
    }

    function playSelect() {
      playTone(660, 0.05, "sine", 0.15);
    }

    function playInvalid() {
      playTone(200, 0.1, "square", 0.2);
    }

    return {
      playMove,
      playCapture,
      playCheck,
      playCastle,
      playGameOver,
      playSelect,
      playInvalid,
    };
  })();

  // ==========================================
  // INITIALIZATION
  // ==========================================

  function init() {
    setupEventListeners();
    selectDefaultDifficulty();
  }

  function setupEventListeners() {
    // Level selection
    document.querySelectorAll(".level-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectDifficulty(btn));
    });

    // Mode selection
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => startGame(btn.dataset.mode));
    });

    // Game controls
    elements.undoBtn.addEventListener("click", undoLastMove);
    elements.newGameBtn.addEventListener("click", resetGame);
    elements.menuBtn.addEventListener("click", showMainMenu);

    // Modal buttons
    elements.playAgainBtn.addEventListener("click", resetGame);
    elements.mainMenuBtn.addEventListener("click", showMainMenu);
  }

  function selectDefaultDifficulty() {
    const mediumBtn = document.querySelector(".level-btn.medium");
    if (mediumBtn) selectDifficulty(mediumBtn);
  }

  function selectDifficulty(btn) {
    document
      .querySelectorAll(".level-btn")
      .forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    difficulty = btn.dataset.level;
    ChessAI.setDifficulty(difficulty);
  }

  function startGame(mode) {
    gameMode = mode;
    resetGameState();
    showScreen("game");
    renderBoard();
    updateUI();
  }

  function resetGame() {
    hideModal(elements.gameOverModal);
    resetGameState();
    renderBoard();
    updateUI();
  }

  function resetGameState() {
    // Initialize board
    board = INITIAL_BOARD.map((row) =>
      row.map((piece) => {
        if (!piece) return null;
        return {
          type: piece.toLowerCase(),
          color: piece === piece.toUpperCase() ? "white" : "black",
        };
      })
    );

    currentTurn = "white";
    selectedSquare = null;
    validMoves = [];
    moveHistory = [];
    capturedPieces = { white: [], black: [] };
    gameOver = false;
    castlingRights = {
      white: { kingSide: true, queenSide: true },
      black: { kingSide: true, queenSide: true },
    };
    enPassantTarget = null;
    lastMove = null;
    isAIThinking = false;
  }

  function showMainMenu() {
    hideModal(elements.gameOverModal);
    showScreen("welcome");
  }

  function showScreen(screen) {
    elements.welcomeScreen.classList.remove("active");
    elements.gameScreen.classList.remove("active");

    if (screen === "welcome") {
      elements.welcomeScreen.classList.add("active");
    } else {
      elements.gameScreen.classList.add("active");
    }
  }

  // ==========================================
  // BOARD RENDERING
  // ==========================================

  function renderBoard() {
    elements.chessBoard.innerHTML = "";

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const square = createSquare(row, col);
        elements.chessBoard.appendChild(square);
      }
    }
  }

  function createSquare(row, col) {
    const square = document.createElement("div");
    square.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
    square.dataset.row = row;
    square.dataset.col = col;

    // Add piece if present
    const piece = board[row][col];
    if (piece) {
      const pieceEl = createPieceElement(piece);
      square.appendChild(pieceEl);
    }

    // Highlight last move
    if (lastMove) {
      if (
        (row === lastMove.fromRow && col === lastMove.fromCol) ||
        (row === lastMove.toRow && col === lastMove.toCol)
      ) {
        square.classList.add("last-move");
      }
    }

    // Highlight check
    if (piece && piece.type === "k" && isKingInCheck(piece.color)) {
      square.classList.add("check");
    }

    // Add click handler
    square.addEventListener("click", () => handleSquareClick(row, col));

    return square;
  }

  function createPieceElement(piece) {
    const pieceEl = document.createElement("span");
    pieceEl.className = `piece ${piece.color}`;
    pieceEl.textContent = PIECES[piece.color][PIECE_TYPES[piece.type]];
    pieceEl.draggable = true;

    // Drag events
    pieceEl.addEventListener("dragstart", handleDragStart);
    pieceEl.addEventListener("dragend", handleDragEnd);

    return pieceEl;
  }

  function updateBoardDisplay() {
    const squares = elements.chessBoard.querySelectorAll(".square");

    squares.forEach((square) => {
      const row = parseInt(square.dataset.row);
      const col = parseInt(square.dataset.col);

      // Clear highlights
      square.classList.remove(
        "selected",
        "valid-move",
        "valid-capture",
        "last-move",
        "check"
      );

      // Update piece
      const piece = board[row][col];
      const existingPiece = square.querySelector(".piece");

      if (piece) {
        if (existingPiece) {
          existingPiece.textContent =
            PIECES[piece.color][PIECE_TYPES[piece.type]];
          existingPiece.className = `piece ${piece.color}`;
        } else {
          square.appendChild(createPieceElement(piece));
        }

        // Highlight check
        if (piece.type === "k" && isKingInCheck(piece.color)) {
          square.classList.add("check");
        }
      } else if (existingPiece) {
        existingPiece.remove();
      }

      // Highlight last move
      if (lastMove) {
        if (
          (row === lastMove.fromRow && col === lastMove.fromCol) ||
          (row === lastMove.toRow && col === lastMove.toCol)
        ) {
          square.classList.add("last-move");
        }
      }
    });

    highlightValidMoves();
  }

  function highlightValidMoves() {
    if (!selectedSquare) return;

    const squares = elements.chessBoard.querySelectorAll(".square");
    squares.forEach((square) => {
      const row = parseInt(square.dataset.row);
      const col = parseInt(square.dataset.col);

      if (row === selectedSquare.row && col === selectedSquare.col) {
        square.classList.add("selected");
      }

      const isValid = validMoves.some(
        (m) => m.toRow === row && m.toCol === col
      );
      if (isValid) {
        if (board[row][col]) {
          square.classList.add("valid-capture");
        } else {
          square.classList.add("valid-move");
        }
      }
    });
  }

  // ==========================================
  // MOVE HANDLING
  // ==========================================

  function handleSquareClick(row, col) {
    if (gameOver || isAIThinking) return;
    if (gameMode === "ai" && currentTurn === "black") return;

    const piece = board[row][col];

    // If no piece selected, select this piece
    if (!selectedSquare) {
      if (piece && piece.color === currentTurn) {
        selectPiece(row, col);
      }
      return;
    }

    // If clicking on same square, deselect
    if (selectedSquare.row === row && selectedSquare.col === col) {
      deselectPiece();
      return;
    }

    // If clicking on another piece of same color, select it instead
    if (piece && piece.color === currentTurn) {
      selectPiece(row, col);
      return;
    }

    // Try to move
    const move = validMoves.find((m) => m.toRow === row && m.toCol === col);
    if (move) {
      executeMove(move);
    }
  }

  function selectPiece(row, col) {
    selectedSquare = { row, col };
    validMoves = getValidMoves(row, col);
    updateBoardDisplay();
  }

  function deselectPiece() {
    selectedSquare = null;
    validMoves = [];
    updateBoardDisplay();
  }

  function executeMove(move, silent = false) {
    // Check for pawn promotion
    const piece = board[move.fromRow][move.fromCol];
    if (piece.type === "p") {
      const promotionRow = piece.color === "white" ? 0 : 7;
      if (move.toRow === promotionRow) {
        showPromotionDialog(move);
        return;
      }
    }

    performMove(move, silent);
  }

  function performMove(move, silent = false) {
    const piece = board[move.fromRow][move.fromCol];
    const captured = board[move.toRow][move.toCol];

    // Save to history
    moveHistory.push({
      move: { ...move },
      captured,
      castlingRights: JSON.parse(JSON.stringify(castlingRights)),
      enPassantTarget: enPassantTarget ? { ...enPassantTarget } : null,
    });

    // Handle capture
    if (captured) {
      capturedPieces[piece.color].push(captured);
    }

    // Handle en passant capture
    if (move.isEnPassant) {
      const capturedPawnRow =
        piece.color === "white" ? move.toRow + 1 : move.toRow - 1;
      const capturedPawn = board[capturedPawnRow][move.toCol];
      board[capturedPawnRow][move.toCol] = null;
      capturedPieces[piece.color].push(capturedPawn);
    }

    // Handle castling
    if (move.isCastling) {
      const rookFromCol = move.toCol === 6 ? 7 : 0;
      const rookToCol = move.toCol === 6 ? 5 : 3;
      board[move.toRow][rookToCol] = board[move.toRow][rookFromCol];
      board[move.toRow][rookFromCol] = null;
    }

    // Move piece
    board[move.toRow][move.toCol] = piece;
    board[move.fromRow][move.fromCol] = null;

    // Handle promotion
    if (move.promotion) {
      board[move.toRow][move.toCol] = {
        type: move.promotion,
        color: piece.color,
      };
    }

    // Update castling rights
    updateCastlingRights(move, piece);

    // Update en passant target
    updateEnPassantTarget(move, piece);

    // Update last move
    lastMove = { ...move };

    // Deselect
    selectedSquare = null;
    validMoves = [];

    // Play appropriate sound
    if (!silent) {
      if (move.isCastling) {
        SoundManager.playCastle();
      } else if (captured || move.isEnPassant) {
        SoundManager.playCapture();
      } else {
        SoundManager.playMove();
      }
    }

    // Animate move
    if (!silent) {
      animateMove(move);
    }

    // Switch turn
    currentTurn = currentTurn === "white" ? "black" : "white";

    // Update UI
    updateUI();

    // Check for game over
    checkGameOver();

    // AI move
    if (!gameOver && gameMode === "ai" && currentTurn === "black" && !silent) {
      setTimeout(makeAIMove, 500);
    }
  }

  function animateMove(move) {
    const fromSquare = getSquareElement(move.fromRow, move.fromCol);
    const toSquare = getSquareElement(move.toRow, move.toCol);

    // Get piece element from destination (it's already moved in the board array)
    const pieceEl = toSquare.querySelector(".piece");
    if (pieceEl) {
      pieceEl.classList.add("moving");
      setTimeout(() => pieceEl.classList.remove("moving"), 300);
    }

    updateBoardDisplay();
  }

  function getSquareElement(row, col) {
    return elements.chessBoard.querySelector(
      `[data-row="${row}"][data-col="${col}"]`
    );
  }

  // ==========================================
  // MOVE GENERATION
  // ==========================================

  function getValidMoves(row, col) {
    const piece = board[row][col];
    if (!piece) return [];

    const moves = [];
    const moveGenerators = {
      p: getPawnMoves,
      n: getKnightMoves,
      b: getBishopMoves,
      r: getRookMoves,
      q: getQueenMoves,
      k: getKingMoves,
    };

    const generator = moveGenerators[piece.type];
    if (generator) {
      const potentialMoves = generator(row, col, piece);

      // Filter out moves that leave king in check
      for (const move of potentialMoves) {
        if (!moveLeavesKingInCheck(move, piece.color)) {
          moves.push(move);
        }
      }
    }

    return moves;
  }

  function getPawnMoves(row, col, piece) {
    const moves = [];
    const direction = piece.color === "white" ? -1 : 1;
    const startRow = piece.color === "white" ? 6 : 1;

    // Forward move
    if (isValidPos(row + direction, col) && !board[row + direction][col]) {
      moves.push({
        fromRow: row,
        fromCol: col,
        toRow: row + direction,
        toCol: col,
      });

      // Double move from start
      if (row === startRow && !board[row + 2 * direction][col]) {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: row + 2 * direction,
          toCol: col,
        });
      }
    }

    // Captures
    for (const dc of [-1, 1]) {
      const newCol = col + dc;
      if (!isValidPos(row + direction, newCol)) continue;

      const target = board[row + direction][newCol];
      if (target && target.color !== piece.color) {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: row + direction,
          toCol: newCol,
        });
      }

      // En passant
      if (
        enPassantTarget &&
        enPassantTarget.row === row + direction &&
        enPassantTarget.col === newCol
      ) {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: row + direction,
          toCol: newCol,
          isEnPassant: true,
        });
      }
    }

    return moves;
  }

  function getKnightMoves(row, col, piece) {
    const moves = [];
    const offsets = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];

    for (const [dr, dc] of offsets) {
      const newRow = row + dr;
      const newCol = col + dc;

      if (isValidPos(newRow, newCol)) {
        const target = board[newRow][newCol];
        if (!target || target.color !== piece.color) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: newRow,
            toCol: newCol,
          });
        }
      }
    }

    return moves;
  }

  function getBishopMoves(row, col, piece) {
    return getSlidingMoves(row, col, piece, [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]);
  }

  function getRookMoves(row, col, piece) {
    return getSlidingMoves(row, col, piece, [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
  }

  function getQueenMoves(row, col, piece) {
    return getSlidingMoves(row, col, piece, [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
  }

  function getSlidingMoves(row, col, piece, directions) {
    const moves = [];

    for (const [dr, dc] of directions) {
      let newRow = row + dr;
      let newCol = col + dc;

      while (isValidPos(newRow, newCol)) {
        const target = board[newRow][newCol];

        if (!target) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: newRow,
            toCol: newCol,
          });
        } else if (target.color !== piece.color) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: newRow,
            toCol: newCol,
          });
          break;
        } else {
          break;
        }

        newRow += dr;
        newCol += dc;
      }
    }

    return moves;
  }

  function getKingMoves(row, col, piece) {
    const moves = [];
    const offsets = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ];

    for (const [dr, dc] of offsets) {
      const newRow = row + dr;
      const newCol = col + dc;

      if (isValidPos(newRow, newCol)) {
        const target = board[newRow][newCol];
        if (!target || target.color !== piece.color) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: newRow,
            toCol: newCol,
          });
        }
      }
    }

    // Castling
    const rights = castlingRights[piece.color];
    if (!isKingInCheck(piece.color)) {
      // King side
      if (rights.kingSide && canCastle(row, 5, 6, piece.color)) {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: row,
          toCol: 6,
          isCastling: true,
        });
      }
      // Queen side
      if (rights.queenSide && canCastle(row, 1, 3, piece.color)) {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: row,
          toCol: 2,
          isCastling: true,
        });
      }
    }

    return moves;
  }

  function canCastle(row, col1, col2, color) {
    // Check if squares between king and rook are empty
    const minCol = Math.min(col1, col2);
    const maxCol = Math.max(col1, col2);

    for (let col = minCol; col <= maxCol; col++) {
      if (board[row][col]) return false;
    }

    // Check if king doesn't pass through check
    for (let col = 4; col <= col2 || col >= col2; col += col2 > 4 ? 1 : -1) {
      if (col === 4) continue;
      if (isSquareAttacked(row, col, color === "white" ? "black" : "white")) {
        return false;
      }
      if (col === col2) break;
    }

    return true;
  }

  // ==========================================
  // CHECK DETECTION
  // ==========================================

  function isKingInCheck(color) {
    const kingPos = findKing(color);
    if (!kingPos) return false;
    return isSquareAttacked(
      kingPos.row,
      kingPos.col,
      color === "white" ? "black" : "white"
    );
  }

  function findKing(color) {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && piece.type === "k" && piece.color === color) {
          return { row, col };
        }
      }
    }
    return null;
  }

  function isSquareAttacked(row, col, byColor) {
    // Check pawn attacks
    const pawnDir = byColor === "white" ? 1 : -1;
    for (const dc of [-1, 1]) {
      const attackRow = row + pawnDir;
      const attackCol = col + dc;
      if (isValidPos(attackRow, attackCol)) {
        const piece = board[attackRow][attackCol];
        if (piece && piece.type === "p" && piece.color === byColor) {
          return true;
        }
      }
    }

    // Check knight attacks
    const knightOffsets = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];
    for (const [dr, dc] of knightOffsets) {
      const attackRow = row + dr;
      const attackCol = col + dc;
      if (isValidPos(attackRow, attackCol)) {
        const piece = board[attackRow][attackCol];
        if (piece && piece.type === "n" && piece.color === byColor) {
          return true;
        }
      }
    }

    // Check king attacks
    const kingOffsets = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ];
    for (const [dr, dc] of kingOffsets) {
      const attackRow = row + dr;
      const attackCol = col + dc;
      if (isValidPos(attackRow, attackCol)) {
        const piece = board[attackRow][attackCol];
        if (piece && piece.type === "k" && piece.color === byColor) {
          return true;
        }
      }
    }

    // Check sliding pieces (rook, bishop, queen)
    const directions = [
      {
        dirs: [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ],
        types: ["r", "q"],
      },
      {
        dirs: [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ],
        types: ["b", "q"],
      },
    ];

    for (const { dirs, types } of directions) {
      for (const [dr, dc] of dirs) {
        let checkRow = row + dr;
        let checkCol = col + dc;

        while (isValidPos(checkRow, checkCol)) {
          const piece = board[checkRow][checkCol];
          if (piece) {
            if (piece.color === byColor && types.includes(piece.type)) {
              return true;
            }
            break;
          }
          checkRow += dr;
          checkCol += dc;
        }
      }
    }

    return false;
  }

  function moveLeavesKingInCheck(move, color) {
    // Make temporary move
    const fromPiece = board[move.fromRow][move.fromCol];
    const toPiece = board[move.toRow][move.toCol];

    board[move.toRow][move.toCol] = fromPiece;
    board[move.fromRow][move.fromCol] = null;

    // Handle en passant
    let enPassantCapture = null;
    if (move.isEnPassant) {
      const capturedRow = color === "white" ? move.toRow + 1 : move.toRow - 1;
      enPassantCapture = board[capturedRow][move.toCol];
      board[capturedRow][move.toCol] = null;
    }

    const inCheck = isKingInCheck(color);

    // Restore board
    board[move.fromRow][move.fromCol] = fromPiece;
    board[move.toRow][move.toCol] = toPiece;

    if (move.isEnPassant && enPassantCapture) {
      const capturedRow = color === "white" ? move.toRow + 1 : move.toRow - 1;
      board[capturedRow][move.toCol] = enPassantCapture;
    }

    return inCheck;
  }

  // ==========================================
  // GAME STATE UPDATES
  // ==========================================

  function updateCastlingRights(move, piece) {
    // King moved
    if (piece.type === "k") {
      castlingRights[piece.color].kingSide = false;
      castlingRights[piece.color].queenSide = false;
    }

    // Rook moved or captured
    if (piece.type === "r") {
      if (move.fromCol === 0) {
        castlingRights[piece.color].queenSide = false;
      } else if (move.fromCol === 7) {
        castlingRights[piece.color].kingSide = false;
      }
    }

    // Rook captured
    if (move.toRow === 0 && move.toCol === 0)
      castlingRights.black.queenSide = false;
    if (move.toRow === 0 && move.toCol === 7)
      castlingRights.black.kingSide = false;
    if (move.toRow === 7 && move.toCol === 0)
      castlingRights.white.queenSide = false;
    if (move.toRow === 7 && move.toCol === 7)
      castlingRights.white.kingSide = false;
  }

  function updateEnPassantTarget(move, piece) {
    enPassantTarget = null;

    if (piece.type === "p") {
      const startRow = piece.color === "white" ? 6 : 1;
      if (
        move.fromRow === startRow &&
        Math.abs(move.toRow - move.fromRow) === 2
      ) {
        enPassantTarget = {
          row: (move.fromRow + move.toRow) / 2,
          col: move.fromCol,
        };
      }
    }
  }

  function checkGameOver() {
    const moves = getAllValidMoves(currentTurn);

    if (moves.length === 0) {
      gameOver = true;

      if (isKingInCheck(currentTurn)) {
        // Checkmate
        const winner = currentTurn === "white" ? "Black" : "White";
        const playerWon =
          gameMode === "pvp" || (gameMode === "ai" && currentTurn === "black");
        SoundManager.playGameOver(playerWon);
        showGameOverModal("checkmate", winner);
      } else {
        // Stalemate
        SoundManager.playGameOver(false);
        showGameOverModal("stalemate");
      }
    } else if (isKingInCheck(currentTurn)) {
      SoundManager.playCheck();
      showStatus("Check!");
    }
  }

  function getAllValidMoves(color) {
    const moves = [];

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && piece.color === color) {
          moves.push(...getValidMoves(row, col));
        }
      }
    }

    return moves;
  }

  // ==========================================
  // AI
  // ==========================================

  function makeAIMove() {
    if (gameOver) return;

    isAIThinking = true;
    showStatus("AI is thinking...");

    // Use setTimeout to allow UI to update
    setTimeout(() => {
      const move = ChessAI.getBestMove({
        getAllValidMoves,
        getBoard: () => board,
        getPiece: (row, col) => board[row][col],
        makeMove: makeTemporaryMove,
        undoMove: undoTemporaryMove,
        isKingInCheck,
      });

      isAIThinking = false;
      hideStatus();

      if (move) {
        executeMove(move);
      }
    }, 100);
  }

  function makeTemporaryMove(move, silent) {
    const piece = board[move.fromRow][move.fromCol];
    const captured = board[move.toRow][move.toCol];
    let enPassantCaptured = null;

    board[move.toRow][move.toCol] = piece;
    board[move.fromRow][move.fromCol] = null;

    // Handle en passant
    if (move.isEnPassant) {
      const capturedRow =
        piece.color === "white" ? move.toRow + 1 : move.toRow - 1;
      enPassantCaptured = board[capturedRow][move.toCol];
      board[capturedRow][move.toCol] = null;
    }

    // Return both captured pieces for proper restoration
    return { captured, enPassantCaptured, isEnPassant: move.isEnPassant };
  }

  function undoTemporaryMove(move, captureInfo, silent) {
    const piece = board[move.toRow][move.toCol];

    board[move.fromRow][move.fromCol] = piece;
    board[move.toRow][move.toCol] = captureInfo.captured;

    // Restore en passant captured pawn only if it was actually captured
    if (captureInfo.isEnPassant && captureInfo.enPassantCaptured) {
      const capturedRow =
        piece.color === "white" ? move.toRow + 1 : move.toRow - 1;
      board[capturedRow][move.toCol] = captureInfo.enPassantCaptured;
    }
  }

  // ==========================================
  // PAWN PROMOTION
  // ==========================================

  function showPromotionDialog(move) {
    const piece = board[move.fromRow][move.fromCol];
    const pieces = ["q", "r", "b", "n"];

    elements.promotionPieces.innerHTML = "";

    for (const p of pieces) {
      const btn = document.createElement("button");
      btn.className = `promotion-piece ${piece.color}`;
      btn.textContent = PIECES[piece.color][PIECE_TYPES[p]];
      btn.addEventListener("click", () => {
        hideModal(elements.promotionModal);
        move.promotion = p;
        performMove(move);
      });
      elements.promotionPieces.appendChild(btn);
    }

    showModal(elements.promotionModal);
  }

  // ==========================================
  // UNDO
  // ==========================================

  function undoLastMove() {
    if (moveHistory.length === 0) return;

    // In AI mode, undo two moves (player and AI)
    const undoCount = gameMode === "ai" && moveHistory.length >= 2 ? 2 : 1;

    for (let i = 0; i < undoCount; i++) {
      if (moveHistory.length === 0) break;

      const lastState = moveHistory.pop();
      const move = lastState.move;

      // Get piece at destination
      const piece = board[move.toRow][move.toCol];

      // Handle promotion - restore original pawn
      if (move.promotion) {
        board[move.fromRow][move.fromCol] = { type: "p", color: piece.color };
      } else {
        board[move.fromRow][move.fromCol] = piece;
      }

      // Restore captured piece or clear destination
      board[move.toRow][move.toCol] = lastState.captured;

      // Handle en passant undo
      if (move.isEnPassant) {
        const capturedRow =
          piece.color === "white" ? move.toRow + 1 : move.toRow - 1;
        board[capturedRow][move.toCol] = {
          type: "p",
          color: piece.color === "white" ? "black" : "white",
        };

        // Remove from captured
        capturedPieces[piece.color].pop();
      }

      // Handle castling undo
      if (move.isCastling) {
        const rookFromCol = move.toCol === 6 ? 5 : 3;
        const rookToCol = move.toCol === 6 ? 7 : 0;
        board[move.toRow][rookToCol] = board[move.toRow][rookFromCol];
        board[move.toRow][rookFromCol] = null;
      }

      // Remove from captured pieces if there was a capture
      if (lastState.captured) {
        capturedPieces[piece.color].pop();
      }

      // Restore game state
      castlingRights = lastState.castlingRights;
      enPassantTarget = lastState.enPassantTarget;

      // Switch turn back
      currentTurn = currentTurn === "white" ? "black" : "white";
    }

    // Update last move display
    if (moveHistory.length > 0) {
      lastMove = moveHistory[moveHistory.length - 1].move;
    } else {
      lastMove = null;
    }

    gameOver = false;
    selectedSquare = null;
    validMoves = [];

    updateBoardDisplay();
    updateUI();
    hideStatus();
  }

  // ==========================================
  // UI UPDATES
  // ==========================================

  function updateUI() {
    // Update turn indicator
    const turnText = elements.turnIndicator.querySelector(".turn-text");
    turnText.textContent = `${
      currentTurn === "white" ? "White" : "Black"
    }'s Turn`;
    elements.turnIndicator.classList.toggle(
      "black-turn",
      currentTurn === "black"
    );

    // Update captured pieces
    updateCapturedDisplay();

    // Update undo button
    elements.undoBtn.disabled = moveHistory.length === 0;
  }

  function updateCapturedDisplay() {
    // White captured (black pieces)
    elements.whiteCaptured.innerHTML = capturedPieces.white
      .map((p) => `<span>${PIECES.black[PIECE_TYPES[p.type]]}</span>`)
      .join("");

    // Black captured (white pieces)
    elements.blackCaptured.innerHTML = capturedPieces.black
      .map((p) => `<span>${PIECES.white[PIECE_TYPES[p.type]]}</span>`)
      .join("");
  }

  function showStatus(message) {
    elements.gameStatus.textContent = message;
    elements.gameStatus.classList.add("show");
  }

  function hideStatus() {
    elements.gameStatus.classList.remove("show");
  }

  // ==========================================
  // MODALS
  // ==========================================

  function showModal(modal) {
    modal.classList.add("active");
  }

  function hideModal(modal) {
    modal.classList.remove("active");
  }

  function showGameOverModal(type, winner = null) {
    if (type === "checkmate") {
      elements.modalIcon.textContent = "👑";
      elements.modalTitle.textContent = "Checkmate!";
      elements.modalMessage.textContent = `${winner} wins the game!`;
      createConfetti();
    } else {
      elements.modalIcon.textContent = "🤝";
      elements.modalTitle.textContent = "Stalemate!";
      elements.modalMessage.textContent = "The game is a draw.";
    }

    showModal(elements.gameOverModal);
  }

  function createConfetti() {
    const colors = ["#e94560", "#f9b234", "#4ade80", "#60a5fa", "#a855f7"];

    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement("div");
      confetti.className = "confetti";
      confetti.style.left = `${Math.random() * 100}vw`;
      confetti.style.background =
        colors[Math.floor(Math.random() * colors.length)];
      confetti.style.animationDelay = `${Math.random() * 2}s`;
      confetti.style.animationDuration = `${2 + Math.random() * 2}s`;
      document.body.appendChild(confetti);

      setTimeout(() => confetti.remove(), 4000);
    }
  }

  // ==========================================
  // DRAG AND DROP
  // ==========================================

  function handleDragStart(e) {
    if (gameOver || isAIThinking) {
      e.preventDefault();
      return;
    }

    const square = e.target.closest(".square");
    const row = parseInt(square.dataset.row);
    const col = parseInt(square.dataset.col);
    const piece = board[row][col];

    if (!piece || piece.color !== currentTurn) {
      e.preventDefault();
      return;
    }

    if (gameMode === "ai" && currentTurn === "black") {
      e.preventDefault();
      return;
    }

    e.target.classList.add("dragging");
    selectPiece(row, col);

    // Set drag data
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", `${row},${col}`);
  }

  function handleDragEnd(e) {
    e.target.classList.remove("dragging");
  }

  // ==========================================
  // UTILITIES
  // ==========================================

  function isValidPos(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }

  // ==========================================
  // INITIALIZE
  // ==========================================

  document.addEventListener("DOMContentLoaded", init);

  // Setup drop targets
  document.addEventListener("DOMContentLoaded", () => {
    elements.chessBoard.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    });

    elements.chessBoard.addEventListener("drop", (e) => {
      e.preventDefault();

      const targetSquare = e.target.closest(".square");
      if (!targetSquare) return;

      const row = parseInt(targetSquare.dataset.row);
      const col = parseInt(targetSquare.dataset.col);

      const move = validMoves.find((m) => m.toRow === row && m.toCol === col);
      if (move) {
        executeMove(move);
      } else {
        deselectPiece();
      }
    });
  });
})();
