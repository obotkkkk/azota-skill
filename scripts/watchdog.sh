#!/usr/bin/env bash
# watchdog.sh — giữ cho batch chạy đủ số lượt dù tiến trình bị chết.
#   TARGET=20 LOG=/tmp/e9_batch3.out EXAM_HASH=e9jcvh bash scripts/watchdog.sh
# Mỗi 60s: nếu không còn tiến trình azota_run và số lượt đã xong < TARGET -> chạy tiếp số còn lại.
set -u
HERE="$(cd "$(dirname "$0")/.." && pwd)"
TARGET=${TARGET:-20}
LOG=${LOG:-/tmp/e9_watch.log}
ARGS=${ARGS:---incognito --duration=115 --jitter=5 --min-score=9.5 --strict}
SLEEP=${SLEEP:-60}
DONE_MARK="$HERE/runs/WATCH_DONE"

echo "[watchdog] start target=$TARGET log=$LOG args=$ARGS" >> "$LOG"
while :; do
  sleep "$SLEEP"
  [ -f "$DONE_MARK" ] && { echo "[watchdog] thấy $DONE_MARK -> thoát" >> "$LOG"; exit 0; }
  done_n=$(grep -c 'KẾT QUẢ lượt' "$LOG" 2>/dev/null || echo 0)
  if pgrep -f 'node scripts/azota_run.mjs' >/dev/null; then
    echo "[watchdog] $(date -u +%H:%M:%S) runner đang chạy, đã xong $done_n" >> "$LOG"
    continue
  fi
  if [ "$done_n" -ge "$TARGET" ]; then
    echo "[watchdog] $(date -u +%H:%M:%S) đủ $done_n/$TARGET lượt -> dừng watchdog" >> "$LOG"
    touch "$DONE_MARK"; exit 0
  fi
  rest=$((TARGET - done_n))
  echo "[watchdog] $(date -u +%H:%M:%S) runner CHẾT, còn $rest lượt -> chạy tiếp" >> "$LOG"
  cd "$HERE" || exit 1
  AZOTA_DISPLAY=${AZOTA_DISPLAY:-:99} nohup node scripts/azota_run.mjs $ARGS --attempts="$rest" >> "$LOG" 2>&1 &
  sleep 5
done
