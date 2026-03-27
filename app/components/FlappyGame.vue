<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGameLoop } from '~/composables/useGameLoop'
import { useBird } from '~/composables/useBird'
import { usePipes } from '~/composables/usePipes'
import { useCollision } from '~/composables/useCollision'
import { useScore } from '~/composables/useScore'

type GameState = 'MENU' | 'PLAYING' | 'GAME_OVER'

const CANVAS_WIDTH = 400
const CANVAS_HEIGHT = 600
const GROUND_HEIGHT = 80

const canvasRef = ref<HTMLCanvasElement | null>(null)
const gameState = ref<GameState>('MENU')
const displayScore = ref(0)
const displayBestScore = ref(0)

let wingPhase = 0
let groundOffset = 0
let flashAlpha = 0

const birdSystem = useBird(CANVAS_WIDTH, CANVAS_HEIGHT)
const pipeSystem = usePipes(CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT)
const collision = useCollision(CANVAS_HEIGHT, GROUND_HEIGHT)
const score = useScore()

const gameLoop = useGameLoop({
  update(dt: number) {
    if (gameState.value === 'PLAYING') {
      wingPhase += dt * 12
      groundOffset = (groundOffset + 200 * dt) % 24

      birdSystem.update(dt)
      pipeSystem.update(dt)

      const currentScore = score.checkScore(birdSystem.bird, pipeSystem.pipes)
      displayScore.value = currentScore

      if (collision.checkCollision(birdSystem.bird, pipeSystem.pipes)) {
        gameOver()
      }
    } else if (gameState.value === 'MENU') {
      wingPhase += dt * 8
      birdSystem.bird.y = CANVAS_HEIGHT / 2 + Math.sin(Date.now() / 300) * 15
    }

    if (flashAlpha > 0) {
      flashAlpha -= dt * 3
    }
  },

  render(ctx: CanvasRenderingContext2D) {
    renderBackground(ctx)
    pipeSystem.render(ctx)
    renderGround(ctx)
    birdSystem.render(ctx, wingPhase)

    if (gameState.value === 'PLAYING') {
      score.renderScore(ctx, CANVAS_WIDTH)
    }

    if (gameState.value === 'MENU') {
      renderMenu(ctx)
    }

    if (gameState.value === 'GAME_OVER') {
      renderGameOver(ctx)
    }

    // Flash effect on death
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    }
  },
})

function renderBackground(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT - GROUND_HEIGHT)
  gradient.addColorStop(0, '#4ec0ca')
  gradient.addColorStop(0.5, '#67d1da')
  gradient.addColorStop(1, '#a8e6ce')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  drawCloud(ctx, 50, 80, 60)
  drawCloud(ctx, 200, 140, 45)
  drawCloud(ctx, 320, 60, 50)
  drawCloud(ctx, 140, 200, 35)
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath()
  ctx.arc(x, y, size * 0.5, 0, Math.PI * 2)
  ctx.arc(x + size * 0.35, y - size * 0.15, size * 0.4, 0, Math.PI * 2)
  ctx.arc(x + size * 0.6, y, size * 0.35, 0, Math.PI * 2)
  ctx.fill()
}

function renderGround(ctx: CanvasRenderingContext2D) {
  const groundY = CANVAS_HEIGHT - GROUND_HEIGHT

  // Main ground
  ctx.fillStyle = '#d2b48c'
  ctx.fillRect(0, groundY, CANVAS_WIDTH, GROUND_HEIGHT)

  // Grass strip
  ctx.fillStyle = '#5cb85c'
  ctx.fillRect(0, groundY, CANVAS_WIDTH, 16)

  // Dark grass edge
  ctx.fillStyle = '#4a9e4a'
  ctx.fillRect(0, groundY + 16, CANVAS_WIDTH, 4)

  // Ground pattern
  ctx.fillStyle = '#c4a67a'
  for (let x = -groundOffset; x < CANVAS_WIDTH; x += 24) {
    ctx.fillRect(x, groundY + 24, 12, 4)
    ctx.fillRect(x + 12, groundY + 36, 12, 4)
  }
}

function renderMenu(ctx: CanvasRenderingContext2D) {
  // Title
  ctx.save()
  ctx.fillStyle = 'white'
  ctx.font = 'bold 42px "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.4)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetX = 2
  ctx.shadowOffsetY = 3

  ctx.fillText('Flappy Bird', CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.22)

  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = '#2c3e50'
  ctx.lineWidth = 2
  ctx.strokeText('Flappy Bird', CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.22)

  // Instruction
  const pulse = 0.7 + Math.sin(Date.now() / 400) * 0.3
  ctx.globalAlpha = pulse
  ctx.font = '20px "Segoe UI", sans-serif'
  ctx.fillStyle = 'white'
  ctx.fillText('Cliquez ou Espace pour jouer', CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.72)
  ctx.globalAlpha = 1

  ctx.restore()
}

function renderGameOver(ctx: CanvasRenderingContext2D) {
  // Overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Score panel
  const panelW = 260
  const panelH = 200
  const panelX = (CANVAS_WIDTH - panelW) / 2
  const panelY = (CANVAS_HEIGHT - panelH) / 2 - 30

  // Panel background
  ctx.fillStyle = '#f5deb3'
  ctx.beginPath()
  roundRect(ctx, panelX, panelY, panelW, panelH, 12)
  ctx.fill()
  ctx.strokeStyle = '#8B7355'
  ctx.lineWidth = 3
  ctx.beginPath()
  roundRect(ctx, panelX, panelY, panelW, panelH, 12)
  ctx.stroke()

  ctx.save()
  ctx.textAlign = 'center'

  // "Game Over" title
  ctx.fillStyle = '#e74c3c'
  ctx.font = 'bold 32px "Segoe UI", sans-serif'
  ctx.fillText('Game Over', CANVAS_WIDTH / 2, panelY + 42)

  // Score
  ctx.fillStyle = '#2c3e50'
  ctx.font = '18px "Segoe UI", sans-serif'
  ctx.fillText('Score', CANVAS_WIDTH / 2, panelY + 80)
  ctx.font = 'bold 36px "Segoe UI", sans-serif'
  ctx.fillText(String(displayScore.value), CANVAS_WIDTH / 2, panelY + 116)

  // Best score
  ctx.font = '16px "Segoe UI", sans-serif'
  ctx.fillStyle = '#7f8c8d'
  ctx.fillText(`Meilleur : ${displayBestScore.value}`, CANVAS_WIDTH / 2, panelY + 150)

  // Restart instruction
  const pulse = 0.6 + Math.sin(Date.now() / 350) * 0.4
  ctx.globalAlpha = pulse
  ctx.fillStyle = 'white'
  ctx.font = '18px "Segoe UI", sans-serif'
  ctx.fillText('Cliquez ou Espace pour rejouer', CANVAS_WIDTH / 2, panelY + panelH + 40)
  ctx.globalAlpha = 1

  ctx.restore()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
) {
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
}

function startGame() {
  birdSystem.reset()
  pipeSystem.reset()
  score.reset()
  displayScore.value = 0
  flashAlpha = 0
  gameState.value = 'PLAYING'
}

function gameOver() {
  gameState.value = 'GAME_OVER'
  score.saveBestScore()
  displayBestScore.value = score.getBestScore()
  flashAlpha = 1
}

function handleInput() {
  if (gameState.value === 'MENU') {
    startGame()
    birdSystem.jump()
  } else if (gameState.value === 'PLAYING') {
    birdSystem.jump()
  } else if (gameState.value === 'GAME_OVER') {
    startGame()
    birdSystem.jump()
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault()
    handleInput()
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return

  canvas.width = CANVAS_WIDTH
  canvas.height = CANVAS_HEIGHT

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  score.loadBestScore()
  displayBestScore.value = score.getBestScore()

  gameLoop.setContext(ctx)
  gameLoop.start()

  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  gameLoop.stop()
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <div class="game-wrapper">
    <canvas
      ref="canvasRef"
      class="game-canvas"
      @click="handleInput"
      @touchstart.prevent="handleInput"
    />
  </div>
</template>

<style scoped>
.game-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: #1a1a2e;
}

.game-canvas {
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  cursor: pointer;
  max-width: 100%;
  max-height: 100vh;
}
</style>
