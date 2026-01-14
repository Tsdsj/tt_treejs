/**
 * 模块名称：particles/gesture/detectGesture.test
 * 主要功能：验证基础手势识别的输出一致性。
 * 依赖关系：
 * - vitest
 * - particles/gesture/detectGesture
 *
 * 使用示例：
 * - 运行：npm run test
 */

import { describe, expect, it } from 'vitest'
import { detectGesture } from './detectGesture.js'

function makeHand() {
  const p = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }))
  return p
}

function setFingerUp(p, tipIdx, pipIdx, up) {
  p[pipIdx].y = 0.6
  p[tipIdx].y = up ? 0.4 : 0.7
}

describe('particles/gesture/detectGesture', () => {
  it('detects open hand', () => {
    const p = makeHand()
    setFingerUp(p, 8, 6, true)
    setFingerUp(p, 12, 10, true)
    setFingerUp(p, 16, 14, true)
    setFingerUp(p, 20, 18, true)
    p[3].x = 0.4
    p[4].x = 0.6
    expect(detectGesture([p])).toBe('张手')
  })

  it('detects fist', () => {
    const p = makeHand()
    setFingerUp(p, 8, 6, false)
    setFingerUp(p, 12, 10, false)
    setFingerUp(p, 16, 14, false)
    setFingerUp(p, 20, 18, false)
    p[3].x = 0.6
    p[4].x = 0.4
    expect(detectGesture([p])).toBe('握拳')
  })

  it('detects scissors', () => {
    const p = makeHand()
    setFingerUp(p, 8, 6, true)
    setFingerUp(p, 12, 10, true)
    setFingerUp(p, 16, 14, false)
    setFingerUp(p, 20, 18, false)
    p[3].x = 0.6
    p[4].x = 0.4
    expect(detectGesture([p])).toBe('剪刀手')
  })

  it('detects index finger', () => {
    const p = makeHand()
    setFingerUp(p, 8, 6, true)
    setFingerUp(p, 12, 10, false)
    setFingerUp(p, 16, 14, false)
    setFingerUp(p, 20, 18, false)
    p[3].x = 0.6
    p[4].x = 0.4
    expect(detectGesture([p])).toBe('食指')
  })

  it('detects thumbs up', () => {
    const p = makeHand()
    setFingerUp(p, 8, 6, false)
    setFingerUp(p, 12, 10, false)
    setFingerUp(p, 16, 14, false)
    setFingerUp(p, 20, 18, false)
    p[3].x = 0.4
    p[4].x = 0.6
    expect(detectGesture([p])).toBe('竖拇指')
  })
})

