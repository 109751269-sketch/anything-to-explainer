#!/usr/bin/env bash
# 单镜渲染（CVD 外包专用）：
#   bash scripts/render_one.sh <brief.json>
#
# brief.json 字段（全部必填，画幅帧数与 CVD 的 plan.json 对齐）：
#   {"shot_id":"s07","frames":104,"fps":30,"canvas":"1080x1920","out":"shots/s07.mp4"}
#
# 产出：
#   <out>               H.264 / yuv420p / 无音轨 / 无字幕
#   <out 去后缀>_key.png 中间帧，供人工核对
#   <out 去后缀>.json    渲染结果（实际 fps / 帧数 / 时长），交回 CVD 对账
set -euo pipefail

PY=$(command -v python3 || command -v python) || { echo "需要 python3"; exit 1; }
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

BRIEF=${1:?usage: render_one.sh <brief.json>}
[ -f "$BRIEF" ] || { echo "找不到 brief：$BRIEF"; exit 1; }

read_() { "$PY" -c "import json,sys;print(json.load(open(sys.argv[1],encoding='utf-8')).get(sys.argv[2], ''))" "$BRIEF" "$1"; }

SHOT_ID=$(read_ shot_id); SHOT_ID=${SHOT_ID:-s00}
FRAMES=$(read_ frames)
FPS=$(read_ fps);   FPS=${FPS:-30}
CANVAS=$(read_ canvas); CANVAS=${CANVAS:-1080x1920}
OUT=$(read_ out);   OUT=${OUT:-shots/${SHOT_ID}.mp4}

case "$CANVAS" in
  *x*) W=${CANVAS%x*}; H=${CANVAS#*x} ;;
  *) echo "canvas 要写成 1080x1920，收到：$CANVAS"; exit 1 ;;
esac
case "$FRAMES" in
  ''|*[!0-9]*) echo "frames 必须是正整数（来自 plan.json 的 target_frames），收到：$FRAMES"; exit 1 ;;
esac

mkdir -p "$(dirname "$OUT")"
OUT_ABS=$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")
KEY="${OUT_ABS%.*}_key.png"
META="${OUT_ABS%.*}.json"

PROPS=$("$PY" - "$FRAMES" "$FPS" "$W" "$H" <<'PY'
import json, sys
f, fps, w, h = (int(x) for x in sys.argv[1:5])
print(json.dumps({"frames": f, "fps": fps, "w": w, "h": h}, separators=(",", ":")))
PY
)

echo "▶ 单镜 $SHOT_ID  ${W}x${H}@${FPS}  ${FRAMES} 帧  →  $OUT_ABS"

# 只 bundle 一次：连续渲多个外挂镜头时设 SKIP_BUNDLE=1 复用 build_one
[ "${SKIP_BUNDLE:-0}" = 1 ] && [ -d build_one ] || {
  rm -rf build_one
  npx remotion bundle src/shot/index.tsx --out-dir build_one --log=error
}

npx remotion render build_one ShotOne "$OUT_ABS" \
  --props="$PROPS" --codec=h264 --crf=16 \
  --pixel-format=yuv420p --muted \
  --concurrency="${CONC:-4}" --timeout="${RTIMEOUT:-300000}" --log=error

[ -s "$OUT_ABS" ] || { echo "RENDER FAILED: $OUT_ABS 为空"; exit 1; }

# 兜底：Remotion 某些版本即使 --muted 也会带一条空音轨；外挂镜头必须无音轨，
# 否则合片时两条音轨会打架。这里用一次无损重封装去掉，不重编码。
if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$OUT_ABS" | grep -q .; then
  ffmpeg -v error -y -i "$OUT_ABS" -map 0:v:0 -c copy -an "${OUT_ABS%.mp4}.noaudio.mp4"
  mv "${OUT_ABS%.mp4}.noaudio.mp4" "$OUT_ABS"
fi

# 色彩范围归一：Remotion 在部分平台出 yuvj420p（full range / pc），
# 直接拼进别的片子会偏色（尤其和 tv range 的镜头硬切时）。统一压成 tv range 的 yuv420p。
CR=$(ffprobe -v error -select_streams v:0 -show_entries stream=color_range -of csv=p=0 "$OUT_ABS")
if [ "$CR" != "tv" ]; then
  if ffmpeg -hide_banner -encoders 2>/dev/null | grep -q " libx264 "; then
    ENCARGS=(-c:v libx264 -crf 16)
  else
    ENCARGS=(-c:v libopenh264 -b:v 12M)
  fi
  ffmpeg -v error -y -i "$OUT_ABS" -vf "scale=in_range=full:out_range=limited" \
    "${ENCARGS[@]}" -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an \
    "${OUT_ABS%.mp4}.norm.mp4"
  mv "${OUT_ABS%.mp4}.norm.mp4" "$OUT_ABS"
fi

# 关键帧取 70% 处：多数镜头的完整构图在这一刻才长齐，T/2 常常还在入场途中
MID=$(( FRAMES * 7 / 10 ))
ffmpeg -v error -y -i "$OUT_ABS" -vf "select=eq(n\,${MID})" -vframes 1 "$KEY"

# 自检 + 交回对账表
"$PY" - "$OUT_ABS" "$SHOT_ID" "$KEY" <<'PY'
import json, subprocess, sys
path, shot_id, key = sys.argv[1:4]
raw = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames",
                      "-show_entries", "stream=width,height,r_frame_rate,nb_read_frames,codec_name,pix_fmt",
                      "-of", "json", path], capture_output=True, text=True, check=True).stdout
st = json.loads(raw)["streams"][0]
num, den = st["r_frame_rate"].split("/")
fps = round(int(num) / int(den), 3)
probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type",
                        "-of", "csv=p=0", path], capture_output=True, text=True).stdout
has_audio = "audio" in probe
meta = {"shot_id": shot_id, "file": path, "key_frame": key,
        "width": st["width"], "height": st["height"], "fps": fps,
        "frames": int(st["nb_read_frames"]), "codec": st["codec_name"],
        "pix_fmt": st.get("pix_fmt"), "has_audio": has_audio}
print(json.dumps(meta, ensure_ascii=False, indent=1))
open(path.rsplit(".", 1)[0] + ".json", "w", encoding="utf-8").write(json.dumps(meta, ensure_ascii=False, indent=1))
if has_audio:
    print("⚠ 出现音轨：全片音频只能有一条，请去掉", file=sys.stderr)
    sys.exit(2)
PY

[ "${KEEP_BUNDLE:-0}" = 1 ] || rm -rf build_one
echo "✓ 单镜完成：$OUT_ABS"
