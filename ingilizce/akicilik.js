// Yolda İngilizce — Hızlı konuşma: bildiğin cümleleri hızlı ve kolay çıkarabilmek.
// Sorun yeni şey öğrenmek değil; anlamaktan konuşmaya geçerken takılmak. Dört aşama:
//   1 Isın     — cümle görünür ve okunur, aynen söylersin (ağız, ritim)
//   2 Hatırla  — cümle birkaç saniye görünür, kaybolur; bakmadan söylersin (kafanda yeniden kurmak)
//   3 Çıkar    — yalnız Türkçesi; birkaç saniye içinde İngilizce söylersin (anlamdan konuşmaya)
//   4 Değiştir — cümle + küçük bir komut ("she ile"); dönüştürüp söylersin (bildiğini yeni cümlelere yaymak)
// Her satır: [İngilizce, Türkçe, [komut, dönüşmüş cümle], [komut, dönüşmüş cümle]]
(function (root, factory) {
  if (typeof module === 'object' && module.exports)
    module.exports = factory(require('./kaliplar.js'));
  else root.YI_FLU = factory(root.YI_GRAM);
})(this, function (GRAM) {
  'use strict';

  const PHASES = [
    { n: 1, name: 'Isın', how: 'Dinle ve aynen söyle' },
    { n: 2, name: 'Hatırla', how: 'Cümle kaybolunca bakmadan söyle' },
    { n: 3, name: 'Çıkar', how: 'Türkçesinden İngilizce söyle' },
    { n: 4, name: 'Değiştir', how: 'Komuta göre değiştirip söyle' }
  ];

  const RAW = [
    {
      key: 'intro',
      emoji: '👋',
      title: 'Tanışma',
      lines: [
        ['How are you?', 'Nasılsın?', ['she ile', 'How is she?'], ['geçmiş', 'How were you?']],
        [
          "I'm fine, thanks.",
          'İyiyim, teşekkürler.',
          ['we ile', "We're fine, thanks."],
          ['she ile', "She's fine, thanks."]
        ],
        [
          "What's your name?",
          'Adın ne?',
          ['his ile', "What's his name?"],
          ['her ile', "What's her name?"]
        ],
        ['Me too.', 'Ben de.', ['olumsuz', 'Me neither.'], ['you ile', 'You too.']],
        [
          'Good morning.',
          'Günaydın.',
          ['akşam', 'Good evening.'],
          ['öğleden sonra', 'Good afternoon.']
        ],
        [
          'Have a nice day.',
          'İyi günler.',
          ['hafta sonu', 'Have a nice weekend.'],
          ['akşam', 'Have a nice evening.']
        ],
        [
          'Nice to meet you.',
          'Tanıştığımıza memnun oldum.',
          ['cevap (too)', 'Nice to meet you too.'],
          ['ayrılırken (geçmiş)', 'It was nice to meet you.']
        ],
        [
          "I'm from Turkey.",
          'Türkiyeliyim.',
          ['she ile', "She's from Turkey."],
          ['soru yap (you, where)', 'Where are you from?']
        ],
        [
          'I live in Istanbul.',
          'İstanbul’da yaşıyorum.',
          ['geçmiş', 'I lived in Istanbul.'],
          ['soru yap (you, where)', 'Where do you live?']
        ],
        [
          "I'm a software developer.",
          'Yazılım geliştiriciyim.',
          ['she ile', "She's a software developer."],
          ['soru yap (you, what)', 'What do you do?']
        ],
        [
          'I work for a small company.',
          'Küçük bir şirkette çalışıyorum.',
          ['büyük ile', 'I work for a big company.'],
          ['we ile', 'We work for a small company.']
        ],
        [
          "My English isn't very good yet.",
          'İngilizcem henüz çok iyi değil.',
          ['olumlu (getting better)', 'My English is getting better.'],
          ['her ile', "Her English isn't very good yet."]
        ],
        [
          'I like reading and walking.',
          'Okumayı ve yürümeyi severim.',
          ['he ile', 'He likes reading and walking.'],
          ['soru yap (you, what)', 'What do you like doing?']
        ],
        [
          'This is my first time here.',
          'Buraya ilk gelişim.',
          ['ikinci', 'This is my second time here.'],
          ['soru yap (your)', 'Is this your first time here?']
        ],
        [
          "I'm here for a trade fair.",
          'Bir fuar için buradayım.',
          ['tatil ile', "I'm here on holiday."],
          ['we ile', "We're here for a trade fair."]
        ],
        [
          'Let me introduce my colleague.',
          'Size iş arkadaşımı tanıtayım.',
          ['müdür ile', 'Let me introduce my manager.'],
          ['soru (can I)', 'Can I introduce my colleague?']
        ],
        [
          'How long have you been here?',
          'Ne zamandır buradasın?',
          ['she ile', 'How long has she been here?'],
          ['yaşamak ile', 'How long have you lived here?']
        ],
        [
          'See you later.',
          'Sonra görüşürüz.',
          ['yarın ile', 'See you tomorrow.'],
          ['pazartesi ile', 'See you on Monday.']
        ]
      ]
    },
    {
      key: 'food',
      emoji: '☕',
      title: 'Yemek ve içecek',
      lines: [
        [
          'The menu, please.',
          'Menü lütfen.',
          ['hesap', 'The bill, please.'],
          ['su', 'Water, please.']
        ],
        [
          'No sugar, please.',
          'Şekersiz lütfen.',
          ['süt', 'No milk, please.'],
          ['olumlu (with)', 'With sugar, please.']
        ],
        [
          "It's very good.",
          'Çok güzel.',
          ['geçmiş', 'It was very good.'],
          ['olumsuz', "It's not very good."]
        ],
        [
          'Table for one.',
          'Bir kişilik masa.',
          ['iki', 'Table for two.'],
          ['soru', 'A table for one?']
        ],
        [
          "I'm hungry.",
          'Acıktım.',
          ['susadım (thirsty)', "I'm thirsty."],
          ['geçmiş', 'I was hungry.']
        ],
        [
          'Just water, please.',
          'Sadece su lütfen.',
          ['kahve', 'Just coffee, please.'],
          ['çay', 'Just tea, please.']
        ],
        [
          'A table for two, please.',
          'İki kişilik masa lütfen.',
          ['dört kişi', 'A table for four, please.'],
          ['soru yap', 'Do you have a table for two?']
        ],
        [
          'Can I see the menu, please?',
          'Menüyü görebilir miyim?',
          ['we ile', 'Can we see the menu, please?'],
          ['şarap listesi ile', 'Can I see the wine list, please?']
        ],
        [
          "I'll have the soup.",
          'Çorba alayım.',
          ['salata ile', "I'll have the salad."],
          ['we ile', "We'll have the soup."]
        ],
        [
          'What do you recommend?',
          'Ne önerirsiniz?',
          ['tatlı için', 'What do you recommend for dessert?'],
          ['daha kibar', 'What would you recommend?']
        ],
        [
          'Is it spicy?',
          'Acı mı?',
          ['çok', 'Is it very spicy?'],
          ['olumsuz cümle', "It isn't spicy."]
        ],
        [
          "I'm allergic to nuts.",
          'Kuruyemişe alerjim var.',
          ['he ile', "He's allergic to nuts."],
          ['süt ile', "I'm allergic to milk."]
        ],
        [
          'Could I have some more bread?',
          'Biraz daha ekmek alabilir miyim?',
          ['su ile', 'Could I have some more water?'],
          ['we ile', 'Could we have some more bread?']
        ],
        [
          'This is delicious.',
          'Bu çok lezzetli.',
          ['geçmiş', 'That was delicious.'],
          ['olumsuz', "This isn't very good."]
        ],
        [
          'Can we have the bill, please?',
          'Hesabı alabilir miyiz?',
          ['I ile', 'Can I have the bill, please?'],
          ['daha kibar', 'Could we have the bill, please?']
        ],
        [
          'Is service included?',
          'Servis dahil mi?',
          ['vergi ile', 'Is tax included?'],
          ['olumlu cümle', 'Service is included.']
        ],
        [
          "I'd like it without onions.",
          'Soğansız istiyorum.',
          ['sarımsak ile', "I'd like it without garlic."],
          ['ekstra peynirli', "I'd like it with extra cheese."]
        ],
        [
          'Two coffees to go, please.',
          'Götürmek üzere iki kahve lütfen.',
          ['burada', 'Two coffees for here, please.'],
          ['bir çay ile', 'One tea to go, please.']
        ]
      ]
    },
    {
      key: 'travel',
      emoji: '✈️',
      title: 'Seyahat ve yol',
      lines: [
        ['Where is it?', 'Nerede?', ['çoğul', 'Where are they?'], ['geçmiş', 'Where was it?']],
        [
          'How much is it?',
          'Ne kadar?',
          ['çoğul', 'How much are they?'],
          ['geçmiş', 'How much was it?']
        ],
        [
          'One ticket, please.',
          'Bir bilet lütfen.',
          ['iki', 'Two tickets, please.'],
          ['soru (can I have)', 'Can I have one ticket?']
        ],
        ['Is it far?', 'Uzak mı?', ['yakın', 'Is it near?'], ['olumlu cümle', "It's far."]],
        ['Turn left.', 'Sola dön.', ['sağ', 'Turn right.'], ['düz git', 'Go straight on.']],
        [
          'Stop here, please.',
          'Burada durun lütfen.',
          ['orada', 'Stop there, please.'],
          ['bekle (wait)', 'Wait here, please.']
        ],
        [
          'Where is the train station?',
          'Tren istasyonu nerede?',
          ['otobüs durağı ile', 'Where is the bus stop?'],
          ['çoğul (toilets)', 'Where are the toilets?']
        ],
        [
          'How do I get to the airport?',
          'Havalimanına nasıl giderim?',
          ['şehir merkezi ile', 'How do I get to the city centre?'],
          ['we ile', 'How do we get to the airport?']
        ],
        [
          'A return ticket, please.',
          'Gidiş-dönüş bir bilet lütfen.',
          ['tek yön', 'A single ticket, please.'],
          ['iki tane', 'Two return tickets, please.']
        ],
        [
          'What time does the train leave?',
          'Tren saat kaçta kalkıyor?',
          ['varmak (arrive)', 'What time does the train arrive?'],
          ['otobüs ile', 'What time does the bus leave?']
        ],
        [
          'Is this seat free?',
          'Bu koltuk boş mu?',
          ['çoğul', 'Are these seats free?'],
          ['olumlu cümle', 'This seat is free.']
        ],
        [
          'I have a reservation.',
          'Rezervasyonum var.',
          ['we ile', 'We have a reservation.'],
          ['soru yap (you)', 'Do you have a reservation?']
        ],
        [
          'My flight is delayed.',
          'Uçuşum rötarlı.',
          ['iptal ile', 'My flight is cancelled.'],
          ['geçmiş', 'My flight was delayed.']
        ],
        [
          'Could you call a taxi for me?',
          'Bana bir taksi çağırır mısınız?',
          ['us ile', 'Could you call a taxi for us?'],
          ['can ile', 'Can you call a taxi for me?']
        ],
        [
          'How far is it from here?',
          'Buradan ne kadar uzak?',
          ['otel ile', 'How far is the hotel from here?'],
          ['ne kadar sürer', 'How long does it take from here?']
        ],
        [
          "I'm here on business.",
          'İş için buradayım.',
          ['tatil ile', "I'm here on holiday."],
          ['we ile', "We're here on business."]
        ],
        [
          'Can I leave my bag here?',
          'Çantamı burada bırakabilir miyim?',
          ['we ile', 'Can we leave our bags here?'],
          ['ceket ile', 'Can I leave my coat here?']
        ],
        [
          "I've lost my passport.",
          'Pasaportumu kaybettim.',
          ['cüzdan ile', "I've lost my wallet."],
          ['she ile', "She's lost her passport."]
        ]
      ]
    },
    {
      key: 'want',
      emoji: '🙋',
      title: 'Rica ve istek',
      lines: [
        [
          'Yes, please.',
          'Evet, lütfen.',
          ['olumsuz', 'No, thank you.'],
          ['kesinlikle', 'Yes, of course.']
        ],
        [
          'Just a moment, please.',
          'Bir dakika lütfen.',
          ['iki dakika', 'Just two minutes, please.'],
          ['soru (can you wait)', 'Can you wait a moment?']
        ],
        [
          'Can I help you?',
          'Yardım edebilir miyim?',
          ['we ile', 'Can we help you?'],
          ['daha kibar', 'May I help you?']
        ],
        [
          'One more, please.',
          'Bir tane daha lütfen.',
          ['iki', 'Two more, please.'],
          ['soru (can I have)', 'Can I have one more?']
        ],
        [
          'Not now, thanks.',
          'Şimdi değil, teşekkürler.',
          ['belki sonra', 'Maybe later, thanks.'],
          ['olumlu', 'Now, please.']
        ],
        [
          "That's fine.",
          'Olur, sorun değil.',
          ['olumsuz', "That's not fine."],
          ['geçmiş', 'That was fine.']
        ],
        [
          "I'd like a cup of tea.",
          'Bir fincan çay istiyorum.',
          ['kahve ile', "I'd like a cup of coffee."],
          ['soru yap (you)', 'Would you like a cup of tea?']
        ],
        [
          'Can I have some water?',
          'Biraz su alabilir miyim?',
          ['menü ile', 'Can I have the menu?'],
          ['we ile', 'Can we have some water?']
        ],
        [
          'I want to go home.',
          'Eve gitmek istiyorum.',
          ['olumsuz', "I don't want to go home."],
          ['she ile', 'She wants to go home.']
        ],
        [
          'I need some help.',
          'Biraz yardıma ihtiyacım var.',
          ['olumsuz', "I don't need any help."],
          ['soru yap (you)', 'Do you need any help?']
        ],
        [
          'Can you help me, please?',
          'Bana yardım edebilir misiniz?',
          ['daha kibar', 'Could you help me, please?'],
          ['him ile', 'Can you help him, please?']
        ],
        [
          'I want to learn English.',
          'İngilizce öğrenmek istiyorum.',
          ['geçmiş', 'I wanted to learn English.'],
          ['she ile', 'She wants to learn English.']
        ],
        [
          "I'd like the chicken, please.",
          'Tavuk alayım lütfen.',
          ['balık ile', "I'd like the fish, please."],
          ['we ile', "We'd like the chicken, please."]
        ],
        [
          'Can I pay by card?',
          'Kartla ödeyebilir miyim?',
          ['nakit ile', 'Can I pay in cash?'],
          ['we ile', 'Can we pay by card?']
        ],
        [
          "I don't want any sugar.",
          'Şeker istemiyorum.',
          ['olumlu', 'I want some sugar.'],
          ['he ile', "He doesn't want any sugar."]
        ],
        [
          'Do you want something to drink?',
          'Bir şey içmek ister misin?',
          ['yemek ile', 'Do you want something to eat?'],
          ['daha kibar', 'Would you like something to drink?']
        ],
        [
          'I need to make a phone call.',
          'Bir telefon etmem gerekiyor.',
          ['geçmiş', 'I needed to make a phone call.'],
          ['soru yap (you)', 'Do you need to make a phone call?']
        ],
        [
          "I'd like to sit by the window.",
          'Pencere kenarında oturmak istiyorum.',
          ['we ile', "We'd like to sit by the window."],
          ['soru yap (you)', 'Would you like to sit by the window?']
        ]
      ]
    },
    {
      key: 'plan',
      emoji: '📅',
      title: 'Planlar',
      lines: [
        [
          "I'll be there.",
          'Orada olacağım.',
          ['olumsuz', "I won't be there."],
          ['soru yap (you)', 'Will you be there?']
        ],
        [
          'Maybe tomorrow.',
          'Belki yarın.',
          ['bugün', 'Maybe today.'],
          ['gelecek hafta', 'Maybe next week.']
        ],
        [
          "I'll call you.",
          'Seni ararım.',
          ['olumsuz', "I won't call you."],
          ['she ile', "She'll call you."]
        ],
        [
          "Let's go!",
          'Hadi gidelim!',
          ['soru (shall we)', 'Shall we go?'],
          ['olumsuz', "Let's not go."]
        ],
        [
          "I'm ready.",
          'Hazırım.',
          ['olumsuz', "I'm not ready."],
          ['soru yap (you)', 'Are you ready?']
        ],
        [
          "I'll call you tomorrow.",
          'Yarın seni ararım.',
          ['olumsuz', "I won't call you tomorrow."],
          ['soru yap (you → me)', 'Will you call me tomorrow?']
        ],
        [
          "I'm going to visit my parents.",
          'Annemi babamı ziyaret edeceğim.',
          ['we ile', "We're going to visit our parents."],
          ['olumsuz', "I'm not going to visit my parents."]
        ],
        [
          "We'll start at nine.",
          'Dokuzda başlayacağız.',
          ['onda', "We'll start at ten."],
          ['soru: ne zaman', 'When will we start?']
        ],
        [
          'It will be cold tomorrow.',
          'Yarın hava soğuk olacak.',
          ['sıcak ile', 'It will be hot tomorrow.'],
          ['olumsuz', "It won't be cold tomorrow."]
        ],
        [
          "I'm going to work from home today.",
          'Bugün evden çalışacağım.',
          ['yarın ile', "I'm going to work from home tomorrow."],
          ['she ile', "She's going to work from home today."]
        ],
        [
          "I'll send you an email.",
          'Sana bir e-posta göndereceğim.',
          ['mesaj ile', "I'll send you a message."],
          ['olumsuz', "I won't send you an email."]
        ],
        [
          'What are you going to do this weekend?',
          'Bu hafta sonu ne yapacaksın?',
          ['yarın ile', 'What are you going to do tomorrow?'],
          ['she ile', 'What is she going to do this weekend?']
        ],
        [
          'I think it will rain.',
          'Bence yağmur yağacak.',
          ['olumsuz', "I don't think it will rain."],
          ['kar ile', 'I think it will snow.']
        ],
        [
          "I'll be back in five minutes.",
          'Beş dakikaya dönerim.',
          ['on dakika', "I'll be back in ten minutes."],
          ['we ile', "We'll be back in five minutes."]
        ],
        [
          "We're going to have a meeting.",
          'Bir toplantı yapacağız.',
          ['soru yap', 'Are we going to have a meeting?'],
          ['geçmiş', 'We had a meeting.']
        ],
        [
          "I'll help you.",
          'Sana yardım ederim.',
          ['teklif sorusu', 'Shall I help you?'],
          ['she ile', "She'll help you."]
        ],
        [
          "I'm not going to buy it.",
          'Onu almayacağım.',
          ['olumlu', "I'm going to buy it."],
          ['soru yap (you)', 'Are you going to buy it?']
        ]
      ]
    },
    {
      key: 'day',
      emoji: '🌅',
      title: 'Günlük hayat',
      lines: [
        [
          "I'm busy now.",
          'Şu an meşgulüm.',
          ['olumsuz', "I'm not busy now."],
          ['she ile', "She's busy now."]
        ],
        [
          "I'm at home.",
          'Evdeyim.',
          ['ofiste', "I'm at the office."],
          ['soru yap (you)', 'Are you at home?']
        ],
        ["I'm late.", 'Geç kaldım.', ['olumsuz', "I'm not late."], ['we ile', "We're late."]],
        [
          "It's cold today.",
          'Bugün hava soğuk.',
          ['sıcak', "It's hot today."],
          ['dün ile', 'It was cold yesterday.']
        ],
        [
          "I'm going home.",
          'Eve gidiyorum.',
          ['işe (to work)', "I'm going to work."],
          ['she ile', "She's going home."]
        ],
        [
          'I get up at seven.',
          'Yedide kalkarım.',
          ['she ile', 'She gets up at seven.'],
          ['dün ile', 'I got up at seven yesterday.']
        ],
        [
          'I drink coffee every morning.',
          'Her sabah kahve içerim.',
          ['çay ile', 'I drink tea every morning.'],
          ['olumsuz', "I don't drink coffee every morning."]
        ],
        [
          'I work from home on Fridays.',
          'Cumaları evden çalışırım.',
          ['he ile', 'He works from home on Fridays.'],
          ['soru yap (you)', 'Do you work from home on Fridays?']
        ],
        [
          'I usually start work at nine.',
          'Genelde dokuzda işe başlarım.',
          ['she ile', 'She usually starts work at nine.'],
          ['soru: ne zaman (you)', 'When do you usually start work?']
        ],
        [
          'I write code all day.',
          'Bütün gün kod yazarım.',
          ['dün ile', 'I wrote code all day yesterday.'],
          ['we ile', 'We write code all day.']
        ],
        [
          'I have lunch at one.',
          'Saat birde öğle yemeği yerim.',
          ['she ile', 'She has lunch at one.'],
          ['soru: ne zaman (you)', 'When do you have lunch?']
        ],
        [
          "I don't like long meetings.",
          'Uzun toplantıları sevmem.',
          ['olumlu, kısa ile', 'I like short meetings.'],
          ['he ile', "He doesn't like long meetings."]
        ],
        [
          'I go to bed at eleven.',
          'On birde yatarım.',
          ['dün ile', 'I went to bed at eleven yesterday.'],
          ['soru yap (you)', 'Do you go to bed at eleven?']
        ],
        [
          "I'm tired today.",
          'Bugün yorgunum.',
          ['olumsuz', "I'm not tired today."],
          ['dün ile', 'I was tired yesterday.']
        ],
        [
          'My office is near my house.',
          'Ofisim evime yakın.',
          ['uzak ile', 'My office is far from my house.'],
          ['soru yap (your)', 'Is your office near your house?']
        ],
        [
          'I read the news in the morning.',
          'Sabahları haberleri okurum.',
          ['she ile', 'She reads the news in the morning.'],
          ['olumsuz', "I don't read the news in the morning."]
        ],
        [
          'I walk for thirty minutes every day.',
          'Her gün otuz dakika yürürüm.',
          ['dün ile', 'I walked for thirty minutes yesterday.'],
          ['soru yap (you)', 'Do you walk every day?']
        ]
      ]
    },
    {
      key: 'ask',
      emoji: '❓',
      title: 'Soru sorma',
      lines: [
        [
          'What time is it?',
          'Saat kaç?',
          ['geçmiş', 'What time was it?'],
          ['toplantı ile', 'What time is the meeting?']
        ],
        [
          'Are you sure?',
          'Emin misin?',
          ['she ile', 'Is she sure?'],
          ['olumlu cümle', "I'm sure."]
        ],
        [
          'Where are you?',
          'Neredesin?',
          ['geçmiş', 'Where were you?'],
          ['she ile', 'Where is she?']
        ],
        [
          'Do you understand?',
          'Anlıyor musun?',
          ['she ile', 'Does she understand?'],
          ['geçmiş', 'Did you understand?']
        ],
        ['Is that OK?', 'Bu olur mu?', ['olumlu cümle', "That's OK."], ['geçmiş', 'Was that OK?']],
        [
          'What do you mean?',
          'Ne demek istiyorsun?',
          ['she ile', 'What does she mean?'],
          ['geçmiş', 'What did you mean?']
        ],
        [
          'Do you speak Turkish?',
          'Türkçe konuşuyor musun?',
          ['İngilizce ile', 'Do you speak English?'],
          ['she ile', 'Does she speak Turkish?']
        ],
        [
          'Where do you live?',
          'Nerede yaşıyorsun?',
          ['çalışmak ile', 'Where do you work?'],
          ['he ile', 'Where does he live?']
        ],
        [
          'What time is the meeting?',
          'Toplantı saat kaçta?',
          ['geçmiş', 'What time was the meeting?'],
          ['tren ile', 'What time is the train?']
        ],
        [
          'How much is this?',
          'Bu ne kadar?',
          ['çoğul', 'How much are these?'],
          ['bilet ile', 'How much is the ticket?']
        ],
        [
          'Can you say that again?',
          'Tekrar söyler misin?',
          ['daha kibar', 'Could you say that again?'],
          ['yavaşça ile', 'Can you say that more slowly?']
        ],
        [
          'Are you busy now?',
          'Şu an meşgul müsün?',
          ['she ile', 'Is she busy now?'],
          ['dün ile', 'Were you busy yesterday?']
        ],
        [
          'What do you do?',
          'Ne iş yapıyorsun?',
          ['she ile', 'What does she do?'],
          ['geçmiş', 'What did you do?']
        ],
        [
          'Do you have a pen?',
          'Kalemin var mı?',
          ['she ile', 'Does she have a pen?'],
          ['çoğul (keys)', 'Do you have the keys?']
        ],
        [
          'How was your day?',
          'Günün nasıl geçti?',
          ['hafta sonu ile', 'How was your weekend?'],
          ['she ile', 'How was her day?']
        ],
        [
          'Where is the nearest bank?',
          'En yakın banka nerede?',
          ['eczane ile', 'Where is the nearest pharmacy?'],
          ['çoğul (toilets)', 'Where are the toilets?']
        ],
        [
          'Did you sleep well?',
          'İyi uyudun mu?',
          ['she ile', 'Did she sleep well?'],
          ['her gece (şimdiki)', 'Do you sleep well?']
        ],
        [
          'Why are you here?',
          'Neden buradasın?',
          ['she ile', 'Why is she here?'],
          ['geçmiş', 'Why were you here?']
        ]
      ]
    },
    {
      key: 'work',
      emoji: '💼',
      title: 'İş ve toplantı',
      lines: [
        ['Good idea.', 'İyi fikir.', ['harika', 'Great idea.'], ['olumsuz', 'Not a good idea.']],
        ['I agree.', 'Katılıyorum.', ['olumsuz', "I don't agree."], ['she ile', 'She agrees.']],
        [
          'Let me check.',
          'Bir bakayım.',
          ['düşüneyim (think)', 'Let me think.'],
          ['soru (can I)', 'Can I check?']
        ],
        [
          'No problem.',
          'Sorun değil.',
          ['soru', 'Is that a problem?'],
          ['olumlu cümle', "That's a problem."]
        ],
        ['Of course.', 'Tabii ki.', ['olumsuz', 'Of course not.'], ['kısa (sure)', 'Sure.']],
        ["I'm not sure.", 'Emin değilim.', ['olumlu', "I'm sure."], ['she ile', "She's not sure."]],
        [
          'Sounds good.',
          'Kulağa iyi geliyor.',
          ['geçmiş', 'That sounded good.'],
          ['olumsuz', "That doesn't sound good."]
        ],
        [
          'I have a meeting at ten.',
          'Saat onda toplantım var.',
          ['she ile', 'She has a meeting at ten.'],
          ['soru yap (you)', 'Do you have a meeting at ten?']
        ],
        [
          'Can we talk later?',
          'Sonra konuşabilir miyiz?',
          ['yarın ile', 'Can we talk tomorrow?'],
          ['daha kibar', 'Could we talk later?']
        ],
        [
          "I'll send you the details.",
          'Sana ayrıntıları göndereceğim.',
          ['olumsuz', "I won't send you the details."],
          ['she ile', "She'll send you the details."]
        ],
        [
          "Let's start the meeting.",
          'Toplantıya başlayalım.',
          ['bitir (finish)', "Let's finish the meeting."],
          ['soru (shall we)', 'Shall we start the meeting?']
        ],
        [
          'Could you repeat that, please?',
          'Tekrar eder misiniz?',
          ['açıkla (explain)', 'Could you explain that, please?'],
          ['can ile', 'Can you repeat that, please?']
        ],
        [
          'I agree with you.',
          'Sana katılıyorum.',
          ['olumsuz', "I don't agree with you."],
          ['she ile', 'She agrees with you.']
        ],
        [
          'What do you think?',
          'Sen ne düşünüyorsun?',
          ['she ile', 'What does she think?'],
          ['geçmiş', 'What did you think?']
        ],
        [
          'The project is going well.',
          'Proje iyi gidiyor.',
          ['olumsuz', "The project isn't going well."],
          ['soru yap', 'Is the project going well?']
        ],
        [
          'We need more time.',
          'Daha fazla zamana ihtiyacımız var.',
          ['para ile', 'We need more money.'],
          ['olumsuz', "We don't need more time."]
        ],
        [
          "I'm working on a new app.",
          'Yeni bir uygulama üzerinde çalışıyorum.',
          ['we ile', "We're working on a new app."],
          ['geçmiş', 'I was working on a new app.']
        ],
        [
          'Can you send me an email?',
          'Bana bir e-posta gönderebilir misin?',
          ['daha kibar', 'Could you send me an email?'],
          ['mesaj ile', 'Can you send me a message?']
        ],
        [
          'The deadline is next Friday.',
          'Son teslim tarihi gelecek cuma.',
          ['pazartesi ile', 'The deadline is next Monday.'],
          ['soru yap (when)', 'When is the deadline?']
        ]
      ]
    },
    {
      key: 'problem',
      emoji: '🆘',
      title: 'Sorun çözme',
      lines: [
        [
          "I don't know.",
          'Bilmiyorum.',
          ['she ile', "She doesn't know."],
          ['geçmiş', "I didn't know."]
        ],
        [
          'Can you repeat that?',
          'Tekrar eder misin?',
          ['daha kibar', 'Could you repeat that?'],
          ['yavaşça', 'Can you say it slowly?']
        ],
        ["It's broken.", 'Bozuk.', ['geçmiş', 'It was broken.'], ['soru', 'Is it broken?']],
        [
          'Help me, please.',
          'Yardım edin lütfen.',
          ['us ile', 'Help us, please.'],
          ['soru (can you)', 'Can you help me?']
        ],
        [
          "Sorry, I'm late.",
          'Pardon, geç kaldım.',
          ['we ile', "Sorry, we're late."],
          ['geçmiş', 'Sorry, I was late.']
        ],
        [
          "Sorry, I don't understand.",
          'Pardon, anlamadım.',
          ['geçmiş', "Sorry, I didn't understand."],
          ['she ile', "Sorry, she doesn't understand."]
        ],
        [
          'Could you speak more slowly?',
          'Daha yavaş konuşur musunuz?',
          ['yüksek sesle (louder)', 'Could you speak louder?'],
          ['can ile', 'Can you speak more slowly?']
        ],
        [
          "My phone isn't working.",
          'Telefonum çalışmıyor.',
          ['Wi-Fi ile', "The Wi-Fi isn't working."],
          ['geçmiş', "My phone wasn't working."]
        ],
        [
          "I think there's a mistake.",
          'Sanırım bir hata var.',
          ['hesapta (on the bill)', "I think there's a mistake on the bill."],
          ['olumsuz', "I don't think there's a mistake."]
        ],
        [
          "I don't feel well.",
          'Kendimi iyi hissetmiyorum.',
          ['he ile', "He doesn't feel well."],
          ['geçmiş', "I didn't feel well."]
        ],
        [
          'Where is the nearest pharmacy?',
          'En yakın eczane nerede?',
          ['hastane ile', 'Where is the nearest hospital?'],
          ['yakında var mı (is there)', 'Is there a pharmacy near here?']
        ],
        ["I'm lost.", 'Kayboldum.', ['we ile', "We're lost."], ['soru yap (you)', 'Are you lost?']],
        [
          'The room is too cold.',
          'Oda çok soğuk.',
          ['sıcak ile', 'The room is too hot.'],
          ['soru yap', 'Is the room too cold?']
        ],
        [
          'I missed my train.',
          'Trenimi kaçırdım.',
          ['otobüs ile', 'I missed my bus.'],
          ['she ile', 'She missed her train.']
        ],
        [
          'Is there another way?',
          'Başka bir yol var mı?',
          ['olumlu', 'There is another way.'],
          ['seçenek (option)', 'Is there another option?']
        ],
        [
          "It doesn't matter.",
          'Önemli değil.',
          ['geçmiş', "It didn't matter."],
          ['soru yap', 'Does it matter?']
        ],
        [
          'Please call an ambulance.',
          'Lütfen ambulans çağırın.',
          ['taksi ile', 'Please call a taxi.'],
          ['daha kibar', 'Could you call an ambulance, please?']
        ]
      ]
    }
  ];

  function slug(s) {
    return s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // Konular gerçek hayattaki durum ve konuşma işlevlerine göre; sıra: sık kullanılan ve rahat olunan yerden başla.
  // Dilbilgisi (she, geçmiş, olumsuz…) her konunun içinde, 4. aşamanın dönüşümlerinde çalışılır.
  const ORDER = [
    'core',
    'intro',
    'want',
    'food',
    'travel',
    'ask',
    'day',
    'plan',
    'work',
    'problem'
  ];

  // Temel yapılar (kaliplar.js): her cümle yapı (g), biçim (f: + - ?), kişi (who) ve CEFR etiketli.
  // 4. aşama (Değiştir): aynı yapının başka bir biçimi, Türkçesiyle birlikte istenir
  // ("olumsuz · O kahve içmez.") — biçimler arasındaki farkı kurmak.
  if (GRAM)
    RAW.push({
      key: 'core',
      emoji: '🧱',
      title: 'Temel yapılar',
      lines: [],
      core: GRAM.STRUCTS.flatMap(S =>
        S.lines.map(([f, who, en, tr, alt], i) => {
          const pick = want => S.lines.find((l, j) => j !== i && want(l));
          const nextF = { '+': '-', '-': '?', '?': '+' }[f];
          const a = pick(l => l[0] === nextF) || pick(() => true);
          const b = pick(l => l[0] === f && l[1] !== who) || pick(l => l !== a);
          const tf = [a, b].map(l => ({
            cmd: `${GRAM.FORM_NAME[l[0]]} · ${l[3]}`,
            en: l[2],
            alt: l[4] || []
          }));
          return { en, tr, alt: alt || [], g: S.g, f, who, cefr: S.cefr, tf };
        })
      )
    });
  RAW.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));

  // Seviye cümle uzunluğundan: 2–3 kelime → 1, 4 → 2, 5 → 3, 6+ → 4 (bkz. TASARIM.md).
  function levelOf(en) {
    const w = en.split(/\s+/).filter(Boolean).length;
    return w <= 3 ? 1 : w === 4 ? 2 : w === 5 ? 3 : 4;
  }

  const TOPICS = RAW.map(t => ({
    key: t.key,
    emoji: t.emoji,
    title: t.title,
    items: t.core
      ? t.core.map(x => Object.assign({ id: t.key + ':' + slug(x.en), lvl: levelOf(x.en) }, x))
      : t.lines.map(([en, tr, ...tf]) => ({
          id: t.key + ':' + slug(en),
          lvl: levelOf(en),
          en,
          tr,
          alt: [],
          tf: tf.map(([cmd, to]) => ({ cmd, en: to, alt: [] }))
        }))
  }));

  // Bir turun soruları: konunun cümleleri karışık; 4. aşamada her cümlenin dönüşümlerinden biri (güne göre değişir).
  // k: konu içinde kısa anahtar (1–3. aşama: cümle sırası; 4. aşama: sıra × 2 + dönüşüm). Kaldığın yer bununla saklanır.
  function itemAt(topic, phase, k) {
    const it = topic.items[phase === 4 ? k >> 1 : k];
    if (!it) return null;
    const base = { k, p: phase, t: topic.key, base: it.id, lvl: it.lvl, tr: it.tr };
    if (phase !== 4)
      return Object.assign(base, { id: it.id, show: it.en, target: it.en, alt: it.alt });
    const t = it.tf[k & 1];
    return Object.assign(base, {
      id: it.id + '>' + slug(t.en),
      show: it.en,
      cmd: t.cmd,
      target: t.en,
      alt: t.alt
    });
  }

  // Başlangıç zorluğu (Elo, koç her cevapla düzeltir): yapının CEFR bandı + biçim (olumsuz / soru) + he/she + uzunluk.
  // Konu cümleleri: uzunluk seviyesine göre.
  function diffOf(it) {
    const band = { A1: 0.5, A2: 1.5, B1: 2.5 }[it.cefr] || 1;
    return (
      band +
      (it.f === '?' ? 0.3 : it.f === '-' ? 0.2 : 0) +
      (it.who === '3s' ? 0.2 : 0) +
      (it.lvl - 2) * 0.15
    );
  }
  // Koç için katalog ve cümle kimliğinden soru: [{ id, lvl, topic, en, d, (g, f, who, cefr | olay) }]
  const CATALOG = [];
  const WHERE = new Map();
  TOPICS.forEach(t =>
    t.items.forEach((it, i) => {
      CATALOG.push(
        it.g
          ? {
              id: it.id,
              lvl: it.lvl,
              topic: t.key,
              en: it.en,
              g: it.g,
              f: it.f,
              who: it.who,
              cefr: it.cefr,
              d: diffOf(it)
            }
          : { id: it.id, lvl: it.lvl, topic: t.key, en: it.en, d: it.lvl - 0.5, olay: t.title }
      );
      WHERE.set(it.id, { t, i });
    })
  );
  // n: 4. aşamada hangi dönüşümün geleceğini değiştirir (gün, sıra…)
  function itemFor(id, phase, n) {
    const w = WHERE.get(id);
    if (!w) return null;
    return itemAt(w.t, phase, phase === 4 ? w.i * 2 + ((n || 0) % 2) : w.i);
  }

  function round(topic, phase, rnd, day) {
    const idx = topic.items.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx
      .slice(0, 12)
      .map((i, n) => itemAt(topic, phase, phase === 4 ? i * 2 + (((day || 0) + n) % 2) : i));
  }

  // Cümlenin ekranda kalma süresi (2. aşama): kısa cümle ~2 sn, uzun cümle ~4 sn.
  function showMs(en) {
    const w = en.split(/\s+/).length;
    return Math.min(4500, 1200 + w * 380);
  }

  // Ortanca
  function median(xs) {
    const a = xs.filter(x => typeof x === 'number' && isFinite(x)).sort((p, q) => p - q);
    if (!a.length) return null;
    const m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  // Sıradaki aşama önerisi, kişinin kendi verisine göre: bu konunun bu aşamasındaki son tur
  // en az %80 doğru ve cevaba başlama süresi o aşamadaki ilk turunun en çok %75'i ise bir üst aşama.
  function suggest(hist, topicKey) {
    let phase = 1;
    for (let p = 1; p <= 4; p++) {
      const h = hist.filter(x => x.topic === topicKey && x.phase === p);
      if (!h.length) return p;
      const first = h[0],
        last = h[h.length - 1];
      const fast =
        first.lat == null || last.lat == null
          ? h.length >= 3
          : last.lat <= first.lat * 0.75 || last.lat <= 1500;
      if (last.ok / last.n >= 0.8 && fast) phase = Math.min(4, p + 1);
      else return p;
    }
    return phase;
  }

  return {
    PHASES,
    GRAM,
    TOPICS,
    CATALOG,
    round,
    itemAt,
    itemFor,
    levelOf,
    showMs,
    median,
    suggest
  };
});
