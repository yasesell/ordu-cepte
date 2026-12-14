#!/usr/bin/env bash
# APK'yı emülatöre kurar, açar ve açılış kaydını (logcat) + ekran görüntüsünü dist/ altına yazar.
set -u
APK=$(ls dist/*.apk | head -1)
adb install -r "$APK" || { echo "KURULUM BAŞARISIZ" > dist/launch-result.txt; exit 0; }
adb shell pm grant com.orducepte.app android.permission.POST_NOTIFICATIONS || true
adb logcat -c
adb shell monkey -p com.orducepte.app -c android.intent.category.LAUNCHER 1
sleep 40
adb logcat -d > dist/launch-log.txt
adb exec-out screencap -p > dist/launch-screen.png || true
grep -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS|ReactNative|Hermes|libc  |DEBUG   :|com.orducepte" dist/launch-log.txt > dist/launch-crash.txt || true
# Emülatördeki eski Google Play hizmetleri ilk reklam isteğinde modül kurarken kendini yeniden başlatabilir;
# Android bu sırada ona bağlı uygulamayı da kapatır. Bu bizim çökmemiz değil: bir kez yeniden açıp tekrar bakarız.
relaunch_if_gms() {
  if ! adb shell pidof com.orducepte.app >/dev/null 2>&1 && adb logcat -d | grep -q "orducepte.*dying proc com.google.android.gms"; then
    echo "GMS_YENIDEN_BASLADI" >> dist/gms-restarts.txt
    sleep 20
    adb shell monkey -p com.orducepte.app -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
    sleep 25
  fi
}
relaunch_if_gms
adb logcat -d > dist/launch-log.txt
if adb shell pidof com.orducepte.app >/dev/null 2>&1 && ! grep -q "FATAL EXCEPTION" dist/launch-log.txt; then
  echo "ACILDI" > dist/launch-result.txt
else
  echo "COKTU" > dist/launch-result.txt
fi
cat dist/launch-result.txt
tail -80 dist/launch-crash.txt

# ---- Tasarım kontrolü için ekran görüntüleri ----
if grep -q ACILDI dist/launch-result.txt; then
  read W H < <(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1 | tr 'x' ' ')
  shot() { adb exec-out screencap -p > "dist/shot-$1.png" || true; }
  swipe_up() { adb shell input swipe $((W/2)) $((H*3/4)) $((W/2)) $((H/4)) 400; sleep 2; }
  tap_label() {
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    adb pull /sdcard/ui.xml dist/ui.xml >/dev/null 2>&1
    python3 - "$1" <<'PY' > dist/tap.txt
import re, sys
xml = open('dist/ui.xml', encoding='utf-8').read()
for m in re.finditer(r'<node [^>]*>', xml):
    n = m.group(0)
    if f'content-desc="{sys.argv[1]}"' in n or f'text="{sys.argv[1]}"' in n:
        b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
        if b:
            x1, y1, x2, y2 = map(int, b.groups()); print((x1 + x2) // 2, (y1 + y2) // 2); break
PY
    if [ -s dist/tap.txt ]; then adb shell input tap $(cat dist/tap.txt); sleep 3; fi
  }
  # Reklam SDK'sının ve izin akışının başlaması için biraz bekle
  sleep 15; relaunch_if_gms; shot 1-home
  swipe_up; shot 2-home-scroll
  swipe_up; sleep 8; relaunch_if_gms; shot 3-home-end
  tap_label "Hizmetler"; shot 4-services
  tap_label "Profil"; shot 5-profile
  tap_label "Ana sayfa"; sleep 1
  tap_label "Keşfet"; shot 6-explore
  rm -f dist/ui.xml dist/tap.txt
  # Google girişinden dönüş bağlantısını taklit et: uygulama bekleme ekranında takılı kalmamalı
  adb shell am start -W -a android.intent.action.VIEW -d "'orducepte://giris-callback#access_token=test&refresh_token=test'" com.orducepte.app >/dev/null 2>&1 || true
  sleep 6; shot 7-google-donus
  # Ekran görüntüleri sırasındaki kayıt (çökme olursa burada görünür)
  sleep 5
  adb logcat -d > dist/launch-after.txt
  if adb shell pidof com.orducepte.app >/dev/null 2>&1; then echo "SONDA_ACIK" >> dist/launch-result.txt; else echo "SONDA_KAPALI" >> dist/launch-result.txt; fi
  [ -f dist/gms-restarts.txt ] && cat dist/gms-restarts.txt >> dist/launch-result.txt
  grep -E "FATAL EXCEPTION|dying proc|Ads|ads|BannerAd|consent|UMP" dist/launch-after.txt | grep -i "orducepte\|Ads\|consent" | tail -60 > dist/launch-ads.txt || true
fi
