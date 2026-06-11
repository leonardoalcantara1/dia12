import { Character, SPRITE_CONFIG } from './character.js'
import { isMobile } from './device.js'

const INTRO_TARGET_Y_RATIO = 0.75
const WANDER_IDLE_MIN_MS = 600
const WANDER_IDLE_MAX_MS = 1800

const GameMode = {
  INTRO: 'intro',
  CONTROL: 'control',
  WANDER: 'wander',
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

function randomWanderPoint(bounds) {
  const halfW = SPRITE_CONFIG.frameWidth / 2
  const halfH = SPRITE_CONFIG.frameHeight / 2

  return {
    x: randomBetween(halfW, bounds.width - halfW),
    y: randomBetween(halfH, bounds.height - halfH),
  }
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d')
  const character = new Character(SPRITE_CONFIG)
  const mobile = isMobile()
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
  }

  let mode = mobile ? GameMode.WANDER : GameMode.INTRO
  let bounds = { width: 0, height: 0 }
  let animationId = 0
  let lastTime = 0
  let lastLayoutWidth = 0
  let lastLayoutHeight = 0
  let initialized = false
  let introTargetY = 0
  let wanderTarget = null
  let wanderIdleUntil = 0

  const getIntroTargetY = () => bounds.height * INTRO_TARGET_Y_RATIO

  const placeForMode = () => {
    const halfH = SPRITE_CONFIG.frameHeight / 2

    if (mode === GameMode.INTRO) {
      character.x = bounds.width / 2
      character.y = bounds.height + halfH
      character.direction = 'up'
      character.moving = true
      introTargetY = getIntroTargetY()
      return
    }

    if (mode === GameMode.WANDER) {
      character.setPosition(bounds.width / 2, bounds.height / 2, bounds)
      character.direction = 'down'
      character.setIdle()
      wanderTarget = randomWanderPoint(bounds)
      wanderIdleUntil = 0
      return
    }

    character.setPosition(bounds.width / 2, bounds.height / 2, bounds)
    character.direction = 'down'
    character.setIdle()
  }

  const resize = () => {
    const layoutWidth = window.innerWidth
    const layoutHeight = window.innerHeight

    console.log(">>>>>", layoutWidth)

    if (
      layoutWidth === lastLayoutWidth &&
      layoutHeight === lastLayoutHeight
    ) {
      return
    }

    lastLayoutWidth = layoutWidth
    lastLayoutHeight = layoutHeight

    const dpr = window.devicePixelRatio || 1

    canvas.style.width = `${layoutWidth}px`
    canvas.style.height = `${layoutHeight}px`

    canvas.width = Math.max(1, Math.floor(layoutWidth * dpr))
    canvas.height = Math.max(1, Math.floor(layoutHeight * dpr))

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    bounds = {
      width: layoutWidth,
      height: layoutHeight,
    }

    if (!initialized) {
      placeForMode()
      initialized = true
    } else if (mode === GameMode.INTRO) {
      introTargetY = getIntroTargetY()
      character.x = bounds.width / 2
      character.clampToBounds(bounds)
    } else {
      character.clampToBounds(bounds)
    }
  }

  const updateWander = (delta, time) => {
    if (time < wanderIdleUntil) {
      character.tickIdle(delta)
      return
    }

    if (!wanderTarget) {
      wanderTarget = randomWanderPoint(bounds)
    }

    if (character.moveToward(delta, wanderTarget.x, wanderTarget.y, bounds)) {
      wanderTarget = null
      wanderIdleUntil =
        time + randomBetween(WANDER_IDLE_MIN_MS, WANDER_IDLE_MAX_MS)
    }
  }

  const keyMap = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
  }

  const setKey = (code, pressed) => {
    const direction = keyMap[code]
    if (direction) {
      input[direction] = pressed
    }
  }

  const onKeyDown = (event) => {
    if (mode !== GameMode.CONTROL) {
      return
    }

    if (keyMap[event.code]) {
      event.preventDefault()
      setKey(event.code, true)
    }
  }

  const onKeyUp = (event) => {
    if (mode !== GameMode.CONTROL) {
      return
    }

    if (keyMap[event.code]) {
      event.preventDefault()
      setKey(event.code, false)
    }
  }

  const onBlur = () => {
    input.up = false
    input.down = false
    input.left = false
    input.right = false
  }

  const tick = (time) => {
    const delta = lastTime ? (time - lastTime) / 1000 : 0
    lastTime = time

    if (mode === GameMode.INTRO) {
      const finished = character.walkUpIntro(delta, introTargetY)
      character.x = bounds.width / 2

      if (finished) {
        mode = GameMode.CONTROL
      }
    } else if (mode === GameMode.WANDER) {
      updateWander(delta, time)
    } else {
      character.updateFromInput(delta, input)
      character.clampToBounds(bounds)
    }

    ctx.clearRect(0, 0, bounds.width, bounds.height)
    character.draw(ctx)

    animationId = window.requestAnimationFrame(tick)
  }

  const start = () => {
    resize()
    animationId = window.requestAnimationFrame(tick)
  }

  const stop = () => {
    window.cancelAnimationFrame(animationId)
  }

  if (!mobile) {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
  }

  window.addEventListener('resize', resize)

  start()

  return {
    destroy() {
      stop()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('resize', resize)
    },
  }
}
