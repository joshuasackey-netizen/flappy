import type { Bird } from './useBird'
import type { Pipe } from './usePipes'

const BEST_SCORE_KEY = 'flappy-bird-best-score'

export function useScore() {
  let score = 0
  let bestScore = 0

  function loadBestScore() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(BEST_SCORE_KEY)
      if (saved) bestScore = parseInt(saved, 10) || 0
    }
  }

  function saveBestScore() {
    if (typeof window !== 'undefined') {
      if (score > bestScore) {
        bestScore = score
        localStorage.setItem(BEST_SCORE_KEY, String(bestScore))
      }
    }
  }

  function reset() {
    score = 0
  }

  function checkScore(bird: Bird, pipes: Pipe[]): number {
    for (const pipe of pipes) {
      if (!pipe.scored && pipe.x + pipe.width / 2 < bird.x) {
        pipe.scored = true
        score++
      }
    }
    return score
  }

  function getScore() {
    return score
  }

  function getBestScore() {
    return bestScore
  }

  function renderScore(ctx: CanvasRenderingContext2D, canvasWidth: number) {
    ctx.save()
    ctx.fillStyle = 'white'
    ctx.font = 'bold 48px "Segoe UI", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'

    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.5)'
    ctx.shadowBlur = 4
    ctx.shadowOffsetX = 2
    ctx.shadowOffsetY = 2

    ctx.fillText(String(score), canvasWidth / 2, 40)

    // Stroke
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = '#2c3e50'
    ctx.lineWidth = 2
    ctx.strokeText(String(score), canvasWidth / 2, 40)

    ctx.restore()
  }

  return { reset, checkScore, getScore, getBestScore, loadBestScore, saveBestScore, renderScore }
}
