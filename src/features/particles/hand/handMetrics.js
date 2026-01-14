/**
 * 模块名称：particles/hand/handMetrics
 * 主要功能：从 MediaPipe Hands 关键点计算面积、中心、捏合强度、双手缩放/旋转控制量。
 * 依赖关系：
 * - particles/utils/math：clamp01
 *
 * 使用示例：
 * ```js
 * const bounds = computeHandBounds(landmarks)
 * const pinch = computePinchIntensity(landmarks, bounds)
 * ```
 */

import { clamp01 } from '../utils/math.js'

/**
 * 计算单手关键点包围盒。
 * @param {Array<{x:number,y:number,z?:number}>} p 单手 21 个关键点
 * @returns {{minX:number,minY:number,maxX:number,maxY:number,area:number,size:number,cx:number,cy:number}}
 */
export function computeHandBounds(p) {
  let minX = 1, minY = 1, maxX = 0, maxY = 0
  for (let i = 0; i < p.length; i++) {
    minX = Math.min(minX, p[i].x)
    minY = Math.min(minY, p[i].y)
    maxX = Math.max(maxX, p[i].x)
    maxY = Math.max(maxY, p[i].y)
  }
  const area = (maxX - minX) * (maxY - minY)
  const size = Math.max(maxX - minX, maxY - minY) + 1e-6
  const cx = (minX + maxX) * 0.5
  const cy = (minY + maxY) * 0.5
  return { minX, minY, maxX, maxY, area, size, cx, cy }
}

/**
 * 根据手掌占比（面积）估计缩放系数（与原页面保持一致）。
 * @param {number} area 包围盒面积
 * @returns {number} 相对缩放系数 s（将与 baseScale 相乘）
 */
export function computeScaleFactorFromArea(area) {
  return 0.7 + Math.min(0.9, area * 2.2)
}

/**
 * 计算“捏合强度”（拇指 tip 与食指 tip 距离越小，强度越大）。
 * @param {Array<{x:number,y:number,z?:number}>} p 单手关键点
 * @param {{size:number}} bounds computeHandBounds 的返回值（至少包含 size）
 * @returns {number} 捏合强度（0~1）
 * @注意 这是归一化启发式值，可根据体验调参。
 */
export function computePinchIntensity(p, bounds) {
  const pinchDist = Math.hypot(p[4].x - p[8].x, p[4].y - p[8].y)
  return clamp01(1 - pinchDist / (bounds.size * 0.9))
}

/**
 * 计算双手控制量：双手中心距离（用于缩放）、双手连线角度（用于旋转风场）。
 * @param {Array<{x:number,y:number,z?:number}>} handA 第一只手关键点
 * @param {Array<{x:number,y:number,z?:number}>} handB 第二只手关键点
 * @returns {{dist:number, angle:number}} dist 为两手中心距离，angle 为连线角度（弧度）
 */
export function computeTwoHandControl(handA, handB) {
  const c1x = (handA[0].x + handA[9].x) * 0.5
  const c1y = (handA[0].y + handA[9].y) * 0.5
  const c2x = (handB[0].x + handB[9].x) * 0.5
  const c2y = (handB[0].y + handB[9].y) * 0.5
  const dist = Math.hypot(c2x - c1x, c2y - c1y) + 1e-6
  const angle = Math.atan2(c2y - c1y, c2x - c1x)
  return { dist, angle }
}

