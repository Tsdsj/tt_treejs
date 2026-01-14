/**
 * 模块名称：particles/targets/targets
 * 主要功能：生成粒子目标形状的点集（球体/圆环/星形/爱心/文字）。
 * 依赖关系：
 * - particles/utils/math：randRange
 *
 * 使用示例：
 * ```js
 * import { makeSphereTargets } from '@/features/particles/targets/targets'
 * const targets = makeSphereTargets(16000, 1)
 * ```
 */

import { randRange } from '../utils/math.js'

/**
 * 生成球体表面的目标点集。
 * @param {number} n 粒子数量
 * @param {number} r 半径
 * @returns {Float32Array} 目标点集（长度 n*3）
 */
export function makeSphereTargets(n, r = 1) {
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const u = Math.random()
    const v = Math.random()
    const theta = 2 * Math.PI * u
    const phi = Math.acos(2 * v - 1)
    const x = r * Math.sin(phi) * Math.cos(theta)
    const y = r * Math.sin(phi) * Math.sin(theta)
    const z = r * Math.cos(phi)
    out[i * 3] = x
    out[i * 3 + 1] = y
    out[i * 3 + 2] = z
  }
  return out
}

/**
 * 生成圆环（Torus）表面的目标点集。
 * @param {number} n 粒子数量
 * @param {number} R 主半径
 * @param {number} r 管半径
 * @returns {Float32Array} 目标点集（长度 n*3）
 */
export function makeTorusTargets(n, R = 0.8, r = 0.3) {
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 * Math.PI
    const v = Math.random() * 2 * Math.PI
    const x = (R + r * Math.cos(v)) * Math.cos(u)
    const y = (R + r * Math.cos(v)) * Math.sin(u)
    const z = r * Math.sin(v)
    out[i * 3] = x
    out[i * 3 + 1] = y
    out[i * 3 + 2] = z
  }
  return out
}

/**
 * 生成星形（二维轮廓+轻微厚度）的目标点集。
 * @param {number} n 粒子数量
 * @param {number} R 外半径
 * @param {number} r 内半径
 * @returns {Float32Array} 目标点集（长度 n*3）
 */
export function makeStarTargets(n, R = 1, r = 0.45) {
  const pts = []
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5
    pts.push([Math.cos(a) * R, Math.sin(a) * R])
    const b = a + Math.PI / 5
    pts.push([Math.cos(b) * r, Math.sin(b) * r])
  }
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const t = Math.random()
    const idx = Math.floor(t * pts.length)
    const next = (idx + 1) % pts.length
    const a = pts[idx]
    const b = pts[next]
    const s = Math.random()
    const x = a[0] * (1 - s) + b[0] * s
    const y = a[1] * (1 - s) + b[1] * s
    out[i * 3] = x
    out[i * 3 + 1] = y
    out[i * 3 + 2] = randRange(-0.1, 0.1)
  }
  return out
}

/**
 * 生成爱心曲线的目标点集。
 * @param {number} n 粒子数量
 * @param {number} s 缩放系数
 * @returns {Float32Array} 目标点集（长度 n*3）
 */
export function makeHeartTargets(n, s = 0.8) {
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const t = Math.random() * Math.PI
    const x = (s * 16 * Math.pow(Math.sin(t), 3)) / 20
    const y = (-s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 20
    out[i * 3] = x
    out[i * 3 + 1] = y
    out[i * 3 + 2] = randRange(-0.1, 0.1)
  }
  return out
}

/**
 * 生成文字点阵的目标点集（基于 Canvas 离屏渲染）。
 * @param {number} n 粒子数量
 * @param {string} text 文本内容
 * @returns {Promise<Float32Array>} 目标点集（长度 n*3）
 * @注意 依赖 DOM Canvas；在无 DOM 环境（如 Node 测试）需自行 mock。
 */
export async function makeTextTargets(n, text = '我是 Mok') {
  const c = document.createElement('canvas')
  c.width = 800
  c.height = 300
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 180px system-ui, sans-serif'
  ctx.fillText(text, c.width / 2, c.height / 2)
  const img = ctx.getImageData(0, 0, c.width, c.height)
  const pts = []
  for (let y = 0; y < c.height; y += 4) {
    for (let x = 0; x < c.width; x += 4) {
      const i = (y * c.width + x) * 4
      const a = img.data[i + 3]
      if (a > 128) pts.push([(x / c.width - 0.5) * 2.2, (0.5 - y / c.height) * 1.2])
    }
  }
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const p = pts[i % pts.length]
    out[i * 3] = p[0]
    out[i * 3 + 1] = p[1]
    out[i * 3 + 2] = randRange(-0.08, 0.08)
  }
  return out
}

