import type { Bird } from './useBird'
import type { Pipe } from './usePipes'

export function useCollision(canvasHeight: number, groundHeight: number) {
  function checkCollision(bird: Bird, pipes: Pipe[]): boolean {
    // Ground collision
    if (bird.y + bird.height / 2 >= canvasHeight - groundHeight) {
      return true
    }

    // Ceiling collision
    if (bird.y - bird.height / 2 <= 0) {
      return true
    }

    // Pipe collisions (AABB)
    const birdLeft = bird.x - bird.width / 2 + 4 // slight padding for forgiveness
    const birdRight = bird.x + bird.width / 2 - 4
    const birdTop = bird.y - bird.height / 2 + 4
    const birdBottom = bird.y + bird.height / 2 - 4

    for (const pipe of pipes) {
      // Top pipe
      if (
        birdRight > pipe.x &&
        birdLeft < pipe.x + pipe.width &&
        birdTop < pipe.gapY
      ) {
        return true
      }

      // Bottom pipe
      const bottomPipeTop = pipe.gapY + pipe.gapHeight
      if (
        birdRight > pipe.x &&
        birdLeft < pipe.x + pipe.width &&
        birdBottom > bottomPipeTop
      ) {
        return true
      }
    }

    return false
  }

  return { checkCollision }
}
