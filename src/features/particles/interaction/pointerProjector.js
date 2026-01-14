/**
 * 模块名称：particles/interaction/pointerProjector
 * 主要功能：将鼠标/触摸/手部归一化坐标映射到粒子世界坐标（基于 Raycaster + z=0 平面）。
 * 依赖关系：
 * - Three.js（从调用方传入 THREE、camera）
 *
 * 使用示例：
 * ```js
 * const projector = createPointerProjector({ THREE, camera })
 * const world = projector.updateFromClient(wrapEl, e.clientX, e.clientY)
 * ```
 */

/**
 * 创建指针投影器：把屏幕坐标投影到世界坐标（z=0 平面）。
 * @param {{THREE:any, camera:any}} opts 依赖注入
 * @returns {{
 *   updateFromClient:(wrapEl:HTMLElement, clientX:number, clientY:number)=>any|null,
 *   updateFromNormalized:(x01:number, y01:number)=>any|null,
 *   getWorld:()=>any
 * }} 投影器对象
 */
export function createPointerProjector({ THREE, camera }) {
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const world = new THREE.Vector3(0, 0, 0)
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)

  function updateFromClient(wrapEl, clientX, clientY) {
    if (!wrapEl) return null
    const rect = wrapEl.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const x = ((clientX - rect.left) / rect.width) * 2 - 1
    const y = -(((clientY - rect.top) / rect.height) * 2 - 1)
    ndc.set(x, y)
    raycaster.setFromCamera(ndc, camera)
    raycaster.ray.intersectPlane(plane, world)
    return world
  }

  function updateFromNormalized(x01, y01) {
    ndc.set(x01 * 2 - 1, -(y01 * 2 - 1))
    raycaster.setFromCamera(ndc, camera)
    raycaster.ray.intersectPlane(plane, world)
    return world
  }

  function getWorld() {
    return world
  }

  return { updateFromClient, updateFromNormalized, getWorld }
}

