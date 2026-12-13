# Ordu Cepte

Ordu için şehir uygulaması — tek kod tabanı, **Android + iOS**. Expo SDK 58, Expo Router, TypeScript.

## Telefonda hemen dene (5 dk)

1. Bilgisayara [Node.js 22+](https://nodejs.org) kur.
2. Bu klasörde:
   ```bash
   npm install
   npx expo start
   ```
3. Telefona **Expo Go** uygulamasını indir (App Store / Play Store), terminaldeki QR kodu okut.

## Neler var

| Bölüm | Ne yapıyor |
|---|---|
| Ana sayfa | Hava durumu (Open-Meteo, canlı), Şehre sor, 15 kategori + Tümü (+16), şehir haritası, öneriler |
| Yan menü | Hesap değiştir, siparişlerim, kayıtlarım, destek, koyu tema, ayarlar, çıkış |
| Alt menü | Ana Sayfa · Keşfet · Tümü · Kaydır · Profil |
| Liste modülleri | Eczane, taksi, usta, firmalar, haberler, kampanya, etkinlik, iş, pazar, topluluk, kayıp/buluntu, trafik, kan çağrısı, gezi, hastane, acil, duyuru, kesinti, vefat, otopark, emlak, vasıta, veteriner, konaklama, sinema — arama, filtre, detay, ara, yol tarifi, paylaş, favori |
| Sipariş | Sofra (yemek) ve Çiçek: işletme → menü → sepet → indirim kodu (ILKSOFRA) → sipariş → siparişlerim |
| İlan ver | Pazar, iş, etkinlik, kayıp, trafik, kan, emlak, vasıta — kayıtlarım ekranlarında listelenir |
| Özel ekranlar | Otobüs (canlı sıradaki kalkış), namaz vakitleri (Aladhan, Diyanet yöntemi), Şehre sor asistanı, harita, arama, bildirimler, mesajlar |

Çevrimdışı modda tema, favoriler, ilanlar ve siparişler cihazda saklanır; canlı modda Supabase'de (aşağıya bak).

## Klasör yapısı

```
src/app/          ekranlar (her dosya bir sayfa)
src/components/   ortak bileşenler (menü, harita, kartlar)
src/data/         ÖRNEK veriler + modül tanımları
src/lib/          tema, durum yönetimi (store), Supabase istemcisi ve veri katmanı (api)
supabase/         veritabanı şeması (schema.sql) ve örnek veriler (seed.sql)
```

Yeni kategori eklemek için `src/data/modules.ts` içine bir satır, `src/data/items.ts` içine verisini eklemek yeter.

## Mağazaya çıkış

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform all
```

Gerekenler: Apple Developer hesabı (yıllık 99 $), Google Play Console (tek sefer 25 $).
Android harita anahtarı `app.json` içinde; paket adı (com.orducepte.app) ve imza SHA-1'i ile kısıtlı olduğu için başka uygulamalarda çalışmaz. Play Store'a çıkarken Play Console'daki uygulama imzası SHA-1'ini Google Cloud'da bu anahtara ekle.
Test APK'sı için: `npx eas-cli@latest build -p android --profile preview`.

## Gerçek veritabanı ve üyelik (Supabase)

Uygulama iki modda çalışır:
- **Çevrimdışı mod** (anahtar yoksa): örnek verilerle, her şey telefonda saklanır.
- **Canlı mod** (`.env` doluysa): üyelik, ilanlar, siparişler, favoriler ve mesajlar Supabase'de.

### Kurulum durumu

Supabase projesi **kuruldu**: `ordu-cepte` (Frankfurt, ücretsiz plan) — https://qmvcpwjjvdkmkndyyitt.supabase.co
- Şema, güvenlik kuralları ve örnek veriler yüklendi (94 kayıt, 6 işletme, 23 menü ürünü).
- `.env` dosyası bu projeye bağlı olarak hazır; `npx expo start` ile uygulama doğrudan canlı veritabanını kullanır.

**Senin yapman gereken tek adım — giriş kodu e-postası:**
Supabase panelinde **Authentication → Emails** bölümünde hem **Confirm signup** hem **Magic Link** şablonunun gövdesine kodu ekle (yeni üyelere ilki, eski üyelere ikincisi gider):
```html
<h2>Ordu Cepte giriş kodun</h2>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
```

> Supabase'in yerleşik e-posta servisi saatte yalnızca birkaç e-posta gönderir; denemek için yeterli.
> Yayına çıkmadan önce **Authentication → SMTP Settings** bölümüne kendi e-posta servisini (Resend, Brevo vb.) bağla.

Sıfırdan başka bir projeye kurmak istersen: SQL Editor'de sırayla `supabase/schema.sql`, `supabase/seed.sql` ve `supabase/admin.sql` çalıştır ve `.env.example` dosyasını `.env` olarak doldur.

### Neler canlı

| Özellik | Nasıl çalışır |
|---|---|
| Üyelik | E-postaya gelen 6 haneli kodla giriş, şifre yok. İlk girişte ad sorulur. |
| İlanlar | Pazar, iş, etkinlik, kayıp, trafik, kan, emlak, vasıta. Herkes görür, yalnızca sahibi siler. |
| Favoriler | Hesaba bağlı, tüm cihazlarda aynı. |
| Sipariş | Fiyatı **sunucu** hesaplar (`place_order` fonksiyonu), indirim kodu sunucuda doğrulanır. |
| İşletme paneli | `pending_shop_owners` tablosuna işletme id'si ve sahibin e-postasını ekle; o e-postayla ilk girişte işletme otomatik bağlanır (zaten üyeyse `shops.owner_id` alanına kullanıcı id'sini yaz). O kişi yan menüde "İşletme paneli"ni görür, siparişleri canlı alır, durumunu günceller; müşteri durumu anında görür. |
| Mesajlar | İlan detayındaki "Mesaj" ile satıcıyla gerçek zamanlı sohbet. |
| Hesap silme | Ayarlar → Hesabımı sil (App Store ve Google Play bunu zorunlu tutar). |

Güvenlik: tüm tablolarda Row Level Security açık. Kullanıcı başkasının ilanını silemez, başkasının siparişini göremez, eczane gibi resmi bölümlere kayıt ekleyemez, fiyatları değiştiremez. Uygulamaya yalnızca herkese açık (publishable/anon) anahtar konur; `service_role` anahtarını asla uygulamaya koyma.

### Veri yönetimi

Eczane, firma, haber, kampanya gibi kayıtları Supabase panelindeki **Table Editor → listings** tablosundan eklersin (`owner_id` boş bırakılır). `module_id` değerleri `src/data/modules.ts` içindeki id'lerdir (eczane, firmalar, haberler...). Nöbetçi eczaneler her gün değiştiği için ileride Ordu Eczacı Odası verisinden otomatik çekmek iyi olur.

### Mağaza derlemesinde anahtarlar

`.env` yalnızca bilgisayarında çalışır. EAS derlemeleri için anahtarları bir kez EAS'a ekle:
```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value https://qmvcpwjjvdkmkndyyitt.supabase.co --environment production --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value sb_publishable_LAod-36H7v0dP6JX2f8wkw_7aa10wMh --environment production --visibility plaintext
```

## Yönetim paneli

Yönetici hesabıyla giriş yapınca yan menüde ve profilde **Yönetim paneli** görünür:
- **Özet:** üye sayısı, bugünkü siparişler, kayıt sayıları
- **Bildirim gönder:** herkesin zil ekranına anında düşer (tür, mesaj, dokununca açılacak bölüm)
- **Şehir kayıtları:** eczane, haber, kampanya, duyuru, kesinti vb. ekle / düzenle / sil (koordinat girersen haritada görünür)
- **İlan denetimi:** kullanıcı ilanlarını görüntüle ve kaldır
- **İşletmeler ve menüler:** işletme ekle, aç/kapat, menü ürünleri, sahibini e-postayla ata

Yeni yönetici eklemek için Supabase SQL Editor'de:
```sql
-- üyeyse hemen, değilse ilk girişinde yönetici olur
insert into public.pending_admins (email) values ('kisi@mail.com') on conflict do nothing;
update public.profiles p set is_admin = true from auth.users u where u.id = p.id and lower(u.email) = 'kisi@mail.com';
```

Yetkiyi uygulama değil veritabanı denetler: yönetici olmayan biri bu işlemleri API üzerinden de yapamaz, kendini yönetici yapamaz.

## Sonraki adımlar

- Anlık bildirimler (expo-notifications + Supabase): kan çağrısı, sipariş durumu, yeni mesaj
- İlanlara fotoğraf (Supabase Storage)
- Şehre sor'u gerçek yapay zekâya bağlama (Supabase Edge Function üzerinden; anahtar uygulamaya konmaz)
- Online ödeme: iyzico / PayTR
- İlan şikâyet etme ve yönetici onayı

## Abonelikler (Google Play)

| Ürün kimliği | Ne sağlar | Fiyat (Play Console'da ayarlanır) |
|---|---|---|
| `reklamsiz_yillik` | Reklamsız kullanım (Google Play hesabına bağlı) | 200 TL / yıl |
| `kurumsal_yillik` | Kurumsal hesap + reklamsız (Ordu Cepte hesabına bağlı, sunucuda doğrulanır) | 500 TL / yıl |

- Veritabanı: `supabase/billing.sql` (hesap türü yalnızca `set_account_type()` ile değişir).
- Doğrulama: `supabase/functions/verify-purchase`. `FCM_SERVICE_ACCOUNT` sırrındaki hizmet hesabı Play Console > Kullanıcılar ve izinler'e
  "Finansal verileri görüntüleme" ve "Siparişleri ve abonelikleri yönetme" izinleriyle eklenmeli.
- Satın almalar yalnızca Google Play'den (en az kapalı test kanalından) yüklenen uygulamada çalışır.
