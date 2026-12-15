-- Konumu OpenStreetMap'te olmayan hastaneler için Google yer kimliği (place ID).
-- Google'ın kurallarına göre yalnızca bu kimlik süresiz saklanabilir; konum/adres gibi Google verisi kaydedilmez.
-- Uygulama "Yol tarifi"nde Google Haritalar'ı bu kimlikle açar.
alter table public.listings add column if not exists gmaps_place_id text;
update public.listings l set gmaps_place_id = v.pid
  from (values
    ('Akkuş Devlet Hastanesi', 'ChIJAwvuEdo4fUARAmpge6yWNXc'),
    ('Aybastı Devlet Hastanesi', 'ChIJN8dAr_PYfEARL9XJPLS8DOU'),
    ('Gölköy Devlet Hastanesi', 'ChIJP6mn8WrGfEARwu34loXFP6k'),
    ('Mesudiye Devlet Hastanesi', 'ChIJf6k2d0y8fEARTilOLA4zQiQ'),
    ('Perşembe Devlet Hastanesi', 'ChIJ9awk-dznYkARcCpYjDAOfTU'),
    ('Ulubey Devlet Hastanesi', 'ChIJ_a-zbQApY0AR-y3qoosa_eM'),
    ('Özel Ordu Sevgi Hastanesi', 'ChIJvzVzIcchY0ARYcl4pjh3Hmw'),
    ('Özel ZFK Bahçeşehir Hastanesi', 'ChIJoU6jvM3FYkAROWQ5haIps9I')
  ) as v(title, pid)
 where l.module_id = 'hastane' and l.title = v.title;
select title, gmaps_place_id from public.listings where gmaps_place_id is not null order by title;

-- Tüm hastaneler Google konumuna geçsin (kullanıcı isteği, 15 Aralık 2026): kalan 11 hastanenin yer kimlikleri.
-- OpenStreetMap konumları, Google konumu gelene kadar yerinde kalır; refresh-places ilk çalışmada üzerine yazar.
update public.listings l set gmaps_place_id = v.pid
  from (values
    ('Ordu Şehir Hastanesi', 'ChIJKUZRcAAZY0ARslJ6Q_tAVeA'),
    ('Ordu Devlet Hastanesi', 'ChIJpy2v0rEhY0ARvCRbr06Lzj0'),
    ('Ordu Ağız ve Diş Sağlığı Merkezi', 'ChIJMQFTqbQhY0AREmyktLBz3R4'),
    ('Fatsa Devlet Hastanesi', 'ChIJg8sYmzXEYkARmz_FN-D-Ic8'),
    ('Gürgentepe Devlet Hastanesi', 'ChIJ-Um3WNDUfEARzn6DUOh0TyM'),
    ('Korgan Devlet Hastanesi', 'ChIJeR7Vo8YtfUARmdPdpOVZwpo'),
    ('Kumru Devlet Hastanesi', 'ChIJOTuFWIMzfUAR_ZHCIa_Lp1Q'),
    ('Ünye Devlet Hastanesi', 'ChIJNehMnCG5YkARapNPcqndmXM'),
    ('Özel Ordu Medical Park Hastanesi', 'ChIJcet5CsYhY0ARoXGwzUb5GJI'),
    ('Özel Ordu Umut Hastanesi', 'ChIJLeg8dbohY0ARZrNqW-9BbxA'),
    ('Özel Ünye Çakırtepe Hastanesi', 'ChIJwzC7upu7YkARgmA0etUKciY')
  ) as v(title, pid)
 where l.module_id = 'hastane' and l.title = v.title;
select count(*) filter (where gmaps_place_id is not null) as kimlikli, count(*) as toplam from public.listings where module_id = 'hastane';
