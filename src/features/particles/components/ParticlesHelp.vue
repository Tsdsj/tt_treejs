<script setup>
/**
 * 模块名称：particles/components/ParticlesHelp
 * 主要功能：展示粒子互动说明面板。
 * 依赖关系：Vue 3
 *
 * 使用示例：
 * ```vue
 * <ParticlesHelp v-if="helpOpen" />
 * ```
 */
</script>

<template>
  <div class="panel">
    <h3>互动说明</h3>
    <ul>
      <li>张手：变为粒子球体</li>
      <li>剪刀手：变为“我是 Mok”文字</li>
      <li>握拳：变为圆环</li>
      <li>食指：变为星形</li>
      <li>竖拇指：变为爱心</li>
      <li>快速挥手：产生风暴，吹散粒子</li>
      <li>靠近镜头：手掌占比增大，粒子系统缩放增强</li>
      <li>鼠标/触摸：移动靠近驱散粒子；按住形成吸引漩涡；点击产生涟漪冲击波</li>
      <li>捏合（拇指+食指）：产生吸引与漩涡，并触发冲击波</li>
      <li>双手入镜：拉开/靠拢实现缩放，旋转双手方向可制造旋转风场</li>
    </ul>
  </div>
</template>

<style scoped>
.panel { width: 960px; max-width: calc(100vw - 24px); margin: 0 auto 32px; padding: 16px; border: 1px dashed rgba(0,255,255,0.4); border-radius: 12px; background: rgba(2,20,24,0.5); box-shadow: inset 0 0 22px rgba(0,255,255,0.08); }
.panel h3 { margin: 0 0 10px; }
.panel ul { margin: 0; padding-left: 18px; }
@media (max-width: 768px) { .panel { border-radius: 8px } }
</style>
