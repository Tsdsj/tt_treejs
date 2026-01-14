/**
 * 模块名称：particles/hand/handMetrics.test
 * 主要功能：验证手部度量计算（包围盒/捏合强度/双手控制量）的稳定性。
 * 依赖关系：
 * - vitest
 * - particles/hand/handMetrics
 *
 * 使用示例：
 * - 运行：npm run test
 */

import { describe, expect, it } from 'vitest'
import { computeHandBounds, computePinchIntensity, computeScaleFactorFromArea, computeTwoHandControl } from './handMetrics.js'

function makeHand() {
  return Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }))
}

describe('particles/hand/handMetrics', () => {
  it('computeHandBounds returns area/center', () => {
    const p = makeHand()
    p[0].x = 0.2; p[0].y = 0.3
    p[1].x = 0.8; p[1].y = 0.9
    const b = computeHandBounds(p)
    expect(b.minX).toBeCloseTo(0.2)
    expect(b.minY).toBeCloseTo(0.3)
    expect(b.maxX).toBeCloseTo(0.8)
    expect(b.maxY).toBeCloseTo(0.9)
    expect(b.area).toBeCloseTo((0.8 - 0.2) * (0.9 - 0.3))
    expect(b.cx).toBeCloseTo(0.5)
    expect(b.cy).toBeCloseTo(0.6)
    expect(b.size).toBeGreaterThan(0)
  })

  it('computeScaleFactorFromArea matches original formula', () => {
    expect(computeScaleFactorFromArea(0)).toBeCloseTo(0.7)
    expect(computeScaleFactorFromArea(0.5)).toBeCloseTo(0.7 + Math.min(0.9, 0.5 * 2.2))
  })

  it('computePinchIntensity increases when thumb-index distance shrinks', () => {
    const p = makeHand()
    p[0].x = 0.3; p[0].y = 0.3
    p[1].x = 0.7; p[1].y = 0.7
    const b = computeHandBounds(p)
    p[4].x = 0.40; p[4].y = 0.40
    p[8].x = 0.41; p[8].y = 0.41
    const near = computePinchIntensity(p, b)
    p[8].x = 0.70; p[8].y = 0.70
    const far = computePinchIntensity(p, b)
    expect(near).toBeGreaterThan(far)
    expect(near).toBeGreaterThanOrEqual(0)
    expect(near).toBeLessThanOrEqual(1)
  })

  it('computeTwoHandControl returns positive dist', () => {
    const a = makeHand()
    const b = makeHand()
    a[0].x = 0.3; a[0].y = 0.5
    a[9].x = 0.3; a[9].y = 0.5
    b[0].x = 0.7; b[0].y = 0.5
    b[9].x = 0.7; b[9].y = 0.5
    const out = computeTwoHandControl(a, b)
    expect(out.dist).toBeGreaterThan(0)
  })
})

