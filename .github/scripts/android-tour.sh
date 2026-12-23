#!/usr/bin/env bash
set -uo pipefail
NAME=$1; FONT=${2:-1.0}; SCALE=${3:-1}
mkdir -p out/shots
adb install -r apk/*.apk || exit 1
adb shell settings put system font_scale "$FONT"
adb shell settings put global hide_error_dialogs 1
if [ "$SCALE" != "1" ]; then
  SZ=$(adb shell wm size | tr -d '\r' | grep -o '[0-9]*x[0-9]*' | head -1)
  D=$(adb shell wm density | tr -d '\r' | grep -o '[0-9]*$' | head -1)
  adb shell wm size "$(awk -v w="${SZ%x*}" -v s="$SCALE" 'BEGIN{printf "%d",w*s}')x$(awk -v h="${SZ#*x}" -v s="$SCALE" 'BEGIN{printf "%d",h*s}')"
  adb shell wm density "$(awk -v d="$D" -v s="$SCALE" 'BEGIN{printf "%d",d*s}')"
fi
if [ "$SCALE" != "1" ]; then sleep 40; else sleep 15; fi
adb shell input keyevent KEYCODE_HOME
{ adb shell wm size; adb shell wm density; adb shell getprop ro.build.version.release; } > out/display.txt
adb shell screenrecord --time-limit 170 /sdcard/tour.mp4 &
sleep 2
adb shell monkey -p com.tworays.remit -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
for s in a b c d e; do adb exec-out screencap -p > "out/shots/00-intro-$s.png"; sleep 0.5; done
sleep 4
adb exec-out screencap -p > out/shots/00-welcome-timed.png
adb shell am force-stop com.tworays.remit
maestro test .maestro/tour.yaml; RC=$?
maestro hierarchy > out/home-hierarchy.json 2>&1 || true
adb shell pkill -2 screenrecord; sleep 3
adb pull /sdcard/tour.mp4 out/tour.mp4 || true
adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > out/log.txt || true
cp -R .maestro/out/shots/. out/shots/ 2>/dev/null; cp -R ~/.maestro/tests out/maestro-tests 2>/dev/null
exit $RC
