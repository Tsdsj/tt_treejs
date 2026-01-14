/**
 * 模块名称：particles/engine/particleEngine
 * 主要功能：封装 Three.js 粒子系统的创建、更新（物理步进）、渲染与交互力场（指针/轨迹/涟漪）。
 * 依赖关系：
 * - Three.js（从调用方传入 window.THREE）
 * - particles/utils/math：randRange
 *
 * 使用示例：
 * ```js
 * const engine = createParticleEngine({ THREE, mountEl, width, height, N: 16000 })
 * engine.init()
 * engine.setTargets(makeSphereTargets(16000, 1))
 * engine.start()
 * ```
 */

import { randRange } from '../utils/math.js'

/**
 * 创建粒子引擎（与页面保持一致的默认参数和行为）。
 * @param {{
 *  THREE:any,
 *  mountEl:HTMLElement,
 *  width:number,
 *  height:number,
 *  N:number,
 *  pointColor?:number,
 *  pointSize?:number
 * }} opts 参数
 * @returns {{
 *  init:()=>void,
 *  start:()=>void,
 *  stop:()=>void,
 *  resize:(w:number,h:number)=>void,
 *  dispose:()=>void,
 *  setTargets:(t:Float32Array)=>void,
 *  explode:()=>void,
 *  setScaleFactor:(s:number)=>void,
 *  setPointSize:(s:number)=>void,
 *  applyWindDelta:(dx:number,dy:number,dz?:number)=>void,
 *  getCamera:()=>any,
 *  pointer:{
 *    setActive:(a:boolean)=>void,
 *    setDown:(d:boolean, nowMs:number)=>void,
 *    setWorld:(x:number,y:number,z:number)=>void,
 *    setStrength:(v:number)=>void,
 *    setRadius:(v:number)=>void,
 *    pushTrail:(x:number,y:number,z:number)=>void,
 *    addWave:(x:number,y:number,z:number,strength?:number)=>void
 *  }
 * }} 引擎实例
 */
export function createParticleEngine(opts) {
  const { THREE, mountEl, width, height, N, pointColor = 0x00ffff, pointSize = 0.02 } = opts

  let renderer, scene, camera, points, geom, material
  let positions, velocities, accelerations, targets = null
  const wind = new THREE.Vector3(0, 0, 0)
  const windDecay = 0.92
  let scaleFactor = 1
  let explosionT = 0
  const clock = new THREE.Clock()
  let rafId = 0

  const pointerWorld = new THREE.Vector3(0, 0, 0)
  const pointer = {
    active: false,
    down: false,
    downAt: 0,
    hold: false,
    strength: 1,
    radius: 0.75,
    trail: new Float32Array(24 * 3),
    trailCount: 0,
    trailIndex: 0,
    waves: []
  }

  const maxDpr = 2
  function getDpr() {
    return Math.min(window.devicePixelRatio || 1, maxDpr)
  }

  /**
   * 初始化 Three.js 场景与粒子数据（创建 renderer/camera/geometry/material）。
   * @returns {void}
   * @注意 必须在 start() 之前调用一次；mountEl 需为已挂载的 DOM 容器。
   */
  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(getDpr())
    mountEl.appendChild(renderer.domElement)

    scene = new THREE.Scene()
    camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
    camera.position.z = 3

    geom = new THREE.BufferGeometry()
    positions = new Float32Array(N * 3)
    velocities = new Float32Array(N * 3)
    accelerations = new Float32Array(N * 3)

    const spread = 2.5
    for (let i = 0; i < N; i++) {
      const ix = i * 3
      positions[ix] = randRange(-spread, spread)
      positions[ix + 1] = randRange(-spread, spread)
      positions[ix + 2] = randRange(-spread, spread)
      velocities[ix] = randRange(-0.2, 0.2)
      velocities[ix + 1] = randRange(-0.2, 0.2)
      velocities[ix + 2] = randRange(-0.2, 0.2)
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    material = new THREE.PointsMaterial({
      color: pointColor,
      size: pointSize,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    points = new THREE.Points(geom, material)
    scene.add(points)
  }

  /**
   * 更新渲染尺寸（保持像素比与相机投影一致）。
   * @param {number} w 画布宽度
   * @param {number} h 画布高度
   * @returns {void}
   */
  function resize(w, h) {
    if (!renderer || !camera) return
    renderer.setSize(w, h)
    renderer.setPixelRatio(getDpr())
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  /**
   * 设置“目标形状”点集（粒子会以弹簧模型收敛到该形状）。
   * @param {Float32Array} t 目标点集（长度 N*3）
   * @returns {void}
   * @注意 t 的长度必须与 N 匹配，否则会导致越界或形变异常。
   */
  function setTargets(t) {
    targets = t
  }

  /**
   * 设置整体缩放系数（与目标形状点集相乘）。
   * @param {number} s 缩放系数
   * @returns {void}
   */
  function setScaleFactor(s) {
    scaleFactor = s
  }

  /**
   * 设置点精灵大小（用于不同屏幕/方向自适应）。
   * @param {number} s 点大小
   * @returns {void}
   */
  function setPointSize(s) {
    if (material) material.size = s
  }

  /**
   * 叠加“风场”增量（会在 step() 中按 windDecay 衰减）。
   * @param {number} dx 风场 x 增量
   * @param {number} dy 风场 y 增量
   * @param {number} dz 风场 z 增量
   * @returns {void}
   */
  function applyWindDelta(dx, dy, dz = 0) {
    wind.x += dx
    wind.y += dy
    wind.z += dz
  }

  /**
   * 爆炸效果：粒子沿当前位置方向外冲（与原页面一致）。
   * @returns {void}
   * @注意 这是瞬时注入速度，不会改变 targets。
   */
  function explode() {
    explosionT = 0.35
    for (let i = 0; i < N; i++) {
      const ix = i * 3
      const x = positions[ix]
      const y = positions[ix + 1]
      const z = positions[ix + 2]
      const invLen = 1 / (Math.sqrt(x * x + y * y + z * z) + 1e-6)
      const s = randRange(1.2, 2.0)
      velocities[ix] += x * invLen * s
      velocities[ix + 1] += y * invLen * s
      velocities[ix + 2] += z * invLen * s
    }
  }

  function pointerSetActive(a) {
    pointer.active = a
  }

  function pointerSetDown(d, nowMs) {
    if (d && !pointer.down) pointer.downAt = nowMs
    pointer.down = d
  }

  function pointerSetWorld(x, y, z) {
    pointerWorld.set(x, y, z)
  }

  function pointerSetStrength(v) {
    pointer.strength = v
  }

  function pointerSetRadius(v) {
    pointer.radius = v
  }

  function pointerPushTrail(x, y, z) {
    const i = pointer.trailIndex * 3
    pointer.trail[i] = x
    pointer.trail[i + 1] = y
    pointer.trail[i + 2] = z
    pointer.trailIndex = (pointer.trailIndex + 1) % (pointer.trail.length / 3)
    pointer.trailCount = Math.min(pointer.trail.length / 3, pointer.trailCount + 1)
  }

  function pointerAddWave(x, y, z, strength = 1) {
    pointer.waves.push({ x, y, z, t: 0, strength })
    if (pointer.waves.length > 3) pointer.waves.shift()
  }

  /**
   * 单帧物理步进与渲染。
   * @param {number} dt 时间步长（秒）
   * @returns {void}
   * @注意 dt 过大会导致数值不稳定；tick() 内部已做上限限制。
   */
  function step(dt) {
    const k = 6.5
    const damp = 1.4
    const maxV = 3.6

    const now = performance.now()
    pointer.hold = pointer.down && (now - pointer.downAt > 240)

    if (pointer.waves.length) {
      let write = 0
      for (let i = 0; i < pointer.waves.length; i++) {
        const wave = pointer.waves[i]
        wave.t += dt
        if (wave.t < 0.8) pointer.waves[write++] = wave
      }
      pointer.waves.length = write
    }

    if (explosionT > 0) explosionT = Math.max(0, explosionT - dt)

    const pos = positions
    const vel = velocities
    const acc = accelerations
    const tgt = targets
    const wx = wind.x
    const wy = wind.y
    const wz = wind.z

    const pActive = pointer.active
    const pDown = pointer.down
    const pHold = pointer.hold
    const pStrength = pointer.strength
    const pRadius = pointer.radius
    const pRadius2 = pRadius * pRadius
    const pX = pointerWorld.x
    const pY = pointerWorld.y
    const pZ = pointerWorld.z

    const trail = pointer.trail
    const trailCount = pointer.trailCount
    const trailIndex = pointer.trailIndex
    const trailLen = trail.length / 3
    const trailRad = 0.5
    const trailRad2 = trailRad * trailRad
    const trailSamples = trailCount ? Math.min(8, trailCount) : 0

    const waveCount = pointer.waves.length

    for (let i = 0; i < N; i++) {
      const ix = i * 3
      const tx = tgt ? tgt[ix] * scaleFactor : 0
      const ty = tgt ? tgt[ix + 1] * scaleFactor : 0
      const tz = tgt ? tgt[ix + 2] * scaleFactor : 0
      let ax = k * (tx - pos[ix]) - damp * vel[ix] + wx
      let ay = k * (ty - pos[ix + 1]) - damp * vel[ix + 1] + wy
      let az = k * (tz - pos[ix + 2]) - damp * vel[ix + 2] + wz

      if (pActive) {
        const dx = pos[ix] - pX
        const dy = pos[ix + 1] - pY
        const dz = pos[ix + 2] - pZ
        const r2 = dx * dx + dy * dy + dz * dz
        if (r2 < pRadius2) {
          const r = Math.sqrt(r2) + 1e-6
          const t = 1 - r / pRadius
          const base = (pHold ? 18 : 10) * pStrength * t * t
          const s = pDown ? -1 : 1
          ax += (dx / r) * base * s
          ay += (dy / r) * base * s
          az += (dz / r) * base * s
          if (pHold) {
            const swirl = 10 * t * pStrength
            ax += (-dy / r) * swirl
            ay += (dx / r) * swirl
          }
        }
      }

      if (trailSamples) {
        for (let j = 0; j < trailSamples; j++) {
          const idx = (trailIndex - 1 - j * 2 + trailLen) % trailLen
          const ti = idx * 3
          const dx = pos[ix] - trail[ti]
          const dy = pos[ix + 1] - trail[ti + 1]
          const dz = pos[ix + 2] - trail[ti + 2]
          const r2 = dx * dx + dy * dy + dz * dz
          if (r2 < trailRad2) {
            const r = Math.sqrt(r2) + 1e-6
            const t = 1 - r / trailRad
            const base = 4.2 * t * t
            ax += (dx / r) * base
            ay += (dy / r) * base
            az += (dz / r) * base
          }
        }
      }

      if (waveCount) {
        for (let w = 0; w < waveCount; w++) {
          const wave = pointer.waves[w]
          const dx = pos[ix] - wave.x
          const dy = pos[ix + 1] - wave.y
          const dz = pos[ix + 2] - wave.z
          const r = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6
          const front = wave.t * 2.2
          const band = 0.18
          const d = Math.abs(r - front)
          if (d < band) {
            const t = 1 - d / band
            const base = 16 * wave.strength * t * t
            ax += (dx / r) * base
            ay += (dy / r) * base
            az += (dz / r) * base
          }
        }
      }

      acc[ix] = ax
      acc[ix + 1] = ay
      acc[ix + 2] = az
      vel[ix] += acc[ix] * dt
      vel[ix + 1] += acc[ix + 1] * dt
      vel[ix + 2] += acc[ix + 2] * dt

      const vx = vel[ix]
      const vy = vel[ix + 1]
      const vz = vel[ix + 2]
      const m = Math.sqrt(vx * vx + vy * vy + vz * vz)
      if (m > maxV) {
        const s = maxV / m
        vel[ix] *= s
        vel[ix + 1] *= s
        vel[ix + 2] *= s
      }

      pos[ix] += vel[ix] * dt
      pos[ix + 1] += vel[ix + 1] * dt
      pos[ix + 2] += vel[ix + 2] * dt
    }

    wind.multiplyScalar(windDecay)
    geom.attributes.position.needsUpdate = true
    renderer.render(scene, camera)
  }

  function tick() {
    const dt = Math.min(0.05, clock.getDelta())
    step(dt)
    rafId = requestAnimationFrame(tick)
  }

  function start() {
    if (rafId) return
    tick()
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId)
    rafId = 0
  }

  function dispose() {
    stop()
    try { renderer && renderer.dispose() } catch {}
  }

  function getCamera() {
    return camera
  }

  return {
    init,
    start,
    stop,
    resize,
    dispose,
    setTargets,
    explode,
    setScaleFactor,
    setPointSize,
    applyWindDelta,
    getCamera,
    pointer: {
      setActive: pointerSetActive,
      setDown: pointerSetDown,
      setWorld: pointerSetWorld,
      setStrength: pointerSetStrength,
      setRadius: pointerSetRadius,
      pushTrail: pointerPushTrail,
      addWave: pointerAddWave
    }
  }
}
