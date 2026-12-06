# Native iPhone uygulaması (Swift) planı — ürün adı: karar bekliyor

## 0. Ürün (6 Aralık 2026 kararı)

- **Akış, tur yok.** Uygulama açılınca cümleler akar; süre seçimi, "antrenman", ayrı seviye testi yok.
- **Seviye tespiti akışın kendisi:** ilk kullanımda orta zorluk; bilinirse zorlaşır, bilinmezse kolaylaşır (Elo; ilk ~16 cevapta başarı ihtimali ~%50 olan, yapılara dağılmış cümleler; sonra ~%70).
- **Koç sürekli öğrenir:** neyi çalıştırması gerektiğini listeler; takılınan cümle, kelime, kalıp ve olay için daha fazla destek (kademeli ipucu, söylenemeyen cümleyi hemen dinleyip anlama, aynı yapıdan başka cümleler, çok takılınca önce dinle-tekrar et).
- **Arayüz çok sade:** yalnız cümle ve olay (durum). Durumum ve Ayarlar küçük bir menüde.

Amaç: ürünün asıl kullanımına (koşu bandı, araba, telefon cepte, ekran kilitli, kulaklıkla) uygun, sağlam bir iPhone uygulaması. Web sürümü (GitHub Pages) Mac ve tarayıcı için yaşamaya devam eder.

## 1. Mimari: ortak çekirdek + ince platform kabukları

```
┌──────────────────────────── Çekirdek (JavaScript, platformdan bağımsız, Node'da test) ───────────────────────────┐
│ kaliplar.js  içerik: yapılar, cümleler, CEFR       akicilik.js  konular, katalog                                │
│ srs.js       eşleştirme, normalleştirme, kısa cevap, Türkçe anlam                                              │
│ koc.js       öğrenen modeli, Elo, kelime / yapı profili, oturum kurma, seviye testi                            │
│ tur.js       AKIŞ DENETLEYİCİSİ: saf durum makinesi, sonu yok; sıradaki cümleyi koç seçer (koc.nextItem)       │
│              olaylar: başla, okuma bitti, dinleme hazır, duyuldu, sessizlik, komut, süre doldu, düğme           │
│              etkiler: söyle(metin, dil), bip, dinle(dil, beklenen), bekle(ms), kaydet, görünüm                  │
└────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
          ▲ JavaScriptCore (uygulamanın kendi sürecinde; ekran kilitliyken de çalışır)        ▲ tarayıcı
┌─────────────── iOS (Swift) ───────────────┐                                         ┌──── Web (app.js) ────┐
│ CoreBridge   JSContext, çekirdeği yükler  │                                         │ şimdilik olduğu gibi; │
│ RoundPlayer  denetleyiciyi sürer:          │                                         │ sonra tur.js'e geçer  │
│   Speaker (AVSpeechSynthesizer)            │                                         └──────────────────────┘
│   Listener (SFSpeechRecognizer + motor)    │
│   Tones (bip, doğru / yanlış)              │
│ AudioSession  tek oturum, kulaklık/BT,     │
│   kesinti (arama), çıkarılan kulaklık      │
│ Store  state.json + log.jsonl, aktarım     │
│ LiveActivity  kilit ekranı + Dynamic Island│
│ RemoteControls AirPods / kulaklık tuşları  │
│ NowPlaying   kilit ekranında o anki cümle  │
│ AppIntents   Siri: "Antrenmanı başlat"     │
│ SwiftUI ekranlar                           │
└────────────────────────────────────────────┘
```

Neden çekirdek JavaScript'te kalıyor: öğrenme mantığı (2–3 bin satır, 30+ test) zaten sınanmış; Swift'e yeniden yazmak hata ve çift bakım demek. JavaScriptCore uygulamanın kendi sürecinde çalışır; WKWebView gibi ekran kilitlenince dondurulmaz. Tur akışı (`tur.js`) saf bir durum makinesi olarak çekirdeğe alınır: hem Swift hem web aynı akışı kullanır, akış Node'da sahte saatle test edilir. Platform kodu yalnız ses, mikrofon, ekran ve sistem entegrasyonu yapar.

## 2. Ekran kilitliyken çalışma

- `UIBackgroundModes: audio` + sürekli etkin ses oturumu (`playAndRecord`, `.allowBluetooth`, `.allowBluetoothA2DP`, `.defaultToSpeaker`).
- Tur sürerken ses oturumu hiç kapanmaz; okuma ve dinleme aynı oturumda.
- Kesintiler: telefon araması / Siri → tur duraklar, bitince "devam" sesli sorulur. Kulaklık çıkarılırsa → duraklar (hoparlörden bağırmasın).
- Doğrulanacak (cihazda, 1. aşamada): kilitliyken SFSpeechRecognizer süresi ve kesintisizliği; mümkünse cihaz içi tanıma (`requiresOnDeviceRecognition`) — internet gerekmez, gecikme azalır.

## 3. Kilit ekranı ve kulaklık

| Özellik | Ne gösterir / ne yapar |
|---|---|
| **Canlı Etkinlik** (ActivityKit, kilit ekranı) | Türkçe cümle ya da ipucu, aşama, ilerleme (7/14), son sonuç ✓/✗; düğmeler: Bilmiyorum · Geç · Durdur (iOS 17 `LiveActivityIntent`, uygulama süreci içinde çalışır) |
| **Dynamic Island** | Kompakt: ilerleme halkası + ✓/✗; genişletilmiş: cümle + düğmeler |
| **Şimdi Çalıyor** (MPNowPlayingInfoCenter) | Kilit ekranı / Denetim Merkezi'nde o anki cümle; Canlı Etkinlik kapalıyken de |
| **Kulaklık tuşları** (MPRemoteCommandCenter) | Oynat/Duraklat → duraklat / devam · Sonraki → geç · Önceki → yeniden söyle; AirPods'ta dokunma / sap sıkma |
| **Sesli komutlar** | "I don't know" / "bilmiyorum", "hint", "repeat", "skip" (çekirdekte) |
| **Siri / Kestirmeler** (App Intents) | "Konuşma koçu antrenmanı başlat", "seviyemi söyle" |

## 4. Ekranlar (SwiftUI, yeniden tasarım)

İlkeler: tek bakış, az yazı, büyük yazı, sabit ekran (cümle yerinde renklenir), herkes için keyifli.

1. **Akış (tek ana ekran)** — üstte küçük olay etiketi (🍽 Yemek…); ortada büyük cümle (Türkçe ya da İngilizce) ve ipucu kutusu; altında tek satır durum (Bip sesinden sonra konuş · Dinliyorum…); alt çubukta en fazla üç düğme. Uygulama açılınca doğrudan akış başlar (eller serbest açıksa dokunmadan).
2. **Menü (köşede)** — Durumum (tahmini seviye ve güveni, yapı tablosu, çalışılacaklar listesi, kelimeler) ve Ayarlar (eller serbest, hız ölçümü, ses, yazı boyu, verileri dışa aktar, her şeyi sıfırla).

## 5. Veri

- `Application Support/state.json` (koç kaydı, ayarlar) ve `log.jsonl` (her cevap). Çekirdek veri biçimi web ile aynı.
- Geçiş: aynı uygulama kimliği kullanılırsa eski (Capacitor) uygulamanın WebKit kaydı ilk açılışta okunur ve aktarılır; kayıp yok.
- Dışa aktarma: paylaşım menüsü (JSON). `ingilizce-ios/verileri-al.sh` yeni dosyaları da okur.

## 6. Proje ve derleme

- `ingilizce-native/` : Xcode 26 klasör eşlemeli proje (XcodeGen gerekmez), hedefler: `KonusmaKocu` (uygulama), `KocLive` (Canlı Etkinlik widget uzantısı), `KocTests` (XCTest).
- Çekirdek JS dosyaları derlemede `ingilizce/`den kopyalanır (tek kaynak).
- İmza: şirket ekibi, komut satırında (`signing.env`, git dışında); yükleme `telefona-yukle.sh` benzeri betikle.
- Testler: çekirdek (Node, mevcut + `tur.js`), Swift (CoreBridge, Store, RoundPlayer sahte ses/mikrofonla), cihaz kontrol listesi.

## 7. Aşamalar

| Aşama | İş | Bitti sayılır |
|---|---|---|
| A ✓ | `tur.js`: akış denetleyicisi + `koc.nextItem` (uyarlanır seçim) + Node testleri (`tests/tur.test.js`) | Akış, ipucu, komut, destek, kesik cevap testlerle çekirdekte |
| B | Xcode projesi, SwiftUI iskeleti, CoreBridge, Store (+ eski veriyi aktarma) | Uygulama açılır, Durumum gerçek veriyle görünür |
| C | RoundPlayer: Speaker, Listener, bip, AudioSession; Tur ekranı | Antrenman ve seviye testi native çalışır (ekran açık) |
| D | Kilitli ekran: arka plan, kesintiler, Şimdi Çalıyor, kulaklık tuşları | Telefon cepte, ekran kapalı tur sürer |
| E | Canlı Etkinlik + Dynamic Island + düğmeler | Kilit ekranından yönetilir |
| F | Ekranların tamamı, Siri kestirmeleri, cilalama; web `tur.js`'e geçer | Capacitor sürümü emekli |

Riskler: kilitliyken konuşma tanıma sınırları (D'de ölçülür; gerekirse cihaz içi tanıma); Canlı Etkinlik düğmeleri iOS 17+; JavaScriptCore ile çekirdek çağrılarının gecikmesi (ölçülecek, beklenen < 5 ms).
