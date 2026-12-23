#!/usr/bin/env bash
set -uo pipefail
NAME=$1; PATTERN=$2; APP=$3; BID=com.tworays.remit
mkdir -p out/shots
UDID=$(xcrun simctl list devices available -j | python3 -c '
import json,re,sys
pat=re.compile(sys.argv[1]); best=None
for rt,ds in sorted(json.load(sys.stdin)["devices"].items()):
    if "iOS" not in rt: continue
    for d in ds:
        if pat.search(d["name"]): best=d
print(best["udid"] if best else "")' "$PATTERN")
if [ -z "$UDID" ]; then echo "no simulator for $PATTERN"; xcrun simctl list devices available; exit 1; fi
xcrun simctl list devices | grep "$UDID" > out/device.txt
xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b >/dev/null 2>&1
sleep 20
xcrun simctl install "$UDID" "$APP" || exit 1
xcrun simctl io "$UDID" recordVideo --codec h264 out/tour.mov & REC=$!
sleep 2
shot(){ xcrun simctl io "$UDID" screenshot "out/shots/$1.png" >/dev/null 2>&1; }
xcrun simctl launch --console "$UDID" $BID > out/console.txt 2>&1 &
sleep 0.6; shot 00-intro-a; sleep 0.6; shot 00-intro-b; sleep 0.6; shot 00-intro-c; sleep 0.8; shot 00-intro-d; sleep 0.8; shot 00-intro-e
sleep 4; shot 00-welcome-timed
xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep -i tworays > out/alive.txt
cp ~/Library/Logs/DiagnosticReports/*2Rays* out/ 2>/dev/null
ls -la ~/Library/Logs/DiagnosticReports > out/reports.txt 2>&1
xcrun simctl spawn "$UDID" log show --last 3m --style compact --predicate 'process == "2Rays" OR eventMessage CONTAINS "2Rays"' 2>&1 | tail -n 300 > out/oslog.txt
xcrun simctl terminate "$UDID" $BID
maestro --device "$UDID" test .maestro/tour.yaml; RC=$?
maestro --device "$UDID" hierarchy > out/home-hierarchy.json 2>&1 || true
kill -INT $REC; wait $REC 2>/dev/null
cp -R .maestro/out/shots/. out/shots/ 2>/dev/null; cp -R ~/.maestro/tests out/maestro-tests 2>/dev/null
exit $RC
