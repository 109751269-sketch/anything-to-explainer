---
name: anything-to-explainer
display_name: "Anything to Explainer"
description: "用代码手写 React/Remotion 镜头做讲解视频，支持两种模式：整片模式（给一个专题或一份文案，自己写全部镜头 + 可选 AI 配音，出一条完整讲解片）；单镜模式（接收 code-video-director 的 brief，只渲一个成品 mp4 交回，无音轨无字幕）。触发词：手写镜头、卡库做不了、外包一个镜头、整片讲解视频、all-code explainer。"
---

# Anything to Explainer

一句话：**镜头的每一帧都由代码画出来，不调用任何视频生成模型。** 想画什么就写什么组件，自由度是这套方案的全部价值——也是它的全部成本。

## 零、先判断走哪个模式

| 模式 | 谁发起 | 输入 | 产物 | 典型耗时 |
|---|---|---|---|---|
| **整片** | 用户直接要求做一条讲解片 | 主题 / 方向 / 成稿 | 一条完整 mp4（带配音、带字幕） | 数小时 |
| **单镜** | `code-video-director` 带着 brief 来 | `brief.json` | 一个镜头 mp4（无音轨、无字幕） | 3–10 分钟 |

判据很简单：**有没有 brief.json**。有 → 单镜，只做这一镜，不要顺手把整片也做了。没有 → 整片。

---

## 一、单镜模式（给 code-video-director 外包）

CVD 的 124 张卡做不出某个构图时，会把这一镜外包过来。你负责**手写一个组件 + 渲成一个 mp4**，CVD 负责把它拼进片子。

### 1.1 输入

```json
{
  "shot_id": "s07",
  "desc": "黑底上，一个中心圆点向右侧分出 5 条贝塞尔支流，逐条生长，末端各挂一个成本项标签",
  "style": {"palette": "midnight", "accent": "#662DF8", "bg": "#000000",
            "content_area": [120, 120, 960, 600]},
  "canvas": "1080x1920",
  "fps": 30,
  "frames": 104,
  "out": "/abs/path/shots/s07.mp4"
}
```

五个字段都是硬约束，**一个都不许改**：

| 字段 | 为什么不能改 |
|---|---|
| `canvas` / `fps` | 和 CVD 的 composition 不一致，拼进去会缩放变形、掉帧 |
| `frames` | 来自 CVD 的 `plan.json`（音频决定），多一帧少一帧都会造成音画错位 |
| `out` | CVD 按这个路径找文件 |
| `content_area` | 下边界之上是字幕带，画进去会被字幕压住 |

### 1.2 干活步骤

```bash
# ① 建工程（只在第一次；之后复用同一目录）
bash scripts/new_project.sh <工程目录> <slug>

# ② 写镜头：只改 src/shot/one.tsx 一个文件
#    契约：export const ONE: React.FC<{N: number; T: number}>
#    N = 当前帧（1 起）  T = 总帧数
#    不要写死画幅/帧率/帧数，一切从 T 推

# ③ 渲一个镜头（画幅、帧数、路径全从 brief 来）
bash scripts/render_one.sh brief.json

# ④ 验收：看 key.png，读同目录的 .json 对账
```

`render_one.sh` 会依次做完：bundle → 渲染 → 去音轨 → 色彩范围归一（yuvj420p→yuv420p/tv）→ 抽 70% 处关键帧 → ffprobe 自检 → 写 `<shot_id>.json`。

### 1.3 交付验收（四条，缺一条 CVD 就拼不进去）

| 项 | 标准 | 怎么自查 |
|---|---|---|
| 画幅 · 帧率 · 帧数 | 与 brief 完全一致 | `render_one.sh` 输出的 json 里 `width/height/fps/frames` |
| **无音轨** | `has_audio: false` | 同上；有音轨脚本会以错误码退出 |
| **无字幕** | 画面里不出现任何字幕文字 | 看 `_key.png` |
| 安全区 | 内容不越过 `content_area` 下边界 + 40px | 看 `_key.png` |

### 1.4 写镜头时的四条纪律

1. **不画字幕、不加音效、不做片头片尾**。这些归 CVD，各只有一层。
2. **入场/出场各留 12–15% 的时间**。前 15% 从无到有，后 15% 收干净——CVD 靠这个和相邻镜头接上，你直接满屏开局会显得生硬。
3. **不依赖整片状态**。单镜组件里不许读 `timeline.ts`、不许 import `SHOTS_STORY`，它只认识 `N` 和 `T`。
4. **配色跟 brief 走，但不必强行对齐**。CVD 合成时会统一压一层调色；为了迁就它去改自己的色板，反而会把 B 的风格搞乱。

### 1.5 回来之后不要做的事

- 不要把镜头代码拷给 CVD，也不要把 CVD 的卡库搬过来。**交付物是 mp4，不是源码。**
- 不要"顺手"把这一镜补进整片：单镜模式只做一镜，不做整片。

---

## 二、整片模式

### 2.1 三个必问确认点

**不许猜，猜错的代价是整条片子白做。**

| # | 确认什么 | 默认 | 什么时候可以直接做 |
|---|---|---|---|
| **C1** | 文案从哪来 | 无 | 用户给的稿能直接念 |
| **C2** | 画幅与时长 | 1280×720 / 30fps / 3 分钟 | 用户明确说过；或要交付到竖屏平台（1080×1920） |
| **C3** | 要不要配音、什么音色 | 要，中文云希 / 英文 Liam | 用户已明确说过要或不要 |

C1 三种入口的处理方式与 `code-video-director` 一致：**给成稿就一字不改只断句；给方向先出大纲停下确认；只给主题先检索事实（数字必须有出处）再成稿**。

### 2.2 仓库自带的示例片

这份技能里有一条**完整可跑**的示例：咖啡 1%（19 句 / 3 分钟 / 10 个镜头）。

- 稿：`script/narration.txt`
- 镜头：`src/shots/CUSTOM/index.tsx`（10 个组件）+ `src/config.ts`（片名、HUD、章节）
- 时间轴：`src/common/timeline.ts`、`src/common/subs.ts` —— 这**两个是上次生成的**，跑一次 `tts_build.py` 就会被覆盖

音频没进仓库（33MB），跑一次 `python3 scripts/tts_build.py` 就补上，然后 `VER=v1 bash scripts/render.sh` 能直接出片。

要拿它当模板做新片：`new_project.sh` 建一个干净工程，然后**换掉** `script/narration.txt` 与 `src/shots/CUSTOM/index.tsx`，改 `src/config.ts` 的 slug/title/hud。旧镜头别在上面改，删了重写更快。

### 2.3 流水线

```bash
# ① 建工程（自动 npm install + tsc 检查）
bash scripts/new_project.sh ~/proj/myfilm myfilm

# ② 写解说词 script/narration.txt
#    # CHAPTER 1 标题      章节
#    空行                  段落 = 一个镜头讲完
#    一句|按竖线切字幕      竖线只切字幕，不影响朗读

# ③ 配音 + 生成时间轴（改一句只重合成一句）
python3 scripts/tts_build.py
#    → public/assets/<slug>/audio.wav
#    → script/timeline.json / timeline.md
#    → src/common/subs.ts、src/common/timeline.ts

# ④ 写镜头 src/shots/CUSTOM/index.tsx，按 SENTENCES 的帧区间排 SHOTS_STORY

# ⑤ 预演单组镜头（不渲染整片）
bash scripts/preview.sh

# ⑥ 整片渲染
VER=v1 bash scripts/render.sh

# ⑦ 自检
python3 scripts/selfcheck.py
```

配音引擎多选：`TTS_ENGINE=edge`（中文默认，有词级边界）/ `kokoro`（英文默认）/ `piper`、`kokoro_onnx`（Linux/ARM 本地）。用户有别的 TTS 偏好时，让他给成品 wav，手填时间轴。

### 2.4 镜头怎么写

- 一个镜头 = 一个 `React.FC<{N: number; T: number}>`，用绝对定位画在画布上。
- 用 `src/ui.tsx` 的色板与 `src/common` 的 `FONT_*` 字体常量，别自己起一套。
- 分阶段用 `T * 0.x` 的比例，不要用绝对帧数——这样同一组件换时长不会崩。
- 常用原语：`rise(n, delay, dur)` 入场、`leave(n, total, len)` 出场、`clamp01`、`Easing.bezier`。
- 内容区避开字幕带（720p 下字幕在 y637 以下）。

### 2.5 交付前

- `ffprobe` 核分辨率/帧率/时长
- 抽 3–5 帧看构图、字幕、数字
- 源码留在可存活目录（`/tmp` 会清）

---

## 三、边界

- **不做人物共情片**。讲"一个人怎么让人记住"是 `person-story-video` 的事，那边有选题门槛与四骨架；这边只做"一件事怎么解释清楚"。
- **不做视频生成模型的活**。不调用 Kling / Veo / Seedance。
- **不接"卡库能做"的镜头**。CVD 能套卡就别外包——手写一条镜头的成本是套卡的 5–10 倍，且改一个字要重渲。

## 四、文件在哪

- `src/shot/one.tsx`：单镜组件（CVD 外包时改这个）
- `src/shot/index.tsx`：单镜入口，画幅/帧数由 props 决定
- `scripts/render_one.sh`：单镜渲染 + 自检
- `src/shots/CUSTOM/index.tsx`：整片模式的镜头表
- `scripts/tts_build.py`：配音与时间轴（文件头有完整语法说明）
- `references/single-shot.md`：单镜模式的 brief 全字段、失败排查、验收清单
