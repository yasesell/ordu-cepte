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
