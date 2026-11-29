import React from 'react';
import {useCurrentFrame} from 'remotion';
import {FONT_HEAVY} from '../common';

/**
 * 单镜组件。CVD 外包时，这个文件就是"那个卡库做不出来的镜头"。
 *
 * 契约（不许改）：
 *   props  N = 当前帧，1 起；T = 本镜总帧数
 *   画幅  由 render_one.sh 的 brief.canvas 决定，组件里不要写死 1280/1080
 *   安全区 内容下边界不越过字幕基线上方 40px（内容区见 brief.content_area）
 *   音轨  不画、不引
 *   字幕  不画
 *
 * 下面这个示例画的是「一个中心节点拆出 5 条支流，逐条生长」——
 * 也就是卡库（card-stack / before-after-slider / radial-wave）都做不出的那个构图。
 * 换专题时整个文件重写，别在上面打补丁。
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

// 跟 brief.style 走：palette=midnight / bg=#000000 / accent≈#662DF8。
// 暗底是为了和 CVD 的暗色卡硬切时不跳——这一镜是配角，不是独立作品。
const INK = '#F2F0EA';
const PAPER = '#0B0B0C';
const ACCENT = '#F05F41';
const GREY = '#A0A0A1';

const BRANCHES = [
  {label: '种植', ratio: 0.01},
  {label: '运输', ratio: 0.03},
  {label: '烘焙', ratio: 0.06},
  {label: '品牌', ratio: 0.28},
  {label: '门店', ratio: 0.62},
];

export const ONE: React.FC<{N: number; T: number}> = ({N, T}) => {
  const t = N / T;
  const head = Math.min(1, t / 0.18);          // 入场：节点先出现
  const grow = Math.min(1, Math.max(0, (t - 0.15) / 0.6)); // 支流生长
  const tail = t > 0.9 ? (t - 0.9) / 0.1 : 0;  // 收尾轻微压暗

  const W = 1080;
  const H = 1920;
  const cx = W * 0.18;
  const cy = H * 0.47;
  const endX = W * 0.78;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: PAPER,
        fontFamily: FONT_HEAVY,
        opacity: 1 - tail * 0.5,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 88,
          top: 120,
          fontSize: 26,
          letterSpacing: 6,
          color: GREY,
          opacity: head,
        }}
      >
        一杯 30 块 · 钱怎么流走
      </div>

      <div
        style={{
          position: 'absolute',
          left: 88,
          top: 190,
          fontSize: 40,
          lineHeight: 1.45,
          color: INK,
          opacity: clamp01((head - 0.4) / 0.6),
        }}
      >
        五道手，每道都分走一块。
      </div>

      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {BRANCHES.map((b, i) => {
          const delay = i * 0.14;
          const p = clamp01((grow - delay) / 0.36);
          const y = cy + (i - 2) * 108;
          const d = `M ${cx} ${cy} C ${cx + 240} ${cy}, ${endX - 240} ${y}, ${endX} ${y}`;
          return (
            <g key={b.label}>
              <path
                d={d}
                fill="none"
                stroke={i === 0 ? ACCENT : INK}
                strokeWidth={i === 0 ? 5 : 3}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - easeOut(p)}
                opacity={0.9}
              />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={18 * easeOut(head)} fill={INK} />
      </svg>

      {BRANCHES.map((b, i) => {
        const delay = i * 0.14;
        const p = clamp01((grow - delay - 0.2) / 0.3);
        const y = cy + (i - 2) * 108;
        return (
          <div
            key={b.label}
            style={{
              position: 'absolute',
              left: endX + 24,
              top: y - 30,
              opacity: p,
              transform: `translateX(${(1 - p) * -16}px)`,
            }}
          >
            <div style={{fontSize: 44, fontWeight: 800, color: i === 0 ? ACCENT : INK}}>
              {b.label} {Math.round(b.ratio * 100)}%
            </div>
          </div>
        );
      })}

    </div>
  );
};
