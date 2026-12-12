#!/usr/bin/env bash
# APK'yı emülatöre kurar, açar ve açılış kaydını (logcat) + ekran görüntüsünü dist/ altına yazar.
set -u
APK=$(ls dist/*.apk | head -1)
adb install -r "$APK" || { echo "KURULUM BAŞARISIZ" > dist/launch-result.txt; exit 0; }
adb logcat -c
adb shell monkey -p com.orducepte.app -c android.intent.category.LAUNCHER 1
sleep 40
adb logcat -d > dist/launch-log.txt
adb exec-out screencap -p > dist/launch-screen.png || true
grep -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS|ReactNative|Hermes|libc  |DEBUG   :|com.orducepte" dist/launch-log.txt > dist/launch-crash.txt || true
if adb shell pidof com.orducepte.app >/dev/null 2>&1 && ! grep -q "FATAL EXCEPTION" dist/launch-log.txt; then
  echo "ACILDI" > dist/launch-result.txt
else
  echo "COKTU" > dist/launch-result.txt
fi
cat dist/launch-result.txt
tail -80 dist/launch-crash.txt
