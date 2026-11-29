# 单镜模式：CVD 外包的完整协议

这份文档只讲一件事：**code-video-director 把一个镜头外包过来时，怎么接、怎么做对、怎么交回去。**

---

## 一、为什么会有这个模式

CVD 内部只有两种镜头：124 张卡库里的卡，和外来的成品 mp4。它不允许自己写组件——写了，卡库的纪律就松了，质量下限也没了。

所以卡库真做不出某个构图时，它把这一镜外包出来。**你负责"做"，它负责"排"。**

| | CVD 的活 | 你的活 |
|---|---|---|
| 叙事 | 六位骨架、逐句稿、句子绑卡 | 不碰 |
| 时长 | 由配音决定每镜多少帧 | **严格按它给的帧数渲** |
| 画面 | 卡库选卡 + 参数微调 | 这一镜的全部画面 |
| 字幕 | 全片统一一层 | **不画** |
| 音频 | 全片一条音轨 | **不加** |
| 合成 | 拼片、调色、导出 | 不碰 |

一句话：**你交付的是"一帧不多一帧不少的一小段画面"，其余全部不归你。**

---

## 二、brief 全字段

```json
{
  "shot_id": "s07",
  "desc": "黑底上，一个中心圆点向右侧分出 5 条贝塞尔支流，逐条生长，末端各挂一个成本项标签",
  "style": {
    "palette": "midnight",
    "accent": "#662DF8",
    "bg": "#000000",
    "content_area": [120, 120, 960, 600]
  },
  "canvas": "1080x1920",
  "fps": 30,
  "frames": 104,
  "out": "/abs/path/shots/s07.mp4"
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `shot_id` | 是 | 用于命名 `_key.png` 与结果 json，也是 CVD 侧 `shots.json` 的 key |
| `desc` | 是 | 要画什么，一两句话。**没有具体到"几个元素、怎么动"，先回去问，不要自己补脑** |
| `style.palette` | 否 | `midnight` / `paper` / `bright`，只作参考，不强求对齐 |
| `style.accent` | 否 | 强调色，能对上最好，对不上也行（CVD 会后调色） |
| `style.bg` | 否 | 底色。若给 `#000000`，组件不要画不透明满屏底色以外的花样 |
| `style.content_area` | **是** | `[x, y, w, h]`，安全区。下边界 + 40px 之上不许放内容（字幕带） |
| `canvas` | 是 | `"WxH"`，必须与 CVD composition 一致 |
| `fps` | 是 | 一般 30 |
| `frames` | 是 | 来自 `plan.json.target_frames`，**这是硬数字** |
| `out` | 是 | 绝对路径 |

### desc 写不清楚时怎么办

`desc` 只有"画一个流程"这种粒度，做出来一定返工。这时候**先回一句话问清楚**，不要猜：

> 这个镜头我需要再确认一点：5 条支流是同时生长还是逐条？末端标签是数字还是成本项名称？

问一次的成本是 1 分钟，猜错重渲的成本是 10 分钟 + 一次沟通。

---

## 三、渲染

```bash
bash scripts/render_one.sh brief.json
```

它内部做七件事：

1. 解析 brief，校验 `canvas` 格式与 `frames` 是正整数
2. `remotion bundle src/shot/index.tsx` → `build_one/`
3. `remotion render ShotOne <out> --props='{"frames":104,"fps":30,"w":1080,"h":1920}'`
4. 若有音轨 → `-c copy -an` 无损剥离
5. 若 `color_range != tv` → `scale=in_range=full:out_range=limited` 压成 yuv420p / tv
6. 抽 70% 处一帧存 `<out 去后缀>_key.png`
7. `ffprobe` 自检并写 `<out 去后缀>.json`

连渲多个镜头时，`SKIP_BUNDLE=1 bash scripts/render_one.sh b2.json` 可复用 bundle，省 30–60 秒。

### 为什么帧数必须由 props 决定

`src/shot/index.tsx` 用 `calculateMetadata` 从 props 改写 composition 的 `durationInFrames / fps / width / height`。所以组件里：

```tsx
export const ONE: React.FC<{N: number; T: number}> = ({N, T}) => {
  const t = N / T;            // ✅ 一切按比例
  const size = W * 0.08;      // ✅ 按画幅比例
  // ❌ const size = 96;       写死像素，换画幅就崩
  // ❌ if (N > 120) …         写死帧数，换时长就崩
};
```

---

## 四、验收清单

`render_one.sh` 会打印一份 json，逐项对：

```json
{"shot_id":"s07","file":"/abs/shots/s07.mp4","key_frame":"/abs/shots/s07_key.png",
 "width":1080,"height":1920,"fps":30.0,"frames":104,
 "codec":"h264","pix_fmt":"yuv420p","has_audio":false}
```

| 检查 | 期望 | 不合格怎么办 |
|---|---|---|
| `frames` | **与 brief 完全相等** | 差 1 帧都会让 CVD 的音画错位；查 `calculateMetadata` 是否被 props 覆盖 |
| `width`/`height` | 与 `canvas` 一致 | props 没传进去 |
| `fps` | 与 brief 一致 | 同上 |
| `pix_fmt` | `yuv420p` | 出现 `yuvj420p` 说明归一化没跑到 |
| `has_audio` | `false` | 脚本会以 exit 2 报错，必须修 |
| `_key.png` 画面 | 内容完整、无字幕、不越安全区 | 改组件后重渲 |

再肉眼过三件事：**有没有字幕**、**内容是完整长齐了还是卡在半路**、**边缘有没有意外的黑边/裁切**。

---

## 五、常见失败

| 现象 | 原因 | 修法 |
|---|---|---|
| 渲染出白屏 / 纯黑 | 组件根节点没铺满，或 `ONE` 没被 `index.tsx` 引到 | 根节点用 `position:absolute; inset:0` |
| 字体变成系统默认 | `Fonts` 组件没挂，或字体文件不在 `public/fonts/` | `src/shot/index.tsx` 里 `<Fonts />` 必须在 |
| 帧数少了几帧 | `frames` 传成了 `Math.round(秒 × fps)` 的浮点结果 | 直接用 CVD 给的整数 |
| 画面比其他镜头"发灰"或"过饱和" | 色彩范围没归一（`yuvj420p` / pc range） | 跑 `render_one.sh`，别自己手敲 render |
| 拼进去后一闪就黑 | 末帧没有收干净，或最后 1 帧是空白 | 出场动画留 12–15% 时间，不要拖到最后一帧才收 |
| bundle 报 `Cannot find module` | `src/shot/one.tsx` 里 import 了整片才有的模块（`timeline`、`SHOTS_STORY`） | 单镜只依赖 `../common`、`../ui` |
| 渲得特别慢 | 每帧都在做重计算（如每帧重新生成几百个元素） | 用 `useMemo`，或把静态层抽成常量 |

---

## 六、交回去的时候说什么

不要只丢一个文件路径。一句话说清四件事：

> s07 渲好了：`/abs/shots/s07.mp4`，1080×1920 / 30fps / 104 帧 / yuv420p / 无音轨，关键帧在 `s07_key.png`。
> 画的是中心节点拆 5 条支流，逐条生长，标签用橙红标出"种植 1%"。
> 注意：这一镜用了浅色底（#F5F3EE），和 CVD 的暗色卡硬切会有跳变，建议在它那边加一帧白闪或压一层调色。

最后一句话最值钱——**你知道自己这一镜和"别人家"的差异在哪，CVD 不一定知道。**
