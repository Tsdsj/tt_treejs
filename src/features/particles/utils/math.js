/**
 * 模块名称：particles/utils/math
 * 主要功能：提供粒子系统相关的数学工具函数（随机数、夹取等）。
 * 依赖关系：无
 *
 * 使用示例：
 * ```js
 * import { randRange, clamp01 } from '@/features/particles/utils/math'
 * const v = randRange(-1, 1)
 * const t = clamp01(v)
 * ```
 */

/**
 * 生成 [a, b) 区间的随机数。
 * @param {number} a 区间下界
 * @param {number} b 区间上界
 * @returns {number} 随机数
 * @注意 b 必须大于等于 a
 */
export function randRange(a, b) {
  return a + Math.random() * (b - a)
}

/**
 * 将数值夹取到 [0, 1] 区间。
 * @param {number} v 输入值
 * @returns {number} 输出值（0 到 1）
 */
export function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

