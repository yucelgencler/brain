// Hızlı konuşma testleri. Çalıştırmak için: node tests/ingilizce.test.js
'use strict';
const assert = require('assert');
const R = require('../ingilizce/srs.js');
const FL = require('../ingilizce/akicilik.js');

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
    assert.ok(t.emoji && t.title && t.items.length === 12, t.key);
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
      assert.strictEqual(r.length, t.items.length);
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

test('başka cihazda devam: bağlantı ilerlemeyi ve kaldığın yeri taşır', () => {
  const t = FL.TOPICS[2];
  const items = FL.round(t, 4, R.rng(9), 1);
  const st = {
    sel: { topic: t.key, phase: 4 },
    hist: [
      { day: 20790, topic: 'food', phase: 1, n: 12, ok: 11, lat: 1800, mode: 'mic' },
      { day: 20791, topic: 'intro', phase: 2, n: 12, ok: 9, lat: null, mode: 'self' }
    ],
    resume: {
      topic: t.key,
      phase: 4,
      i: 5,
      ks: items.map(x => x.k),
      res: [
        { ok: true, lat: 900 },
        { ok: false, lat: null }
      ]
    },
    streak: { last: 20791, n: 2 }
  };
  const code = FL.pack(st);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(code), 'bağlantıda güvenli karakterler');
  assert.ok(code.length < 4000);
  assert.deepStrictEqual(FL.unpack(code), st);
  assert.strictEqual(FL.unpack('bozuk'), null);
  assert.strictEqual(FL.unpack(''), null);
  const merged = FL.mergeHist([st.hist[0]], st.hist);
  assert.strictEqual(merged.length, 2, 'aynı tur iki kez sayılmaz');
});

console.log(`\n${passed} test geçti.`);
