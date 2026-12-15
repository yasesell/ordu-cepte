-- Ordu'daki hastaneler (Ordu İl Sağlık Müdürlüğü listesi ve hastanelerin resmi sitelerinden, Aralık 2026).
-- Koordinatlar OpenStreetMap'ten; yeri kesin bulunamayanlarda boş (yol tarifi adresle açılır).
insert into public.listings (module_id, title, subtitle, category, address, phone, lat, lng, district, external_url, source)
select v.module_id, v.title, v.subtitle, v.category, v.address, v.phone, v.lat::double precision, v.lng::double precision, v.district, v.external_url, v.source from (values
  ('hastane', 'Ordu Şehir Hastanesi', 'Altınordu · Devlet hastanesi', 'Devlet', 'Akçatepe Mahallesi 1538. Sokak No:31B Altınordu/Ordu', '04522245252', 40.96858, 37.96854, 'Altınordu', 'https://ordusehir.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Ordu Devlet Hastanesi', 'Altınordu · Devlet hastanesi', 'Devlet', 'Şahincili Mahallesi Dr. Fahrettin Önsel Caddesi Altınordu/Ordu', '04522343232', 40.97094, 37.88779, 'Altınordu', 'https://ordudh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Ordu Ağız ve Diş Sağlığı Merkezi', 'Altınordu · Ağız ve diş sağlığı', 'Ağız ve diş', 'Bucak Mahallesi 357. Sokak No:11 (Eski KETEM Binası) Altınordu/Ordu', '04522253443', 40.97802, 37.88416, 'Altınordu', 'https://orduadsm.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Akkuş Devlet Hastanesi', 'Akkuş · Devlet hastanesi', 'Devlet', 'Çaldere Mahallesi Menteşe Sokak Akkuş/Ordu', '04526112031', null, null, 'Akkuş', 'https://akkusdh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Aybastı Devlet Hastanesi', 'Aybastı · Devlet hastanesi', 'Devlet', 'Sağlık Mahallesi Reşadiye Caddesi No:5 Aybastı/Ordu', '04527140181', null, null, 'Aybastı', 'https://aybastidh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Fatsa Devlet Hastanesi', 'Fatsa · Devlet hastanesi', 'Devlet', 'Evkaf Mahallesi Hastane Caddesi No:5 Fatsa/Ordu', '04524236500', 41.03652, 37.47933, 'Fatsa', 'https://fatsadh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Gölköy Devlet Hastanesi', 'Gölköy · Devlet hastanesi', 'Devlet', 'Kuşluvan Mahallesi Mustafa Kemal Paşa Caddesi No:225 Gölköy/Ordu', '04527412319', null, null, 'Gölköy', 'https://golkoydh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Gürgentepe Devlet Hastanesi', 'Gürgentepe · Devlet hastanesi', 'Devlet', 'Döşek Mahallesi Kırlı Sokak No:16 Gürgentepe/Ordu', '04528212777', 40.78732, 37.60273, 'Gürgentepe', 'https://gurgentepedh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Korgan Devlet Hastanesi', 'Korgan · Devlet hastanesi', 'Devlet', 'Tepe Mahallesi Sağlık Ocağı Sokak No:30 Korgan/Ordu', '04526713600', 40.83216, 37.34366, 'Korgan', 'https://korgandh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Kumru Devlet Hastanesi', 'Kumru · Devlet hastanesi', 'Devlet', 'Demircili Mahallesi A. Cemal Zorlu Caddesi Kumru/Ordu', '04526414600', 40.87276, 37.26892, 'Kumru', 'https://kumrudh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Mesudiye Devlet Hastanesi', 'Mesudiye · Devlet hastanesi', 'Devlet', 'Merkez Mahallesi Başöğretmen Caddesi No:29 Mesudiye/Ordu', '04527613213', null, null, 'Mesudiye', 'https://mesudiyeidh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Perşembe Devlet Hastanesi', 'Perşembe · Devlet hastanesi', 'Devlet', 'Kacalı Mahallesi Kültür Caddesi No:1 Perşembe/Ordu', '04522231433', null, null, 'Perşembe', 'https://persembeidh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Ulubey Devlet Hastanesi', 'Ulubey · Devlet hastanesi', 'Devlet', 'Çatallı Mahallesi 1 Nisan Caddesi No:127 Ulubey/Ordu', '04528614041', null, null, 'Ulubey', 'https://ulubeydh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Ünye Devlet Hastanesi', 'Ünye · Devlet hastanesi', 'Devlet', 'Yüceler Mahallesi Kayalar Sokak No:3 Ünye/Ordu', '04523233030', 41.1071, 37.35541, 'Ünye', 'https://unyedh.saglik.gov.tr/', 'Ordu İl Sağlık Müdürlüğü'),
  ('hastane', 'Özel Ordu Medical Park Hastanesi', 'Altınordu · Özel hastane', 'Özel', 'Akyazı Mahallesi Şehit Ali Gaffar Okkan Caddesi No:9 Altınordu/Ordu', '4444484', 40.97841, 37.90538, 'Altınordu', 'https://www.medicalpark.com.tr/hastanelerimiz/ordu-hastanesi', 'Hastanenin resmi sitesi'),
  ('hastane', 'Özel Ordu Umut Hastanesi', 'Altınordu · Özel hastane', 'Özel', 'Şahincili Mahallesi Zübeyde Hanım Caddesi No:218 Altınordu/Ordu', '04522349030', 40.97192, 37.89365, 'Altınordu', 'https://www.umuthastanesi.com.tr/', 'Hastanenin resmi sitesi'),
  ('hastane', 'Özel Ordu Sevgi Hastanesi', 'Altınordu · Özel hastane', 'Özel', 'Karşıyaka Mahallesi 906. Sokak No:5 Altınordu/Ordu', '04522330303', null, null, 'Altınordu', 'https://www.ordusevgi.com/', 'Hastanenin resmi sitesi'),
  ('hastane', 'Özel Ünye Çakırtepe Hastanesi', 'Ünye · Özel hastane', 'Özel', 'Atatürk Mahallesi Tepe Yolu Sokak No:43 Ünye/Ordu', '04523241324', 41.1398, 37.28201, 'Ünye', 'https://cakirtepehastanesi.com/', 'Hastanenin resmi sitesi'),
  ('hastane', 'Özel ZFK Bahçeşehir Hastanesi', 'Fatsa · Özel hastane', 'Özel', 'Ayazlı Mahallesi Kumru-Korgan Asfaltı Caddesi No:34 Fatsa/Ordu', '04524241424', null, null, 'Fatsa', 'https://zfkbahcesehir.com/', 'Hastanenin resmi sitesi')
) as v(module_id, title, subtitle, category, address, phone, lat, lng, district, external_url, source)
where not exists (select 1 from public.listings l where l.module_id = 'hastane' and l.title = v.title);
select count(*) as hastane_sayisi from public.listings where module_id = 'hastane';

-- OpenStreetMap'te eski adlarıyla kayıtlı iki bina (Aralık 2026 kontrolü):
--  "Özel Medi-Tech Hastanesi" (way/1459042524) = bugünkü Özel ZFK Bahçeşehir, Ayazlı Mah. Kumru-Korgan Asfaltı No:34
--  "Medical Park Ordu Hastanesi" (way/421946534, eski bina, 906. Sokak) = bugünkü Özel Ordu Sevgi Hastanesi
update public.listings set lat = 41.03298, lng = 37.48539 where module_id = 'hastane' and title = 'Özel ZFK Bahçeşehir Hastanesi' and lat is null;
update public.listings set lat = 40.97541, lng = 37.90615 where module_id = 'hastane' and title = 'Özel Ordu Sevgi Hastanesi' and lat is null;
