/**
 * Pixel Chess - AI Module
 * Clean, modular AI with 3 difficulty levels
 */

const ChessAI = (function () {
  "use strict";

  // Piece values for evaluation
  const PIECE_VALUES = {
    p: 100, // Pawn
    n: 320, // Knight
    b: 330, // Bishop
    r: 500, // Rook
    q: 900, // Queen
    k: 20000, // King
  };

  // Position bonus tables for better piece placement
  const POSITION_BONUS = {
    p: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [50, 50, 50, 50, 50, 50, 50, 50],
      [10, 10, 20, 30, 30, 20, 10, 10],
      [5, 5, 10, 25, 25, 10, 5, 5],
      [0, 0, 0, 20, 20, 0, 0, 0],
      [5, -5, -10, 0, 0, -10, -5, 5],
      [5, 10, 10, -20, -20, 10, 10, 5],
      [0, 0, 0, 0, 0, 0, 0, 0],
    ],
    n: [
      [-50, -40, -30, -30, -30, -30, -40, -50],
      [-40, -20, 0, 0, 0, 0, -20, -40],
      [-30, 0, 10, 15, 15, 10, 0, -30],
      [-30, 5, 15, 20, 20, 15, 5, -30],
      [-30, 0, 15, 20, 20, 15, 0, -30],
      [-30, 5, 10, 15, 15, 10, 5, -30],
      [-40, -20, 0, 5, 5, 0, -20, -40],
      [-50, -40, -30, -30, -30, -30, -40, -50],
    ],
    b: [
      [-20, -10, -10, -10, -10, -10, -10, -20],
      [-10, 0, 0, 0, 0, 0, 0, -10],
      [-10, 0, 5, 10, 10, 5, 0, -10],
      [-10, 5, 5, 10, 10, 5, 5, -10],
      [-10, 0, 10, 10, 10, 10, 0, -10],
      [-10, 10, 10, 10, 10, 10, 10, -10],
      [-10, 5, 0, 0, 0, 0, 5, -10],
      [-20, -10, -10, -10, -10, -10, -10, -20],
    ],
    r: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [5, 10, 10, 10, 10, 10, 10, 5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [0, 0, 0, 5, 5, 0, 0, 0],
    ],
    q: [
      [-20, -10, -10, -5, -5, -10, -10, -20],
      [-10, 0, 0, 0, 0, 0, 0, -10],
      [-10, 0, 5, 5, 5, 5, 0, -10],
      [-5, 0, 5, 5, 5, 5, 0, -5],
      [0, 0, 5, 5, 5, 5, 0, -5],
      [-10, 5, 5, 5, 5, 5, 0, -10],
      [-10, 0, 5, 0, 0, 0, 0, -10],
      [-20, -10, -10, -5, -5, -10, -10, -20],
    ],
    k: [
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-20, -30, -30, -40, -40, -30, -30, -20],
      [-10, -20, -20, -20, -20, -20, -20, -10],
      [20, 20, 0, 0, 0, 0, 20, 20],
      [20, 30, 10, 0, 0, 10, 30, 20],
    ],
  };

  // Difficulty settings
  const DIFFICULTY = {
    easy: { depth: 1, randomness: 0.3 },
    medium: { depth: 2, randomness: 0.1 },
    hard: { depth: 3, randomness: 0 },
  };

  let currentDifficulty = "medium";

  /**
   * Set the AI difficulty level
   * @param {string} level - 'easy', 'medium', or 'hard'
   */
  function setDifficulty(level) {
    if (DIFFICULTY[level]) {
      currentDifficulty = level;
    }
  }

  /**
   * Get the best move for the AI
   * @param {Object} game - The chess game instance
   * @returns {Object|null} - Best move object or null
   */
  function getBestMove(game) {
    const settings = DIFFICULTY[currentDifficulty];
    const moves = game.getAllValidMoves("black");

    if (moves.length === 0) return null;

    // Easy mode: mostly random moves
    if (currentDifficulty === "easy") {
      return getRandomMove(moves, game);
    }

    // Medium/Hard: use minimax with alpha-beta pruning
    let bestMove = null;
    let bestValue = -Infinity;

    for (const move of moves) {
      // Make the move
      const captured = game.makeMove(move, true);

      // Evaluate using minimax
      const value = minimax(
        game,
        settings.depth - 1,
        -Infinity,
        Infinity,
        false
      );

      // Undo the move
      game.undoMove(move, captured, true);

      // Add some randomness for medium difficulty
      const randomFactor = settings.randomness * (Math.random() - 0.5) * 100;
      const adjustedValue = value + randomFactor;

      if (adjustedValue > bestValue) {
        bestValue = adjustedValue;
        bestMove = move;
      }
    }

    return bestMove;
  }

  /**
   * Get a random move (for easy mode)
   * @param {Array} moves - Available moves
   * @param {Object} game - Game instance
   * @returns {Object} - Random move
   */
  function getRandomMove(moves, game) {
    // Prefer captures 30% of the time
    const captures = moves.filter((m) => game.getPiece(m.toRow, m.toCol));

    if (captures.length > 0 && Math.random() < 0.3) {
      return captures[Math.floor(Math.random() * captures.length)];
    }

    return moves[Math.floor(Math.random() * moves.length)];
  }

  /**
   * Minimax algorithm with alpha-beta pruning
   * @param {Object} game - Game instance
   * @param {number} depth - Search depth
   * @param {number} alpha - Alpha value
   * @param {number} beta - Beta value
   * @param {boolean} isMaximizing - Is maximizing player
   * @returns {number} - Position evaluation
   */
  function minimax(game, depth, alpha, beta, isMaximizing) {
    // Terminal conditions
    if (depth === 0) {
      return evaluateBoard(game);
    }

    const color = isMaximizing ? "black" : "white";
    const moves = game.getAllValidMoves(color);

    // Check for game over
    if (moves.length === 0) {
      if (game.isKingInCheck(color)) {
        // Checkmate
        return isMaximizing ? -50000 + depth : 50000 - depth;
      }
      // Stalemate
      return 0;
    }

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const captured = game.makeMove(move, true);
        const evaluation = minimax(game, depth - 1, alpha, beta, false);
        game.undoMove(move, captured, true);

        maxEval = Math.max(maxEval, evaluation);
        alpha = Math.max(alpha, evaluation);

        if (beta <= alpha) break; // Pruning
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const captured = game.makeMove(move, true);
        const evaluation = minimax(game, depth - 1, alpha, beta, true);
        game.undoMove(move, captured, true);

        minEval = Math.min(minEval, evaluation);
        beta = Math.min(beta, evaluation);

        if (beta <= alpha) break; // Pruning
      }
      return minEval;
    }
  }

  /**
   * Evaluate the board position
   * @param {Object} game - Game instance
   * @returns {number} - Score (positive = good for black)
   */
  function evaluateBoard(game) {
    let score = 0;
    const board = game.getBoard();

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (!piece) continue;

        const pieceType = piece.type.toLowerCase();
        const value = PIECE_VALUES[pieceType] || 0;

        // Get position bonus
        let posBonus = 0;
        if (POSITION_BONUS[pieceType]) {
          const bonusRow = piece.color === "white" ? 7 - row : row;
          posBonus = POSITION_BONUS[pieceType][bonusRow][col];
        }

        const totalValue = value + posBonus;

        // Add or subtract based on piece color
        // Positive score = good for black (AI)
        if (piece.color === "black") {
          score += totalValue;
        } else {
          score -= totalValue;
        }
      }
    }

    return score;
  }

  // Public API
  return {
    setDifficulty,
    getBestMove,
    evaluateBoard,
  };
})();
