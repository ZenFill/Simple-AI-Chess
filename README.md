# 🎮 Pixel Chess - Cartoon Edition

A fun, pixel-art style chess game built with vanilla JavaScript, featuring smooth animations and AI opponents with multiple difficulty levels.

![Pixel Chess](https://img.shields.io/badge/Made%20with-JavaScript-yellow) ![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Features

- **🎨 Pixel-Art Cartoon Style** - Retro gaming aesthetic with cute visuals
- **🔊 Sound Effects** - Audio feedback for moves, captures, and game events
- **🤖 AI Opponent** - Three difficulty levels (Easy, Medium, Hard)
- **👥 2 Player Mode** - Play against a friend locally
- **♟️ Full Chess Rules** - Including castling, en passant, pawn promotion
- **↩️ Undo Move** - Take back your last move
- **📱 Responsive Design** - Works on desktop and mobile

## 🚀 Quick Start

1. Clone or download this project
2. Open `index.html` in a web browser
3. Select difficulty level
4. Click "VS Computer" or "2 Players"
5. Play!

## 📁 Project Structure

```
pixel-chess/
├── index.html      # Main HTML structure
├── style.css       # Pixel-art styling & animations
├── game.js         # Chess game logic
├── ai.js           # AI opponent (minimax algorithm)
└── README.md       # This file
```

## 🎯 How to Play

| Action           | How To                      |
| ---------------- | --------------------------- |
| Select piece     | Click on a piece            |
| Move piece       | Click on highlighted square |
| Cancel selection | Click same piece again      |
| Undo move        | Click "Undo" button         |
| New game         | Click "New" button          |
| Return to menu   | Click "Menu" button         |

## 🤖 AI Difficulty Levels

| Level  | Algorithm                    | Description        |
| ------ | ---------------------------- | ------------------ |
| Easy   | Random moves                 | Good for beginners |
| Medium | Minimax (2-ply)              | Moderate challenge |
| Hard   | Minimax + Alpha-Beta (4-ply) | Tough opponent     |

## 🔊 Sound Effects

The game uses the Web Audio API to generate sounds:

- **Move** - Piece slides to new square
- **Capture** - Taking an opponent's piece
- **Castle** - Castling move
- **Check** - King is in check
- **Game Over** - Victory or defeat fanfare

## 💻 Technologies Used

- **HTML5** - Structure
- **CSS3** - Styling, animations, grid layout
- **JavaScript (ES6+)** - Game logic, AI
- **Web Audio API** - Sound effects
- **Google Fonts** - Press Start 2P (pixel font)

## 🎨 Customization

### Change Board Colors

Edit CSS variables in `style.css`:

```css
:root {
  --square-light: #f5d6ba;
  --square-dark: #b57a5d;
}
```

### Adjust AI Difficulty

Modify depth values in `ai.js`:

```javascript
const DIFFICULTY = {
  easy: { depth: 1, randomness: 0.3 },
  medium: { depth: 2, randomness: 0.1 },
  hard: { depth: 3, randomness: 0 },
};
```

## 📄 License

MIT License - free to use and modify.

## 🙏 Credits

- Chess piece Unicode characters
- Press Start 2P font by CodeMan38
- Built with ❤️ using vanilla JavaScript
