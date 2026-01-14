# tt_treejs（Vue 3 + Vite）

这是一个包含 Three.js 粒子互动与 MediaPipe Hands 手势识别的 Vue 3 项目。

## 运行要求
- Node.js：建议 20.19+（Vite 7 对 Node 版本有要求）

## 开发命令
- 开发：`npm run dev`
- 构建：`npm run build`
- 测试：`npm run test`

## 项目结构（模块化重构后）
核心目标：把“页面 UI”、“粒子引擎”、“手势/指针输入”、“目标形状生成”拆分为独立模块，便于维护与单元测试。

```
src/
  pages/
    Particles.vue                 # 粒子互动页面（组装与编排，不再承载核心逻辑）
  features/
    particles/
      components/
        ParticlesHud.vue          # 顶部 HUD
        ParticlesHelp.vue         # 互动说明面板
      engine/
        particleEngine.js         # 粒子引擎：Three 初始化 + 物理步进 + 渲染 + 交互力场
      gesture/
        detectGesture.js          # 手势识别（粗粒度规则）
      hand/
        handMetrics.js            # 手部度量：包围盒/捏合强度/双手缩放与旋转控制
      interaction/
        pointerProjector.js       # 指针投影：屏幕坐标 -> 世界坐标（z=0 平面）
      targets/
        targets.js                # 目标形状生成：球/环/星/心/文字
      utils/
        math.js                   # 数学工具：randRange / clamp01
```

## 模块关系图（架构图）
```mermaid
graph LR
  A[pages/Particles.vue] --> B[engine/particleEngine.js]
  A --> C[gesture/detectGesture.js]
  A --> D[hand/handMetrics.js]
  A --> E[interaction/pointerProjector.js]
  A --> F[targets/targets.js]
  A --> G[components/ParticlesHud.vue]
  A --> H[components/ParticlesHelp.vue]
  B --> I[utils/math.js]
  F --> I
  D --> I
```

## 单元测试说明
当前单元测试覆盖以下逻辑（不依赖 WebGL/摄像头环境）：
- 数学工具：`clamp01` / `randRange`
- 手势识别：`detectGesture`
- 手部度量：包围盒、捏合强度、双手控制量
- 目标形状生成：球/环/星/心（基本正确性：长度与数值有效性）
