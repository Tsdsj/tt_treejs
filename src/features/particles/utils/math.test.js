/**
 * 模块名称：particles/utils/math.test
 * 主要功能：验证数学工具函数的边界行为。
 * 依赖关系：
 * - vitest
 * - particles/utils/math
 *
 * 使用示例：
 * - 运行：npm run test
 */

import { describe, expect, it } from 'vitest'
import { clamp01, randRange } from './math.js'

describe('particles/utils/math', () => {
  it('clamp01 clamps into [0,1]', () => {
    expect(clamp01(-1)).toBe(0)
    expect(clamp01(0)).toBe(0)
    expect(clamp01(0.5)).toBe(0.5)
    expect(clamp01(1)).toBe(1)
    expect(clamp01(2)).toBe(1)
  })

  it('randRange stays in [a,b)', () => {
    for (let i = 0; i < 50; i++) {
      const v = randRange(-2, 3)
      expect(v).toBeGreaterThanOrEqual(-2)
      expect(v).toBeLessThan(3)
    }
  })
})

