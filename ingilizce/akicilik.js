// Yolda İngilizce — Hızlı konuşma: bildiğin cümleleri hızlı ve kolay çıkarabilmek.
// Sorun yeni şey öğrenmek değil; anlamaktan konuşmaya geçerken takılmak. Dört aşama:
//   1 Isın     — cümle görünür ve okunur, aynen söylersin (ağız, ritim)
//   2 Hatırla  — cümle birkaç saniye görünür, kaybolur; bakmadan söylersin (kafanda yeniden kurmak)
//   3 Çıkar    — yalnız Türkçesi; birkaç saniye içinde İngilizce söylersin (anlamdan konuşmaya)
//   4 Değiştir — cümle + küçük bir komut ("she ile"); dönüştürüp söylersin (bildiğini yeni cümlelere yaymak)
// Her satır: [İngilizce, Türkçe, [komut, dönüşmüş cümle], [komut, dönüşmüş cümle]]
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_FLU = factory();
})(this, function () {
  'use strict';

  const PHASES = [
    { n: 1, name: 'Isın', how: 'Dinle ve aynen söyle' },
    { n: 2, name: 'Hatırla', how: 'Cümle kaybolunca bakmadan söyle' },
    { n: 3, name: 'Çıkar', how: 'Türkçesinden İngilizce söyle' },
    { n: 4, name: 'Değiştir', how: 'Komuta göre değiştirip söyle' }
  ];

  const RAW = [
    {
      key: 'want',
      title: 'İstekler',
      lines: [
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
      title: 'Planlar',
      lines: [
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
      title: 'Günüm',
      lines: [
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
      title: 'Sorular',
      lines: [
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
    }
  ];

  function slug(s) {
    return s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  const TOPICS = RAW.map(t => ({
    key: t.key,
    title: t.title,
    items: t.lines.map(([en, tr, ...tf]) => ({
      id: t.key + ':' + slug(en),
      en,
      tr,
      tf: tf.map(([cmd, to]) => ({ cmd, en: to }))
    }))
  }));

  // Bir turun soruları: konunun cümleleri karışık; 4. aşamada her cümlenin dönüşümlerinden biri (güne göre değişir).
  function round(topic, phase, rnd, day) {
    const items = topic.items.slice();
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items.map((it, k) => {
      if (phase !== 4) return { id: it.id, show: it.en, tr: it.tr, target: it.en };
      const t = it.tf[((day || 0) + k) % it.tf.length];
      return { id: it.id + '>' + slug(t.en), show: it.en, cmd: t.cmd, tr: it.tr, target: t.en };
    });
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

  return { PHASES, TOPICS, round, showMs, median, suggest };
});
