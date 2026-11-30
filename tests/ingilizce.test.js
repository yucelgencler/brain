// Yolda İngilizce testleri. Çalıştırmak için: node tests/ingilizce.test.js
'use strict';
const assert = require('assert');
const D = require('../ingilizce/data.js');
const R = require('../ingilizce/srs.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('✓ ' + name);
}

const cards = D.SCENES.flatMap(s => s.cards);

test('sahneler ve kartlar eksiksiz', () => {
  assert.ok(D.SCENES.length >= 10);
  const ids = new Set();
  for (const s of D.SCENES) {
    assert.ok(
      D.GROUPS.some(g => g.key === s.group),
      s.key + ' grubu'
    );
    assert.ok(s.cards.some(c => c.who === 'me') && s.cards.some(c => c.who === 'them'), s.key);
    assert.ok(s.role && s.en && s.emoji && s.title, s.key + ' bilgileri');
    for (const c of s.cards) {
      assert.ok(c.en.trim() && c.tr.trim(), c.id);
      assert.ok(!ids.has(c.id), 'tekrarlanan kimlik ' + c.id);
      ids.add(c.id);
      assert.ok(R.words(c.en).length >= 1);
    }
  }
});

test('diyalog satırlarının Türkçesi var', () => {
  for (const s of D.SCENES) {
    assert.ok(s.dialog.length >= 4, s.key);
    for (const l of s.dialog) assert.ok(l.tr, s.key + ': ' + l.en);
    assert.ok(
      s.dialog.some(l => l.card),
      s.key + ' diyalogu kartlara bağlı değil'
    );
  }
});

test('aralıklı tekrar: doğru bildikçe aralık uzar, yanlışta başa döner', () => {
  const t = 100;
  let st = R.meet(undefined, t);
  assert.strictEqual(R.exercise({ who: 'me' }, undefined), 'meet');
  assert.strictEqual(R.exercise({ who: 'me' }, st), 'build');
  assert.strictEqual(R.exercise({ who: 'them' }, st), 'hear');
  st = R.grade(st, true, t);
  assert.deepStrictEqual([st.box, st.due], [1, 101]);
  assert.strictEqual(R.exercise({ who: 'me' }, st), 'say');
  st = R.grade(st, true, 101);
  assert.deepStrictEqual([st.box, st.due], [2, 104]);
  st = R.grade(st, false, 104);
  assert.deepStrictEqual([st.box, st.due, st.lapses], [0, 104, 1]);
  for (let i = 0; i < 20; i++) st = R.grade(st, true, 200);
  assert.strictEqual(st.box, R.DAYS.length - 1);
});

test('tur planı: vadesi gelenler + sınırlı yeni', () => {
  const states = {};
  states[cards[0].id] = { met: true, box: 2, due: 50 };
  states[cards[1].id] = { met: true, box: 1, due: 10 };
  states[cards[2].id] = { met: true, box: 3, due: 99 };
  const p = R.plan(cards, states, 20, 4);
  assert.deepStrictEqual(p.review, [cards[1].id]);
  assert.strictEqual(p.fresh.length, 4);
  assert.ok(!p.fresh.includes(cards[0].id));
  const p2 = R.plan(cards, states, 60, 0);
  assert.deepStrictEqual(p2.review, [cards[1].id, cards[0].id]);
  assert.strictEqual(p2.fresh.length, 0);
});

test('konuşma karşılaştırma: kısaltma, sayı, büyük harf, noktalama', () => {
  assert.strictEqual(
    R.match("i'd like to check in please", "I'd like to check in, please.").score,
    1
  );
  assert.strictEqual(
    R.match('I would like to check in please', "I'd like to check in, please.").score,
    1
  );
  assert.strictEqual(R.match('where is gate twelve', 'Where is gate 12?').score, 1);
  assert.strictEqual(R.match('what is the wifi password', "What's the Wi-Fi password?").score, 1);
  assert.strictEqual(R.match('what is the wi fi password', "What's the Wi-Fi password?").score, 1);
  const m = R.match('can I have window seat', 'Can I have a window seat?');
  assert.ok(m.score >= 0.8 && m.score < 1);
  assert.deepStrictEqual(
    m.words.filter(w => !w.ok).map(w => w.w),
    ['a']
  );
  assert.strictEqual(R.match('', 'Hello there').score, 0);
  const b = R.best(
    ['can I have the bill', 'can I have the bill please'],
    'Can I have the bill, please?'
  );
  assert.strictEqual(b.score, 1);
  assert.strictEqual(b.said, 'can I have the bill please');
});

test('kelime kartları karışık gelir ama aynı kelimelerdir', () => {
  const rnd = R.rng(7);
  for (const c of cards) {
    const w = R.words(c.en);
    const t = R.tiles(c.en, rnd);
    assert.deepStrictEqual(t.slice().sort(), w.slice().sort());
    if (new Set(w).size > 1) assert.notStrictEqual(t.join(' '), w.join(' '), c.en);
    assert.ok(R.sameOrder(w, c.en));
  }
});

test('dinle-anla seçenekleri: 4 farklı anlam, biri doğru', () => {
  const rnd = R.rng(3);
  const pool = cards.filter(c => c.who === 'them');
  for (const c of pool) {
    const o = R.options(
      c,
      pool.filter(x => x.id !== c.id),
      rnd,
      4
    );
    assert.strictEqual(o.length, 4);
    assert.strictEqual(new Set(o).size, 4);
    assert.ok(o.includes(c.tr));
  }
});

test('seri: üst üste günler', () => {
  let s = R.streak(null, 10);
  assert.deepStrictEqual(s, { last: 10, n: 1 });
  s = R.streak(s, 10);
  assert.strictEqual(s.n, 1);
  s = R.streak(s, 11);
  assert.strictEqual(s.n, 2);
  s = R.streak(s, 14);
  assert.strictEqual(s.n, 1);
});

test('Türkçe ipucu adım adım geri çekilir: çeviri → durum → karşı tarafın sözü', () => {
  for (const s of D.SCENES) {
    const ens = new Set(s.cards.map(c => c.en));
    for (const f of ['sit', 'cue', 'reply'])
      for (const en of Object.keys(s.extra[f]))
        assert.ok(ens.has(en), `${s.key}.${f}: "${en}" kart değil`);
    for (const c of s.cards) {
      if (c.who === 'me') assert.ok(c.sit, 'durum eksik: ' + c.en);
      else assert.ok(!c.sit && !c.cue, 'sana söylenen kartta durum olmaz: ' + c.en);
      if (c.reply) assert.ok(c.who === 'them' && c.reply.length >= 1, c.en);
    }
  }
  const c = cards.find(x => x.en === 'Can I have a window seat?');
  assert.strictEqual(c.cue, 'Window or aisle?');
  assert.strictEqual(R.cueMode(c, { box: 1 }), 'tr');
  assert.strictEqual(R.cueMode(c, { box: 2 }), 'sit');
  assert.strictEqual(R.cueMode(c, { box: 4 }), 'cue');
  const own = { who: 'me', en: 'We make software.', tr: 'Yazılım yapıyoruz.', sit: '', cue: '' };
  assert.strictEqual(R.cueMode(own, { box: 5 }), 'tr');
  // diyalogdan türetilen ipucu
  assert.strictEqual(
    cards.find(x => x.en === 'Is it far from here?').cue,
    'Take the number 5 bus. The stop is over there.'
  );
});

test('sana söylenen kart oturunca İngilizce cevap seçilir; öteki doğru cevaplar çeldirici olmaz', () => {
  const q = cards.find(x => x.en === "What's the purpose of your visit?");
  assert.strictEqual(R.exercise(q, { met: true, box: 1 }), 'hear');
  assert.strictEqual(R.exercise(q, { met: true, box: 2 }), 'reply');
  const noReply = cards.find(x => x.en === "It's on your right.");
  assert.strictEqual(R.exercise(noReply, { met: true, box: 4 }), 'hear');
  const pool = cards.filter(x => x.who === 'me');
  const rnd = R.rng(11);
  for (const c of cards.filter(x => x.reply)) {
    const o = R.replyOptions(c, pool, rnd, 4);
    assert.strictEqual(o.length, 4, c.en);
    assert.strictEqual(new Set(o).size, 4);
    assert.ok(o.includes(c.reply[0]));
    for (const alt of c.reply.slice(1)) assert.ok(!o.includes(alt), c.en + ' → ' + alt);
  }
});

console.log(`\n${passed} test geçti.`);
