-- =====================================================================
-- Ordu Cepte — örnek (uydurma) içeriği canlı veritabanından temizler.
-- Yalnızca seed.sql'deki kayıtlar silinir: yöneticinin ya da kullanıcıların sonradan girdiği kayıtlara dokunulmaz.
-- Sahiplenilmiş (owner_id dolu) örnek işletmeler silinmez, raporda listelenir.
-- =====================================================================
drop table if exists seed_listings;
create temp table seed_listings(module_id text, title text);
insert into seed_listings values
  ('eczane', 'Şifa Eczanesi'),
  ('eczane', 'Boztepe Eczanesi'),
  ('eczane', 'Karadeniz Eczanesi'),
  ('eczane', 'Deniz Eczanesi'),
  ('eczane', 'Merkez Eczanesi'),
  ('eczane', 'Hayat Eczanesi'),
  ('taksi', 'Cumhuriyet Meydanı Taksi'),
  ('taksi', 'Teleferik Taksi'),
  ('taksi', 'Otogar Taksi'),
  ('taksi', 'Hastane Taksi'),
  ('taksi', 'Sahil Taksi'),
  ('usta', 'Yılmaz Elektrik'),
  ('usta', 'Ordu Su Tesisat'),
  ('usta', 'Renk Boya Dekorasyon'),
  ('usta', 'Ahşap Atölyesi Kemal'),
  ('usta', 'Serin Klima'),
  ('usta', 'Hızlı Elektrik'),
  ('firmalar', 'Fındık Kahvecisi'),
  ('firmalar', 'Boztepe Seyir Restoran'),
  ('firmalar', 'Ezgi Güzellik'),
  ('firmalar', 'Karadeniz Market'),
  ('firmalar', 'Ordu Kuru Temizleme'),
  ('firmalar', 'Liman Balık Evi'),
  ('firmalar', 'Kitap & Kahve'),
  ('haberler', 'Ordu sahil yolunda yeni bisiklet yolu açıldı'),
  ('haberler', 'Orduspor sahasında 2-0 kazandı'),
  ('haberler', 'Fındık fiyatlarında yeni sezon beklentisi'),
  ('haberler', 'Paşaoğlu Konağı''nda yeni sergi'),
  ('haberler', 'Teleferik hafta sonu gece seferleri başlıyor'),
  ('kampanya', 'Kahvaltıda 2. kişi %50'),
  ('kampanya', 'Kış lastiğinde 4 al 3 öde'),
  ('kampanya', 'Manikür + pedikür 600 ₺'),
  ('kampanya', 'Sofra''da ilk siparişe 100 ₺ indirim'),
  ('etkinlik', 'Karadeniz Akşamı Konseri'),
  ('etkinlik', 'Kuvayi Milliye — Tiyatro'),
  ('etkinlik', 'Kış Fındık Festivali'),
  ('etkinlik', 'Ordu Yarı Maratonu'),
  ('is', 'Barista'),
  ('is', 'Muhasebe Elemanı'),
  ('is', 'Garson (hafta sonu)'),
  ('is', 'Yazılım Stajyeri'),
  ('is', 'Kurye'),
  ('pazar', 'iPhone 14 128 GB'),
  ('pazar', 'Bebek arabası (travel)'),
  ('pazar', 'Çekyat + 2 berjer'),
  ('pazar', 'Kayak takımı 170 cm'),
  ('pazar', 'Kışlık mont (L)'),
  ('pazar', 'PlayStation 5'),
  ('topluluk', 'Ordu Bisiklet Grubu'),
  ('topluluk', 'Boztepe Yürüyüşçüleri'),
  ('topluluk', 'Ordu Kitap Kulübü'),
  ('topluluk', 'Patili Dostlar Gönüllüleri'),
  ('kayip', 'Kahverengi cüzdan kayıp'),
  ('kayip', 'Anahtar bulundu'),
  ('kayip', 'Tekir kedi kayboldu'),
  ('trafik', 'Atatürk Blv. yol çalışması'),
  ('trafik', 'Sahil yolunda yoğunluk'),
  ('trafik', 'Maddi hasarlı kaza'),
  ('kan', '0 Rh- kan aranıyor'),
  ('kan', 'A Rh+ trombosit'),
  ('kan', 'B Rh+ tam kan'),
  ('gezi', 'Boztepe'),
  ('gezi', 'Taşbaşı Kültür Merkezi'),
  ('gezi', 'Paşaoğlu Konağı'),
  ('gezi', 'Yason Burnu'),
  ('gezi', 'Çambaşı Yaylası'),
  ('hastane', 'Ordu Eğitim ve Araştırma Hastanesi'),
  ('hastane', 'Ordu Devlet Hastanesi'),
  ('hastane', 'Ağız ve Diş Sağlığı Merkezi'),
  ('acil', 'Acil Çağrı'),
  ('acil', 'Belediye Çağrı Merkezi'),
  ('acil', 'Elektrik Arıza'),
  ('acil', 'Doğalgaz Acil'),
  ('acil', 'Su Arıza'),
  ('acil', 'Zehir Danışma'),
  ('duyuru', 'Kar yağışı tedbirleri'),
  ('duyuru', 'Pazar yeri taşınıyor'),
  ('kesinti', 'Elektrik kesintisi'),
  ('kesinti', 'Su kesintisi'),
  ('vefat', 'Ahmet Kara'),
  ('otopark', 'Meydan Katlı Otopark'),
  ('otopark', 'Sahil Açık Otopark'),
  ('otopark', 'Teleferik Otoparkı'),
  ('emlak', '3+1 Deniz manzaralı daire'),
  ('emlak', '2+1 Eşyalı kiralık'),
  ('emlak', 'Bahçeli müstakil ev'),
  ('vasita', '2019 Fiat Egea 1.3 Multijet'),
  ('vasita', '2021 Honda PCX 125'),
  ('veteriner', 'Pati Veteriner Kliniği'),
  ('veteriner', '3 aylık yavru köpek sahiplendiriliyor'),
  ('otel', 'Sahil Butik Otel'),
  ('otel', 'Boztepe Pansiyon'),
  ('sinema', 'Karadeniz''in Sesi'),
  ('sinema', 'Kayıp Fener');

with del as (
  delete from public.listings l using seed_listings s
   where l.module_id = s.module_id and l.title = s.title and l.owner_id is null and l.source is null
  returning l.id
), dord as (
  delete from public.orders where shop_id in (select id from public.shops where id in ('pide-1', 'balik-1', 'burger-1', 'tatli-1', 'cicek-1', 'cicek-2') and owner_id is null) returning 1
), dshop as (
  delete from public.shops where id in ('pide-1', 'balik-1', 'burger-1', 'tatli-1', 'cicek-1', 'cicek-2') and owner_id is null returning 1
)
select 'silinen ilan' as ne, (select count(*) from del)::text as adet
union all select 'silinen sipariş (örnek işletmelerde)', (select count(*) from dord)::text
union all select 'silinen işletme (menüleriyle)', (select count(*) from dshop)::text
union all select 'kalan ilan (yönetici/kullanıcı/otomatik)', (select count(*) from public.listings l where not exists (select 1 from seed_listings s where s.module_id = l.module_id and s.title = l.title))::text;

drop table if exists seed_listings;
