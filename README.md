# BIKE-BAKIM (P24)
Bisiklet Altyapısı Bakım Takibi - eğitim amaçlı web prototipi.

## Kurulum
ZIP dosyasını açın. Internet bağlantısı harita için gereklidir.
Visual Studio Code ile klasörü açın ve index.html dosyasını tarayıcıda açın.
Alternatif: Python kuruluysa klasörde `python -m http.server 8000` çalıştırıp http://localhost:8000 adresine girin.

## Kullanım
1. Bisikletli rolünü seçip Arıza bildir düğmesine basın (veya haritaya tıklayın).
2. Şehir, arıza türü, koordinat ve açıklama girin. Öncelik otomatik belirlenir.
3. Bakım ekibi rolüne geçin. İş emri oluştur, Onarımı başlat ve Tamamla düğmelerini kullanın.
4. Tamamlanan işlerin onarım süreleri ve iki şehrin ortalamaları güncellenir.
5. TR/EN dil düğmesi, JSON yedekleme ve örnek belediye yanıtı kullanılabilir.

## Dosyalar
- index.html: Sayfa yapısı
- style.css: Görünüm ve mobil uyum
- model.js: Kullanıcı, şehir, arıza ve iş emri modeli, iş kuralları
- script.js: Arayüz, Leaflet haritası ve LocalStorage
- ornek-veri.json: 13 kurgusal arıza, 12 iş emri (10 tamamlanmış)
- tests.js: Node.js ile otomatik iş kuralı testleri
- test-results.json: Gerçek otomatik test çıktısı
- BIKE-BAKIM_Test_Raporu.pdf: Test sonuçları ve sınırlamalar
- vendor/: Leaflet ve kendi lisansı

## Test
Node.js kuruluysa `node tests.js` komutunu çalıştırın.
TV-01–TV-06 ve TV-09–TV-12 otomatik testlerdir. TV-07 için bir tarayıcı denemesi yapılmıştır.
TV-08: öğrenci tek kullanıcı denemesinde arıza bildirim formunu 25 saniyede tamamladığını bildirmiştir (hedef ≤ 60 saniye). Bu sonuç kapsamlı bir kullanılabilirlik çalışması değildir.
## Sınırlamalar
Veriler simüle edilmiştir; gerçek belediye bağlantısı yoktur. Mock API yerel JSON yanıtıdır.
Roller eğitim amaçlı simüle edilmiştir; gerçek giriş veya sunucu tarafında güvenlik yoktur.
Veri yalnızca aynı tarayıcıda tutulur; farklı cihazlar arasında eşzamanlama yapılmaz.
Harita OpenStreetMap bağlantısına ihtiyaç duyar. Bağlantı yoksa koordinatlar elle girilebilir.
Projeye ait örnek kod MIT lisansıyla paylaşılır; Leaflet ve OpenStreetMap kendi koşullarına tabidir.
