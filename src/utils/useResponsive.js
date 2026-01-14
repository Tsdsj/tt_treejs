import { ref, onMounted, onUnmounted } from 'vue'

export function useResponsive(containerRef) {
  const isMobile = ref(false)
  const orientation = ref('landscape')
  const canvasW = ref(960)
  const canvasH = ref(540)
  const baseScale = ref(1)

  function compute() {
    const ua = navigator.userAgent.toLowerCase()
    const mobileUA = /mobile|android|iphone|ipad/.test(ua) || (navigator.maxTouchPoints || 0) > 1
    isMobile.value = mobileUA
    orientation.value = window.innerWidth < window.innerHeight ? 'portrait' : 'landscape'
    const c = containerRef && containerRef.value ? containerRef.value : null
    const cw = c ? c.clientWidth : window.innerWidth
    const aspect = isMobile.value && orientation.value === 'portrait' ? 3 / 4 : 9 / 16
    canvasW.value = Math.max(320, Math.floor(cw))
    canvasH.value = Math.max(240, Math.floor(canvasW.value * aspect))
    baseScale.value = isMobile.value ? (orientation.value === 'portrait' ? 0.9 : 1.0) : 1.1
  }

  function onResize() { compute() }

  onMounted(() => {
    compute()
    window.addEventListener('resize', onResize)
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', onResize)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', onResize)
    if (screen.orientation && screen.orientation.removeEventListener) screen.orientation.removeEventListener('change', onResize)
  })

  return { isMobile, orientation, canvasW, canvasH, baseScale, recompute: compute }
}

