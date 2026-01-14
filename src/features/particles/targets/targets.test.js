/**
 * 模块名称：particles/targets/targets.test
 * 主要功能：验证目标形状生成函数的基本正确性（长度/数值范围/无 NaN）。
 * 依赖关系：
 * - vitest
 * - particles/targets/targets
 *
 * 使用示例：
 * - 运行：npm run test
 */

import { describe, expect, it } from 'vitest'
import { makeHeartTargets, makeSphereTargets, makeStarTargets, makeTorusTargets } from './targets.js'

function assertFiniteArray(arr) {
  for (let i = 0; i < arr.length; i++) {
    expect(Number.isFinite(arr[i])).toBe(true)
  }
}

describe('particles/targets/targets', () => {
  it('makeSphereTargets returns correct length and radius range', () => {
    const n = 200
    const r = 1.2
    const t = makeSphereTargets(n, r)
    expect(t).toBeInstanceOf(Float32Array)
    expect(t.length).toBe(n * 3)
    assertFiniteArray(t)
    for (let i = 0; i < n; i++) {
      const ix = i * 3
      const d = Math.hypot(t[ix], t[ix + 1], t[ix + 2])
      expect(d).toBeGreaterThan(0.01)
      expect(d).toBeLessThanOrEqual(r + 1e-5)
    }
  })

  it('makeTorusTargets returns correct length', () => {
    const n = 200
    const t = makeTorusTargets(n, 0.9, 0.35)
    expect(t.length).toBe(n * 3)
    assertFiniteArray(t)
  })

  it('makeStarTargets returns correct length', () => {
    const n = 200
    const t = makeStarTargets(n, 1, 0.45)
    expect(t.length).toBe(n * 3)
    assertFiniteArray(t)
  })

  it('makeHeartTargets returns correct length', () => {
    const n = 200
    const t = makeHeartTargets(n, 0.8)
    expect(t.length).toBe(n * 3)
    assertFiniteArray(t)
  })
})

