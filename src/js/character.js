const DIRECTIONS = {
  down: { row: 0, dx: 0, dy: 1 },
  left: { row: 1, dx: -1, dy: 0 },
  right: { row: 2, dx: 1, dy: 0 },
  up: { row: 3, dx: 0, dy: -1 },
}

export const SPRITE_CONFIG = {
  src: '/sprites/character.png',
  frameWidth: 48,
  frameHeight: 48,
  sheetColumns: 3,
  sheetRows: 4,
  framesPerDirection: 3,
  idleLegFrames: [0, 2],
  idleAnimationSpeed: 0.45,
  animationSpeed: 0.14,
  moveSpeed: 180,
  directions: DIRECTIONS,
}

export class Character {
  constructor(config) {
    this.config = config
    this.sprite = new Image()
    this.sprite.src = config.src

    this.x = 0
    this.y = 0
    this.direction = 'down'
    this.moving = false
    this.frameIndex = config.idleLegFrames[0]
    this.frameTimer = 0
    this.loaded = false
    this.loadError = false

    this.sprite.onload = () => {
      try {
        this.spriteSheet = this.prepareSpriteSheet(this.sprite)
      } catch {
        this.spriteSheet = this.sprite
      }

      this.loaded = true
    }

    this.sprite.onerror = () => {
      this.loadError = true
    }
  }

  setPosition(x, y, bounds) {
    const halfW = this.config.frameWidth / 2
    const halfH = this.config.frameHeight / 2

    this.x = Math.max(halfW, Math.min(bounds.width - halfW, x))
    this.y = Math.max(halfH, Math.min(bounds.height - halfH, y))
  }

  advanceAnimation(delta) {
    const { framesPerDirection, animationSpeed } = this.config

    this.frameTimer += delta
    if (this.frameTimer >= animationSpeed) {
      this.frameTimer = 0
      this.frameIndex = (this.frameIndex + 1) % framesPerDirection
    }
  }

  advanceIdleAnimation(delta) {
    const { idleLegFrames, idleAnimationSpeed } = this.config
    const [leftFrame, rightFrame] = idleLegFrames

    this.frameTimer += delta
    if (this.frameTimer >= idleAnimationSpeed) {
      this.frameTimer = 0
      this.frameIndex =
        this.frameIndex === leftFrame ? rightFrame : leftFrame
    }
  }

  setIdle() {
    this.moving = false
    this.frameIndex = this.config.idleLegFrames[0]
    this.frameTimer = 0
  }

  tickIdle(delta) {
    this.moving = false
    this.advanceIdleAnimation(delta)
  }

  updateFromInput(delta, input) {
    const { directions, moveSpeed } = this.config

    let dx = 0
    let dy = 0

    if (input.up) {
      dy -= 1
      this.direction = 'up'
    }
    if (input.down) {
      dy += 1
      this.direction = 'down'
    }
    if (input.left) {
      dx -= 1
      this.direction = 'left'
    }
    if (input.right) {
      dx += 1
      this.direction = 'right'
    }

    this.moving = dx !== 0 || dy !== 0

    if (this.moving) {
      const length = Math.hypot(dx, dy) || 1
      this.x += (dx / length) * moveSpeed * delta
      this.y += (dy / length) * moveSpeed * delta
      this.advanceAnimation(delta)
    } else {
      this.tickIdle(delta)
    }
  }

  walkUpIntro(delta, targetY) {
    const { moveSpeed } = this.config

    this.direction = 'up'
    this.moving = true
    this.y -= moveSpeed * delta
    this.advanceAnimation(delta)

    if (this.y <= targetY) {
      this.y = targetY
      this.direction = 'down'
      this.setIdle()
      return true
    }

    return false
  }

  moveToward(delta, targetX, targetY, bounds) {
    const { moveSpeed } = this.config
    const dx = targetX - this.x
    const dy = targetY - this.y
    const distance = Math.hypot(dx, dy)

    if (distance < 6) {
      this.setPosition(targetX, targetY, bounds)
      this.setIdle()
      return true
    }

    const nx = dx / distance
    const ny = dy / distance

    if (Math.abs(nx) > Math.abs(ny)) {
      this.direction = nx > 0 ? 'right' : 'left'
    } else {
      this.direction = ny > 0 ? 'down' : 'up'
    }

    this.moving = true
    this.x += nx * moveSpeed * delta
    this.y += ny * moveSpeed * delta
    this.advanceAnimation(delta)
    this.clampToBounds(bounds)

    return false
  }

  prepareSpriteSheet(image) {
    const { frameWidth, frameHeight, sheetColumns, sheetRows } = this.config
    const sheetWidth = frameWidth * sheetColumns
    const sheetHeight = frameHeight * sheetRows

    const canvas = document.createElement('canvas')
    canvas.width = sheetWidth
    canvas.height = sheetHeight

    const context = canvas.getContext('2d')
    context.drawImage(
      image,
      0,
      0,
      sheetWidth,
      sheetHeight,
      0,
      0,
      sheetWidth,
      sheetHeight,
    )

    const { data } = context.getImageData(0, 0, sheetWidth, sheetHeight)

    for (let index = 0; index < data.length; index += 4) {
      const isBlack =
        data[index] < 16 && data[index + 1] < 16 && data[index + 2] < 16

      if (isBlack) {
        data[index + 3] = 0
      }
    }

    context.putImageData(new ImageData(data, sheetWidth, sheetHeight), 0, 0)

    return canvas
  }

  clampToBounds(bounds) {
    this.setPosition(this.x, this.y, bounds)
  }

  draw(ctx) {
    const { frameWidth, frameHeight, directions } = this.config

    if (this.loadError) {
      this.drawPlaceholder(ctx)
      return
    }

    if (!this.loaded) {
      return
    }

    const row = directions[this.direction].row
    const sx = this.frameIndex * frameWidth
    const sy = row * frameHeight

    ctx.drawImage(
      this.spriteSheet ?? this.sprite,
      sx,
      sy,
      frameWidth,
      frameHeight,
      this.x - frameWidth / 2,
      this.y - frameHeight / 2,
      frameWidth,
      frameHeight,
    )
  }

  drawPlaceholder(ctx) {
    const size = this.config.frameWidth

    ctx.fillStyle = '#3d6b4f'
    ctx.fillRect(this.x - size / 2, this.y - size / 2, size, size)

    ctx.fillStyle = '#ffffff'
    ctx.font = '10px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('sprite?', this.x, this.y + 4)
  }
}
