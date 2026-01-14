<script setup>
/**
 * 模块名称：particles/components/ParticlesHud
 * 主要功能：展示粒子页面顶部 HUD（标题、状态、说明开关）。
 * 依赖关系：Vue 3
 *
 * 使用示例：
 * ```vue
 * <ParticlesHud
 *   :gestureName="gestureName"
 *   :scaleDisplay="scaleDisplay"
 *   :isMobile="isMobile"
 *   :orientation="orientation"
 *   :helpOpen="helpOpen"
 *   @toggle-help="helpOpen = !helpOpen"
 * />
 * ```
 */

defineProps({
  gestureName: { type: String, default: '' },
  scaleDisplay: { type: String, default: '1.00' },
  isMobile: { type: Boolean, default: false },
  orientation: { type: String, default: 'portrait' },
  helpOpen: { type: Boolean, default: true }
})

defineEmits(['toggle-help'])
</script>

<template>
  <div class="hud">
    <div class="title">WebAR 粒子互动</div>
    <div class="status">手势：{{ gestureName || '识别中' }}｜缩放：{{ scaleDisplay }}｜设备：{{ isMobile ? '手机' : '电脑' }}｜方向：{{ orientation === 'portrait' ? '竖屏' : '横屏' }}</div>
    <button class="help-btn" @click="$emit('toggle-help')">{{ helpOpen ? '隐藏说明' : '互动说明' }}</button>
  </div>
</template>

<style scoped>
.hud { display:flex; align-items:center; justify-content:center; gap:16px; padding:16px; position: sticky; top:0; background: linear-gradient(180deg, rgba(0,255,255,0.06), rgba(0,0,0,0)); backdrop-filter: blur(4px); z-index: 5; }
.title { font-weight: 600; letter-spacing: 1px; }
.status { opacity: .85 }
.help-btn { padding: 8px 14px; border: 1px solid rgba(0,255,255,0.5); color: #061217; background: linear-gradient(90deg, #00ffff, #7ef9ff); border-radius: 999px; cursor: pointer; }
</style>

