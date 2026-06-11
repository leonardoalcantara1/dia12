import './styles/main.scss'
import { createGame } from './js/game.js'

const canvas = document.querySelector('#game-canvas')

if (canvas) {
  createGame(canvas)
}
