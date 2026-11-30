// Yolda İngilizce — seviye ölçümü: sorular ve puanlama (arayüzden bağımsız, test edilebilir).
// Üç beceri ayrı ölçülür, çünkü biri ötekinden çok farklı olabilir:
//   listen  — normal hızda duyduğunu anlamak (şık seçerek; burada amaç öğretmek değil ölçmek)
//   respond — İngilizce soruya İngilizce cevap vermek + cevaba başlama süresi
//   build   — Türkçe bir niyeti İngilizce cümleye dökmek
// Seviyeler: 0 = A1, 1 = A2, 2 = B1, 3 = B2. Bir seviye, o seviyedeki soruların en az yarısı
// (ve altındaki her seviye) doğruysa geçilmiş sayılır. Üst üste 3 yanlıştan sonra bölüm biter.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./srs.js'));
  else root.YI_TEST = factory(root.YI_SRS);
})(this, function (R) {
  'use strict';

  const LABELS = ['Başlangıç', 'A1', 'A2', 'B1', 'B2'];
  const RATE = [0.85, 0.95, 1.0, 1.05];

  const SECTIONS = [
    { key: 'listen', title: 'Dinleme', intro: 'Bir cümle duyacaksın. Ne dendiğini seç.' },
    {
      key: 'respond',
      title: 'Cevap verme',
      intro: 'Sana bir soru sorulacak. İngilizce cevap ver.'
    },
    { key: 'build', title: 'Cümle kurma', intro: 'Türkçesini göreceksin. İngilizce söyle.' }
  ];

  // [seviye, İngilizce, doğru anlam, çeldiriciler...]
  const LISTEN = [
    [
      0,
      'Where is the bus stop?',
      'Otobüs durağı nerede?',
      'Otobüs ne zaman geliyor?',
      'Tren istasyonu nerede?',
      'Otobüse nasıl binerim?'
    ],
    [
      0,
      'The coffee is three euros.',
      'Kahve üç avro.',
      'Kahve beş avro.',
      'Çay üç avro.',
      'Üç kahve istiyorum.'
    ],
    [
      0,
      'Can I see your ticket, please?',
      'Biletinizi görebilir miyim?',
      'Bilet almak ister misiniz?',
      'Pasaportunuzu görebilir miyim?',
      'Biletinizi kaybettiniz mi?'
    ],
    [
      1,
      "Your room isn't ready yet, but you can leave your bags here.",
      'Odanız henüz hazır değil ama bavullarınızı burada bırakabilirsiniz.',
      'Odanız hazır, bavullarınızı yukarı taşıyabiliriz.',
      'Bavullarınızı lobide bırakmayın lütfen.',
      'Odanız hazır değil, başka bir otele gitmeniz gerekiyor.'
    ],
    [
      1,
      'The next train to the airport leaves in twenty minutes.',
      'Havalimanına bir sonraki tren yirmi dakika sonra kalkıyor.',
      'Havalimanına bir sonraki tren iki dakika sonra kalkıyor.',
      'Havalimanından gelen tren yirmi dakika gecikti.',
      'Havalimanına trenle yirmi dakikada varırsınız.'
    ],
    [
      1,
      "We don't take cards, only cash.",
      'Kart kabul etmiyoruz, yalnızca nakit.',
      'Yalnızca kart kabul ediyoruz.',
      'Kartınız çalışmıyor.',
      'Bozuk paramız yok.'
    ],
    [
      2,
      "I'm afraid your flight has been delayed by about two hours.",
      'Maalesef uçuşunuz yaklaşık iki saat gecikti.',
      'Maalesef uçuşunuz iptal edildi.',
      'Uçuşunuz iki saat erken kalkıyor.',
      'Uçağınız iki saat önce kalktı.'
    ],
    [
      2,
      'If you order more than five hundred units, we can offer you a ten percent discount.',
      'Beş yüzden fazla adet sipariş verirseniz yüzde on indirim yapabiliriz.',
      'Beş yüz adetten fazlasında fiyat yüzde on artar.',
      'En az on adet sipariş vermeniz gerekiyor.',
      'Beş yüz adedi on gün içinde teslim edebiliriz.'
    ],
    [
      2,
      'Would you mind waiting here while I check with my manager?',
      'Müdürüme sorarken burada beklemenizde sakınca var mı?',
      'Müdürümle görüşmek ister misiniz?',
      'Müdürüm şu an burada değil, yarın gelin.',
      'Sizi müdürümün yanına götüreyim.'
    ],
    [
      3,
      "We'd normally ship within a week, but with the holidays it might take a bit longer.",
      'Normalde bir hafta içinde göndeririz ama tatiller yüzünden biraz daha uzun sürebilir.',
      'Tatillerde gönderim yapmıyoruz.',
      'Gönderim normalde bir haftadan kısa sürer.',
      'Tatilden sonra size fiyat teklifi göndereceğiz.'
    ],
    [
      3,
      "To be honest, it's not really what we're looking for at the moment.",
      'Açıkçası şu an tam aradığımız şey değil.',
      'Tam aradığımız şey bu, hemen alalım.',
      'Şu an bakamıyoruz, sonra uğrayın.',
      'Dürüst olmak gerekirse fiyat çok yüksek.'
    ],
    [
      3,
      "Had I known the museum was closed on Mondays, I'd have come yesterday.",
      'Müzenin pazartesi kapalı olduğunu bilseydim dün gelirdim.',
      'Müze pazartesi açık, yarın gelirim.',
      'Dün müzeye geldim ama kapalıydı.',
      'Müze pazartesileri kapalı, bilmiyor muydunuz?'
    ]
  ].map(([lvl, en, ok, ...wrong], i) => ({ id: 'L' + i, lvl, en, ok, wrong }));

  // Cevap kabul ölçütü: anahtar kelimelerden biri geçsin, en az n kelime olsun, soruyu tekrarlamak sayılmaz.
  const RESPOND = [
    [
      0,
      'Hi! How are you?',
      'fine good ok okay well great bad tired alright',
      1,
      'I’m fine, thanks.'
    ],
    [
      0,
      'Where are you from?',
      'turkey türkiye turkiye turkish istanbul ankara izmir bursa antalya',
      1,
      'I’m from Turkey.'
    ],
    [1, 'Window or aisle?', 'window aisle', 1, 'Window, please.'],
    [
      1,
      'How long are you staying?',
      'day days week weeks night nights month months',
      1,
      'For five days.'
    ],
    [1, 'How would you like to pay?', 'card cash credit', 1, 'By card, please.'],
    [
      2,
      'What brings you to the fair?',
      'looking supplier suppliers business visit visiting work working company products product interested find partner partners meet customers new',
      3,
      'We’re looking for new suppliers.'
    ],
    [
      2,
      'What do you do for a living?',
      'work working engineer developer software programmer manager job company business own teacher doctor',
      3,
      'I work for a software company.'
    ],
    [
      3,
      'If your flight were cancelled, would you rather wait for the next one or take the train?',
      'wait train next',
      2,
      'I’d rather take the train.'
    ]
  ].map(([lvl, en, kw, min, model], i) => ({
    id: 'C' + i,
    lvl,
    en,
    kw: kw.split(' '),
    min,
    model
  }));

  // [seviye, Türkçe niyet, kabul edilen İngilizce biçimler...]
  const BUILD = [
    [
      0,
      'Bir kahve istiyorum.',
      "I'd like a coffee.",
      'Can I have a coffee?',
      'A coffee, please.',
      'I want a coffee.',
      'Could I have a coffee?'
    ],
    [
      0,
      'Bu ne kadar?',
      'How much is this?',
      'How much is it?',
      'How much does this cost?',
      'How much does it cost?'
    ],
    [
      1,
      'Biraz daha yavaş konuşur musunuz?',
      'Could you speak more slowly, please?',
      'Can you speak more slowly?',
      'Could you speak slower?',
      'Can you speak slowly, please?',
      'Please speak more slowly.'
    ],
    [
      1,
      'Dün gece otele geç vardım.',
      'I arrived at the hotel late last night.',
      'I got to the hotel late last night.',
      'I arrived late at the hotel last night.',
      'Last night I arrived at the hotel late.'
    ],
    [
      2,
      'Bavulum henüz gelmedi.',
      "My bag hasn't arrived yet.",
      "My luggage hasn't arrived yet.",
      "My suitcase hasn't arrived yet.",
      "My bag didn't arrive yet."
    ],
    [
      2,
      'Daha önce hiç İstanbul’a gittiniz mi?',
      'Have you ever been to Istanbul?',
      'Have you been to Istanbul before?',
      'Have you ever visited Istanbul?'
    ],
    [
      3,
      'Fiyat uygun olsaydı bugün sipariş verirdik.',
      'If the price were right, we would order today.',
      'If the price was right, we would order today.',
      'If the price were good, we would order today.',
      'If the price was good, we would order today.',
      'If the price were reasonable, we would order today.',
      "If the price was better, we'd order today."
    ],
    [
      3,
      'Keşke daha önce sorsaydım.',
      'I wish I had asked earlier.',
      'I wish I had asked before.',
      'I should have asked earlier.',
      'I should have asked before.'
    ]
  ].map(([lvl, tr, ...alts], i) => ({ id: 'K' + i, lvl, tr, alts }));

  const ITEMS = { listen: LISTEN, respond: RESPOND, build: BUILD };

  function scoreRespond(item, text) {
    const toks = R.tokens(text);
    if (toks.length < item.min) return false;
    if (R.match(text, item.en).score >= 0.7) return false; // soruyu tekrar etmek cevap değil
    const kw = new Set(item.kw.flatMap(k => R.tokens(k)));
    return toks.some(t => kw.has(t));
  }

  function scoreBuild(item, text) {
    const b = R.best([text], item.alts[0]);
    let best = { score: b.score, target: item.alts[0], words: b.words };
    for (const a of item.alts.slice(1)) {
      const m = R.match(text, a);
      if (m.score > best.score) best = { score: m.score, target: a, words: m.words };
    }
    return Object.assign(best, { ok: best.score >= 0.75 });
  }

  // results: { [itemId]: { ok, lat } }. Cevaplanmamış soru yanlış sayılır.
  function levelOf(items, results) {
    let reached = -1;
    for (let L = 0; L <= 3; L++) {
      const at = items.filter(x => x.lvl === L);
      if (!at.length) continue;
      const ok = at.filter(x => results[x.id] && results[x.id].ok).length;
      if (ok * 2 >= at.length) reached = L;
      else break;
    }
    return reached;
  }

  function median(xs) {
    const a = xs.filter(x => typeof x === 'number' && isFinite(x)).sort((p, q) => p - q);
    if (!a.length) return null;
    const m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  function summarize(results) {
    const out = {};
    for (const s of SECTIONS) {
      const items = ITEMS[s.key];
      const ok = items.filter(x => results[x.id] && results[x.id].ok);
      out[s.key] = {
        lvl: levelOf(items, results),
        correct: ok.length,
        total: items.length,
        lat: median(ok.map(x => results[x.id].lat))
      };
    }
    return out;
  }

  // En zayıf beceri; eşitlikte dinleme öne alınır (seyahatte en çok zorlayan).
  function weakest(sum) {
    return ['listen', 'respond', 'build'].reduce((a, b) => (sum[b].lvl < sum[a].lvl ? b : a));
  }

  // Ölçüme göre araç ayarları.
  function advice(sum) {
    const w = weakest(sum);
    return {
      weakest: w,
      prefer: w === 'listen' ? 'them' : 'me',
      rate: sum.listen.lvl <= 0 ? 0.75 : sum.listen.lvl >= 2 ? 1.05 : 0.9,
      probeMe: sum.build.lvl >= 1 || sum.respond.lvl >= 1,
      probeThem: sum.listen.lvl >= 1
    };
  }

  // Ayda bir yeniden ölçüm.
  function retestDue(tests, today) {
    if (!tests || !tests.length) return true;
    return today - tests[tests.length - 1].day >= 30;
  }

  return {
    LABELS,
    RATE,
    SECTIONS,
    ITEMS,
    scoreRespond,
    scoreBuild,
    levelOf,
    median,
    summarize,
    weakest,
    advice,
    retestDue
  };
});
