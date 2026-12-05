// Hızlı konuşma testleri. Çalıştırmak için: node tests/ingilizce.test.js
'use strict';
const assert = require('assert');
const R = require('../ingilizce/srs.js');
const FL = require('../ingilizce/akicilik.js');
const C = require('../ingilizce/koc.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('✓ ' + name);
}

test('konuşma karşılaştırma: kısaltma, sayı, büyük harf, noktalama', () => {
  assert.strictEqual(R.match("i'd like a cup of tea", "I'd like a cup of tea.").score, 1);
  assert.strictEqual(R.match('I would like a cup of tea', "I'd like a cup of tea.").score, 1);
  assert.strictEqual(R.match('we will start at nine', "We'll start at nine.").score, 1);
  assert.strictEqual(R.match('see you on monday', 'See you on Monday.').score, 1);
  assert.strictEqual(R.match('what is the wifi password', "What's the Wi-Fi password?").score, 1);
  assert.strictEqual(R.match('i dont want any sugar', "I don't want any sugar.").score, 1);
  const m = R.match('can I have water please', 'Can I have some water, please?');
  assert.ok(m.score >= 0.8 && m.score < 1);
  assert.deepStrictEqual(
    m.words.filter(w => !w.ok).map(w => w.w),
    ['some']
  );
  assert.strictEqual(R.match('', 'Hello there').score, 0);
  const b = R.best(
    ['can I have the bill', 'can we have the bill please'],
    'Can we have the bill, please?'
  );
  assert.strictEqual(b.score, 1);
});

test('seri: üst üste günler', () => {
  let s = R.streak(null, 10);
  assert.deepStrictEqual(s, { last: 10, n: 1 });
  s = R.streak(s, 11);
  assert.strictEqual(s.n, 2);
  s = R.streak(s, 14);
  assert.strictEqual(s.n, 1);
});

test('konular: gerçek hayat durumları, cümleler ve dönüşümler tam', () => {
  assert.deepStrictEqual(
    FL.TOPICS.map(t => t.key),
    ['intro', 'want', 'food', 'travel', 'ask', 'day', 'plan', 'work', 'problem']
  );
  const ids = new Set();
  for (const t of FL.TOPICS) {
    assert.ok(t.emoji && t.title && t.items.length >= 12, t.key);
    for (const it of t.items) {
      assert.ok(!ids.has(it.id), 'tekrarlanan cümle ' + it.id);
      ids.add(it.id);
      assert.ok(it.en && it.tr && it.tf.length === 2, it.en);
      for (const x of it.tf) assert.ok(x.cmd && x.en && x.en !== it.en, it.en + ' → ' + x.en);
      assert.strictEqual(R.best([it.en], it.en).score, 1);
    }
  }
});

test('tur: karışık ama eksiksiz; kısa anahtardan aynı cümle geri gelir', () => {
  for (const t of FL.TOPICS)
    for (let p = 1; p <= 4; p++) {
      const r = FL.round(t, p, R.rng(p), 3);
      assert.strictEqual(r.length, Math.min(12, t.items.length));
      assert.strictEqual(new Set(r.map(x => x.id)).size, r.length);
      for (const x of r) assert.deepStrictEqual(FL.itemAt(t, p, x.k), x);
      if (p === 4) assert.ok(r.every(x => x.cmd && x.target !== x.show));
      else assert.ok(r.every(x => x.target === x.show));
    }
  assert.ok(FL.showMs('See you later.') < FL.showMs('What are you going to do this weekend?'));
});

test('aşama önerisi kişinin kendi ilk turuna göre', () => {
  const h = [];
  assert.strictEqual(FL.suggest(h, 'want'), 1);
  h.push({ topic: 'want', phase: 1, n: 12, ok: 8, lat: 3000 });
  assert.strictEqual(FL.suggest(h, 'want'), 1, 'doğruluk %80 altında');
  h.push({ topic: 'want', phase: 1, n: 12, ok: 11, lat: 2000 });
  assert.strictEqual(FL.suggest(h, 'want'), 2, 'doğru ve ilk turdan %25+ hızlı');
  h.push({ topic: 'want', phase: 2, n: 12, ok: 12, lat: 2800 });
  assert.strictEqual(FL.suggest(h, 'want'), 2, 'ilk tur kendisiyle kıyaslanamaz');
  assert.strictEqual(FL.suggest(h, 'plan'), 1);
});

test('içerik: her cümlenin seviyesi var, seviyeler dengeli, koç cümleyi kimlikten bulur', () => {
  const by = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const c of FL.CATALOG) by[c.lvl]++;
  for (const l of [1, 2, 3, 4]) assert.ok(by[l] >= 20, 'seviye ' + l + ': ' + by[l]);
  assert.strictEqual(FL.levelOf('Me too.'), 1);
  assert.strictEqual(FL.levelOf('Can I help you?'), 2);
  const c = FL.CATALOG[10];
  for (const p of [1, 2, 3, 4]) {
    const it = FL.itemFor(c.id, p, 1);
    assert.strictEqual(it.base, c.id);
    assert.strictEqual(it.p, p);
    if (p === 4) assert.ok(it.cmd && it.target !== it.show);
  }
  assert.strictEqual(FL.itemFor('yok:boyle', 1), null);
});

test('koç: doğru cevap basamak çıkarır, takılma indirir; aralık basamakla uzar', () => {
  const m = C.blank();
  const id = 'want:i-want-to-go-home';
  C.update(m, id, 1, { ok: true }, 100);
  assert.deepStrictEqual([m.items[id].st, m.items[id].due], [1, 101]);
  assert.strictEqual(C.askPhase(m.items[id].st), 2);
  C.update(m, id, 2, { ok: true }, 101);
  assert.strictEqual(m.items[id].st, 2);
  // mikrofonla, yavaş: Çıkarabiliyor; hızlı: Otomatik
  C.update(m, id, 3, { ok: true, mic: true, lat: 4000 }, 102);
  assert.strictEqual(m.items[id].st, 3);
  C.update(m, id, 3, { ok: true, mic: true, lat: 900 }, 105);
  assert.deepStrictEqual([m.items[id].st, m.items[id].due], [4, 112]);
  C.update(m, id, 4, { ok: true }, 112);
  assert.strictEqual(m.items[id].st, 5);
  C.update(m, id, 3, { ok: false, missed: ['to', 'home'] }, 126);
  assert.deepStrictEqual([m.items[id].st, m.items[id].due, m.items[id].miss], [4, 127, 1]);
  assert.deepStrictEqual(m.errs, { to: 1, home: 1 });
  // yardım (geri getir) doğru sayılmaz
  const r = C.update(m, 'x:y', 1, { ok: true, help: true }, 1);
  assert.deepStrictEqual(r, { before: 0, after: 0 });
});

test('koç: mikrofonsuz hız yerine ikinci doğru; kişisel hız eşiği', () => {
  const m = C.blank();
  C.update(m, 'a', 3, { ok: true, mic: false }, 1);
  assert.strictEqual(m.items.a.st, 3);
  C.update(m, 'a', 3, { ok: true, mic: false }, 4);
  assert.strictEqual(m.items.a.st, 4);
  assert.strictEqual(C.fastMs(m), 2500, 'az veri varken varsayılan');
  for (let i = 0; i < 8; i++) C.update(m, 'b' + i, 3, { ok: true, mic: true, lat: 2000 }, 1);
  assert.strictEqual(C.fastMs(m), 1700);
});

test('koç: bugünkü antrenman — önce zorlandıkların, sonra tekrar, yeni, zorlama', () => {
  const m = C.blank();
  m.level = 1;
  const cat = FL.CATALOG;
  const l1 = cat.filter(c => c.lvl === 1);
  // 2 takılınmış, 2 tekrarı gelmiş, 1 ileri tarihli
  C.update(m, l1[0].id, 1, { ok: false }, 10);
  C.update(m, l1[1].id, 1, { ok: false }, 10);
  C.update(m, l1[2].id, 1, { ok: true }, 9);
  C.update(m, l1[3].id, 1, { ok: true }, 9);
  C.update(m, l1[4].id, 3, { ok: true, mic: true, lat: 500 }, 10);
  const s = C.buildSession(m, cat, 11, 14, R.rng(5));
  assert.strictEqual(s.length, 14);
  assert.strictEqual(new Set(s.map(x => x.id)).size, 14);
  assert.deepStrictEqual(
    s
      .slice(0, 2)
      .map(x => x.id)
      .sort(),
    [l1[0].id, l1[1].id].sort(),
    'zorlandıkların başta'
  );
  assert.ok(
    s.some(x => x.id === l1[2].id) && s.some(x => x.id === l1[3].id),
    'tekrarı gelenler var'
  );
  assert.ok(!s.some(x => x.id === l1[4].id), 'tekrar günü gelmemiş olan yok');
  const stretch = s.filter(x => cat.find(c => c.id === x.id).lvl === 2);
  assert.strictEqual(stretch.length, 2, 'bir üst seviyeden iki zorlama');
  assert.ok(s.every(x => x.p === C.askPhase(m.items[x.id] ? m.items[x.id].st : 0)));
});

test('koç: seviye testi — doğruluk belirler, takılınca ikinci deneme, yeterli kanıt', () => {
  const ok = { ok: true, fast: true },
    slow = { ok: true, fast: false },
    no = { ok: false, fast: false };
  assert.strictEqual(C.PB, 4);
  let st = C.placeStart();
  assert.strictEqual(st.lvl, 1);
  st = C.placeBlock(st, [slow, slow, slow, no]); // doğru ama yavaş da geçer → 2
  assert.strictEqual(st.lvl, 2);
  st = C.placeBlock(st, [ok, ok, ok, ok]); // → 3
  st = C.placeBlock(st, [ok, no, no, slow]); // 3 kaldı: bitmez, 3'ten bir blok daha
  assert.deepStrictEqual([st.done, st.lvl], [false, 3]);
  st = C.placeBlock(st, [ok, no, ok, no]); // ikinci denemede de kaldı → sonuç 2
  assert.deepStrictEqual([st.done, st.result], [true, 2]);
  const sum = C.placeSummary(st);
  assert.deepStrictEqual(
    sum.map(x => [x.lvl, x.n, x.ok, x.fast]),
    [
      [1, 4, 3, 0],
      [2, 4, 4, 4],
      [3, 8, 4, 3]
    ]
  );
  // takılıp ikinci denemede geçen yukarı çıkar
  st = C.placeBlock(C.placeStart(), [no, no, ok, ok]);
  st = C.placeBlock(st, [ok, ok, ok, no]);
  assert.deepStrictEqual([st.done, st.lvl], [false, 2]);
  // hiç bilmeyen (hepsini geçen): 8 cümleden sonra 0 = sıfırdan; 1. seviyeyi almaz
  st = C.placeBlock(C.placeBlock(C.placeStart(), [no, no, no, no]), [no, no, no, no]);
  assert.deepStrictEqual([st.done, st.result], [true, 0]);
  st = C.placeBlock(C.placeBlock(C.placeStart(), [no, ok, no, no]), [no, no, no, no]);
  assert.strictEqual(st.result, 0, '8 cümlede 1 doğru: sıfırdan');
  // 1. seviyede biraz bilen (8'de 3+ doğru ama geçemedi): 1
  st = C.placeBlock(C.placeBlock(C.placeStart(), [no, ok, ok, no]), [ok, no, no, no]);
  assert.deepStrictEqual([st.done, st.result], [true, 1]);
  // hepsini bilen: 4. seviye
  st = C.placeStart();
  for (let i = 0; i < 4; i++) st = C.placeBlock(st, [ok, ok, ok, ok]);
  assert.deepStrictEqual([st.done, st.result], [true, 4]);
});

test('seviye testi anlamca doğru söyleyişleri kabul eder', () => {
  assert.ok(R.looseOk(['I want soup'], "I'll have the soup."));
  assert.ok(R.looseOk(['can I have the soup please'], "I'll have the soup."));
  assert.ok(R.looseOk(["I'd like a coffee"], 'Can I have some coffee?'));
  assert.ok(!R.looseOk(['I want water'], "I'll have the soup."));
  assert.ok(!R.looseOk(['soup'], 'I need to make a phone call.'));
});

test('koç: seviye atlama ve içgörüler', () => {
  const m = C.blank();
  m.level = 1;
  const l1 = FL.CATALOG.filter(c => c.lvl === 1);
  l1.slice(0, Math.ceil(l1.length * 0.8)).forEach(
    c => (m.items[c.id] = { st: 4, miss: 0, due: 99, n: 1, ok: 1, lats: [], w: {}, p3ok: 1 })
  );
  assert.ok(C.levelStatus(m, FL.CATALOG, 1).pct >= 0.8);
  assert.strictEqual(C.maybeLevelUp(m, FL.CATALOG), 1);
  assert.strictEqual(m.level, 2);
  C.update(m, l1[l1.length - 1].id, 1, { ok: false, missed: ['the'] }, 1);
  for (let i = 0; i < 5; i++) C.update(m, 'z' + i, 3, { ok: i < 2 }, 1);
  const ins = C.insights(m, FL.CATALOG);
  assert.strictEqual(ins.auto, Math.ceil(l1.length * 0.8));
  assert.strictEqual(ins.hard[0], l1[l1.length - 1].id);
  assert.deepStrictEqual(ins.words[0], { w: 'the', n: 1 });
  assert.strictEqual(ins.weakPhase.p, 3);
});

test('ölçme: Elo — beklenmedik başarı puanı çok, beklenen başarı az artırır', () => {
  const m = C.blank();
  const hard = C.prob(m, 'x', 4, 3),
    easy = C.prob(m, 'y', 1, 1);
  assert.ok(hard < 0.2 && easy > 0.8, `zor ${hard.toFixed(2)}, kolay ${easy.toFixed(2)}`);
  const t0 = m.theta;
  C.update(m, 'y', 1, { ok: true, lvl: 1, text: 'Me too.' }, 1);
  const gainEasy = m.theta - t0;
  const t1 = m.theta;
  C.update(
    m,
    'x',
    3,
    { ok: true, mic: true, lat: 800, lvl: 4, text: 'I would like to sit here.' },
    1
  );
  assert.ok(m.theta - t1 > gainEasy * 3, 'zor cümlede başarı daha çok kazandırır');
  const t2 = m.theta;
  C.update(m, 'z', 1, { ok: false, lvl: 1, text: 'No problem.' }, 1);
  assert.ok(m.theta < t2, 'kolay cümlede takılmak puanı düşürür');
  assert.ok(m.items.x.d < 3.5, 'bilinen zor cümlenin zorluğu düşer');
  assert.strictEqual(C.confidence(m), 'düşük');
});

test('ölçme: doğru ama yavaş cevap tam puan almaz; hız eşiği kişisel tabana göre', () => {
  const a = C.blank(),
    b = C.blank();
  C.update(a, 'q', 3, { ok: true, mic: true, lat: 900, lvl: 2, text: 'Is it far?' }, 1);
  C.update(b, 'q', 3, { ok: true, mic: true, lat: 6000, lvl: 2, text: 'Is it far?' }, 1);
  assert.ok(a.theta > b.theta, 'hızlı doğru > yavaş doğru');
  assert.strictEqual(b.items.q.st, 3, 'yavaş: Çıkarabiliyor');
  const m = C.blank();
  m.base = 1000;
  assert.strictEqual(C.fastMs(m), 2200, 'taban + 1,2 sn');
});

test('ölçme: kelime modeli, zayıf kelimeler, yapılar, listeler', () => {
  const m = C.blank();
  const cat = FL.CATALOG;
  const can = cat.filter(c => /^Can I /.test(c.en)).slice(0, 3);
  const pick = cat.filter(c => /^Where is/.test(c.en)).slice(0, 2);
  for (const c of can)
    C.update(m, c.id, 3, { ok: true, mic: true, lat: 500, lvl: c.lvl, text: c.en }, 1);
  // aynı gün: "can" yalnız "yeni söyledi"; başka bir gün de söyleyince "biliyor"
  assert.ok(C.insights(m, cat).said.includes('can') && !C.insights(m, cat).known.includes('can'));
  C.update(m, can[0].id, 3, { ok: true, mic: true, lat: 500, lvl: can[0].lvl, text: can[0].en }, 3);
  for (const c of pick)
    for (let i = 0; i < 2; i++)
      C.update(m, c.id, 1, { ok: false, lvl: c.lvl, text: c.en, missed: ['the', 'is'] }, 1);
  const ins = C.insights(m, cat);
  assert.ok(ins.known.includes('can') && ins.known.includes('i'));
  assert.ok(ins.weakWords.includes('the') || ins.weakWords.includes('is'));
  assert.ok(ins.easy.length >= 3, 'hızlı ve doğru cümleler rahat listesinde');
  assert.ok(
    ins.easyStructs.some(x => x.k === 'can i'),
    'Can I… rahat yapı'
  );
  assert.ok(
    ins.hardStructs.some(x => x.k === 'where is'),
    'Where is… zor yapı'
  );
  assert.strictEqual(C.structureOf("I'll call you."), "i'll call");
});

test('ölçme: eski kayıtta yetenek puanı seviyeden başlar', () => {
  const old = { v: 1, placed: true, level: 3, items: {}, ph: {}, errs: {}, p3: [], sessions: [] };
  const m = C.ensure(old);
  assert.strictEqual(m.theta, 2.5);
  assert.ok(m.words && m.tn === 0);
});

test('pekiştirme: zayıf kelime / zor yapı içeren cümleler öne; odaklı çalışma', () => {
  const m = C.blank();
  m.placed = true;
  m.level = 2;
  const cat = FL.CATALOG;
  const where = cat.filter(c => /^Where is/.test(c.en));
  const plain = cat.filter(c => c.lvl === 2 && !/^Where is/.test(c.en)).slice(0, 12);
  // "where is" yapısında takılmalar; günleri henüz gelmemiş (gelecek)
  for (const c of where.slice(0, 3)) {
    C.update(m, c.id, 1, { ok: false, lvl: c.lvl, text: c.en, missed: ['where'] }, 1);
    C.update(m, c.id, 1, { ok: true, lvl: c.lvl, text: c.en }, 2);
    m.items[c.id].due = 50;
  }
  for (const c of plain) {
    C.update(m, c.id, 1, { ok: true, lvl: c.lvl, text: c.en }, 1);
    m.items[c.id].due = 50;
  }
  const ses = C.buildSession(m, cat, 10, 8, R.rng(3)).map(x => x.id);
  assert.ok(
    where.slice(0, 3).some(c => ses.includes(c.id)),
    'zor yapıdaki cümle, günü gelmeden pekiştirme için gelir'
  );
  assert.ok(!plain.some(c => ses.includes(c.id)), 'oturmuş sıradan cümle günü gelmeden gelmez');
  const hard = C.focusSession(m, cat, 'hard', 14, R.rng(1)).map(x => x.id);
  assert.ok(hard.length >= 1 && hard.every(id => m.items[id].miss > 0));
  m.words.where = { seen: 0, prod: 0, days: [], miss: 3 };
  const w = C.focusSession(m, cat, 'words', 14, R.rng(1));
  assert.ok(w.length >= 3 && w.every(x => /\bwhere\b/i.test(cat.find(c => c.id === x.id).en)));
});

test('kelime modeli: duyup tekrar etmek bilmek değildir', () => {
  const m = C.blank();
  C.update(m, 'a', 1, { ok: true, lvl: 2, text: 'Is it spicy?' }, 1); // Isın: tekrar etti
  C.update(m, 'a', 2, { ok: true, lvl: 2, text: 'Is it spicy?' }, 1); // Hatırla
  let ins = C.insights(m, []);
  assert.ok(ins.seenOnly.includes('spicy'), 'yalnız karşılaştı');
  assert.ok(!ins.known.includes('spicy') && !ins.said.includes('spicy'));
  C.update(m, 'a', 3, { ok: true, mic: true, lat: 900, lvl: 2, text: 'Is it spicy?' }, 2); // Türkçeden
  ins = C.insights(m, []);
  assert.ok(ins.said.includes('spicy') && !ins.known.includes('spicy'), 'bir gün söyledi: yeni');
  C.update(m, 'a', 3, { ok: true, mic: true, lat: 900, lvl: 2, text: 'Is it spicy?' }, 2); // aynı gün tekrar
  assert.ok(!C.insights(m, []).known.includes('spicy'), 'aynı gün ikinci kez yetmez');
  C.update(m, 'a', 3, { ok: true, mic: true, lat: 900, lvl: 2, text: 'Is it spicy?' }, 5); // başka gün
  assert.ok(C.insights(m, []).known.includes('spicy'), 'iki farklı günde söyledi: biliyor');
  // eski kayıt: temkinli olarak "karşılaştı"
  const old = C.ensure({
    v: 1,
    items: {},
    ph: {},
    errs: {},
    p3: [],
    sessions: [],
    words: { hot: { ok: 4, miss: 0 } }
  });
  assert.deepStrictEqual(old.words.hot, { seen: 4, prod: 0, days: [], miss: 0 });
});

console.log(`\n${passed} test geçti.`);
