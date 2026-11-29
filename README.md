<!-- 本文件面向人类读者（GitHub 首页）；Agent 的运行规则以 SKILL.md 为准。 -->

# Anything to Explainer

用代码手写 React/Remotion 镜头做讲解视频（video-as-code），不调用任何视频生成模型。

两种用法：

| 模式 | 输入 | 产物 |
|---|---|---|
| **整片** | 一个专题 / 一份方向 / 一篇成稿 | 一条完整讲解片（可选 AI 配音 + 逐句字幕） |
| **单镜** | `code-video-director` 给的一张 `brief.json` | 一个镜头 mp4（无音轨、无字幕） |

## 为什么有"单镜"模式

`code-video-director`（CVD）用 124 张镜头卡组装片子，卡库对不上构图时它不自己写组件——写了，卡库的纪律就松了。它把那一镜**外包**出来：

```
CVD: 六位骨架 · 逐句稿 · 绑卡 · 排轴 · 字幕 · 混音 · 出片
 ↓ brief.json（帧数由 plan.json 抄来，不手填）
这里: 手写一个组件 → 渲成一个 mp4
 ↓ s07.mp4 + s07_key.png
CVD: 当素材播（<OffthreadVideo>），和其他卡地位相同
```

接口只有一张 brief：

```json
{
  "shot_id": "s07",
  "desc": "一个中心圆点向右侧分出 5 条贝塞尔支流，逐条生长，末端各挂一个成本项标签",
  "style": {"palette": "midnight", "accent": "#662DF8", "bg": "#000000",
            "content_area": [108, 154, 864, 998]},
  "canvas": "1080x1920", "fps": 30, "frames": 151,
  "out": "/abs/shots/s07.mp4"
}
```

`frames` 是硬数字（来自音频时长），差一帧全片音画就错位；`content_area` 的下边界之上不许放内容（那里是字幕带）。

## 单镜怎么跑

```bash
bash scripts/new_project.sh ~/proj/shotkit shotkit   # 第一次：建工程（自动 npm install）
# 改 src/shot/one.tsx —— 只改这一个文件，导出 ONE: React.FC<{N,T}>
bash scripts/render_one.sh brief.json
```

`render_one.sh` 依次做完：bundle → 渲染 → 剥音轨 → 色彩范围归一（yuvj420p → yuv420p/tv）→ 抽 70% 处关键帧 → ffprobe 自检 → 写对账 json。

一镜 3–10 分钟。连续渲多个镜头时 `SKIP_BUNDLE=1` 可复用 bundle。

## 整片怎么跑

仓库自带一条完整示例（咖啡 1%，19 句 / 3 分钟 / 10 个镜头）：稿在 `script/narration.txt`，镜头在 `src/shots/CUSTOM/index.tsx`。音频没进仓库，跑一次 `tts_build.py` 补上即可出片。

```bash
bash scripts/new_project.sh ~/proj/myfilm myfilm
# 写 script/narration.txt：# CHAPTER 章节、空行分段、竖线切字幕
python3 scripts/tts_build.py        # 配音 + timeline.ts + subs.ts（改一句只重合成一句）
# 写 src/shots/CUSTOM/index.tsx，按 SENTENCES 的帧区间排镜头
VER=v1 bash scripts/render.sh       # 整片渲染 + 联系表
python3 scripts/selfcheck.py
```

配音引擎：`edge`（中文默认，词级边界）/ `kokoro`（英文默认）/ `piper`、`kokoro_onnx`（Linux/ARM 本地）。用户有别的 TTS 就让他给成品 wav，手填时间轴。

## 目录

```
SKILL.md                 运行规则：两种模式、单镜四条纪律、整片流水线
references/
  single-shot.md         单镜协议：brief 全字段、验收清单、常见失败
src/shot/one.tsx         单镜组件（外包时改这个）
src/shot/index.tsx       单镜入口，画幅/帧率/帧数由 props 决定（calculateMetadata）
src/shots/               整片模式的 8 组镜头 + CUSTOM
src/common/              字体、缓动、字幕、时间轴、背景
src/ui.tsx               色板
scripts/render_one.sh    单镜渲染 + 自检
scripts/render.sh        整片渲染
scripts/tts_build.py     配音 + 时间轴
public/fonts/            Noto Sans SC / Orbitron / Audiowide / Exo 2
```

## 依赖

- Node 22 + Remotion 4.0.507（`new_project.sh` 会自动 `npm install`）
- Python 3（`tts_build.py`；配音另需 `pip install edge-tts`，可选 `kokoro` / `piper-tts`）
- ffmpeg / ffprobe（抽帧、规格核查、音轨剥离）

## 边界

- **不做人物共情片**。讲"一个人怎么让人记住"走 `person-story-video`；这里只做"一件事怎么解释清楚"。
- **不接卡库能做的镜头**。手写一条镜头的成本是套卡的 5–10 倍，改一个字要重渲。
- **不调用视频生成模型**（Kling / Veo / Seedance）。

## 安装

- WorkBuddy / CodeBuddy：`~/.codebuddy/skills/anything-to-explainer`
- 其它 agent：`~/.agents/skills/anything-to-explainer`
