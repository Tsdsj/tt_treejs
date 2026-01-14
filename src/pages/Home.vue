<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
const go = () => router.push('/ar')
const goWave = () => router.push('/wave')
</script>

<template>
  <div class="home">
    <div class="bg-grid"></div>
    <div class="hero">
      <h1>WebAR 粒子互动系统</h1>
      <p>基于 Three.js + MediaPipe Hands + Vue3（unpkg），高性能物理交互与科幻视觉。</p>
      <div class="actions">
        <button class="cta" @click="go">开始体验</button>
        <button class="cta ghost" @click="goWave">海浪模拟</button>
      </div>
    </div>
    <footer class="footer">© Mok Lab</footer>
  </div>
</template>

<style scoped>
.home { position: relative; min-height: 100vh; color: #c8f6ff; background: radial-gradient(1200px 600px at 50% 0%, rgba(0,255,255,0.12), transparent 65%), #0b0f14; overflow: hidden; }
.bg-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(0,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.06) 1px, transparent 1px); background-size: 28px 28px; filter: drop-shadow(0 0 18px rgba(0,255,255,0.15)); }
.hero { position: relative; z-index: 1; max-width: 880px; margin: 0 auto; padding: 14vh 24px; text-align: center; }
.hero h1 { font-size: 48px; margin-bottom: 16px; letter-spacing: 2px; color: #aafaff; }
.hero p { font-size: 16px; opacity: 0.85; }
.actions { margin-top: 28px; display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; }
.cta { padding: 12px 28px; border: 1px solid rgba(0,255,255,0.6); color: #0b0f14; background: linear-gradient(90deg, #00ffff, #7ef9ff); border-radius: 999px; cursor: pointer; transition: transform .2s ease, box-shadow .2s ease, background .2s ease, color .2s ease; }
.cta:hover { transform: translateY(-2px); box-shadow: 0 0 24px rgba(0,255,255,0.6); }
.cta.ghost { background: rgba(0,255,255,0.08); color: #aafaff; border-color: rgba(0,255,255,0.35); }
.cta.ghost:hover { background: rgba(0,255,255,0.18); color: #0b0f14; }
.footer { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px; text-align: center; opacity: 0.6; font-size: 12px; }
@media (max-width: 768px) { .hero h1 { font-size: 34px } }
</style>
