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
let themeProgress = 0 // 0 = day, 1 = sunset, 2 = night

// Theme color palettes
const themes = [
  { // Day (0-19)
    skyTop: '#4ec0ca',
    skyMid: '#67d1da',
    skyBottom: '#a8e6ce',
    cloud: 'rgba(255, 255, 255, 0.6)',
    ground: '#d2b48c',
    grass: '#5cb85c',
    grassEdge: '#4a9e4a',
    groundPattern: '#c4a67a',
    pipeLight: '#6ece6e',
    pipeDark: '#3a8e3a',
  },
  { // Sunset (20-39)
    skyTop: '#2c1654',
    skyMid: '#c0392b',
    skyBottom: '#f39c12',
    cloud: 'rgba(255, 180, 100, 0.5)',
    ground: '#8B6914',
    grass: '#7a6322',
    grassEdge: '#5a4a18',
    groundPattern: '#7a5c10',
    pipeLight: '#c0392b',
    pipeDark: '#7b241c',
  },
  { // Night (40+)
    skyTop: '#0a0a2a',
    skyMid: '#111144',
    skyBottom: '#1a1a4a',
    cloud: 'rgba(150, 150, 200, 0.25)',
    ground: '#2a2a3a',
    grass: '#1a3a2a',
    grassEdge: '#0f2a1a',
    groundPattern: '#222233',
    pipeLight: '#4a4a8a',
    pipeDark: '#2a2a5a',
  },
]

function lerpColor(a: string, b: string, t: number): string {
  const parseHex = (hex: string) => {
    const h = hex.replace('#', '')
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const parseRgba = (rgba: string) => {
    const m = rgba.match(/[\d.]+/g)
    return m ? m.map(Number) : [0, 0, 0, 1]
  }

  const isRgbaA = a.startsWith('rgba')
  const isRgbaB = b.startsWith('rgba')

  if (isRgbaA && isRgbaB) {
    const ca = parseRgba(a)
    const cb = parseRgba(b)
    const r = Math.round(ca[0] + (cb[0] - ca[0]) * t)
    const g = Math.round(ca[1] + (cb[1] - ca[1]) * t)
    const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t)
    const al = ca[3] + (cb[3] - ca[3]) * t
    return `rgba(${r}, ${g}, ${bl}, ${al.toFixed(2)})`
  }

  const ca = parseHex(a)
  const cb = parseHex(b)
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t)
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t)
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t)
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`
}

function getCurrentTheme() {
  const scoreVal = displayScore.value
  const THRESHOLD = 20

  if (scoreVal < THRESHOLD) {
    const t = scoreVal / THRESHOLD
    themeProgress = t
    return blendThemes(themes[0], themes[0], 0) // pure day
  } else if (scoreVal < THRESHOLD * 2) {
    const t = (scoreVal - THRESHOLD) / THRESHOLD
    themeProgress = 1 + t
    return blendThemes(themes[0], themes[1], t)
  } else if (scoreVal < THRESHOLD * 3) {
    const t = (scoreVal - THRESHOLD * 2) / THRESHOLD
    themeProgress = 2 + t
    return blendThemes(themes[1], themes[2], t)
  } else {
    themeProgress = 3
    return blendThemes(themes[2], themes[2], 0) // pure night
  }
}

function blendThemes(a: typeof themes[0], b: typeof themes[0], t: number) {
  const result: Record<string, string> = {}
  for (const key of Object.keys(a) as (keyof typeof a)[]) {
    result[key] = lerpColor(a[key], b[key], t)
  }
  return result as typeof themes[0]
}

const birdSystem = useBird(CANVAS_WIDTH, CANVAS_HEIGHT)
const pipeSystem = usePipes(CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_HEIGHT)
const collision = useCollision(CANVAS_HEIGHT, GROUND_HEIGHT)
const score = useScore()

let stars: { x: number; y: number; size: number; twinkle: number }[] = []
function generateStars() {
  stars = Array.from({ length: 60 }, () => ({
    x: Math.random() * CANVAS_WIDTH,
    y: Math.random() * (CANVAS_HEIGHT - GROUND_HEIGHT - 100),
    size: Math.random() * 2 + 0.5,
    twinkle: Math.random() * Math.PI * 2,
  }))
}
generateStars()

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
    const theme = getCurrentTheme()
    renderBackground(ctx, theme)
    pipeSystem.render(ctx, theme)
    renderGround(ctx, theme)
    birdSystem.render(ctx, wingPhase)

    if (gameState.value === 'PLAYING') {
      score.renderScore(ctx, CANVAS_WIDTH)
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

function renderBackground(ctx: CanvasRenderingContext2D, theme: typeof themes[0]) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT - GROUND_HEIGHT)
  gradient.addColorStop(0, theme.skyTop)
  gradient.addColorStop(0.5, theme.skyMid)
  gradient.addColorStop(1, theme.skyBottom)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Stars (visible from sunset onwards)
  if (themeProgress > 1) {
    const starAlpha = Math.min((themeProgress - 1) / 1.5, 1)
    for (const star of stars) {
      const twinkle = 0.4 + Math.sin(Date.now() / 500 + star.twinkle) * 0.6
      ctx.fillStyle = `rgba(255, 255, 230, ${starAlpha * twinkle})`
      ctx.beginPath()
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Moon (visible in night)
  if (themeProgress > 1.5) {
    const moonAlpha = Math.min((themeProgress - 1.5) / 1, 1)
    ctx.save()
    ctx.globalAlpha = moonAlpha
    ctx.fillStyle = '#f5f5dc'
    ctx.beginPath()
    ctx.arc(320, 60, 25, 0, Math.PI * 2)
    ctx.fill()
    // Moon shadow
    ctx.fillStyle = themes[themeProgress >= 3 ? 2 : 1].skyTop
    ctx.beginPath()
    ctx.arc(330, 55, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Clouds
  ctx.fillStyle = theme.cloud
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

function renderGround(ctx: CanvasRenderingContext2D, theme: typeof themes[0]) {
  const groundY = CANVAS_HEIGHT - GROUND_HEIGHT

  ctx.fillStyle = theme.ground
  ctx.fillRect(0, groundY, CANVAS_WIDTH, GROUND_HEIGHT)

  ctx.fillStyle = theme.grass
  ctx.fillRect(0, groundY, CANVAS_WIDTH, 16)

  ctx.fillStyle = theme.grassEdge
  ctx.fillRect(0, groundY + 16, CANVAS_WIDTH, 4)

  ctx.fillStyle = theme.groundPattern
  for (let x = -groundOffset; x < CANVAS_WIDTH; x += 24) {
    ctx.fillRect(x, groundY + 24, 12, 4)
    ctx.fillRect(x + 12, groundY + 36, 12, 4)
  }
}

function renderGameOver(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  const panelW = 260
  const panelH = 200
  const panelX = (CANVAS_WIDTH - panelW) / 2
  const panelY = (CANVAS_HEIGHT - panelH) / 2 - 30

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

  ctx.fillStyle = '#e74c3c'
  ctx.font = 'bold 32px "Segoe UI", sans-serif'
  ctx.fillText('Game Over', CANVAS_WIDTH / 2, panelY + 42)

  ctx.fillStyle = '#2c3e50'
  ctx.font = '18px "Segoe UI", sans-serif'
  ctx.fillText('Score', CANVAS_WIDTH / 2, panelY + 80)
  ctx.font = 'bold 36px "Segoe UI", sans-serif'
  ctx.fillText(String(displayScore.value), CANVAS_WIDTH / 2, panelY + 116)

  ctx.font = '16px "Segoe UI", sans-serif'
  ctx.fillStyle = '#7f8c8d'
  ctx.fillText(`Meilleur : ${displayBestScore.value}`, CANVAS_WIDTH / 2, panelY + 150)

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
  themeProgress = 0
  gameState.value = 'PLAYING'
  birdSystem.jump()
}

function gameOver() {
  gameState.value = 'GAME_OVER'
  score.saveBestScore()
  displayBestScore.value = score.getBestScore()
  flashAlpha = 1
}

function handleInput() {
  if (gameState.value === 'PLAYING') {
    birdSystem.jump()
  } else if (gameState.value === 'GAME_OVER') {
    startGame()
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault()
    if (gameState.value === 'MENU') {
      startGame()
    } else {
      handleInput()
    }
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
    <div class="game-container">
      <canvas
        ref="canvasRef"
        class="game-canvas"
        @click="handleInput"
        @touchstart.prevent="handleInput"
      />

      <!-- Menu overlay -->
      <div v-if="gameState === 'MENU'" class="menu-overlay">
        <div class="menu-content">
          <h1 class="menu-title">🐦 Flappy Bird</h1>
          <p class="menu-subtitle">Évite les tuyaux !</p>
          <button class="start-button" @click.stop="startGame">
            ▶ START
          </button>
          <p class="menu-hint">ou appuie sur <kbd>Espace</kbd> / <kbd>↑</kbd></p>
          <div v-if="displayBestScore > 0" class="menu-best">
            🏆 Meilleur : {{ displayBestScore }}
          </div>
        </div>
      </div>

      <!-- Game Over overlay -->
      <div v-if="gameState === 'GAME_OVER'" class="gameover-overlay" @click.stop="startGame">
        <div class="gameover-content">
          <h2 class="gameover-title">Game Over</h2>
          <div class="gameover-score">{{ displayScore }}</div>
          <div class="gameover-best">🏆 Meilleur : {{ displayBestScore }}</div>
          <button class="restart-button" @click.stop="startGame">
            ↻ Rejouer
          </button>
          <p class="gameover-hint">Espace / ↑ / Clic</p>
        </div>
      </div>
    </div>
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

.game-container {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.game-canvas {
  display: block;
  cursor: pointer;
}

/* ---- Menu ---- */
.menu-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(2px);
}

.menu-content {
  text-align: center;
  color: white;
}

.menu-title {
  font-size: 44px;
  font-weight: 800;
  margin: 0 0 6px;
  text-shadow: 2px 3px 6px rgba(0, 0, 0, 0.4);
}

.menu-subtitle {
  font-size: 16px;
  margin: 0 0 28px;
  opacity: 0.85;
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.3);
}

.start-button {
  display: inline-block;
  padding: 14px 48px;
  font-size: 22px;
  font-weight: 700;
  color: white;
  background: linear-gradient(135deg, #27ae60, #2ecc71);
  border: none;
  border-radius: 50px;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(39, 174, 96, 0.5);
  transition: transform 0.15s, box-shadow 0.15s;
  letter-spacing: 2px;
}

.start-button:hover {
  transform: scale(1.06);
  box-shadow: 0 6px 24px rgba(39, 174, 96, 0.6);
}

.start-button:active {
  transform: scale(0.97);
}

.menu-hint {
  margin-top: 16px;
  font-size: 13px;
  opacity: 0.6;
}

.menu-hint kbd {
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 7px;
  border-radius: 4px;
  font-family: inherit;
  font-size: 12px;
}

.menu-best {
  margin-top: 18px;
  font-size: 15px;
  opacity: 0.8;
}

/* ---- Game Over ---- */
.gameover-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.gameover-content {
  text-align: center;
  color: white;
  animation: slideDown 0.35s ease-out;
}

@keyframes slideDown {
  from { transform: translateY(-30px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.gameover-title {
  font-size: 36px;
  font-weight: 800;
  color: #e74c3c;
  margin: 0 0 8px;
  text-shadow: 2px 3px 6px rgba(0, 0, 0, 0.5);
}

.gameover-score {
  font-size: 56px;
  font-weight: 800;
  margin: 4px 0;
  text-shadow: 2px 3px 8px rgba(0, 0, 0, 0.5);
}

.gameover-best {
  font-size: 16px;
  opacity: 0.8;
  margin-bottom: 20px;
}

.restart-button {
  display: inline-block;
  padding: 12px 36px;
  font-size: 18px;
  font-weight: 700;
  color: white;
  background: linear-gradient(135deg, #e67e22, #f39c12);
  border: none;
  border-radius: 50px;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(230, 126, 34, 0.5);
  transition: transform 0.15s, box-shadow 0.15s;
}

.restart-button:hover {
  transform: scale(1.06);
  box-shadow: 0 6px 24px rgba(230, 126, 34, 0.6);
}

.restart-button:active {
  transform: scale(0.97);
}

.gameover-hint {
  margin-top: 12px;
  font-size: 13px;
  opacity: 0.5;
}
</style>
