/**
 * 模块名称：particles/gesture/detectGesture
 * 主要功能：基于 MediaPipe Hands 关键点进行粗粒度手势识别（张手/握拳/剪刀手/食指/竖拇指）。
 * 依赖关系：无（仅依赖传入的关键点结构）
 *
 * 使用示例：
 * ```js
 * import { detectGesture } from '@/features/particles/gesture/detectGesture'
 * const gesture = detectGesture(multiHandLandmarks)
 * ```
 */

/**
 * 手势识别（兼容原页面逻辑：只识别第一只手）。
 * @param {Array<Array<{x:number,y:number,z?:number}>>} multiHandLandmarks MediaPipe 返回的 multiHandLandmarks
 * @returns {string} 手势名称（空字符串表示未识别）
 * @注意 这是启发式规则，不是严格分类器；在不同镜像/左右手下可能需要调参。
 */
export function detectGesture(multiHandLandmarks) {
  const lms = multiHandLandmarks || []
  if (!lms.length) return ''
  const p = lms[0]
  if (!p || !p.length) return ''
  const tip = [8, 12, 16, 20]
  const pip = [6, 10, 14, 18]
  const fingerUp = tip.map((t, i) => p[t].y < p[pip[i]].y)
  const thumbUp = p[4].x > p[3].x
  const countUp = fingerUp.filter(Boolean).length + (thumbUp ? 1 : 0)
  if (countUp === 5) return '张手'
  if (!fingerUp[0] && !fingerUp[1] && !fingerUp[2] && !fingerUp[3] && !thumbUp) return '握拳'
  if (fingerUp[0] && fingerUp[1] && !fingerUp[2] && !fingerUp[3]) return '剪刀手'
  if (fingerUp[0] && !fingerUp[1] && !fingerUp[2] && !fingerUp[3] && !thumbUp) return '食指'
  if (!fingerUp[0] && !fingerUp[1] && !fingerUp[2] && !fingerUp[3] && thumbUp) return '竖拇指'
  return ''
}

