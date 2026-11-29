import React from 'react';
import {Composition, registerRoot, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fonts} from '../common';
import {ONE} from './one';

/**
 * 单镜入口：只渲一个镜头，给 CVD 外包用。
 *
 *   npx remotion render src/shot/index.tsx ShotOne shots/s07.mp4 \
 *     --props='{"frames":104,"fps":30,"w":1080,"h":1920}' --codec=h264
 *
 * 画幅、帧率、帧数全部由 props 决定（calculateMetadata 在渲染前改写 composition），
 * 组件里不许写死这三样，否则接不上 CVD 的 timeline。
 */

export type ShotProps = {frames: number; fps: number; w: number; h: number};

const Shot: React.FC<ShotProps> = ({frames}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const T = durationInFrames || frames;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#000'}}>
      <Fonts />
      <ONE N={f + 1} T={T} />
    </div>
  );
};

const Root: React.FC = () => (
  <Composition
    id="ShotOne"
    component={Shot}
    durationInFrames={120}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{frames: 120, fps: 30, w: 1080, h: 1920}}
    calculateMetadata={({props}) => ({
      durationInFrames: Math.max(1, Math.round(props.frames)),
      fps: props.fps,
      width: props.w,
      height: props.h,
    })}
  />
);

registerRoot(Root);
