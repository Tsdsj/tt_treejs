<script setup>
/**
 * 模块名称：pages/Particles
 * 主要功能：WebAR 粒子互动页面（手势识别 + 鼠标/触摸指针交互），负责把输入映射为粒子引擎的控制量。
 * 依赖关系：
 * - window.THREE：Three.js 渲染
 * - window.Hands / window.Camera：MediaPipe Hands 手势识别
 * - features/particles：粒子引擎、目标形状生成、手势与指针映射
 *
 * 使用示例：
 * - 路由访问：/ar
 */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useResponsive } from '../utils/useResponsive.js'
import { createParticleEngine } from '../features/particles/engine/particleEngine.js'
import { detectGesture } from '../features/particles/gesture/detectGesture.js'
import { computeHandBounds, computePinchIntensity, computeScaleFactorFromArea, computeTwoHandControl } from '../features/particles/hand/handMetrics.js'
import { createPointerProjector } from '../features/particles/interaction/pointerProjector.js'
import { makeHeartTargets, makeSphereTargets, makeStarTargets, makeTextTargets, makeTorusTargets } from '../features/particles/targets/targets.js'
import ParticlesHud from '../features/particles/components/ParticlesHud.vue'
import ParticlesHelp from '../features/particles/components/ParticlesHelp.vue'
const THREE = window.THREE

const videoEl = ref(null)
const mountEl = ref(null)
const wrapEl = ref(null)
const inputEl = ref(null)
const helpOpen = ref(true)
const gestureName = ref('')
const scaleDisplay = ref('1.00')

const N = 16000
let scaleFactor = 1
let lastGesture = ''
let pointerSource = ''
let handPinch = 0
let handPinchDown = false
let twoHandRefDist = 0
let twoHandRefScale = 1
let prevTwoAngle = 0
let prevTwoTime = 0
let mpHands = null
let mpCam = null
let engine = null
let projector = null

const { isMobile, orientation, canvasW, canvasH, baseScale, recompute } = useResponsive(wrapEl)

function applySize() {
  if (!engine) return
  engine.resize(canvasW.value, canvasH.value)
}

watch([canvasW, canvasH], () => { applySize() })
watch(orientation, () => {
  if (engine) engine.setPointSize(isMobile.value && orientation.value === 'portrait' ? 0.018 : 0.02)
  applySize()
})

function onPointerDown(e) {
  if (!inputEl.value) return
  e.preventDefault()
  pointerSource = 'mouse'
  if (!engine || !projector) return
  const now = performance.now()
  engine.pointer.setActive(true)
  engine.pointer.setDown(true, now)
  const world = projector.updateFromClient(wrapEl.value, e.clientX, e.clientY)
  if (world) {
    engine.pointer.setWorld(world.x, world.y, world.z)
    engine.pointer.pushTrail(world.x, world.y, world.z)
    engine.pointer.addWave(world.x, world.y, world.z, 1.1)
  }
  try { inputEl.value.setPointerCapture(e.pointerId) } catch {}
}

function onPointerMove(e) {
  e.preventDefault()
  pointerSource = 'mouse'
  if (!engine || !projector) return
  engine.pointer.setActive(true)
  const world = projector.updateFromClient(wrapEl.value, e.clientX, e.clientY)
  if (world) {
    engine.pointer.setWorld(world.x, world.y, world.z)
    engine.pointer.pushTrail(world.x, world.y, world.z)
  }
}

function onPointerUp(e) {
  if (!engine || !projector) return
  e.preventDefault()
  const now = performance.now()
  engine.pointer.setDown(false, now)
  const world = projector.updateFromClient(wrapEl.value, e.clientX, e.clientY)
  if (world) engine.pointer.addWave(world.x, world.y, world.z, 0.9)
  try { inputEl.value.releasePointerCapture(e.pointerId) } catch {}
}

function onPointerCancel(e) {
  e.preventDefault()
  if (!engine) return
  engine.pointer.setActive(false)
  engine.pointer.setDown(false, performance.now())
}

function onPointerLeave() {
  if (pointerSource !== 'mouse') return
  engine.pointer.setActive(false)
}

let prevPalmCenter = null
let prevTime = performance.now()

function onHandResults(res) {
  if (!engine || !projector) return
  const lms = res.multiHandLandmarks || []
  const gesture = detectGesture(lms)
  if (gesture) gestureName.value = gesture
  if (gesture && gesture !== lastGesture) {
    engine.explode()
    lastGesture = gesture
    if (gesture === '张手') engine.setTargets(makeSphereTargets(N, 1))
    else if (gesture === '剪刀手') { makeTextTargets(N).then(t => engine.setTargets(t)) }
    else if (gesture === '握拳') engine.setTargets(makeTorusTargets(N, 0.9, 0.35))
    else if (gesture === '食指') engine.setTargets(makeStarTargets(N))
    else if (gesture === '竖拇指') engine.setTargets(makeHeartTargets(N))
  }
  if (lms.length) {
    const p = lms[0]
    const bounds = computeHandBounds(p)
    const s = computeScaleFactorFromArea(bounds.area)
    scaleFactor = baseScale.value * s
    engine.setScaleFactor(scaleFactor)
    scaleDisplay.value = scaleFactor.toFixed(2)
    const cx = bounds.cx
    const cy = bounds.cy
    const now = performance.now()
    if (prevPalmCenter) {
      const dx = cx - prevPalmCenter.x
      const dy = cy - prevPalmCenter.y
      const dt = Math.max(1, now - prevTime)
      const speed = Math.sqrt(dx * dx + dy * dy) / dt
      if (speed > 0.0022) engine.applyWindDelta((dx > 0 ? 1 : -1) * speed * 8, (dy > 0 ? 1 : -1) * speed * 8, 0)
    }
    prevPalmCenter = { x: cx, y: cy }
    prevTime = now

    const pinch = computePinchIntensity(p, bounds)
    handPinch = handPinch * 0.82 + pinch * 0.18
    const down = handPinch > 0.62
    pointerSource = 'hand'
    engine.pointer.setActive(true)
    engine.pointer.setStrength(0.65 + 1.35 * handPinch)
    const world = projector.updateFromNormalized(p[8].x, p[8].y)
    if (world) {
      engine.pointer.setWorld(world.x, world.y, world.z)
      engine.pointer.pushTrail(world.x, world.y, world.z)
      if (down && !handPinchDown) engine.pointer.addWave(world.x, world.y, world.z, 1.0 + 0.7 * handPinch)
    }
    handPinchDown = down
    engine.pointer.setDown(down, now)

    if (lms.length >= 2) {
      const p2 = lms[1]
      const { dist, angle: ang } = computeTwoHandControl(p, p2)
      if (!twoHandRefDist) {
        twoHandRefDist = dist
        twoHandRefScale = scaleFactor
        prevTwoAngle = ang
        prevTwoTime = now
      } else {
        const zoom = dist / twoHandRefDist
        scaleFactor = Math.max(0.55 * baseScale.value, Math.min(1.85 * baseScale.value, twoHandRefScale * zoom))
        engine.setScaleFactor(scaleFactor)
        scaleDisplay.value = scaleFactor.toFixed(2)
        const dt = Math.max(1, now - prevTwoTime)
        let da = ang - prevTwoAngle
        if (da > Math.PI) da -= Math.PI * 2
        if (da < -Math.PI) da += Math.PI * 2
        const spin = da / dt
        engine.applyWindDelta(-Math.sin(ang) * spin * 42, Math.cos(ang) * spin * 42, 0)
        prevTwoAngle = ang
        prevTwoTime = now
      }
    } else {
      twoHandRefDist = 0
    }
  }
  if (!lms.length && pointerSource === 'hand') {
    engine.pointer.setActive(false)
    engine.pointer.setDown(false, performance.now())
    handPinchDown = false
    twoHandRefDist = 0
  }
}

onMounted(async () => {
  recompute()
  engine = createParticleEngine({
    THREE,
    mountEl: mountEl.value,
    width: canvasW.value,
    height: canvasH.value,
    N,
    pointColor: 0x00ffff,
    pointSize: 0.02
  })
  engine.init()
  engine.pointer.setRadius(Math.max(0.55, Math.min(1.0, 0.8 * baseScale.value)))
  engine.pointer.setStrength(isMobile.value ? 1.2 : 1)
  projector = createPointerProjector({ THREE, camera: engine.getCamera() })
  engine.start()
  const HandsCtor = window.Hands
  const CameraCtor = window.Camera
  mpHands = new HandsCtor({ locateFile: (f) => `https://unpkg.com/@mediapipe/hands/${f}` })
  mpHands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.6 })
  mpHands.onResults(onHandResults)
  mpCam = new CameraCtor(videoEl.value, { onFrame: async () => { await mpHands.send({ image: videoEl.value }) }, width: canvasW.value, height: canvasH.value })
  mpCam.start()
  engine.setTargets(makeSphereTargets(N, 1))
})

onUnmounted(() => {
  try { mpCam && mpCam.stop && mpCam.stop() } catch {}
  try { mpHands && mpHands.close && mpHands.close() } catch {}
  try { engine && engine.dispose && engine.dispose() } catch {}
})
</script>

<template>
  <div class="page">
    <ParticlesHud
      :gestureName="gestureName"
      :scaleDisplay="scaleDisplay"
      :isMobile="isMobile"
      :orientation="orientation"
      :helpOpen="helpOpen"
      @toggle-help="helpOpen = !helpOpen"
    />
    <div class="wrap" ref="wrapEl" :style="{ width: canvasW + 'px', height: canvasH + 'px' }">
      <div class="scanlines"></div>
      <video ref="videoEl" autoplay playsinline muted class="video"></video>
      <div ref="mountEl" class="overlay"></div>
      <div
        ref="inputEl"
        class="input-layer"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
        @pointerleave="onPointerLeave"
      ></div>
    </div>
    <ParticlesHelp v-if="helpOpen" />
  </div>
</template>

<style scoped>
.page { min-height: 100vh; background: radial-gradient(1200px 600px at 50% 0%, rgba(0,255,255,0.08), transparent 65%), #0a0e12; color: #c8f6ff; }
.wrap { position: relative; width: 960px; max-width: calc(100vw - 24px); margin: 16px auto 48px; border: 1px solid rgba(0,255,255,0.25); border-radius: 12px; box-shadow: 0 0 28px rgba(0,255,255,0.15), inset 0 0 22px rgba(0,255,255,0.06); overflow: hidden; }
.video { width: 100%; height: auto; display: block; background: #000; filter: contrast(1.02) saturate(1.05); }
.overlay { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
.input-layer { position:absolute; inset:0; pointer-events:auto; touch-action:none; }
.scanlines { position:absolute; inset:0; background-image: repeating-linear-gradient(transparent, transparent 2px, rgba(0,255,255,0.06) 3px); mix-blend-mode: screen; pointer-events:none; }
@media (max-width: 768px) { .wrap { border-radius: 8px } }
</style>
