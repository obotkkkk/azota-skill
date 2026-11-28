#!/usr/bin/env bash
# vdisplay.sh — màn hình ảo (Xvfb) + x11vnc để vẫn "nhìn" được trình duyệt khi không có màn hình thật.
#   bash scripts/vdisplay.sh start   -> tạo :99 (mặc định 1400x1000x24) + x11vnc cổng 5900
#   bash scripts/vdisplay.sh stop    -> tắt cả hai
#   bash scripts/vdisplay.sh status
# Biến: VD_DISPLAY=:99  VD_SIZE=1400x1000x24  VD_VNC_PORT=5900  VD_VNC_PASS=
set -u
DISP=${VD_DISPLAY:-:99}
SIZE=${VD_SIZE:-1400x1000x24}
VNCP=${VD_VNC_PORT:-5900}
N=${DISP#:}

status() {
  printf 'Xvfb %s: ' "$DISP"; pgrep -f "Xvfb $DISP" >/dev/null && echo "đang chạy" || echo "tắt"
  printf 'x11vnc :%s: ' "$VNCP"; pgrep -f "x11vnc .*-rfbport $VNCP" >/dev/null && echo "đang chạy" || echo "tắt"
  [ -S "/tmp/.X11-unix/X$N" ] && echo "socket /tmp/.X11-unix/X$N có" || echo "socket /tmp/.X11-unix/X$N không có"
}

start() {
  if ! command -v Xvfb >/dev/null; then
    echo "Chưa có Xvfb — cài: sudo apt-get install -y xvfb"; exit 1
  fi
  if pgrep -f "Xvfb $DISP" >/dev/null; then echo "Xvfb $DISP đã chạy"; else
    nohup Xvfb "$DISP" -screen 0 "$SIZE" -ac +extension GLX +render -noreset > /tmp/xvfb$N.log 2>&1 &
    for i in $(seq 1 20); do sleep 0.3; [ -S "/tmp/.X11-unix/X$N" ] && break; done
    echo "Xvfb $DISP đã bật ($SIZE), log /tmp/xvfb$N.log"
  fi
  if command -v x11vnc >/dev/null; then
    if pgrep -f "x11vnc .*-rfbport $VNCP" >/dev/null; then echo "x11vnc :$VNCP đã chạy"; else
      local PW=""
      [ -n "${VD_VNC_PASS:-}" ] && PW="-passwd $VD_VNC_PASS"
      nohup x11vnc -display "$DISP" -rfbport "$VNCP" -forever -shared -noxdamage -nopw $PW > /tmp/x11vnc$N.log 2>&1 &
      sleep 1
      echo "x11vnc :$VNCP đã bật (xem bằng VNC tới localhost:$VNCP), log /tmp/x11vnc$N.log"
    fi
  else
    echo "(!) chưa có x11vnc — cài: sudo apt-get install -y x11vnc"
  fi
  status
}

stop() {
  pkill -f "x11vnc .*-rfbport $VNCP" 2>/dev/null && echo "đã tắt x11vnc :$VNCP"
  pkill -f "Xvfb $DISP" 2>/dev/null && echo "đã tắt Xvfb $DISP"
  status
}

case "${1:-start}" in
  start) start ;;
  stop) stop ;;
  status) status ;;
  *) echo "dùng: bash scripts/vdisplay.sh {start|stop|status}"; exit 1 ;;
esac
