import './styles/main.scss'
import { createGame } from './js/game.js'
import { startCountdown } from './js/countdown.js'

const canvas = document.querySelector('#game-canvas')

if (canvas) {
  createGame(canvas)
}

startCountdown({
  deadline: "2026-06-12T09:00:00",
  selector: "#countdown",
  onEnd: () => {
    document.querySelector(".download").classList.add("stopped");
    document.querySelector(".page").classList.remove("nodeadline");
    document.querySelector(".page").classList.add("deadline");
  }
});