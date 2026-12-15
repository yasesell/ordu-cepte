/**
 * ÖRNEK VERİLER — gerçek backend bağlanınca bu dosya API çağrılarıyla değişecek.
 * Telefon numaraları ve işletmeler temsilidir.
 */

export type Item = {
  id: string;
  moduleId: string;
  title: string;
  subtitle?: string;
  body?: string;
  category?: string;
  phone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  price?: string;
  date?: string;
  badge?: string;
  badgeColor?: string;
  meta?: { label: string; value: string }[];
  mine?: boolean;
  ownerId?: string;
  /** Kapak görseli (https) */
  image?: string;
  /** Tüm fotoğraflar (en fazla 5) */
  images?: string[];
  /** Haber gibi dışarıdan gelen kayıtlarda kaynağın adresi ve adı */
  externalUrl?: string;
  source?: string;
  /** Google Haritalar yer kimliği: yol tarifinde tam yeri açmak için */
  placeId?: string;
  /** Konumun kaynağı: 'osm' (OpenStreetMap), 'google' (Places API, 30 günlük), 'elle' */
  coordsSource?: string;
  /** Kesinti ve etkinliklerde başlangıç-bitiş (ms) */
  startsAt?: number;
  endsAt?: number;
  /** Kesintilerde ilçe ve mahalleler */
  district?: string;
  neighborhoods?: string[];
  /** Kurumsal üyenin kaydı: rozetli ve listenin üstünde */
  featured?: boolean;
  /** Kullanıcı puanlarının ortalaması ve sayısı */
  rating?: number;
  ratingCount?: number;
  createdAt?: number;
};

export const ORDU_CENTER = { latitude: 40.9839, longitude: 37.8764 };

const near = (dLat: number, dLng: number) => ({
  lat: +(ORDU_CENTER.latitude + dLat).toFixed(5),
  lng: +(ORDU_CENTER.longitude + dLng).toFixed(5),
});

let seq = 0;
const mk = (moduleId: string, list: Omit<Item, 'id' | 'moduleId'>[]): Item[] =>
  list.map((x) => ({ id: `${moduleId}-${++seq}`, moduleId, ...x }));

export const ITEMS: Item[] = [
  ...mk('eczane', [
    { title: 'Şifa Eczanesi', subtitle: 'Nöbetçi · 24 saat', category: 'Nöbetçi', badge: 'Nöbetçi', badgeColor: '#E5484D', phone: '04522000001', address: 'Şarkiye Mah. Kazım Karabekir Cd. No:12, Altınordu', ...near(0.001, 0.002) },
    { title: 'Boztepe Eczanesi', subtitle: 'Açık · 22:00\'ye kadar', category: 'Açık', badge: 'Açık', badgeColor: '#1E8E5E', phone: '04522000002', address: 'Akyazı Mah. Atatürk Blv. No:88, Altınordu', ...near(-0.004, 0.006) },
    { title: 'Karadeniz Eczanesi', subtitle: 'Nöbetçi · 24 saat', category: 'Nöbetçi', badge: 'Nöbetçi', badgeColor: '#E5484D', phone: '04522000003', address: 'Düz Mah. Sırrıpaşa Cd. No:5, Altınordu', ...near(0.003, -0.004) },
    { title: 'Deniz Eczanesi', subtitle: 'Açık · 21:00\'e kadar', category: 'Açık', badge: 'Açık', badgeColor: '#1E8E5E', phone: '04522000004', address: 'Yeni Mah. Fatih Cd. No:21, Altınordu', ...near(-0.007, -0.009) },
    { title: 'Merkez Eczanesi', subtitle: 'Açık · 20:00\'ye kadar', category: 'Açık', badge: 'Açık', badgeColor: '#1E8E5E', phone: '04522000005', address: 'Selimiye Mah. Belediye Cd. No:3, Altınordu', ...near(0.002, 0.008) },
    { title: 'Hayat Eczanesi', subtitle: 'Kapalı · 09:00\'da açılır', category: 'Kapalı', phone: '04522000006', address: 'Karşıyaka Mah. Mustafa Kemal Cd., Altınordu', ...near(0.009, 0.012) },
  ]),
  ...mk('taksi', [
    { title: 'Cumhuriyet Meydanı Taksi', subtitle: '7/24 · 12 araç', phone: '04522100001', address: 'Cumhuriyet Meydanı, Altınordu', ...near(0.0005, 0.0005) },
    { title: 'Teleferik Taksi', subtitle: '7/24 · 8 araç', phone: '04522100002', address: 'Teleferik İstasyonu önü', ...near(-0.002, 0.004) },
    { title: 'Otogar Taksi', subtitle: '7/24 · 15 araç', phone: '04522100003', address: 'Ordu Şehirlerarası Otogar', ...near(-0.012, 0.018) },
    { title: 'Hastane Taksi', subtitle: '7/24 · 6 araç', phone: '04522100004', address: 'Eğitim ve Araştırma Hastanesi önü', ...near(0.006, -0.011) },
    { title: 'Sahil Taksi', subtitle: '06:00 - 02:00 · 5 araç', phone: '04522100005', address: 'Sahil Yolu, Akyazı', ...near(-0.006, 0.014) },
  ]),
  ...mk('usta', [
    { title: 'Yılmaz Elektrik', subtitle: 'Elektrik tesisatı, arıza', category: 'Elektrik', badge: '★ 4.9', phone: '05320000001', body: '20 yıllık tecrübe. Ev ve iş yeri elektrik arızaları, pano montajı, aydınlatma.', meta: [{ label: 'Çalışma', value: '08:00 - 20:00' }, { label: 'Bölge', value: 'Altınordu, Perşembe' }] },
    { title: 'Ordu Su Tesisat', subtitle: 'Su kaçağı, kombi, petek', category: 'Tesisat', badge: '★ 4.8', phone: '05320000002', body: 'Cihazla su kaçağı tespiti, kombi bakımı, petek temizliği.' },
    { title: 'Renk Boya Dekorasyon', subtitle: 'İç-dış cephe boya', category: 'Boya', badge: '★ 4.7', phone: '05320000003', body: 'Ücretsiz keşif. Alçı, saten, dış cephe mantolama.' },
    { title: 'Ahşap Atölyesi Kemal', subtitle: 'Mutfak dolabı, kapı', category: 'Marangoz', badge: '★ 4.9', phone: '05320000004', body: 'Ölçüye özel mobilya ve tamirat.' },
    { title: 'Serin Klima', subtitle: 'Montaj, bakım, gaz dolumu', category: 'Klima', badge: '★ 4.6', phone: '05320000005', body: 'Tüm markalara servis. Aynı gün montaj.' },
    { title: 'Hızlı Elektrik', subtitle: '7/24 acil elektrikçi', category: 'Elektrik', badge: '★ 4.5', phone: '05320000006' },
  ]),
  ...mk('firmalar', [
    { title: 'Fındık Kahvecisi', subtitle: 'Kafe · Açık', category: 'Kafe', phone: '04522200001', address: 'Sahil Cd. No:4', ...near(-0.001, 0.003), body: 'Fındıklı latte ve ev yapımı tatlılar.' },
    { title: 'Boztepe Seyir Restoran', subtitle: 'Restoran · Açık', category: 'Restoran', phone: '04522200002', address: 'Boztepe Tepesi', ...near(-0.013, -0.006), body: 'Manzaralı kahvaltı ve Karadeniz mutfağı.' },
    { title: 'Ezgi Güzellik', subtitle: 'Güzellik · Randevulu', category: 'Güzellik', phone: '04522200003', address: 'Şarkiye Mah.', ...near(0.002, 0.001), body: 'Tırnak, saç, bakım.' },
    { title: 'Karadeniz Market', subtitle: 'Market · 24 saat', category: 'Market', phone: '04522200004', address: 'Düz Mah.', ...near(0.004, -0.002) },
    { title: 'Ordu Kuru Temizleme', subtitle: 'Hizmet · Açık', category: 'Hizmet', phone: '04522200005', address: 'Selimiye Mah.', ...near(0.001, 0.007) },
    { title: 'Liman Balık Evi', subtitle: 'Restoran · Açık', category: 'Restoran', phone: '04522200006', address: 'Liman Cd.', ...near(-0.003, 0.011) },
    { title: 'Kitap & Kahve', subtitle: 'Kafe · Açık', category: 'Kafe', phone: '04522200007', address: 'Kazım Karabekir Cd.', ...near(0.0025, 0.0035) },
  ]),
  ...mk('haberler', [
    { title: 'Ordu sahil yolunda yeni bisiklet yolu açıldı', subtitle: 'Gündem · 1 saat önce', category: 'Gündem', body: 'Altınordu sahil hattında 6 kilometrelik bisiklet yolu kullanıma açıldı. Yeni hat Akyazı ile merkez arasında kesintisiz ulaşım sağlıyor.' },
    { title: 'Orduspor sahasında 2-0 kazandı', subtitle: 'Spor · 3 saat önce', category: 'Spor', body: 'Bordo-mavililer haftayı galibiyetle kapattı.' },
    { title: 'Fındık fiyatlarında yeni sezon beklentisi', subtitle: 'Ekonomi · 5 saat önce', category: 'Ekonomi', body: 'Üreticiler yeni sezon öncesi fiyat açıklamasını bekliyor.' },
    { title: 'Paşaoğlu Konağı\'nda yeni sergi', subtitle: 'Kültür · Dün', category: 'Kültür', body: 'Etnografya müzesinde Karadeniz el sanatları sergisi açıldı.' },
    { title: 'Teleferik hafta sonu gece seferleri başlıyor', subtitle: 'Gündem · Dün', category: 'Gündem', body: 'Boztepe teleferiği cuma ve cumartesi 23:00\'e kadar çalışacak.' },
  ]),
  ...mk('kampanya', [
    { title: 'Kahvaltıda 2. kişi %50', subtitle: 'Boztepe Seyir Restoran', badge: '%50', badgeColor: '#F27A8A', date: '31 Aralık\'a kadar', body: 'Hafta içi kahvaltılarda ikinci kişiye yarı fiyat.' },
    { title: 'Kış lastiğinde 4 al 3 öde', subtitle: 'Ordu Oto Lastik', badge: '4=3', badgeColor: '#F27A8A', date: '15 Ocak\'a kadar' },
    { title: 'Manikür + pedikür 600 ₺', subtitle: 'Ezgi Güzellik', badge: 'Fırsat', badgeColor: '#E08CE8', date: 'Bu hafta' },
    { title: 'Sofra\'da ilk siparişe 100 ₺ indirim', subtitle: 'Ordu Cepte', badge: '100 ₺', badgeColor: '#F2994A', date: 'Süresiz', body: 'Kod: ILKSOFRA' },
  ]),
  ...mk('etkinlik', [
    { title: 'Karadeniz Akşamı Konseri', subtitle: 'Cumhuriyet Meydanı', category: 'Konser', date: '14 Aralık · 20:00', price: 'Ücretsiz', body: 'Kemençe ve tulum eşliğinde açık hava konseri.' },
    { title: 'Kuvayi Milliye — Tiyatro', subtitle: 'Atatürk Kültür Merkezi', category: 'Tiyatro', date: '17 Aralık · 19:30', price: '150 ₺' },
    { title: 'Kış Fındık Festivali', subtitle: 'Sahil Parkı', category: 'Festival', date: '20-21 Aralık', price: 'Ücretsiz' },
    { title: 'Ordu Yarı Maratonu', subtitle: 'Sahil Yolu', category: 'Spor', date: '28 Aralık · 09:00', price: 'Kayıt 200 ₺' },
  ]),
  ...mk('is', [
    { title: 'Barista', subtitle: 'Fındık Kahvecisi · Altınordu', category: 'Tam zamanlı', price: '28.000 ₺', date: '2 gün önce', body: 'Deneyimli barista aranıyor. Vardiyalı çalışma.' },
    { title: 'Muhasebe Elemanı', subtitle: 'Karadeniz Mali Müşavirlik', category: 'Tam zamanlı', price: 'Görüşülür', date: '3 gün önce', body: 'Logo bilen, en az 2 yıl deneyimli.' },
    { title: 'Garson (hafta sonu)', subtitle: 'Liman Balık Evi', category: 'Yarı zamanlı', price: 'Günlük 1.200 ₺', date: 'Bugün' },
    { title: 'Yazılım Stajyeri', subtitle: 'Ordu Teknopark', category: 'Stajyer', price: 'Burslu', date: '1 hafta önce' },
    { title: 'Kurye', subtitle: 'Sofra Ordu', category: 'Tam zamanlı', price: '32.000 ₺ + prim', date: 'Bugün', body: 'Motosiklet ehliyeti şart.' },
  ]),
  ...mk('pazar', [
    { title: 'iPhone 14 128 GB', subtitle: 'Altınordu', category: 'Elektronik', price: '27.500 ₺', date: 'Bugün', body: 'Kutulu, faturalı, pil %88.' },
    { title: 'Bebek arabası (travel)', subtitle: 'Ünye', category: 'Bebek', price: '3.200 ₺', date: 'Dün' },
    { title: 'Çekyat + 2 berjer', subtitle: 'Altınordu', category: 'Ev', price: '6.000 ₺', date: '2 gün önce' },
    { title: 'Kayak takımı 170 cm', subtitle: 'Fatsa', category: 'Spor', price: '4.500 ₺', date: '3 gün önce' },
    { title: 'Kışlık mont (L)', subtitle: 'Altınordu', category: 'Giyim', price: '900 ₺', date: '4 gün önce' },
    { title: 'PlayStation 5', subtitle: 'Perşembe', category: 'Elektronik', price: '18.000 ₺', date: '5 gün önce' },
  ]),
  ...mk('topluluk', [
    { title: 'Ordu Bisiklet Grubu', subtitle: '1.240 üye', body: 'Her pazar 08:00\'de sahil turu.' },
    { title: 'Boztepe Yürüyüşçüleri', subtitle: '860 üye', body: 'Doğa yürüyüşleri ve yayla gezileri.' },
    { title: 'Ordu Kitap Kulübü', subtitle: '420 üye', body: 'Ayda bir buluşma, Kitap & Kahve\'de.' },
    { title: 'Patili Dostlar Gönüllüleri', subtitle: '2.100 üye', body: 'Sokak hayvanlarına mama ve tedavi desteği.' },
  ]),
  ...mk('kayip', [
    { title: 'Kahverengi cüzdan kayıp', subtitle: 'Sahil Parkı civarı', category: 'Kayıp', date: 'Dün', body: 'İçinde kimlik ve kartlar var. Bulan arasın.', phone: '05330000001' },
    { title: 'Anahtar bulundu', subtitle: 'Teleferik istasyonu', category: 'Buluntu', date: 'Bugün', body: 'Kırmızı anahtarlıklı ev anahtarı. Güvenlik kulübesine bırakıldı.' },
    { title: 'Tekir kedi kayboldu', subtitle: 'Akyazı Mah.', category: 'Kayıp', date: '2 gün önce', body: 'Boynunda mavi tasma var, adı Pamuk.', phone: '05330000002' },
  ]),
  ...mk('trafik', [
    { title: 'Atatürk Blv. yol çalışması', subtitle: 'Tek şerit kapalı', category: 'Yol çalışması', date: '15 dk önce', badge: 'Dikkat', badgeColor: '#F5A524', ...near(-0.004, 0.005) },
    { title: 'Sahil yolunda yoğunluk', subtitle: 'Akyazı yönü yavaş', category: 'Yoğunluk', date: '30 dk önce', ...near(-0.006, 0.012) },
    { title: 'Maddi hasarlı kaza', subtitle: 'Otogar kavşağı', category: 'Kaza', date: '1 saat önce', badge: 'Kaza', badgeColor: '#E5484D', ...near(-0.011, 0.017) },
  ]),
  ...mk('kan', [
    { title: '0 Rh- kan aranıyor', subtitle: 'Ordu Eğitim ve Araştırma Hastanesi', category: '0 Rh-', badge: 'ACİL', badgeColor: '#E5484D', date: '1 saat önce', phone: '05340000001', body: 'Ameliyat için 3 ünite ihtiyaç var.' },
    { title: 'A Rh+ trombosit', subtitle: 'Devlet Hastanesi', category: 'A Rh+', date: '3 saat önce', phone: '05340000002' },
    { title: 'B Rh+ tam kan', subtitle: 'Ünye Devlet Hastanesi', category: 'B Rh+', date: 'Dün', phone: '05340000003' },
  ]),
  ...mk('gezi', [
    { title: 'Boztepe', subtitle: 'Şehrin seyir tepesi · Teleferikle 7 dk', ...near(-0.013, -0.006), body: '530 metre yükseklikten Ordu ve Karadeniz manzarası. Yamaç paraşütü yapılabilir.' },
    { title: 'Taşbaşı Kültür Merkezi', subtitle: 'Tarihi kilise yapısı', ...near(0.003, 0.006), body: '1853 yapımı Rum Ortodoks kilisesi, bugün kültür merkezi.' },
    { title: 'Paşaoğlu Konağı', subtitle: 'Etnografya Müzesi', ...near(0.001, -0.002), body: '19. yüzyıl konağında yöresel eserler.' },
    { title: 'Yason Burnu', subtitle: 'Perşembe · 30 km', lat: 41.1236, lng: 37.6919, body: 'Deniz feneri ve tarihi kilisesiyle gün batımı noktası.' },
    { title: 'Çambaşı Yaylası', subtitle: 'Kabadüz · 60 km', lat: 40.7253, lng: 37.9617, body: 'Kışın kayak, yazın yayla şenlikleri.' },
  ]),
  ...mk('hastane', [
    { title: 'Ordu Eğitim ve Araştırma Hastanesi', subtitle: 'Acil 7/24', phone: '04522250000', ...near(0.006, -0.011) },
    { title: 'Ordu Devlet Hastanesi', subtitle: 'Acil 7/24', phone: '04522251000', ...near(-0.003, -0.007) },
    { title: 'Ağız ve Diş Sağlığı Merkezi', subtitle: '08:00 - 17:00', phone: '04522252000', ...near(0.002, 0.009) },
  ]),
  ...mk('acil', [
    { title: 'Acil Çağrı', subtitle: 'Ambulans, polis, itfaiye', phone: '112', badge: '112', badgeColor: '#E5484D' },
    { title: 'Belediye Çağrı Merkezi', subtitle: 'ALO 153', phone: '153' },
    { title: 'Elektrik Arıza', subtitle: 'ALO 186', phone: '186' },
    { title: 'Doğalgaz Acil', subtitle: 'ALO 187', phone: '187' },
    { title: 'Su Arıza', subtitle: 'ALO 185', phone: '185' },
    { title: 'Zehir Danışma', subtitle: '114', phone: '114' },
  ]),
  ...mk('duyuru', [
    { title: 'Kar yağışı tedbirleri', subtitle: 'Büyükşehir Belediyesi', date: 'Bugün', body: 'Yüksek kesimlerde zincir bulundurulması önerilir.' },
    { title: 'Pazar yeri taşınıyor', subtitle: 'Altınordu Belediyesi', date: 'Dün', body: 'Perşembe pazarı yeni yerinde kurulacak.' },
  ]),
  ...mk('kesinti', [
    { title: 'Elektrik kesintisi', subtitle: 'Şarkiye ve Düz Mah.', category: 'Elektrik', date: '12 Aralık · 10:00-14:00', badge: 'Planlı', badgeColor: '#F5A524' },
    { title: 'Su kesintisi', subtitle: 'Karşıyaka Mah.', category: 'Su', date: '13 Aralık · 09:00-16:00', body: 'Ana boru değişimi nedeniyle.' },
  ]),
  ...mk('vefat', [
    { title: 'Ahmet Kara', subtitle: 'Merkez Camii · Öğle namazı', date: '12 Aralık', body: 'Allah rahmet eylesin. Başımız sağolsun.' },
  ]),
  ...mk('otopark', [
    { title: 'Meydan Katlı Otopark', subtitle: '%72 dolu · 250 araç', price: 'Saatlik 40 ₺', ...near(0.0008, 0.001) },
    { title: 'Sahil Açık Otopark', subtitle: '%35 dolu · 120 araç', price: 'Saatlik 25 ₺', ...near(-0.002, 0.006) },
    { title: 'Teleferik Otoparkı', subtitle: '%90 dolu · 80 araç', price: 'Saatlik 30 ₺', ...near(-0.0025, 0.0045) },
  ]),
  ...mk('emlak', [
    { title: '3+1 Deniz manzaralı daire', subtitle: 'Akyazı · 145 m²', category: 'Satılık', price: '4.850.000 ₺', date: 'Bugün' },
    { title: '2+1 Eşyalı kiralık', subtitle: 'Şarkiye · 95 m²', category: 'Kiralık', price: '17.000 ₺/ay', date: 'Dün' },
    { title: 'Bahçeli müstakil ev', subtitle: 'Perşembe · 210 m²', category: 'Satılık', price: '6.200.000 ₺', date: '3 gün önce' },
  ]),
  ...mk('vasita', [
    { title: '2019 Fiat Egea 1.3 Multijet', subtitle: '98.000 km · Dizel', price: '785.000 ₺', date: 'Bugün' },
    { title: '2021 Honda PCX 125', subtitle: '12.000 km', price: '115.000 ₺', date: 'Dün' },
  ]),
  ...mk('veteriner', [
    { title: 'Pati Veteriner Kliniği', subtitle: '7/24 acil', category: 'Klinik', phone: '04522300001' },
    { title: '3 aylık yavru köpek sahiplendiriliyor', subtitle: 'Aşıları yapıldı', category: 'Sahiplendirme', phone: '05350000001' },
  ]),
  ...mk('otel', [
    { title: 'Sahil Butik Otel', subtitle: 'Deniz manzaralı · Kahvaltı dahil', price: '2.400 ₺/gece', phone: '04522400001', ...near(-0.0015, 0.0075) },
    { title: 'Boztepe Pansiyon', subtitle: 'Tepede, sessiz', price: '1.500 ₺/gece', phone: '04522400002', ...near(-0.0125, -0.0055) },
  ]),
  ...mk('sinema', [
    { title: 'Karadeniz\'in Sesi', subtitle: 'Dram · 1s 52dk', date: '14:00 · 17:00 · 20:30', price: '180 ₺' },
    { title: 'Kayıp Fener', subtitle: 'Macera · 2s 05dk', date: '13:30 · 16:45 · 21:00', price: '180 ₺' },
  ]),
];

export const itemsFor = (moduleId: string) => ITEMS.filter((i) => i.moduleId === moduleId);
export const findItem = (id: string) => ITEMS.find((i) => i.id === id);

// ---------- Sipariş (Sofra & Çiçek) ----------
export type MenuItem = { id: string; name: string; desc?: string; price: number; section: string };
export type Shop = {
  id: string;
  type: 'sofra' | 'cicek';
  name: string;
  cuisine: string;
  rating: number;
  /** Gerçek yorum sayısı; 0 ise puan gösterilmez */
  ratingCount?: number;
  eta: string;
  minOrder: number;
  menu: MenuItem[];
};

export const SHOPS: Shop[] = [
  {
    id: 'pide-1', type: 'sofra', name: 'Karadeniz Pide Salonu', cuisine: 'Pide · Lahmacun', rating: 4.8, eta: '25-35 dk', minOrder: 150,
    menu: [
      { id: 'm1', section: 'Pideler', name: 'Kıymalı Pide', price: 220 },
      { id: 'm2', section: 'Pideler', name: 'Kaşarlı Pide', price: 200 },
      { id: 'm3', section: 'Pideler', name: 'Karışık Pide', price: 260 },
      { id: 'm4', section: 'İçecekler', name: 'Ayran', price: 35 },
      { id: 'm5', section: 'İçecekler', name: 'Kola 330 ml', price: 50 },
    ],
  },
  {
    id: 'balik-1', type: 'sofra', name: 'Liman Balık Evi', cuisine: 'Balık · Deniz ürünleri', rating: 4.7, eta: '35-45 dk', minOrder: 250,
    menu: [
      { id: 'b1', section: 'Balıklar', name: 'Hamsi Tava', desc: 'Mevsim salatası ile', price: 280 },
      { id: 'b2', section: 'Balıklar', name: 'Izgara Levrek', price: 420 },
      { id: 'b3', section: 'Yöresel', name: 'Hamsili Pilav', price: 240 },
      { id: 'b4', section: 'Yöresel', name: 'Mısır Ekmeği', price: 60 },
    ],
  },
  {
    id: 'burger-1', type: 'sofra', name: 'Sahil Burger', cuisine: 'Burger · Fast food', rating: 4.5, eta: '20-30 dk', minOrder: 120,
    menu: [
      { id: 'g1', section: 'Burgerler', name: 'Klasik Burger', price: 230 },
      { id: 'g2', section: 'Burgerler', name: 'Cheeseburger', price: 260 },
      { id: 'g3', section: 'Yanlar', name: 'Patates Kızartması', price: 90 },
    ],
  },
  {
    id: 'tatli-1', type: 'sofra', name: 'Fındık Tatlıcısı', cuisine: 'Tatlı · Fındık', rating: 4.9, eta: '15-25 dk', minOrder: 100,
    menu: [
      { id: 't1', section: 'Tatlılar', name: 'Fındıklı Baklava (porsiyon)', price: 180 },
      { id: 't2', section: 'Tatlılar', name: 'Laz Böreği', price: 150 },
      { id: 't3', section: 'Tatlılar', name: 'Fındık Ezmeli Waffle', price: 210 },
    ],
  },
  {
    id: 'cicek-1', type: 'cicek', name: 'Gül Bahçesi Çiçekçilik', cuisine: 'Buket · Saksı', rating: 4.9, eta: 'Aynı gün', minOrder: 300,
    menu: [
      { id: 'c1', section: 'Buketler', name: '11 Kırmızı Gül Buketi', price: 950 },
      { id: 'c2', section: 'Buketler', name: 'Mevsim Çiçekleri Buketi', price: 650 },
      { id: 'c3', section: 'Saksı', name: 'Beyaz Orkide (2 dal)', price: 1250 },
      { id: 'c4', section: 'Ekstra', name: 'Not kartı', price: 0 },
    ],
  },
  {
    id: 'cicek-2', type: 'cicek', name: 'Papatya Çiçek Evi', cuisine: 'Aranjman · Çelenk', rating: 4.7, eta: '2-3 saat', minOrder: 400,
    menu: [
      { id: 'p1', section: 'Aranjman', name: 'Kutuda Güller', price: 1100 },
      { id: 'p2', section: 'Aranjman', name: 'Papatya Sepeti', price: 700 },
      { id: 'p3', section: 'Çelenk', name: 'Açılış Çelengi', price: 1800 },
      { id: 'p4', section: 'Çelenk', name: 'Taziye Çelengi', price: 1800 },
    ],
  },
];

// ---------- Otobüs ----------
/**
 * Hat bilgileri veritabanındaki bus_lines tablosundan gelir; yönetim panelinden düzenlenir.
 * Kalkış saatleri girilmemiş hatlarda saat gösterilmez (uydurma saat yok).
 */
export type BusTimes = { weekday: string[]; saturday: string[]; sunday: string[] };
export type BusLine = {
  id: string;
  code: string;
  name: string;
  stops: string[];
  color: string;
  times: BusTimes;
  verified: boolean;
  note?: string;
};

export const BUS_COLORS = ['#5AB4F0', '#5BD69B', '#F2C94C', '#E08CE8', '#F27A8A', '#7AA2F7', '#F5A524', '#4FD1C5'];

/** Bağlantı yokken gösterilen hat listesi (yalnızca güzergâhlar, saat yok) */
export const BUS_LINES: BusLine[] = [
  ['21', 'Çakırtepe – Otogar'],
  ['21A', 'Döşemedibi – Otogar – Çakırtepe'],
  ['22', 'Gölevi – Otogar'],
  ['52', 'Şehir Hastanesi – Merkez'],
  ['52A', 'Şehir Hastanesi – Orsan'],
  ['52B', 'Siteler – Merkez'],
].map(([code, name], i) => ({
  id: code,
  code,
  name,
  stops: [],
  color: BUS_COLORS.at(i % BUS_COLORS.length)!,
  times: { weekday: [], saturday: [], sunday: [] },
  verified: false,
}));

/** Türkiye saatiyle bugünün gün türü */
export const busDayType = (now = new Date()): keyof BusTimes => {
  const d = new Date(now.getTime() + 3 * 3600e3).getUTCDay();
  return d === 0 ? 'sunday' : d === 6 ? 'saturday' : 'weekday';
};

const trMinutes = (now: Date) => {
  const d = new Date(now.getTime() + 3 * 3600e3);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};

export const nextDepartures = (line: BusLine, now = new Date(), count = 4) => {
  const mins = trMinutes(now);
  return [...(line.times[busDayType(now)] ?? [])]
    .sort()
    .filter((t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m >= mins;
    })
    .slice(0, count);
};

export const hasTimes = (l: BusLine) => l.times.weekday.length + l.times.saturday.length + l.times.sunday.length > 0;

// ---------- Kaydır (kısa içerik akışı) ----------
export const REELS = [
  { id: 'r1', title: 'Boztepe\'de gün batımı', by: '@ordugezgini', colors: ['#F2994A', '#6D2E46'], likes: 1240 },
  { id: 'r2', title: 'Teleferikle şehre bakış', by: '@karadenizlens', colors: ['#2D9CDB', '#0E1525'], likes: 860 },
  { id: 'r3', title: 'Hamsi sezonu açıldı!', by: '@limanbalik', colors: ['#56CCF2', '#1B3A4B'], likes: 2310 },
  { id: 'r4', title: 'Çambaşı\'nda ilk kar', by: '@yaylaci', colors: ['#E0E7FF', '#4B5C8A'], likes: 3105 },
  { id: 'r5', title: 'Fındıklı tatlı tarifi', by: '@findiktatlicisi', colors: ['#B07A4F', '#3A2618'], likes: 640 },
];

export const NOTIFICATIONS = [
  { id: 'n1', icon: 'water-outline' as const, color: '#E5484D', title: 'Acil 0 Rh- kan çağrısı', body: 'Eğitim ve Araştırma Hastanesi\'nde ihtiyaç var.', time: '1 saat önce' },
  { id: 'n2', icon: 'flash-off' as const, color: '#F2C94C', title: 'Planlı elektrik kesintisi', body: 'Yarın 10:00-14:00 Şarkiye Mah.', time: '3 saat önce' },
  { id: 'n3', icon: 'sale' as const, color: '#F27A8A', title: 'Yeni kampanya', body: 'Kahvaltıda 2. kişi %50 indirim.', time: 'Dün' },
];

export const CHATS = [
  { id: 'c1', name: 'Pazar · iPhone 14', last: 'Fiyatta pazarlık payı var mı?', time: '20:12', unread: 1 },
  { id: 'c2', name: 'Yılmaz Elektrik', last: 'Yarın 10:00 gibi gelebilirim.', time: 'Dün', unread: 0 },
];
