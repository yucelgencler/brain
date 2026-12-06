// Konuşma koçu — temel yapılar (dilbilgisi) ve onları ölçen kısa cümleler.
// Her yapı olumlu (+), olumsuz (-) ve soru (?) biçimleriyle; kişiye göre (I / you / he-she / we-they).
// Koç bu etiketlerden kullanıcının hangi yapıyı hangi biçimde bildiğini ve neyde zorlandığını çıkarır.
// Yapıların sırası ve CEFR seviyesi English Grammar Profile'a (Cambridge) dayanır; bkz. KANIT.md.
// Türkçe ipuçları: Türkçede "-iyor" hem geniş hem şimdiki zamanı karşılar; bu yüzden
// geniş zamanda "genelde / her gün", şimdiki zamanda "şu an" gibi ipuçları vardır.
// Gelecek zamanda Türkçe "-ecek" hem will hem going to'yu karşılar: ikisi de doğru sayılır (alt).
// Satır: [biçim, kişi, İngilizce, Türkçe, (isteğe bağlı) kabul edilen diğer söyleyişler]
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_GRAM = factory();
})(this, function () {
  'use strict';

  const STRUCTS = [
    {
      g: 'be',
      name: 'am / is / are',
      tr: 'olmak (-im, -dir)',
      cefr: 'A1',
      lines: [
        ['+', '3s', 'She is a teacher.', 'O bir öğretmen.'],
        ['-', 'I', "I'm not hungry.", 'Aç değilim.'],
        ['?', 'you', 'Are you busy?', 'Meşgul müsün?'],
        ['+', 'I', "I'm tired.", 'Yorgunum.'],
        ['-', '3s', "He isn't at home.", 'O evde değil.'],
        ['?', '3s', 'Is she your sister?', 'O senin kız kardeşin mi?'],
        ['+', 'pl', 'We are ready.', 'Hazırız.'],
        ['+', '3s', 'The coffee is hot.', 'Kahve sıcak.'],
        ['-', 'pl', "They aren't here.", 'Onlar burada değil.'],
        ['-', '3s', "It isn't expensive.", 'Pahalı değil.'],
        ['?', 'you', 'Are you from Izmir?', 'İzmirli misin?'],
        ['?', '3s', 'Is the hotel near?', 'Otel yakın mı?'],
        ['+', '3s', 'My brother is a doctor.', 'Erkek kardeşim doktor.'],
        ['+', 'pl', 'They are at the hotel.', 'Onlar otelde.'],
        ['+', 'I', "I'm sick.", 'Hastayım.'],
        ['+', '3s', 'The room is clean.', 'Oda temiz.'],
        ['-', 'I', "I'm not ready.", 'Hazır değilim.'],
        ['-', '3s', "She isn't my sister.", 'O benim kız kardeşim değil.'],
        ['-', 'pl', "We aren't tired.", 'Yorgun değiliz.'],
        ['-', '3s', "The water isn't cold.", 'Su soğuk değil.'],
        ['?', 'you', 'Are you hungry?', 'Aç mısın?'],
        ['?', '3s', 'Is he your brother?', 'O senin erkek kardeşin mi?'],
        ['?', 'pl', 'Are they at home?', 'Onlar evde mi?'],
        ['?', '3s', 'Is the room clean?', 'Oda temiz mi?']
      ]
    },
    {
      g: 'ps',
      name: 'Geniş zaman',
      tr: 'genelde, her gün (-r)',
      cefr: 'A1',
      lines: [
        ['+', '3s', 'He plays football.', 'O futbol oynar.'],
        ['-', 'I', "I don't drink coffee.", 'Kahve içmem.'],
        ['?', '3s', 'Does she like tea?', 'O çay sever mi?'],
        ['+', 'I', 'I play football.', 'Futbol oynarım.'],
        ['-', '3s', "She doesn't drink coffee.", 'O kahve içmez.'],
        ['?', 'you', 'Do you speak English?', 'İngilizce konuşur musun?'],
        ['+', 'I', 'I watch TV every evening.', 'Her akşam televizyon izlerim.'],
        ['+', '3s', 'She reads the news every morning.', 'O her sabah haberleri okur.'],
        ['+', 'pl', 'We eat fish on Fridays.', 'Cuma günleri balık yeriz.'],
        ['-', 'pl', "We don't watch TV.", 'Televizyon izlemeyiz.'],
        ['-', '3s', "He doesn't drive.", 'O araba kullanmaz.'],
        ['?', 'you', 'Do you cook at home?', 'Evde yemek yapar mısın?'],
        ['?', '3s', 'Does he work on Saturdays?', 'O cumartesi günleri çalışır mı?'],
        ['+', '3s', 'She drinks tea every morning.', 'O her sabah çay içer.'],
        ['+', 'I', 'I work at home on Fridays.', 'Cuma günleri evden çalışırım.'],
        [
          '+',
          'pl',
          'We eat breakfast at eight.',
          'Sekizde kahvaltı yaparız.',
          ['We have breakfast at eight.']
        ],
        ['+', '3s', 'He goes to the gym on Mondays.', 'O pazartesi günleri spor salonuna gider.'],
        ['-', 'I', "I don't eat meat.", 'Et yemem.'],
        ['-', '3s', "He doesn't like fish.", 'O balık sevmez.'],
        ['-', 'pl', "They don't speak Turkish.", 'Onlar Türkçe konuşmaz.'],
        ['-', '3s', "She doesn't work on Sundays.", 'O pazar günleri çalışmaz.'],
        ['?', 'you', 'Do you like bananas?', 'Muz sever misin?'],
        ['?', '3s', 'Does he drink coffee?', 'O kahve içer mi?'],
        ['?', 'pl', 'Do they live in Ankara?', "Onlar Ankara'da mı yaşar?"],
        ['?', 'you', 'Do you play tennis?', 'Tenis oynar mısın?']
      ]
    },
    {
      g: 'pc',
      name: 'Şimdiki zaman',
      tr: 'şu an (-iyor)',
      cefr: 'A1',
      lines: [
        ['+', '3s', "She's cooking dinner.", 'O şu an akşam yemeği yapıyor.'],
        ['-', 'I', "I'm not watching TV.", 'Şu an televizyon izlemiyorum.'],
        ['?', '3s', 'Is she reading?', 'O şu an okuyor mu?'],
        ['+', 'I', "I'm working now.", 'Şu an çalışıyorum.'],
        ['-', '3s', "He isn't sleeping.", 'O şu an uyumuyor.'],
        ['?', 'you', 'Are you driving now?', 'Şu an araba kullanıyor musun?'],
        ['+', 'pl', "We're eating now.", 'Şu an yemek yiyoruz.'],
        ['+', '3s', "It's raining.", 'Yağmur yağıyor.'],
        ['-', 'pl', "They aren't listening.", 'Onlar şu an dinlemiyor.'],
        ['-', 'I', "I'm not working today.", 'Bugün çalışmıyorum.'],
        ['?', 'you', 'Are you listening?', 'Dinliyor musun?'],
        ['?', '3s', 'Is he working now?', 'O şu an çalışıyor mu?'],
        ['+', 'I', "I'm reading a book now.", 'Şu an kitap okuyorum.'],
        ['+', '3s', "He's talking on the phone.", 'O şu an telefonda konuşuyor.'],
        ['+', 'pl', "They're watching a film now.", 'Onlar şu an film izliyor.'],
        ['+', 'you', "You're driving too fast.", 'Şu an çok hızlı sürüyorsun.'],
        ['-', '3s', "She isn't working today.", 'O bugün çalışmıyor.'],
        ['-', 'I', "I'm not sleeping.", 'Şu an uyumuyorum.'],
        ['-', 'pl', "We aren't waiting.", 'Şu an beklemiyoruz.'],
        ['-', '3s', "It isn't raining now.", 'Şu an yağmur yağmıyor.'],
        ['?', 'you', 'Are you cooking now?', 'Şu an yemek yapıyor musun?'],
        ['?', '3s', 'Is he sleeping now?', 'O şu an uyuyor mu?'],
        ['?', 'pl', 'Are they coming now?', 'Onlar şu an geliyor mu?'],
        ['?', 'you', 'What are you doing now?', 'Şu an ne yapıyorsun?']
      ]
    },
    {
      g: 'can',
      name: 'can',
      tr: 'yapabilmek (-ebil)',
      cefr: 'A1',
      lines: [
        ['+', '3s', 'She can speak English.', 'O İngilizce konuşabilir.'],
        ['-', 'I', "I can't drive.", 'Araba kullanamam.'],
        ['?', '3s', 'Can she swim?', 'O yüzebilir mi?'],
        ['+', 'I', 'I can swim.', 'Yüzebilirim.'],
        ['-', '3s', "He can't come today.", 'O bugün gelemez.'],
        ['?', 'you', 'Can you cook?', 'Yemek yapabilir misin?'],
        ['+', 'pl', 'We can meet tomorrow.', 'Yarın buluşabiliriz.'],
        ['+', 'you', 'You can sit here.', 'Buraya oturabilirsin.'],
        ['-', 'pl', "We can't hear you.", 'Seni duyamıyoruz.'],
        ['-', 'I', "I can't find my phone.", 'Telefonumu bulamıyorum.'],
        ['?', 'I', 'Can I open the window?', 'Pencereyi açabilir miyim?'],
        ['?', 'you', 'Can you speak slowly?', 'Yavaş konuşabilir misin?'],
        ['+', '3s', 'He can play the guitar.', 'O gitar çalabilir.'],
        ['+', 'I', 'I can cook pasta.', 'Makarna yapabilirim.'],
        ['+', 'pl', 'They can speak French.', 'Onlar Fransızca konuşabilir.'],
        ['+', 'I', 'I can come tomorrow.', 'Yarın gelebilirim.'],
        ['-', '3s', "She can't swim.", 'O yüzemez.'],
        ['-', 'I', "I can't sleep.", 'Uyuyamıyorum.'],
        ['-', 'pl', "They can't find the hotel.", 'Onlar oteli bulamıyor.'],
        ['-', 'you', "You can't park here.", 'Buraya park edemezsin.'],
        ['?', 'you', 'Can you drive?', 'Araba kullanabilir misin?'],
        ['?', '3s', 'Can he cook?', 'O yemek yapabilir mi?'],
        ['?', 'I', 'Can I use your phone?', 'Telefonunu kullanabilir miyim?'],
        ['?', 'pl', 'Can we go now?', 'Şimdi gidebilir miyiz?']
      ]
    },
    {
      g: 'was',
      name: 'was / were',
      tr: 'geçmişte olmak (-di)',
      cefr: 'A1',
      lines: [
        ['+', '3s', 'The hotel was nice.', 'Otel güzeldi.'],
        ['-', 'I', "I wasn't at home.", 'Evde değildim.'],
        ['?', '3s', 'Was she there?', 'O orada mıydı?'],
        ['+', 'I', 'I was tired yesterday.', 'Dün yorgundum.'],
        ['-', '3s', "It wasn't expensive.", 'Pahalı değildi.'],
        ['?', 'you', 'Were you at work?', 'İşte miydin?'],
        ['+', 'pl', 'We were in Istanbul.', "İstanbul'daydık."],
        ['+', '3s', 'He was late.', 'O geç kaldı.'],
        ['-', 'pl', "They weren't hungry.", 'Onlar aç değildi.'],
        ['-', 'I', "I wasn't sure.", 'Emin değildim.'],
        ['?', 'you', 'Were you busy yesterday?', 'Dün meşgul müydün?'],
        ['?', '3s', 'Was it cold?', 'Hava soğuk muydu?'],
        ['+', 'I', 'I was at home yesterday.', 'Dün evdeydim.'],
        ['+', '3s', 'She was very happy.', 'O çok mutluydu.'],
        ['+', 'pl', 'They were in London last week.', "Onlar geçen hafta Londra'daydı."],
        ['+', '3s', 'The film was good.', 'Film güzeldi.'],
        ['-', '3s', "He wasn't at work.", 'O işte değildi.'],
        ['-', 'pl', "We weren't at the party.", 'Partide değildik.'],
        ['-', '3s', "The food wasn't hot.", 'Yemek sıcak değildi.'],
        ['-', 'you', "You weren't there.", 'Sen orada değildin.'],
        ['?', 'you', 'Were you tired?', 'Yorgun muydun?'],
        ['?', '3s', 'Was he angry?', 'O kızgın mıydı?'],
        ['?', 'pl', 'Were they at the hotel?', 'Onlar otelde miydi?'],
        ['?', '3s', 'Was the hotel expensive?', 'Otel pahalı mıydı?']
      ]
    },
    {
      g: 'past',
      name: 'Geçmiş zaman',
      tr: 'yaptım, gittim (-di)',
      cefr: 'A2',
      lines: [
        ['+', '3s', 'She went to work.', 'O işe gitti.'],
        ['-', 'I', "I didn't drink coffee.", 'Kahve içmedim.'],
        ['?', '3s', 'Did she come?', 'O geldi mi?'],
        ['+', 'I', 'I played football yesterday.', 'Dün futbol oynadım.'],
        ['-', '3s', "He didn't call me.", 'O beni aramadı.'],
        ['?', 'you', 'Did you sleep well last night?', 'Dün gece iyi uyudun mu?'],
        ['+', 'pl', 'We watched a film.', 'Bir film izledik.'],
        ['+', 'I', 'I saw him yesterday.', 'Onu dün gördüm.'],
        ['-', 'pl', "We didn't eat fish.", 'Balık yemedik.'],
        ['-', 'I', "I didn't buy it.", 'Onu almadım.'],
        ['?', 'you', 'Did you call your mother?', 'Anneni aradın mı?'],
        ['?', '3s', 'Did he read the news?', 'O haberleri okudu mu?'],
        ['+', '3s', 'He bought a new car.', 'O yeni bir araba aldı.'],
        ['+', 'I', 'I called my mother yesterday.', 'Dün annemi aradım.'],
        ['+', 'pl', 'We ate fish last night.', 'Dün akşam balık yedik.'],
        ['+', '3s', 'She visited her friend.', 'O arkadaşını ziyaret etti.'],
        ['-', '3s', "She didn't go to work.", 'O işe gitmedi.'],
        ['-', 'I', "I didn't see the film.", 'Filmi görmedim.'],
        ['-', 'pl', "They didn't call me.", 'Onlar beni aramadı.'],
        ['-', 'I', "I didn't sleep well.", 'İyi uyumadım.'],
        ['?', 'you', 'Did you have breakfast?', 'Kahvaltı yaptın mı?'],
        ['?', '3s', 'Did he call you?', 'O seni aradı mı?'],
        ['?', 'pl', 'Did they come yesterday?', 'Onlar dün geldi mi?'],
        ['?', 'you', 'Did you like the hotel?', 'Oteli beğendin mi?']
      ]
    },
    {
      g: 'fut',
      name: 'Gelecek zaman',
      tr: 'yapacağım (will / going to)',
      cefr: 'A2',
      lines: [
        ['+', '3s', "She's going to call you.", 'O seni arayacak.', ['She will call you.']],
        [
          '-',
          'I',
          "I'm not going to work tomorrow.",
          'Yarın çalışmayacağım.',
          ["I won't work tomorrow."]
        ],
        ['?', '3s', 'Will she be there?', 'O orada olacak mı?', ['Is she going to be there?']],
        [
          '+',
          'I',
          "I'm going to play football tomorrow.",
          'Yarın futbol oynayacağım.',
          ['I will play football tomorrow.']
        ],
        ['-', '3s', "He won't come.", 'O gelmeyecek.', ["He isn't going to come."]],
        ['?', 'you', 'Are you going to cook?', 'Yemek yapacak mısın?', ['Will you cook?']],
        [
          '+',
          'pl',
          "We're going to watch a film.",
          'Bir film izleyeceğiz.',
          ['We will watch a film.']
        ],
        ['+', 'I', "I'll call you later.", 'Seni sonra ararım.', ["I'm going to call you later."]],
        ['-', 'pl', "We aren't going to stay.", 'Kalmayacağız.', ["We won't stay."]],
        ['-', 'I', "I won't be late.", 'Geç kalmayacağım.', ["I'm not going to be late."]],
        [
          '?',
          'you',
          'Will you help me?',
          'Bana yardım edecek misin?',
          ['Are you going to help me?']
        ],
        ['?', 'pl', 'Are we going to eat?', 'Yemek yiyecek miyiz?', ['Will we eat?']],
        [
          '+',
          'I',
          "I'm going to visit my friend.",
          'Arkadaşımı ziyaret edeceğim.',
          ['I will visit my friend.']
        ],
        ['+', '3s', "He'll be late.", 'O geç kalacak.', ["He's going to be late."]],
        [
          '+',
          'pl',
          "They're going to buy a house.",
          'Onlar ev alacak.',
          ['They will buy a house.']
        ],
        ['+', 'I', "I'll take a taxi.", 'Taksiye bineceğim.', ["I'm going to take a taxi."]],
        [
          '-',
          '3s',
          "She won't be at home.",
          'O evde olmayacak.',
          ["She isn't going to be at home."]
        ],
        ['-', 'I', "I'm not going to watch it.", 'Onu izlemeyeceğim.', ["I won't watch it."]],
        [
          '-',
          'pl',
          "They won't come tomorrow.",
          'Onlar yarın gelmeyecek.',
          ["They aren't going to come tomorrow."]
        ],
        [
          '-',
          'you',
          "You won't need a coat.",
          'Monta ihtiyacın olmayacak.',
          ["You aren't going to need a coat."]
        ],
        ['?', 'you', 'Will you call me?', 'Beni arayacak mısın?', ['Are you going to call me?']],
        ['?', '3s', 'Is he going to come?', 'O gelecek mi?', ['Will he come?']],
        [
          '?',
          'pl',
          'Will they stay here?',
          'Onlar burada kalacak mı?',
          ['Are they going to stay here?']
        ],
        [
          '?',
          'you',
          'Are you going to work tomorrow?',
          'Yarın çalışacak mısın?',
          ['Will you work tomorrow?']
        ]
      ]
    },
    {
      g: 'haveto',
      name: 'have to',
      tr: 'zorunda olmak, gerekmek',
      cefr: 'A2',
      lines: [
        ['+', '3s', 'She has to work today.', 'O bugün çalışmak zorunda.'],
        ['-', 'I', "I don't have to work tomorrow.", 'Yarın çalışmak zorunda değilim.'],
        ['?', '3s', 'Does she have to wait?', 'Onun beklemesi gerekiyor mu?'],
        ['+', 'I', 'I have to go.', 'Gitmem lazım.'],
        ['-', '3s', "He doesn't have to come.", 'Onun gelmesi gerekmiyor.'],
        ['?', 'you', 'Do you have to go now?', 'Şimdi gitmek zorunda mısın?'],
        ['+', 'pl', 'We have to leave early.', 'Erken çıkmamız lazım.'],
        ['+', 'you', 'You have to pay here.', 'Burada ödemen gerekiyor.'],
        ['-', 'you', "You don't have to wait.", 'Beklemen gerekmiyor.'],
        ['-', 'pl', "We don't have to hurry.", 'Acele etmemize gerek yok.'],
        ['?', 'I', 'Do I have to pay now?', 'Şimdi ödemem gerekiyor mu?'],
        ['?', 'pl', 'Do we have to change trains?', 'Tren değiştirmemiz gerekiyor mu?'],
        ['+', '3s', 'He has to get up early.', 'O erken kalkmak zorunda.'],
        ['+', 'I', 'I have to call my boss.', 'Patronumu aramam lazım.'],
        ['+', 'you', 'You have to wait here.', 'Burada beklemen gerekiyor.'],
        ['+', 'pl', 'We have to buy tickets.', 'Bilet almamız lazım.'],
        [
          '-',
          '3s',
          "She doesn't have to work on Saturday.",
          'Onun cumartesi çalışması gerekmiyor.'
        ],
        ['-', 'I', "I don't have to go to work today.", 'Bugün işe gitmem gerekmiyor.'],
        ['-', 'pl', "They don't have to pay.", 'Onların ödemesi gerekmiyor.'],
        ['-', 'you', "You don't have to come.", 'Gelmen gerekmiyor.'],
        ['?', '3s', 'Does he have to go now?', 'Onun şimdi gitmesi gerekiyor mu?'],
        ['?', 'you', 'Do you have to work today?', 'Bugün çalışmak zorunda mısın?'],
        ['?', 'I', 'Do I have to show my passport?', 'Pasaportumu göstermem gerekiyor mu?'],
        ['?', 'pl', 'Do we have to wait long?', 'Uzun süre beklememiz gerekiyor mu?']
      ]
    },
    {
      g: 'should',
      name: 'should',
      tr: 'yapmalı (tavsiye)',
      cefr: 'A2',
      lines: [
        ['+', '3s', 'She should see a doctor.', 'O doktora görünmeli.'],
        ['-', 'you', "You shouldn't drive.", 'Araba kullanmamalısın.'],
        ['?', 'I', 'Should I call him?', 'Onu aramalı mıyım?'],
        ['+', 'you', 'You should rest.', 'Dinlenmelisin.'],
        ['-', 'I', "I shouldn't eat this.", 'Bunu yememeliyim.'],
        ['?', 'pl', 'Should we wait?', 'Beklemeli miyiz?'],
        ['+', 'I', 'I should go home.', 'Eve gitmeliyim.'],
        ['+', 'pl', 'We should ask him.', 'Ona sormalıyız.'],
        ['-', '3s', "He shouldn't work so much.", 'O bu kadar çok çalışmamalı.'],
        ['-', 'pl', "We shouldn't be late.", 'Geç kalmamalıyız.'],
        ['?', 'I', 'Should I take a taxi?', 'Taksiye binmeli miyim?'],
        ['?', '3s', 'Should she stay at home?', 'O evde kalmalı mı?'],
        ['+', '3s', 'He should drink more water.', 'O daha çok su içmeli.'],
        ['+', 'you', 'You should try the soup.', 'Çorbayı denemelisin.'],
        ['+', 'I', 'I should sleep early.', 'Erken uyumalıyım.'],
        ['+', 'pl', 'We should leave now.', 'Şimdi çıkmalıyız.'],
        ['-', 'you', "You shouldn't eat so much sugar.", 'Bu kadar çok şeker yememelisin.'],
        ['-', '3s', "She shouldn't drive tonight.", 'O bu gece araba kullanmamalı.'],
        ['-', 'I', "I shouldn't drink coffee at night.", 'Gece kahve içmemeliyim.'],
        ['-', 'pl', "They shouldn't wait.", 'Onlar beklememeli.'],
        ['?', 'I', 'Should I bring anything?', 'Bir şey getirmeli miyim?'],
        ['?', 'pl', 'Should we take a taxi?', 'Taksiye binmeli miyiz?'],
        ['?', '3s', 'Should he call the doctor?', 'O doktoru aramalı mı?'],
        ['?', 'I', 'Should I wait here?', 'Burada beklemeli miyim?']
      ]
    },
    {
      g: 'pp',
      name: 'Present perfect',
      tr: 'hiç, henüz, -dır beri',
      cefr: 'B1',
      lines: [
        ['+', '3s', 'She has just arrived.', 'O az önce geldi.', ['She just arrived.']],
        ['-', 'I', "I haven't eaten yet.", 'Henüz yemek yemedim.'],
        ['?', 'you', 'Have you ever been to Paris?', "Hiç Paris'e gittin mi?"],
        ['+', 'I', "I've been to London before.", "Daha önce Londra'da bulundum."],
        ['-', '3s', "He hasn't called yet.", 'O henüz aramadı.'],
        ['?', '3s', 'Has she ever been to Turkey?', "O hiç Türkiye'ye geldi mi?"],
        ['+', 'pl', "We've lived here for ten years.", 'On yıldır burada yaşıyoruz.'],
        ['+', 'I', "I've lost my keys.", 'Anahtarlarımı kaybettim.', ['I lost my keys.']],
        ['-', 'pl', "We haven't met before.", 'Daha önce tanışmadık.'],
        ['-', 'I', "I haven't seen it yet.", 'Onu henüz görmedim.'],
        ['?', 'you', 'How long have you lived here?', 'Ne kadar zamandır burada yaşıyorsun?'],
        ['?', 'you', 'Have you finished?', 'Bitirdin mi?', ['Did you finish?']],
        ['+', '3s', 'He has lost his phone.', 'O telefonunu kaybetti.', ['He lost his phone.']],
        ['+', 'I', "I've finished my work.", 'İşimi bitirdim.', ['I finished my work.']],
        ['+', 'pl', "They've just arrived.", 'Onlar az önce geldi.', ['They just arrived.']],
        ['+', 'I', "I've known him for five years.", 'Onu beş yıldır tanıyorum.'],
        ['-', '3s', "She hasn't eaten yet.", 'O henüz yemek yemedi.'],
        ['-', 'I', "I've never been to Japan.", "Hiç Japonya'ya gitmedim."],
        ['-', 'pl', "We haven't finished yet.", 'Henüz bitirmedik.'],
        ['-', '3s', "He hasn't called me yet.", 'O beni henüz aramadı.'],
        ['?', 'you', 'Have you ever eaten sushi?', 'Hiç suşi yedin mi?'],
        ['?', '3s', 'Has she called you yet?', 'O seni henüz aradı mı?', ['Did she call you yet?']],
        ['?', 'pl', 'Have they finished?', 'Onlar bitirdi mi?', ['Did they finish?']],
        ['?', 'you', 'How long have you worked here?', 'Ne kadar zamandır burada çalışıyorsun?']
      ]
    },
    {
      g: 'cond1',
      name: 'If … will',
      tr: 'koşul (-se … -r)',
      cefr: 'B1',
      lines: [
        ['+', '3s', "If she calls, I'll tell you.", 'O ararsa sana söylerim.'],
        ['-', '3s', "If he doesn't come, we'll start.", 'O gelmezse başlarız.'],
        ['?', 'you', 'What will you do if it rains?', 'Yağmur yağarsa ne yapacaksın?'],
        ['+', 'I', "If it rains, I'll stay home.", 'Yağmur yağarsa evde kalırım.'],
        ['-', 'I', "If I'm late, don't wait.", 'Geç kalırsam bekleme.'],
        ['?', '3s', 'Will she come if I ask?', 'Sorarsam o gelir mi?'],
        ['+', 'pl', "If we leave now, we'll be on time.", 'Şimdi çıkarsak zamanında oluruz.'],
        ['+', 'you', 'If you need help, call me.', 'Yardıma ihtiyacın olursa beni ara.'],
        ['-', 'pl', "If we don't hurry, we'll miss the train.", 'Acele etmezsek treni kaçırırız.'],
        ['-', 'you', "If you're not busy, let's talk.", 'Meşgul değilsen konuşalım.'],
        ['?', 'pl', "What will we do if it's closed?", 'Kapalıysa ne yapacağız?'],
        ['?', 'I', 'Can I go if I finish early?', 'Erken bitirirsem gidebilir miyim?'],
        ['+', 'I', "If I have time, I'll call you.", 'Vaktim olursa seni ararım.'],
        ['+', '3s', "If he comes, we'll eat together.", 'O gelirse birlikte yeriz.'],
        ['+', 'pl', "If they ask, I'll tell them.", 'Onlar sorarsa onlara söylerim.'],
        ['+', 'you', "If you're tired, sit down.", 'Yorgunsan otur.'],
        ['-', 'I', "If I don't sleep, I'll be tired.", 'Uyumazsam yorgun olurum.'],
        ['-', '3s', "If she doesn't call, I'll call her.", 'O aramazsa ben onu ararım.'],
        ['-', 'you', "If you don't hurry, you'll be late.", 'Acele etmezsen geç kalırsın.'],
        ['-', 'pl', "If it doesn't rain, we'll go out.", 'Yağmur yağmazsa dışarı çıkarız.'],
        ['?', 'you', 'Will you come if I invite you?', 'Seni davet edersem gelir misin?'],
        ['?', '3s', 'What will he do if he loses his job?', 'İşini kaybederse ne yapacak?'],
        ['?', 'pl', "Will they wait if we're late?", 'Geç kalırsak onlar bekler mi?'],
        [
          '?',
          'I',
          'Can I call you if I have a problem?',
          'Bir sorunum olursa seni arayabilir miyim?'
        ]
      ]
    }
  ];

  const FORM_NAME = { '+': 'olumlu', '-': 'olumsuz', '?': 'soru' };
  const CEFR = ['A1', 'A2', 'B1'];
  // Isınma: önce duyup tekrar edilen çok basit cümleler (seviye testinin başı); her seferinde 3'ü seçilir.
  const WARM = [
    'I play football.',
    "I'm tired.",
    'I can swim.',
    'We are ready.',
    "It's raining.",
    "I'm sick.",
    'He was late.',
    'I can cook pasta.'
  ];

  // Seviye testinin son bölümü: duyup tekrar etme, cümleler giderek uzar (elicited imitation;
  // Erlam 2006, Yan vd. 2016). Ölçü: doğru tekrar edilebilen en uzun cümle. Cümleler katalogda yok.
  // Her uzunlukta birkaç seçenek; test her seferinde birini seçer (aynı sıra tekrar etmesin).
  const IMITATE = [
    ['I like coffee.', 'We love music.', 'They sell bread.'],
    ['She works in a bank.', 'They live near the sea.', 'My father reads the newspaper.'],
    [
      'We are going to the cinema.',
      'He walks to work every day.',
      'I bought a new phone yesterday.'
    ],
    [
      "I didn't see him at the party.",
      'My sister lives in a big city.',
      'We had dinner at a nice restaurant.'
    ],
    [
      'Can you tell me where the station is?',
      'She is looking for a cheaper hotel room.',
      'Do you know what time the shop opens?'
    ],
    [
      'My brother has been living in London for two years.',
      'I have never seen such a beautiful beach before.',
      'We are going to visit our grandparents next weekend.'
    ],
    [
      'If the weather is nice tomorrow, we will go to the beach.',
      'I would like to book a table for four people tonight.',
      'She told me that she was going to change her job.'
    ],
    [
      'I would have called you yesterday if I had known about the meeting.',
      'The train was late, so we missed the beginning of the film.',
      'Could you please tell me how long it takes to get to the airport?'
    ]
  ];

  return { STRUCTS, FORM_NAME, CEFR, WARM, IMITATE };
});
