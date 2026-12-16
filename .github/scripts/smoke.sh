#!/usr/bin/env bash
# APK'yı emülatöre kurar, açar ve açılış kaydını (logcat) + ekran görüntüsünü dist/ altına yazar.
set -u
APK=$(ls dist/*.apk | head -1)
adb install -r "$APK" || { echo "KURULUM BAŞARISIZ" > dist/launch-result.txt; exit 0; }
adb shell pm grant com.orducepte.app android.permission.POST_NOTIFICATIONS || true
adb logcat -G 16M >/dev/null 2>&1 || true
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
  # ---- Donma testi: sekmeler, belirli ekranlar, arka plandan dönüş; JS kalp atışı izlenir ----
  step() { adb shell "log -p i -t OCTEST 'ADIM $1'" >/dev/null 2>&1; }
  link() { adb shell am start -W -a android.intent.action.VIEW -d "$1" com.orducepte.app >/dev/null 2>&1 || true; sleep 4; }
  adb shell input keyevent KEYCODE_BACK >/dev/null 2>&1; sleep 2
  for round in 1 2 3; do
    for t in "Hizmetler" "Profil" "Keşfet" "Ana sayfa"; do step "sekme $t ($round)"; tap_label "$t"; done
    for u in nobetci altin otobus namaz talep visit modul/eczane modul/haberler harita; do step "ekran $u ($round)"; link "orducepte:///$u"; adb shell input keyevent KEYCODE_BACK; sleep 2; done
    step "arka plan ($round)"; adb shell input keyevent KEYCODE_HOME; sleep 8
    step "geri dönüş ($round)"; adb shell monkey -p com.orducepte.app -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 6
    tap_label "Hizmetler"; tap_label "Ana sayfa"
  done
  step "son"; sleep 8; shot 8-donma-sonu
  # ---- Ekranı kapatıp açma testi: telefonda uygulama boş ekranda kalıyordu ----
  screen_cycle() {
    step "ekran kapat ($1)"; adb shell input keyevent KEYCODE_SLEEP; sleep 12
    step "ekran aç ($1)"; adb shell input keyevent KEYCODE_WAKEUP; sleep 1
    adb shell wm dismiss-keyguard >/dev/null 2>&1; sleep 6
    shot "9-ekran-$1"
    {
      echo "== $1"
      adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" | head -2
      adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
      adb pull /sdcard/ui.xml dist/ui-$1.xml >/dev/null 2>&1
      echo "metin içeren öğe: $(grep -o 'text="[^"]\+"' dist/ui-$1.xml 2>/dev/null | wc -l)"
    } >> dist/screen-cycle.txt
    # Dokununca düzeliyor mu?
    adb shell input swipe $((W/2)) $((H/2)) $((W/2)) $((H/2+40)) 200; sleep 3; shot "9-ekran-$1-dokununca"
  }
  tap_label "Ana sayfa"; sleep 3; screen_cycle anasayfa
  link "orducepte:///modul/haberler"; sleep 2; screen_cycle haberler
  adb shell input keyevent KEYCODE_BACK; sleep 2
  link "orducepte:///harita"; sleep 3; screen_cycle harita
  adb shell input keyevent KEYCODE_BACK; sleep 2
  adb logcat -d -v epoch > dist/freeze-log.txt
  python3 - <<'PY' > dist/freeze-report.txt
import re
lines = open('dist/freeze-log.txt', encoding='utf-8', errors='ignore').read().splitlines()
ev = []
for l in lines:
    m = re.match(r'\s*(\d+\.\d+)', l)
    if not m: continue
    t = float(m.group(1))
    if '[OC] hb' in l: ev.append((t, 'hb', ''))
    elif '[OC] route' in l: ev.append((t, 'route', l.split('[OC] route', 1)[1].strip()))
    elif '[OC] appstate' in l: ev.append((t, 'appstate', l.split('[OC] appstate', 1)[1].strip()))
    elif 'OCTEST' in l: ev.append((t, 'step', l.split('ADIM', 1)[-1].strip()))
    elif 'FATAL EXCEPTION' in l or ' ANR ' in l or 'Application Not Responding' in l: ev.append((t, 'hata', l.strip()[:200]))
    elif 'never received commit callback' in l: ev.append((t, 'blast', ''))
hbs = [e[0] for e in ev if e[1] == 'hb']
print('kalp atışı sayısı:', len(hbs))
print('çizim bekleme uyarısı (BLASTSyncEngine):', sum(1 for e in ev if e[1] == 'blast'))
gaps = [(a, b) for a, b in zip(hbs, hbs[1:]) if b - a > 9]
print('9 saniyeden uzun boşluk:', len(gaps))
for a, b in gaps:
    print(f'\n--- {b - a:.1f} sn donma ---')
    for t, k, v in ev:
        if a - 15 <= t <= b + 2 and k not in ('hb', 'blast'): print(f'{t - a:+6.1f}s {k}: {v}')
for t, k, v in ev:
    if k == 'hata': print('HATA', v)
if hbs and ev:
    last = max(t for t, k, v in ev)
    print('\nson kalp atışından sonra geçen:', round(last - hbs[-1], 1), 'sn')
PY
  cat dist/freeze-report.txt
  # Ekran görüntüleri sırasındaki kayıt (çökme olursa burada görünür)
  sleep 5
  adb logcat -d > dist/launch-after.txt
  if adb shell pidof com.orducepte.app >/dev/null 2>&1; then echo "SONDA_ACIK" >> dist/launch-result.txt; else echo "SONDA_KAPALI" >> dist/launch-result.txt; fi
  [ -f dist/gms-restarts.txt ] && cat dist/gms-restarts.txt >> dist/launch-result.txt
  grep -E "FATAL EXCEPTION|dying proc|Ads|ads|BannerAd|consent|UMP" dist/launch-after.txt | grep -i "orducepte\|Ads\|consent" | tail -60 > dist/launch-ads.txt || true
fi
