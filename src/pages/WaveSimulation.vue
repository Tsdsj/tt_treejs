<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'

const THREE = window.THREE

const canvasRef = ref(null)
const wind = ref(2.4)
const waveHeight = ref(1.15)
const lightPower = ref(1.05)
const mood = ref(55)

let renderer, scene, camera, mesh, material, frameId
const clock = new THREE.Clock()

const uniforms = {
  uTime: { value: 0 },
  uWaveHeight: { value: waveHeight.value },
  uWindSpeed: { value: wind.value },
  uLightIntensity: { value: lightPower.value },
  uWindDir: { value: new THREE.Vector2(0.92, 0.38).normalize() },
  uDeepColor: { value: new THREE.Color('#041422') },
  uShallowColor: { value: new THREE.Color('#0d3c53') },
  uHorizonColor: { value: new THREE.Color('#4ca1c1') },
  uSunColor: { value: new THREE.Color('#bcd8ff') },
  uFoamStrength: { value: 0.34 }
}

const coolSun = new THREE.Color('#a5c8ff')
const warmSun = new THREE.Color('#ffd3a3')
const coolHorizon = new THREE.Color('#3c8ab1')
const warmHorizon = new THREE.Color('#7dcfc3')

function syncLightMood() {
  const t = Math.min(Math.max(mood.value / 100, 0), 1)
  const sun = coolSun.clone().lerp(warmSun, t)
  const sky = coolHorizon.clone().lerp(warmHorizon, t * 0.85)
  uniforms.uSunColor.value.copy(sun)
  uniforms.uHorizonColor.value.copy(sky)
}

  function createMaterial() {
    const vertexShader = `
      #ifdef GL_ES
      precision highp float;
      precision highp int;
    #endif

    uniform float uTime;
    uniform float uWaveHeight;
    uniform float uWindSpeed;
    uniform vec2 uWindDir;
    varying vec3 vPos;
    varying vec2 vUv;

    const float PI = 3.14159265359;

    float wave(vec2 p, vec2 dir, float freq, float amp, float phase) {
      float k = freq;
      float w = sqrt(9.8 / max(0.12, freq));
      float f = k * dot(dir, p) - w * uTime * (0.55 + uWindSpeed * 0.18) + phase;
      return sin(f) * amp;
    }

    vec3 displace(vec3 p) {
      vec2 d1 = normalize(uWindDir);
      vec2 d2 = normalize(vec2(-uWindDir.y, uWindDir.x));
      vec2 d3 = normalize(vec2(uWindDir.x * 0.4 + uWindDir.y * 0.6, uWindDir.y * 0.4 - uWindDir.x * 0.2));
      float h1 = wave(p.xz, d1, 1.6, 0.75, 0.0);
      float h2 = wave(p.xz, d2, 0.9, 0.48, PI * 0.35);
      float h3 = wave(p.xz, d3, 2.35, 0.28, PI * 0.9);
      float h = (h1 + h2 + h3) * uWaveHeight;
      float chop = 0.12 * (0.6 + uWindSpeed * 0.35);
      p.xz += d1 * h1 * chop * 0.7;
      p.xz += d2 * h2 * chop * 0.45;
      p.xz += d3 * h3 * chop * 0.55;
      p.y += h;
      return p;
    }

    void main() {
      vec3 pos = displace(position);
      vPos = pos;
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `

    const fragmentShader = `
      #ifdef GL_ES
      precision highp float;
      precision highp int;
      #endif
    #ifdef GL_OES_standard_derivatives
    #extension GL_OES_standard_derivatives : enable
    #endif

    uniform float uTime;
    uniform float uWaveHeight;
    uniform float uWindSpeed;
    uniform float uLightIntensity;
    uniform vec2 uWindDir;
    uniform vec3 uDeepColor;
    uniform vec3 uShallowColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uSunColor;
    uniform float uFoamStrength;
    varying vec3 vPos;
    varying vec2 vUv;

    float wave(vec2 p, vec2 dir, float freq, float amp, float phase) {
      float k = freq;
      float w = sqrt(9.8 / max(0.12, freq));
      float f = k * dot(dir, p) - w * uTime * (0.55 + uWindSpeed * 0.18) + phase;
      return sin(f) * amp;
    }

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.6;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = m * p;
        a *= 0.55;
      }
      return v;
    }

    float getHeight(vec2 p) {
      vec2 d1 = normalize(uWindDir);
      vec2 d2 = normalize(vec2(-uWindDir.y, uWindDir.x));
      vec2 d3 = normalize(vec2(uWindDir.x * 0.4 + uWindDir.y * 0.6, uWindDir.y * 0.4 - uWindDir.x * 0.2));
      float h1 = wave(p, d1, 1.6, 0.75, 0.0);
      float h2 = wave(p, d2, 0.9, 0.48, 1.099557428); // PI * 0.35
      float h3 = wave(p, d3, 2.35, 0.28, 2.827433388); // PI * 0.9
      float h4 = wave(p, normalize(vec2(0.2, 0.9)), 3.4, 0.16, 5.1);
      float h5 = wave(p, normalize(vec2(-0.7, 0.5)), 4.6, 0.08, 2.4);
      float base = (h1 + h2 + h3) * uWaveHeight;
      float detail = (h4 + h5) * (0.4 + 0.3 * uWaveHeight);
      return base + detail;
    }

    vec3 getNormal(vec2 p) {
      float e = 0.08;
      float hx = getHeight(p + vec2(e, 0.0));
      float hx2 = getHeight(p - vec2(e, 0.0));
      float hz = getHeight(p + vec2(0.0, e));
      float hz2 = getHeight(p - vec2(0.0, e));
      float dx = (hx - hx2) / (2.0 * e);
      float dz = (hz - hz2) / (2.0 * e);
      return normalize(vec3(-dx, 1.0, -dz));
    }

    void main() {
      vec3 normal = getNormal(vPos.xz);
      vec3 viewDir = normalize(vec3(0.0, 1.2, 1.6));
      vec3 lightDir = normalize(vec3(-0.3, 0.9, 0.35));

      float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.2);
      float diffuse = max(dot(normal, lightDir), 0.0) * uLightIntensity;
      float spec = pow(max(dot(reflect(-lightDir, normal), viewDir), 0.0), 34.0) * (0.35 + 0.4 * uLightIntensity);

      float height = getHeight(vPos.xz);
      float slope = length(vec2(dFdx(height), dFdy(height)));
      float crest = smoothstep(0.26, 0.08, height);
      float foamNoise = fbm(vPos.xz * 0.8 + uTime * 0.15);
      float foam = smoothstep(0.22, 0.36, slope * 0.9 + abs(height) * 0.5 + foamNoise * 0.15) * uFoamStrength;
      foam = mix(foam, 1.0, crest * 0.45);

      float depthMix = smoothstep(-1.2, 1.4, height);
      vec3 water = mix(uDeepColor, uShallowColor, depthMix);
      water += diffuse * uSunColor * 0.65;
      water += spec * uSunColor * 0.7;
      water = mix(water, uHorizonColor, 0.15 + fresnel * 0.22);
      water += fresnel * 0.35 * vec3(0.65, 0.78, 0.92);
      water = mix(water, vec3(0.9, 0.96, 1.0), foam * 0.6);

      gl_FragColor = vec4(water, 1.0);
    }
  `

  material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: false,
    side: THREE.FrontSide,
    extensions: { derivatives: true }
  })
}

function initScene() {
  if (!canvasRef.value) return
  const { clientWidth: w, clientHeight: h } = canvasRef.value

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(w, h)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x030c14, 1)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  canvasRef.value.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x030c14, 0.06)

  camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 50)
  camera.position.set(0, 2.6, 4.6)
  camera.lookAt(0, 0.35, 0)
  scene.add(camera)

  const geom = new THREE.PlaneGeometry(14, 14, 260, 260)
  createMaterial()
  mesh = new THREE.Mesh(geom, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0
  scene.add(mesh)
}

function handleResize() {
  if (!renderer || !camera || !canvasRef.value) return
  const { clientWidth: w, clientHeight: h } = canvasRef.value
  renderer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}

function animate() {
  uniforms.uTime.value = clock.getElapsedTime()
  renderer.render(scene, camera)
  frameId = requestAnimationFrame(animate)
}

watch(wind, (v) => { uniforms.uWindSpeed.value = v })
watch(waveHeight, (v) => { uniforms.uWaveHeight.value = v })
watch(lightPower, (v) => { uniforms.uLightIntensity.value = v })
watch(mood, () => syncLightMood())

onMounted(() => {
  syncLightMood()
  initScene()
  handleResize()
  animate()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  frameId && cancelAnimationFrame(frameId)
  renderer && renderer.dispose()
  material && material.dispose()
  mesh && mesh.geometry && mesh.geometry.dispose()
})
</script>

<template>
  <div class="wave-page">
    <div class="glow glow-a"></div>
    <div class="glow glow-b"></div>
    <div class="header">
      <div>
        <p class="eyebrow">海浪模拟</p>
        <h1>轻风、柔光与海面</h1>
        <p class="lede">细腻的水面起伏与反射，高度、风速与光照都可随心调整，营造宁静而逼真的海面。</p>
      </div>
      <div class="pill">实时 Shader</div>
    </div>

    <div class="canvas-block">
      <div class="canvas" ref="canvasRef"></div>
      <div class="overlay">
        <div class="stat">
          <span>风速</span>
          <strong>{{ wind.toFixed(1) }} m/s</strong>
        </div>
        <div class="stat">
          <span>浪高</span>
          <strong>{{ waveHeight.toFixed(2) }} m</strong>
        </div>
        <div class="stat">
          <span>光照</span>
          <strong>{{ lightPower.toFixed(2) }} x</strong>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="control">
        <div class="label">
          <span>风速</span>
          <span class="value">{{ wind.toFixed(1) }} m/s</span>
        </div>
        <input v-model.number="wind" type="range" min="0" max="6" step="0.1" />
        <p class="hint">微风至疾风，决定波纹的流动速度与切向破碎感。</p>
      </div>
      <div class="control">
        <div class="label">
          <span>浪高</span>
          <span class="value">{{ waveHeight.toFixed(2) }} m</span>
        </div>
        <input v-model.number="waveHeight" type="range" min="0.6" max="2.0" step="0.01" />
        <p class="hint">放大或收敛水面的起伏，让海面从镜面般平静到澎湃律动。</p>
      </div>
      <div class="control">
        <div class="label">
          <span>光照</span>
          <span class="value">{{ lightPower.toFixed(2) }} x</span>
        </div>
        <input v-model.number="lightPower" type="range" min="0.4" max="1.6" step="0.01" />
        <p class="hint">调节柔光强度，控制反射的亮度与透明度层次。</p>
      </div>
      <div class="control">
        <div class="label">
          <span>色温</span>
          <span class="value">{{ mood.toFixed(0) }}%</span>
        </div>
        <input v-model.number="mood" type="range" min="0" max="100" step="1" />
        <p class="hint">0% 是月光，100% 是暖阳，让海面气氛在昼夜之间滑动。</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wave-page {
  position: relative;
  min-height: 100vh;
  padding: 28px 18px 54px;
  background: radial-gradient(circle at 20% 20%, rgba(66, 164, 210, 0.14), transparent 38%),
    radial-gradient(circle at 80% 10%, rgba(63, 126, 215, 0.12), transparent 40%),
    linear-gradient(180deg, #04101a 0%, #050c16 60%, #050b12 100%);
  overflow: hidden;
  color: #e9f4ff;
  font-family: "Space Grotesk", "Segoe UI", system-ui, -apple-system, sans-serif;
}

.glow {
  position: absolute;
  filter: blur(80px);
  opacity: 0.5;
  pointer-events: none;
}
.glow-a {
  width: 320px;
  height: 320px;
  left: -80px;
  top: 120px;
  background: radial-gradient(circle, rgba(104, 188, 255, 0.28), transparent 60%);
}
.glow-b {
  width: 280px;
  height: 280px;
  right: -60px;
  top: 40px;
  background: radial-gradient(circle, rgba(83, 226, 210, 0.25), transparent 60%);
}

.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  position: relative;
  z-index: 1;
  margin-bottom: 14px;
}
.eyebrow {
  margin: 0 0 6px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-size: 12px;
  color: rgba(233, 244, 255, 0.68);
}
.header h1 {
  margin: 0 0 8px;
  font-size: 30px;
  letter-spacing: 0.02em;
}
.lede {
  margin: 0;
  max-width: 620px;
  line-height: 1.6;
  color: rgba(233, 244, 255, 0.78);
}
.pill {
  padding: 8px 12px;
  border: 1px solid rgba(126, 198, 255, 0.35);
  border-radius: 999px;
  background: rgba(33, 72, 110, 0.36);
  font-size: 12px;
  color: rgba(233, 244, 255, 0.8);
}

.canvas-block {
  position: relative;
  z-index: 1;
  border: 1px solid rgba(123, 196, 255, 0.2);
  background: linear-gradient(180deg, rgba(10, 31, 46, 0.75), rgba(5, 17, 27, 0.9));
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 12px 38px rgba(5, 12, 20, 0.75), inset 0 0 22px rgba(96, 175, 230, 0.08);
}

.canvas {
  width: 100%;
  height: 64vh;
  min-height: 420px;
}

.overlay {
  position: absolute;
  bottom: 14px;
  right: 14px;
  display: flex;
  gap: 8px;
  background: rgba(5, 12, 20, 0.45);
  backdrop-filter: blur(8px);
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(123, 196, 255, 0.2);
}
.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 92px;
}
.stat span {
  font-size: 12px;
  color: rgba(233, 244, 255, 0.58);
}
.stat strong {
  font-weight: 600;
  font-size: 16px;
}

.panel {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  position: relative;
  z-index: 1;
}

.control {
  background: rgba(6, 18, 28, 0.9);
  border: 1px solid rgba(123, 196, 255, 0.18);
  border-radius: 14px;
  padding: 14px;
  box-shadow: inset 0 0 18px rgba(96, 175, 230, 0.07);
}
.label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: 600;
  color: rgba(233, 244, 255, 0.9);
}
.value {
  font-variant-numeric: tabular-nums;
  color: rgba(233, 244, 255, 0.8);
}
.control input[type='range'] {
  width: 100%;
  accent-color: #6ac6ff;
}
.hint {
  margin: 6px 0 0;
  font-size: 12px;
  color: rgba(233, 244, 255, 0.65);
  line-height: 1.4;
}

@media (max-width: 900px) {
  .header {
    flex-direction: column;
  }
  .canvas {
    height: 56vh;
  }
  .overlay {
    bottom: 10px;
    right: 10px;
  }
}

@media (max-width: 640px) {
  .wave-page {
    padding: 18px 14px 42px;
  }
  .header h1 {
    font-size: 24px;
  }
  .canvas {
    min-height: 340px;
  }
  .panel {
    grid-template-columns: 1fr;
  }
}
</style>
