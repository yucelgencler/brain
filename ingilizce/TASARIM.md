# Konuşma koçu — tasarım

Amaç: kullanıcıyı test eden, seviyesini anlayan, o seviyeyi güçlendirip üste taşıyan; neyi bilip bilmediğini kullanıcıdan daha iyi bilen ve kayıt altında tutan bir konuşma koçu. Önce tek kişi (Türkçe konuşan, A2 civarı, bildiklerini hızlı çıkaramayan yetişkin); yapı ileride genel bir ürüne dönüşebilecek biçimde kurulur. Kanıtlar: [KANIT.md](KANIT.md), yöntem: [YONTEM.md](YONTEM.md).

## 1. Öğrenen modeli (koçun bildiği)

Her cümle için kayıt: kaç kez soruldu, ilk denemede doğru, takılma, son cevap süreleri, düşürülen kelimeler, basamak, sonraki tekrar günü.

| Basamak | Anlamı | Sorulduğu aşama | Çıkış |
|---|---|---|---|
| 0 Yeni | Görülmedi | 1 · Isın (dinle, tekrar et) | doğru |
| 1 Tanıdık | Duyunca tekrar edebiliyor | 2 · Hatırla (bakmadan) | doğru |
| 2 Hatırlıyor | Bakmadan kurabiliyor | 3 · Çıkar (Türkçeden) | doğru |
| 3 Çıkarabiliyor | Türkçeden söyleyebiliyor | 3 · Çıkar | doğru **ve hızlı** (kişisel eşik) |
| 4 Otomatik | Düşünmeden, hızlı | 4 · Değiştir | doğru |
| 5 Esnek | Değiştirerek de kurabiliyor | 3 · Çıkar (bakım) | — |

- Takılınca bir basamak iner; aynı oturumda birkaç cümle sonra yeniden sorulur; ertesi gün öne gelir.
- Tekrar aralığı basamakla uzar: 1, 1, 3, 7, 14, 30 gün (aralıklı tekrar).
- Hız eşiği kişiseldir: kullanıcının doğru 3. aşama cevaplarındaki süresinin ortancasının %85'i (en az 1,2 sn); mikrofonsuz kullanımda hız şartı yerine iki doğru aranır.
- Bu kayıtlardan çıkan genel resim: beceri (aşama) başarısı, konu doluluğu, en çok düşürülen kelimeler, hız eğrisi.

## 2. Seviye testi (yerleştirme)

Yaklaşık 3 dakika, Türkçeden söyleme (3. aşama). Merdiven yöntemi: 2. seviyeden başlar; bir seviyede 3 cümlenin en az 2'si doğru ve hızlıysa bir üst seviyeye, en fazla 1'i doğruysa bir alta iner ya da durur. Sonuç: başlangıç seviyesi; sorulan cümleler doğrudan doğru basamağa yazılır (bildiğini yeniden öğretmez).

## 3. Bugünkü antrenman

Tek düğme; süre 5 / 10 / 15 dakika (≈ 8 / 14 / 20 cümle). Koç kurar:

1. **Zorlandıkların**: tekrar günü gelmiş, takılınmış cümleler (en fazla yaklaşık üçte biri).
2. **Oturmakta olanlar**: tekrar günü gelmiş diğer cümleler.
3. **Yeni**: kendi seviyesinden.
4. **Zorlama**: 1–2 cümle bir üst seviyeden.

Konular karışık; her cümlenin aşaması basamağına göre seçilir. Hedef başarı yaklaşık %80: çok kolay öğretmez, çok zor yıldırır.

## 4. Seviyeler

| Seviye | İçerik | Örnek |
|---|---|---|
| 1 | 2–3 kelimelik kalıplar | No problem. · Me too. · Of course. |
| 2 | 4 kelime | Can I help you? · I'm here on business. |
| 3 | 5 kelime | Can I pay by card? · What do you recommend for…? |
| 4 | 6 kelime ve üstü | I'd like to sit by the window. |
| 5 | Uzun ve iki parçalı (ileride) | If the price is right, we'll order today. |

Bir seviyedeki cümlelerin %80'i Otomatik olunca bir üst seviye açılır.

## 5. Koçun geri bildirimi

- Tur sonu: basamak atlayan / inen cümle sayısı, en çok düşürülen kelime, yarın öne gelecekler.
- Durumum: seviye, basamaklara göre cümle sayıları (ana ölçü: Otomatik + Esnek), hız eğrisi, en zayıf beceri ve konu, en çok düşürülen kelimeler, zorlandıkların listesi.
- Haftalık özet (ileride).

## 6. Kullanım koşulları

Eller serbest (sesli ipucu, tonla sonuç, kendiliğinden akış, ekran açık), büyük yazı, kaldığın yerden devam, sabit ekran, iPhone uygulaması (telefonun kendi konuşma tanıması).

## 7. Hazır cümlelerin ötesi: yapay zekâ katmanı

Hedef, yalnız bu işe odaklı bir yapay zekâ koçu. Öğrenen modeli (bölüm 1) bunun temeli: yapay zekâ neyi üreteceğine ve neyi değerlendireceğine bu kayda bakarak karar verir.

| Yetenek | Ne yapar |
|---|---|
| Sana özel cümle üretimi | Seviyene, konuna ve hatalarına göre yeni cümle üretir (ör. "to" düşürüyorsan "to"lu yeni cümleler); aynı kalıp, farklı kelimeler — ezber değil, kalıp öğrenilir. |
| Anlamca değerlendirme | Tek doğru cümle yerine "aynı anlamı doğru İngilizceyle söyledin mi?" diye bakar; farklı ama doğru cevapları kabul eder, hatayı tek cümlelik Türkçe ipucuyla söyler. |
| Serbest konuşma | Koç bir durum açar (otel resepsiyonu, fuar standı), sesli soru sorar, sen cevap verirsin, konuşma akar; takıldığın yerler zorlandıklarına eklenir. |
| Kişisel cümleler | Kendi işinden ve hayatından cümleler (ne iş yaptığın, şirketin, planların). |
| Koç yorumu | Haftalık değerlendirmeyi ve bir sonraki haftanın odağını doğal dille anlatır. |

Teknik seçenekler:
- **Cihaz içi model** (Apple'ın iOS 26 ile gelen cihaz içi dil modeli): ücretsiz, internetsiz, gizli; kapasitesi sınırlı, Türkçe desteği doğrulanmalı.
- **Claude, küçük bir sunucu üzerinden**: en iyi kalite; anahtar cihazda değil sunucuda durur; kullanım başına küçük maliyet. Ürünleşmede hesap ve kullanım sınırı gerekir.

Kural: yapay zekâ çıktısı da kanıta dayalı yöntemi izler (doğru model, önce ipucu sonra doğrusu, aralıklı tekrar); öğrenen modeli tek doğruluk kaynağıdır.

## 8. Ürüne dönüşebilmesi için yapı

- `koc.js`: öğrenen modeli, planlama, seviye testi, içgörüler — arayüzsüz, test edilebilir saf fonksiyonlar.
- `akicilik.js`: içerik paketi (cümle, Türkçe, dönüşümler, konu, seviye). Başka dil çiftleri ayrı paket olur.
- Kayıt tek bir yerde (şimdilik cihazda); ileride hesap ve eşitleme bu katmana eklenir. Kişisel bilgi tutulmaz; ses kaydı saklanmaz.

## Kurulum sırası

1. **Temel:** öğrenen modeli, seviye testi, Bugünkü antrenman, zorlandıkların, seviye 1 kalıpları, tur sonu özeti, Durumum.
2. **Koç analizi:** hata türleri, hız eğrisi, zayıf beceri/konu, haftalık özet.
3. **Yapay zekâ — değerlendirme ve üretim:** anlamca değerlendirme, sana özel cümle üretimi, kişisel cümleler.
4. **Yapay zekâ — serbest konuşma:** sesli durum konuşmaları.
5. **Ürünleşme:** içerik paketleri, hesap ve eşitleme, başka dil çiftleri.
