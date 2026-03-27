export function useGameLoop(callbacks: {
  update: (dt: number) => void
  render: (ctx: CanvasRenderingContext2D) => void
}) {
  let animationId: number | null = null
  let lastTime = 0
  let running = false
  let ctx: CanvasRenderingContext2D | null = null

  function setContext(context: CanvasRenderingContext2D) {
    ctx = context
  }

  function loop(timestamp: number) {
    if (!running) return

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05) // cap at 50ms
    lastTime = timestamp

    callbacks.update(dt)
    if (ctx) {
      callbacks.render(ctx)
    }

    animationId = requestAnimationFrame(loop)
  }

  function start() {
    if (running) return
    running = true
    lastTime = performance.now()
    animationId = requestAnimationFrame(loop)
  }

  function stop() {
    running = false
    if (animationId !== null) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
  }

  function reset() {
    stop()
  }

  return { start, stop, reset, setContext }
}
