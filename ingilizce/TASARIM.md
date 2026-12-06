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
- Hız eşiği kişiseldir: kullanıcının doğru 3. aşama cevaplarındaki süresinin ortancasının %85'i, ısınmada ölçülen tepki süresi tabanına göre sınırlanır (taban + 0,4 … taban + 2,5 sn); mikrofonsuz kullanımda hız şartı yerine iki doğru aranır.
- Bu kayıtlardan çıkan genel resim: beceri (aşama) başarısı, konu doluluğu, en çok düşürülen kelimeler, hız eğrisi.

## 2. Seviye testi (yerleştirme)

Yaklaşık 8–10 dakika, üç bölüm:

1. **Isınma:** "I play football." gibi basit cümlelerden rastgele 3'ünü duyup tekrar etme (kişisel tepki süresi tabanı).
2. **Yapılar:** temel yapılar (kaliplar.js) CEFR sırasıyla: am/is/are, geniş zaman, şimdiki zaman, can, was/were (A1) → geçmiş, gelecek, have to, should (A2) → present perfect, if/will (B1). Her yapıdan 3 cümle Türkçeden söylenir: olumlu, olumsuz, soru; her biri yapının 24 cümlelik havuzundan **rastgele** seçilir (biri rastgele he/she ile), test her seferinde farklıdır. Yapıyı **doğruluk** belirler (3'te 2). Söylenemeyen cümle hemen **"Dinle, Türkçesini söyle"** olarak sorulur: İngilizcesini duyup anlamını Türkçe söylemek (tr-TR tanıma; kelime kökleri + olumlu / olumsuz uyumu). Böylece "anlıyor ama söyleyemiyor" ile "anlamıyor" ayrılır. Art arda 3 yapıda en fazla 1 doğruysa bölüm durur.
3. **Tekrar et:** 3'ten 13 kelimeye uzayan 8 cümle (her uzunlukta 3 seçenekten rastgele biri) yalnız duyulur, aynen tekrar edilir (yazı görünmez); art arda 2 takılmada durur. Ölçü: doğru tekrar edilen en uzun cümle (elicited imitation; Erlam 2006).

Sonuç: yapı yapı ve biçim biçim profil, yapı başına "duyunca anladı", en uzun tekrar, tahmini CEFR (bir bantın yapılarının %75'i biliniyorsa o bant; sonraki banttan biliniyorsa "+"; A1'in bir kısmı "A1'e yakın"), antrenmanın başlayacağı seviye. Testte takılınan cümleler ilk antrenmanda öne gelir.

**Yapı profili** (Durumum): her yapı × olumlu / olumsuz / soru / he-she ve duyunca anlama için yalnız Türkçeden kendi çıkardıkları sayılır; ✓ rahat, ~ ara sıra, ✗ zorlanıyor, az veride soluk "ilk izlenim". Antrenman zorlanılan biçimleri ve sıradaki öğrenilecek yapıyı öne alır; her yapıdan "Çalış" ile odaklı antrenman. Dayanaklar: [KANIT.md](KANIT.md) bölüm 7.

## 2b. Ölçme: koç seni ne kadar doğru tanıyor

Ölçme tek seferlik değil, süreklidir; her cevap kanıttır.

- **Yetenek puanı (Elo):** kullanıcının bir puanı (θ), her cümlenin bir zorluk puanı (d) vardır; aşama zorluğu da eklenir (1 · Isın en kolay, 4 · Değiştir en zor). Beklenen başarı P = 1 / (1 + e^−(θ − d − aşama)). Her cevaptan sonra ikisi birlikte güncellenir (doğru ve hızlı = 1, doğru ama yavaş = 0,7, yanlış = 0); başta hızlı, veri biriktikçe yavaş değişir. Seviye tahmini θ'dan çıkar ve güveniyle gösterilir (az veri: düşük güven).
- **Kelime modeli (bilmenin dereceleri):** duyup tekrar etmek ya da gördüğü cümleyi hatırlamak (1–2. aşama) yalnız **karşılaştı**dır, bilgi sayılmaz. Türkçeden İngilizceye kendisi, yardımsız çıkardığı cümlenin kelimeleri **söyledi** olur; bunu en az iki **farklı günde** yapınca **biliyor** olur (tek sefer kısa süreli hafıza olabilir). Düşürülen / yanlış söylenen kelime **zayıf** kanıtıdır. İleride: duyunca anlamak **tanıyor**, İngilizce soruya İngilizce doğru cevap da üretim kanıtı.
- **Kişisel hız tabanı:** seviye testinin başında 3 çok kolay cümleyle kullanıcının ve cihazın tepki süresi ölçülür; "hızlı" eşiği bu tabana göre konur (dil hızı, cihaz gecikmesinden ayrılır). Doğru ama yavaş cümleler ayrıca izlenir.
- **Ölçüme göre hareket:** yeni cümleler, başarma ihtimali yaklaşık %55–65 olan (öğrenilebilir: ne bilinen ne çok zor) ve en fazla bir bilinmeyen kelime içerenlerden seçilir; zayıf kelime içerenler öne alınır. Seviye puanı yükseldikçe (ya da seviyedeki cümlelerin %80'i otomatikleşince) bir üst seviye açılır; puan belirgin düşerse bir alt seviyeye inilir.
- **Pekiştirme:** tur içinde takılınan cümle 2 cümle sonra, o da doğruysa 5 cümle sonra bir kez daha gelir (aralık açılır, en fazla 3 tekrar); ilk kez doğru söylenen yeni cümle birkaç cümle sonra bakmadan (2. aşama) yeniden gelir. Tur kurulurken zayıf kelime ya da zorlandığın yapıyı (açılış kalıbı: "Where is…", "Can I…") içeren, henüz oturmamış cümleler tekrar günü gelmeden öne alınır.
- **Görünürlük:** Durumum'da tahmini seviye ve güveni; zorlandığın, doğru ama yavaş, rahat cümleler; zayıf ve bildiğin kelimeler; rahat ve zor yapılar. Her listeden "Bunları çalış" ile odaklı antrenman başlar.
- **Yanlış duyma önlemleri:** sesteşler (to/too, for/four, here/hear…) ve konuşma dili biçimleri (gonna, okay) aynı sayılır; söylenen henüz hedefin tamamı değilken telefon daha uzun dinler (cümle ortası duraksama); yarım kalan cevap bir kez, deneme sayılmadan yeniden dinlenir; kırmızı sonuçta "Doğru söyledim", Durumum'da "Doğru söylemiştim" (son duyulan gösterilir). Türkçeden söylerken he/she ikisi de doğru.
- **Dinleme başlangıcı:** telefonun tanıyıcısı açılırken söylenen ilk kelimeler kaybolur ("She's cooking dinner" → "Cooking dinner"). Dinleme gerçekten başlayınca kısa bir bip çalar, ekranda ancak o zaman "Dinliyorum" yazar; başı kesik cevap (ilk 1–2 kelime yok, gerisi doğru) bir kez, deneme sayılmadan yeniden dinlenir.
- **İlerleme:** yeni cümle aynı turda Isın → Hatırla → Çıkar (kaydedilir; ardışık yeniden öğrenme), ertesi gün yeniden çıkarınca Otomatik. Seviye çubuğu her basamağı sayar (Yeni 0 … Otomatik 1).
- **Veri:** her cevap ayrıntılı kaydedilir (istenen, duyulan, skor, süre, basamak değişimi); Ayarlar → "Verileri dışa aktar" (paylaşım menüsü) ya da telefon bağlıyken `ingilizce-ios/verileri-al.sh` ile Mac'e alınır (git dışında, `veri/`).
- **Kademeli ipucu** (Türkçeden / dönüştürerek söylerken takılınca; azalan ipucu, Finley vd. 2011): tam cümle hemen verilmez ve yanlış cevapta ekranda da görünmez (Türkçe cümle yerinde kalır, ipucu altında belirgin); ipucu cevaptan hemen sonra gelir. Ortadan ipucunda işlev kelimesi (the, to…) yerine anlam taşıyan kelime açılır. Doğru söylenen kelimeler yerinde kalır, takılınan yer açılır, gerisi boşluk ("She's ___ dinner"); cevap yoksa ipucu cümleden cümleye başından, ortasından ya da sonundan gelir; tek eksik kalınca önce baş harfleri ("co___"). 1. ipucu bir kelime, 2. ipucu eksiklerin yarısı, 3. tam cümle. "Geri getir" de aynı sırayla. İpucuyla doğru söylemek ve aynı gün öğrenirken takılmak "takıldı" sayılmaz (basamak düşmez, ertesi gün yeniden).
- **Hız (ayar, varsayılan kapalı):** başta yalnız doğruluk; cevap süreleri her zaman kaydedilir, ölçüm açılınca eşik bunlardan çıkar.
- **Sınır:** konuşma tanıma bazen yanlış duyar; koç tek cevaba değil birikime bakar. Anlamca değerlendirme yapay zekâ aşamasında gelir.

## 3. Bugünkü antrenman

Tek düğme; süre 5 / 10 / 15 dakika (≈ 8 / 14 / 20 cümle). Koç kurar:

1. **Zorlandıkların**: tekrar günü gelmiş, takılınmış cümleler (en fazla yaklaşık üçte biri).
2. **Pekiştirme**: zayıf kelime ya da zorlanılan yapı içeren cümleler.
3. **Oturmakta olanlar**: tekrar günü gelmiş diğer cümleler.
4. **Yeni**: kendi seviyesinden; biraz bilen için **doğrudan Türkçeden** (takılınca kademeli ipucu; bilmeden önce denemek sonraki öğrenmeyi güçlendirir, Kornell, Hays & Bjork 2009). Sıfırdan başlayan için Isın → Hatırla → Çıkar.
5. **Zorlama**: 1–2 cümle bir üst seviyeden.
6. **Cevap ver** (yaklaşık dörtte biri): İngilizce evet/hayır sorusuna İngilizce kısa cevap ("Does she like tea?" → "Yes, she does. / No, she doesn't."); karşılaşılan yapılardan, yardımcı fiil seçimini çalıştırır.

Sıkıcı tekrar olmasın: bir cümle turda en fazla iki kez gelir; aynı gün çalışılan cümle yeniden planlanmaz. Hedef başarı yaklaşık %80: çok kolay öğretmez, çok zor yıldırır.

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

Eller serbest (sesli ipucu, tonla sonuç, kendiliğinden akış, ekran açık; sesli komutlar: "I don't know" / "bilmiyorum" → ipucu, "hint", "repeat", "skip"; hedef cümle aynı kelimeyi içeriyorsa komut sayılmaz), büyük yazı, kaldığın yerden devam, sabit ekran, iPhone uygulaması (telefonun kendi konuşma tanıması).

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

1. **Temel:** öğrenen modeli, seviye testi, Bugünkü antrenman, zorlandıkların, seviye 1 kalıpları, tur sonu özeti, Durumum. ✓
   - **Ölçme:** Elo yetenek puanı, kelime modeli, kişisel hız tabanı, ölçüme göre cümle seçimi, pekiştirme, listeler ve odaklı çalışma. ✓
2. **Koç analizi:** hata türleri, hız eğrisi, zayıf beceri/konu, haftalık özet.
3. **Yapay zekâ — değerlendirme ve üretim:** anlamca değerlendirme, sana özel cümle üretimi, kişisel cümleler.
4. **Yapay zekâ — serbest konuşma:** sesli durum konuşmaları.
5. **Ürünleşme:** içerik paketleri, hesap ve eşitleme, başka dil çiftleri.
