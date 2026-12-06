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
    ['core', 'intro', 'want', 'food', 'travel', 'ask', 'day', 'plan', 'work', 'problem']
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
  // Yeni cümleler doğrudan Türkçeden (3. aşama); görülenler basamağına göre
  assert.ok(
    s.every(x => {
      const st = m.items[x.id] ? m.items[x.id].st : 0;
      return x.p === (st === 0 ? 3 : C.askPhase(st));
    })
  );
  // Sıfırdan başlayan için yeni cümle Isın (1. aşama)
  m.cefr = { band: 'A0', plus: false };
  const z = C.buildSession(m, cat, 11, 8, R.rng(5));
  assert.ok(z.filter(x => !m.items[x.id]).every(x => x.p === 1));
  // Bugün çalışılan cümle aynı gün yeniden planlanmaz
  C.update(m, l1[2].id, 2, { ok: true }, 11);
  assert.ok(!C.buildSession(m, cat, 11, 14, R.rng(5)).some(x => x.id === l1[2].id));
});

test('kısa cevap: İngilizce soruya Yes/No + özne + yardımcı fiil', () => {
  assert.deepStrictEqual(R.shortAnswers('Does she like tea?'), [
    'Yes, she does.',
    "No, she doesn't."
  ]);
  assert.ok(R.shortAnswers('Are you busy?').includes("No, I'm not."));
  assert.ok(R.shortAnswers('Can I open the window?').includes('Yes, you can.'));
  assert.ok(R.shortAnswers('Is the hotel near?').includes("No, it isn't."));
  assert.ok(R.shortAnswers('Were you at work?').includes('Yes, I was.'));
  assert.strictEqual(R.shortAnswers('What will you do if it rains?'), null);
  assert.strictEqual(R.best(['yes she does like tea'], 'Yes, she does.').score, 1);
  const m = C.blank();
  const cat = FL.CATALOG;
  const tea = cat.find(c => c.en === 'Does she like tea?');
  C.update(m, cat.find(c => c.en === 'He plays football.').id, 3, { ok: true }, 1);
  const q = C.qaPick(m, cat, 3, 2, R.rng(1), en => !!R.shortAnswers(en));
  assert.ok(
    q.length === 3 && q.every(id => cat.find(c => c.id === id).g === 'ps'),
    'karşılaşılan yapıdan'
  );
  C.qaUpdate(m, tea.id, true, 2);
  assert.ok(
    !C.qaPick(m, cat, 9, 2, R.rng(1), en => !!R.shortAnswers(en)).includes(tea.id),
    'aynı gün yeniden yok'
  );
});

test('koç: seviye testi — yapı merdiveni, CEFR tahmini, erken durma', () => {
  const ORDER = FL.GRAM.STRUCTS.map(x => ({ g: x.g, cefr: x.cefr }));
  const ok = { ok: true, fast: true },
    slow = { ok: true, fast: false },
    no = { ok: false, fast: false };
  assert.strictEqual(C.PB, 3);
  // A1 yapılarını bilen, A2'de geçmiş ve gelecek, B1'de hiçbiri
  let st = C.placeStart(ORDER);
  const plan = {
    be: [ok, ok, ok],
    ps: [ok, slow, no], // 3'te 2: biliyor (yavaş da sayılır)
    pc: [ok, ok, no],
    can: [ok, ok, ok],
    was: [ok, no, ok],
    past: [ok, ok, no],
    fut: [slow, ok, no],
    haveto: [no, no, ok],
    should: [no, ok, no],
    pp: [no, no, no]
  };
  while (!st.done) st = C.placeBlock(st, plan[st.order[st.i].g] || [no, no, no]);
  assert.deepStrictEqual(st.cefr, { band: 'A1', plus: true }, 'A2 yapılarının yarısı: A1+');
  assert.strictEqual(st.result, 2);
  assert.ok(st.blocks.length < ORDER.length, 'art arda 3 kalınca durur');
  // hiç bilmeyen: 3 yapıdan sonra durur, sıfırdan
  st = C.placeStart(ORDER);
  while (!st.done) st = C.placeBlock(st, [no, no, no]);
  assert.strictEqual(st.blocks.length, 3);
  assert.deepStrictEqual([st.cefr.band, st.result], ['A0', 0]);
  // hepsini bilen: B1, 4. seviye
  st = C.placeStart(ORDER);
  while (!st.done) st = C.placeBlock(st, [ok, ok, ok]);
  assert.deepStrictEqual([st.cefr.band, st.result, st.blocks.length], ['B1', 4, ORDER.length]);
});

test('yapı profili: biçim biçim (olumlu / olumsuz / soru / he-she), yalnız kendi çıkardıkların', () => {
  const m = C.blank();
  const cat = FL.CATALOG;
  const ps = cat.filter(c => c.g === 'ps');
  // geniş zaman: olumlu "I" doğru, he/she hep yanlış (-s), tekrar etmek (1. aşama) sayılmaz
  for (const c of ps) {
    const good = c.who !== '3s';
    C.update(m, c.id, 3, { ok: good, mic: true, lat: 900, lvl: c.lvl, text: c.en }, 1);
    C.update(m, c.id, 1, { ok: true, lvl: c.lvl, text: c.en }, 1);
  }
  const P = C.gramProfile(m, cat);
  const row = P.rows.find(r => r.g === 'ps');
  assert.strictEqual(row.cells['3s'], 'zor', 'he/she -s zor');
  assert.strictEqual(P.rows.find(r => r.g === 'past').state, 'yok');
  assert.strictEqual(row.n, ps.length, 'yalnız 3. aşama denemeleri');
  const f = C.focusSession(m, cat, 'g:ps', 6, R.rng(2)).map(x => cat.find(c => c.id === x.id));
  assert.ok(f.every(c => c.g === 'ps'));
  assert.ok(
    f.slice(0, 3).every(c => c.who === '3s'),
    'zorlandığın biçim önce'
  );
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

test('temel yapılar: her yapı 24 cümle, her biçimde he/she; ısınma ve tekrar et havuzları', () => {
  const G = FL.GRAM;
  assert.deepStrictEqual(
    G.STRUCTS.map(x => x.g),
    ['be', 'ps', 'pc', 'can', 'was', 'past', 'fut', 'haveto', 'should', 'pp', 'cond1']
  );
  const en = FL.CATALOG.map(c => c.en.toLowerCase());
  assert.strictEqual(new Set(en).size, en.length, 'aynı cümle iki kez yok');
  for (const S of G.STRUCTS) {
    assert.ok(S.lines.length >= 24, S.g + ' havuz');
    for (const f of ['+', '-', '?']) {
      assert.ok(S.lines.filter(l => l[0] === f).length >= 8, S.g + f);
    }
    assert.ok(
      S.lines.some(l => l[1] === '3s'),
      S.g + ' he/she'
    );
    assert.ok(['A1', 'A2', 'B1'].includes(S.cefr));
  }
  for (const w of G.WARM)
    assert.ok(
      FL.CATALOG.some(c => c.g && c.en === w),
      w
    );
  assert.ok(G.WARM.length >= 6, 'ısınma her seferinde farklı 3');
  assert.ok(
    G.IMITATE.every(o => Array.isArray(o) && o.length >= 3),
    'her uzunlukta seçenek'
  );
  const fut = FL.CATALOG.find(c => c.en === "I'm going to play football tomorrow.");
  const it = FL.itemFor(fut.id, 3);
  assert.ok(R.best(it.alt, it.target).score < 1 && it.alt.length === 1, 'will de kabul edilir');
});

test('Türkçe "O": he / she ikisi de doğru (his / him / her dahil)', () => {
  assert.deepStrictEqual(R.genderAlts('She is a teacher.'), ['He is a teacher.']);
  assert.deepStrictEqual(R.genderAlts("He didn't call me."), ["She didn't call me."]);
  assert.ok(R.genderAlts('Is she your sister?').includes('Is he your sister?'));
  const her = R.genderAlts('She should see her doctor.');
  assert.ok(her.includes('He should see his doctor.'));
  assert.ok(R.genderAlts('Did you call him?').includes('Did you call her?'));
  assert.deepStrictEqual(R.genderAlts('I play football.'), []);
  assert.ok(!R.genderAlts('There is a theme.').length, 'kelime içinde "he" değişmez');
  assert.strictEqual(R.best(['he is a teacher'], R.genderAlts('She is a teacher.')[0]).score, 1);
});

test('eşleşme: sesteşler, konuşma dili, noktalı kısaltmalar doğru sayılır', () => {
  assert.strictEqual(R.match('me to', 'Me too.').score, 1);
  assert.strictEqual(R.match('I am going to play', "I'm gonna play.").score, 1);
  assert.strictEqual(R.match("I'm gonna play football", "I'm going to play football.").score, 1);
  assert.strictEqual(R.match('can you here me', 'Can you hear me?').score, 1);
  assert.strictEqual(R.match('I watch T.V. every evening', 'I watch TV every evening.').score, 1);
  assert.strictEqual(R.match('four you', 'For you.').score, 1);
  assert.ok(R.match('I play tennis', 'I play football.').score < 0.8);
});

test('hız ölçümü kapalıyken (speed: false) yavaş cevap cezalandırılmaz ama süre kaydedilir', () => {
  const m = C.blank();
  C.update(
    m,
    'q',
    3,
    { ok: true, mic: true, speed: false, lat: 7000, lvl: 2, text: 'Is it far?' },
    1
  );
  assert.strictEqual(m.p3.length, 1, 'süre kaydedildi');
  assert.strictEqual(m.items.q.st, 3, 'tek doğru: Çıkarabiliyor');
  C.update(
    m,
    'q',
    3,
    { ok: true, mic: true, speed: false, lat: 7000, lvl: 2, text: 'Is it far?' },
    2
  );
  assert.strictEqual(m.items.q.st, 4, 'hız yerine ikinci doğru: Otomatik');
  const a = C.blank(),
    b = C.blank();
  C.update(
    a,
    'q',
    3,
    { ok: true, mic: true, speed: false, lat: 800, lvl: 2, text: 'Is it far?' },
    1
  );
  C.update(
    b,
    'q',
    3,
    { ok: true, mic: true, speed: false, lat: 9000, lvl: 2, text: 'Is it far?' },
    1
  );
  assert.strictEqual(a.theta, b.theta, 'puan süreye bakmaz');
});

test('ilerleme: yeni cümle aynı gün Isın → Hatırla → Çıkar, ertesi gün Otomatik; her basamak çubuğa sayılır', () => {
  const m = C.blank();
  const cat = FL.CATALOG;
  const c = cat.find(x => x.lvl === 1);
  const r = { ok: true, mic: true, speed: false, lat: 3000, lvl: 1, text: c.en };
  const before = C.levelStatus(m, cat, 1).pct;
  C.update(m, c.id, 1, r, 10);
  C.update(m, c.id, 2, r, 10);
  C.update(m, c.id, 3, r, 10);
  assert.strictEqual(m.items[c.id].st, 3, 'ilk gün: Çıkarabiliyor');
  assert.strictEqual(m.items[c.id].due, 11, 'ertesi gün yeniden');
  const mid = C.levelStatus(m, cat, 1);
  assert.ok(mid.pct > before && mid.learning === 1 && mid.auto === 0, 'çubuk ilerledi');
  C.update(m, c.id, 3, r, 11);
  assert.strictEqual(m.items[c.id].st, 4, 'ertesi gün yeniden çıkarınca Otomatik');
  assert.strictEqual(C.levelStatus(m, cat, 1).auto, 1);
});

test('anlama: Türkçe anlam kontrolü (kökler + olumlu / olumsuz)', () => {
  const ok = (said, ref) => R.trMeaning([said], ref).ok;
  assert.ok(ok('kahve içmiyorum', 'Kahve içmem.'));
  assert.ok(!ok('kahve içerim', 'Kahve içmem.'), 'olumsuz ≠ olumlu');
  assert.ok(ok('o futbol oynuyor', 'O futbol oynar.'));
  assert.ok(!ok('futbol izler', 'O futbol oynar.'));
  assert.ok(ok('şimdi çalışıyorum', 'Şu an çalışıyorum.'));
  assert.ok(!ok('çalışmıyorum', 'Şu an çalışıyorum.'));
  assert.ok(ok('onun gelmesine gerek yok', 'Onun gelmesi gerekmiyor.'));
  assert.ok(ok('yemek yapar mısın', 'Yemek yapabilir misin?'));
  assert.ok(!ok('bilmiyorum', 'Bir film izledik.'));
  assert.ok(!R.trNeg('Dinlenmelisin.'), '-meli olumsuz değil');
});

test('anlama kaydı: basamak değişmez; "anlıyor ama söyleyemiyor" ve yapı tablosunda anlama', () => {
  const m = C.blank();
  const cat = FL.CATALOG;
  const c = cat.find(x => x.g === 'past' && x.f === '-');
  C.update(m, c.id, 3, { ok: false, mic: true, lvl: c.lvl, text: c.en }, 1);
  C.listenUpdate(m, c.id, true, 1, c.en);
  assert.strictEqual(m.items[c.id].st, 0, 'anlamak basamak atlatmaz');
  const ins = C.insights(m, cat);
  assert.ok(ins.understandNotSay.includes(c.id));
  assert.ok(ins.recOnly.length > 0, 'kelimeler: duyunca anladı');
  const row = C.gramProfile(m, cat).rows.find(r => r.g === 'past');
  assert.strictEqual(row.cells.anl, 'iyi1');
  assert.strictEqual(row.n, 1, 'anlama üretim sayısına karışmaz');
});

test("eşleşme: kısaltmalar — he's / she's (is ya da has), 'd (would / had), wasn't…", () => {
  assert.strictEqual(R.match('He is cooking dinner', "He's cooking dinner.").score, 1);
  assert.strictEqual(R.match("She's just arrived", 'She has just arrived.').score, 1);
  assert.strictEqual(R.match("she's a teacher", 'She is a teacher.').score, 1);
  assert.strictEqual(R.match("I'd like a coffee", 'I would like a coffee.').score, 1);
  assert.strictEqual(R.match('I was not at home', "I wasn't at home.").score, 1);
  assert.strictEqual(R.match("they'll come", 'They will come.').score, 1);
  assert.ok(R.match('she was a teacher', 'She is a teacher.').score < 1);
});

test('öğrenme anı: ipucuyla doğru ya da aynı gün takılma "takıldı" sayılmaz, basamak düşmez', () => {
  const m = C.blank();
  C.update(m, 'a', 2, { ok: true, lvl: 1, text: 'I play football.' }, 1);
  const st = m.items.a.st;
  C.update(
    m,
    'a',
    3,
    { ok: false, learning: true, mic: true, lvl: 1, text: 'I play football.', missed: ['play'] },
    1
  );
  assert.deepStrictEqual([m.items.a.miss, m.items.a.st, m.items.a.due], [0, st, 2]);
  assert.ok(!m.errs.play && !(m.words.play && m.words.play.miss), 'zayıf kelime sayılmaz');
  C.update(m, 'a', 3, { ok: false, mic: true, lvl: 1, text: 'I play football.' }, 2);
  assert.strictEqual(m.items.a.miss, 1, 'gerçek takılma sayılır');
});

console.log(`\n${passed} test geçti.`);
