export interface Pipe {
  x: number
  gapY: number
  width: number
  gapHeight: number
  scored: boolean
}

const PIPE_WIDTH = 60
const PIPE_GAP = 150
const PIPE_SPEED = 200
const PIPE_INTERVAL = 1.8

export function usePipes(canvasWidth: number, canvasHeight: number, groundHeight: number) {
  const pipes: Pipe[] = []
  let spawnTimer = 0

  function reset() {
    pipes.length = 0
    spawnTimer = 0
  }

  function spawnPipe() {
    const minY = 80
    const maxY = canvasHeight - groundHeight - PIPE_GAP - 80
    const gapY = minY + Math.random() * (maxY - minY)

    pipes.push({
      x: canvasWidth + PIPE_WIDTH,
      gapY,
      width: PIPE_WIDTH,
      gapHeight: PIPE_GAP,
      scored: false,
    })
  }

  function update(dt: number) {
    spawnTimer += dt
    if (spawnTimer >= PIPE_INTERVAL) {
      spawnPipe()
      spawnTimer = 0
    }

    for (const pipe of pipes) {
      pipe.x -= PIPE_SPEED * dt
    }

    // Remove off-screen pipes
    while (pipes.length > 0 && pipes[0].x < -PIPE_WIDTH) {
      pipes.shift()
    }
  }

  function render(ctx: CanvasRenderingContext2D) {
    for (const pipe of pipes) {
      // Top pipe
      const topHeight = pipe.gapY
      renderPipe(ctx, pipe.x, 0, pipe.width, topHeight, false)

      // Bottom pipe
      const bottomY = pipe.gapY + pipe.gapHeight
      const bottomHeight = canvasHeight - groundHeight - bottomY
      renderPipe(ctx, pipe.x, bottomY, pipe.width, bottomHeight, true)
    }
  }

  function renderPipe(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number,
    isBottom: boolean
  ) {
    // Main body
    const gradient = ctx.createLinearGradient(x, 0, x + w, 0)
    gradient.addColorStop(0, '#4a9e4a')
    gradient.addColorStop(0.3, '#6ece6e')
    gradient.addColorStop(0.5, '#7ede7e')
    gradient.addColorStop(0.7, '#6ece6e')
    gradient.addColorStop(1, '#3a8e3a')
    ctx.fillStyle = gradient
    ctx.fillRect(x, y, w, h)

    // Border
    ctx.strokeStyle = '#2d6e2d'
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, w, h)

    // Cap
    const capHeight = 26
    const capOverhang = 6
    const capY = isBottom ? y : y + h - capHeight
    const capGradient = ctx.createLinearGradient(x - capOverhang, 0, x + w + capOverhang, 0)
    capGradient.addColorStop(0, '#3a8e3a')
    capGradient.addColorStop(0.3, '#5ebe5e')
    capGradient.addColorStop(0.5, '#6ece6e')
    capGradient.addColorStop(0.7, '#5ebe5e')
    capGradient.addColorStop(1, '#2d6e2d')
    ctx.fillStyle = capGradient
    ctx.fillRect(x - capOverhang, capY, w + capOverhang * 2, capHeight)
    ctx.strokeStyle = '#2d6e2d'
    ctx.strokeRect(x - capOverhang, capY, w + capOverhang * 2, capHeight)
  }

  return { pipes, reset, update, render }
}
