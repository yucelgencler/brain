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
        ['?', '3s', 'Is the hotel near?', 'Otel yakın mı?']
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
        ['?', '3s', 'Does he work on Saturdays?', 'O cumartesi günleri çalışır mı?']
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
        ['?', '3s', 'Is he working now?', 'O şu an çalışıyor mu?']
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
        ['?', 'you', 'Can you speak slowly?', 'Yavaş konuşabilir misin?']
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
        ['?', '3s', 'Was it cold?', 'Hava soğuk muydu?']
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
        ['?', '3s', 'Did he read the news?', 'O haberleri okudu mu?']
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
        ['?', 'pl', 'Are we going to eat?', 'Yemek yiyecek miyiz?', ['Will we eat?']]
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
        ['?', 'pl', 'Do we have to change trains?', 'Tren değiştirmemiz gerekiyor mu?']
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
        ['?', '3s', 'Should she stay at home?', 'O evde kalmalı mı?']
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
        ['?', 'you', 'Have you finished?', 'Bitirdin mi?', ['Did you finish?']]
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
        ['?', 'I', 'Can I go if I finish early?', 'Erken bitirirsem gidebilir miyim?']
      ]
    }
  ];

  const FORM_NAME = { '+': 'olumlu', '-': 'olumsuz', '?': 'soru' };
  const CEFR = ['A1', 'A2', 'B1'];
  // Isınma: önce duyup tekrar edilen çok basit cümleler (seviye testinin başı).
  const WARM = ['I play football.', "I'm tired.", 'I can swim.'];

  // Seviye testinin son bölümü: duyup tekrar etme, cümleler giderek uzar (elicited imitation;
  // Erlam 2006, Yan vd. 2016). Ölçü: doğru tekrar edilebilen en uzun cümle. Cümleler katalogda yok.
  const IMITATE = [
    'I like coffee.',
    'She works in a bank.',
    'We are going to the cinema.',
    "I didn't see him at the party.",
    'Can you tell me where the station is?',
    'My brother has been living in London for two years.',
    'If the weather is nice tomorrow, we will go to the beach.',
    'I would have called you yesterday if I had known about the meeting.'
  ];

  return { STRUCTS, FORM_NAME, CEFR, WARM, IMITATE };
});
