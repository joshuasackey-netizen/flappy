export interface Bird {
  x: number
  y: number
  velocity: number
  rotation: number
  width: number
  height: number
}

const GRAVITY = 750
const JUMP_FORCE = -320
const MAX_VELOCITY = 500
const ROTATION_SPEED = 3

export function useBird(canvasWidth: number, canvasHeight: number) {
  const bird: Bird = {
    x: canvasWidth * 0.2,
    y: canvasHeight / 2,
    velocity: 0,
    rotation: 0,
    width: 34,
    height: 26,
  }

  function reset() {
    bird.x = canvasWidth * 0.2
    bird.y = canvasHeight / 2
    bird.velocity = 0
    bird.rotation = 0
  }

  function jump() {
    bird.velocity = JUMP_FORCE
  }

  function update(dt: number) {
    bird.velocity += GRAVITY * dt
    bird.velocity = Math.min(bird.velocity, MAX_VELOCITY)
    bird.y += bird.velocity * dt

    // Rotation based on velocity
    const targetRotation = bird.velocity > 0
      ? Math.min(bird.velocity / MAX_VELOCITY * (Math.PI / 2), Math.PI / 2)
      : Math.max(bird.velocity / 400 * (-Math.PI / 4), -Math.PI / 4)
    bird.rotation += (targetRotation - bird.rotation) * ROTATION_SPEED * dt

    // Clamp to canvas
    if (bird.y < 0) {
      bird.y = 0
      bird.velocity = 0
    }
  }

  function render(ctx: CanvasRenderingContext2D, wingPhase: number) {
    ctx.save()
    ctx.translate(bird.x, bird.y)
    ctx.rotate(bird.rotation)

    // Body (yellow)
    ctx.fillStyle = '#f7dc6f'
    ctx.beginPath()
    ctx.ellipse(0, 0, bird.width / 2, bird.height / 2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#d4ac0d'
    ctx.lineWidth = 2
    ctx.stroke()

    // Wing
    const wingY = Math.sin(wingPhase) * 4
    ctx.fillStyle = '#f0c040'
    ctx.beginPath()
    ctx.ellipse(-4, wingY, 10, 6, -0.2, 0, Math.PI * 2)
    ctx.fill()

    // Eye
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.arc(8, -5, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'black'
    ctx.beginPath()
    ctx.arc(10, -5, 3, 0, Math.PI * 2)
    ctx.fill()

    // Beak
    ctx.fillStyle = '#e74c3c'
    ctx.beginPath()
    ctx.moveTo(14, -1)
    ctx.lineTo(22, 2)
    ctx.lineTo(14, 5)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  return { bird, reset, jump, update, render }
}
