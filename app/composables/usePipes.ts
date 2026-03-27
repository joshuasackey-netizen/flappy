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

    while (pipes.length > 0 && pipes[0].x < -PIPE_WIDTH) {
      pipes.shift()
    }
  }

  function render(ctx: CanvasRenderingContext2D, theme?: { pipeLight: string; pipeDark: string }) {
    const light = theme?.pipeLight ?? '#6ece6e'
    const dark = theme?.pipeDark ?? '#3a8e3a'

    for (const pipe of pipes) {
      const topHeight = pipe.gapY
      renderPipe(ctx, pipe.x, 0, pipe.width, topHeight, false, light, dark)

      const bottomY = pipe.gapY + pipe.gapHeight
      const bottomHeight = canvasHeight - groundHeight - bottomY
      renderPipe(ctx, pipe.x, bottomY, pipe.width, bottomHeight, true, light, dark)
    }
  }

  function renderPipe(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number,
    isBottom: boolean,
    light: string, dark: string
  ) {
    const gradient = ctx.createLinearGradient(x, 0, x + w, 0)
    gradient.addColorStop(0, dark)
    gradient.addColorStop(0.3, light)
    gradient.addColorStop(0.5, light)
    gradient.addColorStop(0.7, light)
    gradient.addColorStop(1, dark)
    ctx.fillStyle = gradient
    ctx.fillRect(x, y, w, h)

    ctx.strokeStyle = dark
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, w, h)

    const capHeight = 26
    const capOverhang = 6
    const capY = isBottom ? y : y + h - capHeight
    const capGradient = ctx.createLinearGradient(x - capOverhang, 0, x + w + capOverhang, 0)
    capGradient.addColorStop(0, dark)
    capGradient.addColorStop(0.3, light)
    capGradient.addColorStop(0.5, light)
    capGradient.addColorStop(0.7, light)
    capGradient.addColorStop(1, dark)
    ctx.fillStyle = capGradient
    ctx.fillRect(x - capOverhang, capY, w + capOverhang * 2, capHeight)
    ctx.strokeStyle = dark
    ctx.strokeRect(x - capOverhang, capY, w + capOverhang * 2, capHeight)
  }

  return { pipes, reset, update, render }
}
