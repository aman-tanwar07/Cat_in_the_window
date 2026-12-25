import './styles.css';
import { Game } from './core/Game.js';

const game = new Game({
  canvas: document.querySelector('#game'),
  uiRoot: document.querySelector('#ui'),
});
game.start();

// Lets browser playtests read the game state. Removed from production builds.
if (import.meta.env.DEV) window.catGame = game;
