import React from 'react';
import {useCurrentFrame, Easing} from 'remotion';
import type {ShotDef, BgSpec, FootageSpec} from '../../common';
import {PURPLE, PURPLE_LIGHT, WHITE, ORANGE, GREY, GREY_LINE, CYAN, GREEN} from '../../ui';
import {FONT_HEAVY, FONT_ORB, FONT_TECH} from '../../common';

/* ---------------------------------------------------------------
   《1% · 种豆的人》· 10 个镜头
   视觉语言：黑底 + 100 格网格 + 大数字 + 紫色主数据 / 橙色强调
   内容区 y120–600（避开 y637 以下字幕带）
   数据来源：艾瑞咨询《2024 中国咖啡行业发展白皮书》、招商证券单杯成本拆解
   --------------------------------------------------------------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = Easing.bezier(0.22, 1, 0.36, 1);

const rise = (n: number, delay = 0, dur = 16) => {
  const t = clamp01((n - delay) / dur);
  const e = ease(t);
  return {opacity: e, transform: `translateY(${(1 - e) * 24}px)`};
};
const leave = (n: number, total: number, len = 10) => {
  const t = clamp01((n - (total - len)) / len);
  const e = t * t;
  return {opacity: 1 - e, transform: `translateY(${-e * 22}px)`};
};

const Kicker: React.FC<{x: number; y: number; n: number; children: React.ReactNode; color?: string}> = ({x, y, n, children, color = GREY}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: FONT_TECH, fontSize: 19, letterSpacing: 3, color, ...rise(n, 0, 12)}}>
    {children}
  </div>
);

const Big: React.FC<{x: number; y: number; size: number; n: number; delay?: number; color?: string; unit?: string; children: React.ReactNode}> = ({x, y, size, n, delay = 0, color = WHITE, unit, children}) => (
  <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'baseline', ...rise(n, delay, 18)}}>
    <span style={{
      fontFamily: FONT_ORB, fontWeight: 700, fontSize: size, lineHeight: 1, color,
      textShadow: `5px 5px 0 ${PURPLE}, 0 0 34px rgba(102,45,248,.5)`, letterSpacing: 1,
    }}>{children}</span>
    {unit ? <span style={{fontFamily: FONT_HEAVY, fontWeight: 700, fontSize: size * 0.26, color: GREY, marginLeft: 10}}>{unit}</span> : null}
  </div>
);

const Label: React.FC<{x: number; y: number; n: number; delay?: number; size?: number; color?: string; children: React.ReactNode}> = ({x, y, n, delay = 6, size = 34, color = WHITE, children}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: FONT_HEAVY, fontWeight: 800, fontSize: size, color, letterSpacing: 1, ...rise(n, delay, 16)}}>
    {children}
  </div>
);

/* ---------- 1. 30 块 → 1% ---------- */
const ShotThirty: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.80;
  const local = p2 ? N - Math.round(T * 0.80) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N}>一杯咖啡的钱 · 去了哪</Kicker>
      {!p2 ? (
        <>
          <Big x={112} y={196} size={210} n={N} unit="元">30</Big>
          <Label x={124} y={450} n={N} delay={12} size={42} color={GREY}>你付的价钱</Label>
          <div style={{position: 'absolute', left: 640, top: 236, display: 'flex', flexDirection: 'column', gap: 14}}>
            {['咖啡豆', '牛奶', '杯子', '房租', '人力'].map((t, i) => (
              <div key={t} style={{fontFamily: FONT_HEAVY, fontSize: 26, color: GREY, letterSpacing: 2, opacity: clamp01((N - 20 - i * 4) / 10)}}>
                {t}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <Big x={112} y={186} size={250} n={local} color={ORANGE}>1%</Big>
          <Label x={124} y={470} n={local} delay={10} size={46}>是种豆的人分到的</Label>
          <div style={{position: 'absolute', left: 118, top: 540, width: 900, height: 3, background: GREY_LINE}}>
            <div style={{position: 'absolute', left: 0, top: -4, width: 11, height: 11, background: ORANGE, boxShadow: `0 0 18px ${ORANGE}`, opacity: clamp01((local - 14) / 10)}} />
          </div>
        </>
      )}
    </div>
  );
};

/* ---------- 2. 1 / 6 / 93 网格 ---------- */
const ShotGrid: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.62;
  const local = p2 ? N - Math.round(T * 0.62) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N} color={PURPLE_LIGHT}>产业链利润分配 · 每格 1%</Kicker>
      <div style={{position: 'absolute', left: 120, top: 200, display: 'grid', gridTemplateColumns: 'repeat(20, 30px)', gap: 5}}>
        {Array.from({length: 100}).map((_, i) => {
          const isFarm = i < 1;
          const isRoast = i >= 1 && i < 7;
          const a = clamp01((N - 4 - i * 0.9) / 8);
          const bg = isFarm ? ORANGE : isRoast ? PURPLE_LIGHT : 'rgba(255,255,255,.17)';
          return <div key={i} style={{width: 30, height: 30, background: bg, opacity: a * (isFarm || isRoast ? 1 : 0.85),
            boxShadow: isFarm ? `0 0 16px ${ORANGE}` : 'none', outline: isFarm ? '2px solid #ffffff' : 'none', outlineOffset: '-2px'}} />;
        })}
      </div>
      <div style={{position: 'absolute', left: 790, top: 210, display: 'flex', flexDirection: 'column', gap: 26}}>
        {[{c: ORANGE, v: '1%', t: '种植'}, {c: PURPLE_LIGHT, v: '6%', t: '烘焙'}, {c: GREY, v: '93%', t: '下游'}].map((r, i) => (
          <div key={r.t} style={{display: 'flex', alignItems: 'baseline', gap: 14, opacity: clamp01((N - 24 - i * 8) / 10)}}>
            <span style={{fontFamily: FONT_ORB, fontWeight: 700, fontSize: 54, color: r.c, lineHeight: 1}}>{r.v}</span>
            <span style={{fontFamily: FONT_HEAVY, fontSize: 26, color: GREY}}>{r.t}</span>
          </div>
        ))}
      </div>
      {p2 && (
        <div style={{position: 'absolute', left: 120, top: 560, opacity: clamp01((local - 4) / 10)}}>
          <Label x={0} y={0} n={local} size={44} color={ORANGE}>不是 10%，是 1%</Label>
        </div>
      )}
    </div>
  );
};

/* ---------- 3. 30 块怎么切：豆子占 12% ---------- */
const ShotBill: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.55;
  const local = p2 ? N - Math.round(T * 0.55) : N;
  const segs = [
    {w: 12, c: PURPLE_LIGHT, t: '豆'},
    {w: 11, c: CYAN, t: '租'},
    {w: 18, c: GREEN, t: '人'},
    {w: 59, c: 'rgba(255,255,255,.08)', t: ''},
  ];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N}>单杯成本结构 · 30 元</Kicker>
      <div style={{position: 'absolute', left: 120, top: 430, width: 960, height: 80, display: 'flex'}}>
        {segs.map((s, i) => (
          <div key={i} style={{
            width: `${s.w}%`, height: '100%', background: s.c,
            borderRight: i < 3 ? '3px solid #0b0b0f' : 'none',
            boxShadow: s.t === '豆' ? 'inset 0 0 40px rgba(161,117,241,.5)' : 'none',
            clipPath: `inset(0 ${100 - clamp01((N - i * 6) / 12) * 100}% 0 0)`,
          }} />
        ))}
      </div>
      <div style={{position: 'absolute', left: 120, top: 535, display: 'flex', gap: 34}}>
        {[{c: PURPLE_LIGHT, t: '咖啡豆 12%'}, {c: CYAN, t: '房租 11%'}, {c: GREEN, t: '人力 18%'}].map((r, i) => (
          <div key={r.t} style={{display: 'flex', alignItems: 'center', gap: 10, opacity: clamp01((N - 22 - i * 6) / 10)}}>
            <div style={{width: 12, height: 12, background: r.c}} />
            <span style={{fontFamily: FONT_HEAVY, fontSize: 24, color: GREY}}>{r.t}</span>
          </div>
        ))}
      </div>
      {p2 && (
        <>
          <Big x={120} y={430} size={120} n={local} color={PURPLE_LIGHT} unit="元">3.6</Big>
          <Label x={470} y={498} n={local} delay={8} size={34} color={GREY}>房租和人力，是它的两倍半</Label>
        </>
      )}
    </div>
  );
};

/* ---------- 4. 3.6 再拆 ---------- */
const ShotSplit: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.5;
  const local = p2 ? N - Math.round(T * 0.5) : N;
  const parts = [
    {t: '运输', w: 30}, {t: '烘焙', w: 26}, {t: '包装', w: 18}, {t: '种植', w: 26},
  ];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N} color={ORANGE}>3.6 元里，还有什么</Kicker>
      {!p2 ? (
        <>
          <div style={{position: 'absolute', left: 120, top: 230, width: 160, height: 160, border: `3px solid ${PURPLE_LIGHT}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp01(N / 12)}}>
            <span style={{fontFamily: FONT_ORB, fontSize: 76, color: PURPLE_LIGHT, fontWeight: 700}}>3.6</span>
          </div>
          <div style={{position: 'absolute', left: 340, top: 230, display: 'flex', flexDirection: 'column', gap: 18}}>
            {parts.map((p, i) => (
              <div key={p.t} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: clamp01((N - 14 - i * 7) / 10)}}>
                <div style={{width: 300 * p.w / 100, height: 26, background: p.t === '种植' ? ORANGE : 'rgba(255,255,255,.16)'}} />
                <span style={{fontFamily: FONT_HEAVY, fontSize: 26, color: p.t === '种植' ? ORANGE : GREY}}>{p.t} {p.w}%</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <Big x={120} y={200} size={150} n={local} color={ORANGE}>更少</Big>
          <Label x={124} y={410} n={local} delay={8} size={42}>运费、烘焙、包装，全在这 3 块 6 里</Label>
          <Label x={124} y={480} n={local} delay={14} size={42} color={GREY}>真正落到地里的，是最薄的那一段</Label>
        </>
      )}
    </div>
  );
};

/* ---------- 5. 价值不在豆子里 ---------- */
const ShotChair: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.5;
  const local = p2 ? N - Math.round(T * 0.5) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N} color={PURPLE_LIGHT}>一杯咖啡，真正卖的是什么</Kicker>
      {!p2 ? (
        <>
          <Label x={120} y={210} n={N} size={64}>价值不在豆子里</Label>
          <div style={{position: 'absolute', left: 120, top: 340, display: 'flex', gap: 70}}>
            <svg width={130} height={150} style={{opacity: clamp01((N - 16) / 12)}}>
              <path d="M20 20 L20 110 L110 110" stroke={PURPLE_LIGHT} strokeWidth={5} fill="none" />
              <path d="M30 110 L30 145 M100 110 L100 145" stroke={GREY} strokeWidth={3} />
              <rect x="20" y="85" width="90" height="8" fill={PURPLE_LIGHT} opacity={0.7} />
            </svg>
            <svg width={130} height={150} style={{opacity: clamp01((N - 24) / 12)}}>
              <path d="M65 20 L65 100" stroke={GREY} strokeWidth={4} />
              <path d="M30 100 L100 100 L112 40 L18 40 Z" fill="none" stroke={PURPLE_LIGHT} strokeWidth={5} />
              <rect x="40" y="112" width="50" height="10" fill={PURPLE_LIGHT} opacity={0.7} />
            </svg>
            <svg width={130} height={150} style={{opacity: clamp01((N - 32) / 12)}}>
              <path d="M65 130 C65 130 25 80 25 55 A40 40 0 0 1 105 55 C105 80 65 130 65 130 Z" fill="none" stroke={PURPLE_LIGHT} strokeWidth={5} />
              <circle cx="65" cy="55" r="12" fill={ORANGE} />
            </svg>
          </div>
          <div style={{position: 'absolute', left: 142, top: 510, display: 'flex', gap: 118, fontFamily: FONT_HEAVY, fontSize: 24, color: GREY, opacity: clamp01((N - 36) / 10)}}>
            <span>椅子</span><span>灯</span><span>位置</span>
          </div>
        </>
      ) : (
        <>
          <Big x={120} y={200} size={110} n={local}>好位置</Big>
          <Label x={124} y={350} n={local} delay={8} size={56} color={PURPLE_LIGHT}>只有一个</Label>
          <Label x={124} y={460} n={local} delay={14} size={36} color={GREY}>豆子全世界都能种，位置不能</Label>
        </>
      )}
    </div>
  );
};

/* ---------- 6. 全世界都能种 ---------- */
const ShotWorld: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.58;
  const local = p2 ? N - Math.round(T * 0.58) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N}>咖啡带 · 南北回归线之间</Kicker>
      <div style={{position: 'absolute', left: 120, top: 200, width: 820, height: 340}}>
        {Array.from({length: 300}).map((_, i) => {
          const x = (i * 7919) % 100;
          const y = (i * 104729) % 100;
          if (y <= 28 || y >= 72) return null;
          const a = clamp01((N - 4 - i * 0.3) / 10);
          const lit = p2 && i % 41 === 0;
          return <div key={i} style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: 6, height: 6,
            background: lit ? PURPLE_LIGHT : 'rgba(255,255,255,.20)', opacity: a,
            boxShadow: lit ? `0 0 14px ${PURPLE_LIGHT}` : 'none'}} />;
        })}
        <div style={{position: 'absolute', left: 0, top: '28%', width: '100%', borderTop: '1px dashed rgba(255,255,255,.12)'}} />
        <div style={{position: 'absolute', left: 0, top: '72%', width: '100%', borderTop: '1px dashed rgba(255,255,255,.12)'}} />
      </div>
      {p2 && (
        <div style={{position: 'absolute', left: 990, top: 300, opacity: clamp01((local - 6) / 12)}}>
          <Label x={0} y={0} n={local} size={40} color={PURPLE_LIGHT}>但好位置</Label>
          <Label x={0} y={60} n={local} delay={8} size={40}>只有一个</Label>
        </div>
      )}
    </div>
  );
};

/* ---------- 7. 云南 98% / 2% ---------- */
const ShotYunnan: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.5;
  const local = p2 ? N - Math.round(T * 0.5) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N} color={ORANGE}>中国咖啡 · 云南</Kicker>
      {!p2 ? (
        <>
          <Big x={112} y={190} size={200} n={N} unit="%">98</Big>
          <Label x={124} y={450} n={N} delay={12} size={44}>中国 98% 的咖啡，产自云南</Label>
          <div style={{position: 'absolute', left: 760, top: 200, display: 'grid', gridTemplateColumns: 'repeat(10, 26px)', gap: 5, opacity: clamp01((N - 24) / 12)}}>
            {Array.from({length: 100}).map((_, i) => (
              <div key={i} style={{width: 26, height: 26, background: i < 98 ? PURPLE_LIGHT : 'rgba(255,255,255,.10)'}} />
            ))}
          </div>
        </>
      ) : (
        <>
          <Big x={112} y={200} size={170} n={local} color={ORANGE} unit="%">2</Big>
          <Label x={124} y={420} n={local} delay={10} size={46}>但云南，只占全球产量的 2%</Label>
          <div style={{position: 'absolute', left: 700, top: 220, opacity: clamp01((local - 10) / 14)}}>
            <svg width={340} height={340}>
              <circle cx="170" cy="170" r="140" fill="none" stroke="rgba(255,255,255,.10)" strokeWidth="2" />
              <rect x="166" y="26" width="8" height="8" fill={ORANGE} />
              <path d="M170 170 L198 60" stroke={ORANGE} strokeWidth="2" strokeDasharray="4 4" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};

/* ---------- 8. 7 公斤鲜果 → 1 公斤生豆 ---------- */
const ShotSeven: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.58;
  const local = p2 ? N - Math.round(T * 0.58) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N}>从鲜果到生豆 · 重量</Kicker>
      {!p2 ? (
        <>
          <div style={{position: 'absolute', left: 120, top: 230, display: 'flex', gap: 16, alignItems: 'flex-end'}}>
            {Array.from({length: 7}).map((_, i) => {
              const a = clamp01((N - 8 - i * 6) / 10);
              return (
                <svg key={i} width={80} height={100} style={{opacity: a, transform: `translateY(${(1 - a) * 20}px)`}}>
                  <ellipse cx="40" cy="62" rx="26" ry="32" fill={ORANGE} opacity={0.9} />
                  <path d="M40 32 Q46 62 40 92" stroke="#7a2d18" strokeWidth="3" fill="none" />
                </svg>
              );
            })}
          </div>
          <Big x={120} y={380} size={90} n={N} delay={20} color={ORANGE} unit="kg">7</Big>
          <Label x={340} y={432} n={N} delay={24} size={34} color={GREY}>鲜果</Label>
        </>
      ) : (
        <>
          <Big x={120} y={200} size={150} n={local} color={PURPLE_LIGHT} unit="kg">1</Big>
          <Label x={124} y={410} n={local} delay={8} size={42}>一公斤生豆，要 7 公斤鲜果</Label>
          <Label x={124} y={480} n={local} delay={14} size={36} color={GREY}>而一公斤鲜果，卖 3 块</Label>
        </>
      )}
    </div>
  );
};

/* ---------- 9. 20 克 → 一棵树 ---------- */
const ShotGram: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.5;
  const local = p2 ? N - Math.round(T * 0.5) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N} color={PURPLE_LIGHT}>一杯 · 一棵树</Kicker>
      {!p2 ? (
        <>
          <div style={{position: 'absolute', left: 120, top: 230, width: 56, height: 56, border: `3px solid ${PURPLE_LIGHT}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp01(N / 10)}}>
            <span style={{fontFamily: FONT_HEAVY, fontSize: 18, color: PURPLE_LIGHT}}>20g</span>
          </div>
          <Label x={120} y={320} n={N} delay={10} size={38}>一杯用 20 克豆</Label>
          <div style={{position: 'absolute', left: 620, top: 200, width: 300, height: 300, border: '3px solid rgba(255,255,255,.16)', opacity: clamp01((N - 20) / 12)}} />
          <Label x={620} y={520} n={N} delay={24} size={30} color={GREY}>一棵树一年，不到 1 公斤</Label>
        </>
      ) : (
        <>
          <Big x={120} y={200} size={100} n={local}>一年喝掉</Big>
          <Big x={120} y={330} size={130} n={local} delay={8} color={ORANGE}>好几棵树</Big>
          <div style={{position: 'absolute', left: 700, top: 240, display: 'flex', gap: 18, opacity: clamp01((local - 12) / 14)}}>
            {Array.from({length: 4}).map((_, i) => (
              <svg key={i} width={70} height={100}>
                <ellipse cx="30" cy="34" rx="22" ry="6" fill="none" stroke={GREY} strokeWidth="3" />
                <path d="M8 34 L13 82 Q13 90 21 90 L39 90 Q47 90 47 82 L52 34" fill="none" stroke={GREY} strokeWidth="3" />
                <path d="M52 45 Q67 45 67 58 Q67 71 52 71" fill="none" stroke={GREY} strokeWidth="3" />
                <path d="M18 18 Q22 24 18 30" stroke="rgba(255,255,255,.30)" strokeWidth="2.5" fill="none" />
                <path d="M30 11 Q34 17 30 23" stroke="rgba(255,255,255,.22)" strokeWidth="2.5" fill="none" />
              </svg>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/* ---------- 10. 收尾 ---------- */
const ShotClose: React.FC<{N: number; T: number}> = ({N, T}) => {
  const p2 = N > T * 0.45;
  const local = p2 ? N - Math.round(T * 0.45) : N;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Kicker x={120} y={150} n={N}>1%</Kicker>
      {!p2 ? (
        <>
          <div style={{position: 'absolute', left: 120, top: 240, width: 900, height: 3, background: GREY_LINE}}>
            <div style={{position: 'absolute', left: 0, top: -5, height: 13, background: ORANGE, width: 9, boxShadow: `0 0 20px ${ORANGE}`, opacity: clamp01((N - 8) / 10)}} />
          </div>
          <Label x={120} y={300} n={N} delay={6} size={40} color={ORANGE}>这一小段</Label>
          <Label x={120} y={370} n={N} delay={14} size={40}>是种豆的人，全部的收入</Label>
        </>
      ) : (
        <>
          <Label x={120} y={220} n={local} size={62}>下次端起杯子</Label>
          <Label x={120} y={310} n={local} delay={8} size={62} color={PURPLE_LIGHT}>你会想起那 1%</Label>
          <div style={{position: 'absolute', left: 120, top: 440, width: 56, height: 56, background: ORANGE, opacity: clamp01((local - 16) / 12), boxShadow: `0 0 30px ${ORANGE}`}} />
        </>
      )}
    </div>
  );
};

/* ---------- 镜头表 ---------- */
const mk = (id: string, from: number, to: number, C: React.FC<{N: number; T: number}>): ShotDef => ({
  id, from, to,
  Comp: () => {
    const f = useCurrentFrame();
    const T = to - from + 1;
    return (
      <div style={{position: 'absolute', inset: 0, ...leave(f + 1, T, 9)}}>
        <C N={f + 1} T={T} />
      </div>
    );
  },
});

export const SHOTS_STORY: ShotDef[] = [
  mk('SC01', 1, 260, ShotThirty),
  mk('SC02', 261, 590, ShotGrid),
  mk('SC03', 591, 1014, ShotBill),
  mk('SC04', 1015, 1220, ShotSplit),
  mk('SC05', 1221, 1459, ShotChair),
  mk('SC06', 1460, 1592, ShotWorld),
  mk('SC07', 1593, 1847, ShotYunnan),
  mk('SC08', 1848, 2018, ShotSeven),
  mk('SC09', 2019, 2184, ShotGram),
  mk('SC10', 2185, 2359, ShotClose),
];
export const BG_STORY: BgSpec[] = [];
export const FOOTAGE_STORY: FootageSpec[] = [];
