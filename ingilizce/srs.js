// Yolda İngilizce — aralıklı tekrar ve cümle karşılaştırma (arayüzden bağımsız, test edilebilir).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_SRS = factory();
})(this, function () {
  'use strict';

  // Kutu numarası → kaç gün sonra tekrar. Doğru bildikçe kart bir üst kutuya çıkar.
  const DAYS = [0, 1, 3, 7, 14, 30, 60, 120];
  const MAXBOX = DAYS.length - 1;

  function dayOf(ms) {
    const off = new Date(ms).getTimezoneOffset() * 60000;
    return Math.floor((ms - off) / 86400000);
  }

  function fresh(today) {
    return { box: 0, due: today, seen: 0, lapses: 0, met: false };
  }

  // Yeni kartla tanışıldı: aynı oturumda ilk yoklama yapılacak.
  function meet(st, today) {
    return Object.assign(fresh(today), st, { met: true, due: today });
  }

  // Ön denemede doğrudan bildi: öğretmeye gerek yok, bir hafta sonra yoklanır.
  function known(st, today) {
    return Object.assign(fresh(today), st, { met: true, box: 3, due: today + DAYS[3], seen: 1 });
  }

  // Doğru: bir üst kutu, aralık uzar. Yanlış: başa döner, bugün yeniden sorulur.
  function grade(st, ok, today) {
    const s = Object.assign(fresh(today), st, { met: true });
    s.seen++;
    if (ok) {
      s.box = Math.min(s.box + 1, MAXBOX);
      s.due = today + DAYS[s.box];
    } else {
      if (s.box > 0) s.lapses++;
      s.box = 0;
      s.due = today;
    }
    return s;
  }

  // Ölçüt: hiç notlanmamış yeni kart aynı gün 2 kez doğru hatırlanmalı; daha önce görülmüş kart için 1 yeter.
  function needHits(st) {
    return !st || !st.seen ? 2 : 1;
  }

  // Hangi alıştırma? Yeni → tanış. Sana söylenen → dinle ve anla.
  // Senin söyleyeceğin: ilk yoklamada kelimeleri diz, sonra Türkçesinden kendin söyle.
  // Sana söylenen kart oturunca: Türkçe anlam yerine doğru İngilizce cevabı seç.
  function exercise(card, st) {
    if (!st || !st.met) return 'meet';
    // Sana söylenen: ilk yoklamada anlamı seç; sonra duyduğunu aynen tekrar et ya da kendi cevabını ver.
    if (card.who === 'them') {
      if (st.box === 0) return 'hear';
      return st.box >= 2 && card.reply ? 'reply' : 'echo';
    }
    return st.box === 0 ? 'build' : 'say';
  }

  // "Söyle" alıştırmasında ipucu: önce Türkçe çeviri, sonra durum, en sonda karşı tarafın İngilizce sözü.
  // Türkçe ipucu böylece adım adım geri çekilir; hedef İngilizce → anlam yolunu kurmak.
  function cueMode(card, st) {
    const b = st ? st.box : 0;
    if (b >= 3 && card.cue) return 'cue';
    if (b >= 2 && card.sit) return 'sit';
    return 'tr';
  }

  // Bugünkü tur: vadesi gelen tekrarlar + sınırlı sayıda yeni kart (sıralı).
  // prefer ('me' | 'them'): sıradaki yeni kartlar arasında zayıf beceriye ait olanlar öne alınır;
  // sahne sırası bozulmasın diye yalnız yakın adaylar (2 × newLimit) içinde.
  function plan(cards, states, today, newLimit, maxReview, prefer) {
    const review = [],
      cand = [];
    for (const c of cards) {
      const st = states[c.id];
      if (st && st.met) {
        if (st.due <= today) review.push(c);
      } else if (cand.length < newLimit * (prefer ? 2 : 1)) cand.push(c);
    }
    const fresh = prefer
      ? cand
          .filter(c => c.who === prefer)
          .concat(cand.filter(c => c.who !== prefer))
          .slice(0, newLimit)
      : cand;
    review.sort(
      (a, b) => states[a.id].due - states[b.id].due || states[a.id].box - states[b.id].box
    );
    return {
      review: review.slice(0, maxReview || 40).map(c => c.id),
      fresh: fresh.map(c => c.id)
    };
  }

  function counts(cards, states, today) {
    let due = 0,
      known = 0,
      met = 0,
      tomorrow = 0;
    for (const c of cards) {
      const st = states[c.id];
      if (!st || !st.met) continue;
      met++;
      if (st.box >= 1) known++;
      if (st.due <= today) due++;
      if (st.due <= today + 1) tomorrow++;
    }
    return { due, known, met, tomorrow, total: cards.length };
  }

  // ---- cümle karşılaştırma (konuşma tanıma sonucu ↔ hedef)
  const NUM = {
    zero: '0',
    one: '1',
    two: '2',
    three: '3',
    four: '4',
    five: '5',
    six: '6',
    seven: '7',
    eight: '8',
    nine: '9',
    ten: '10',
    eleven: '11',
    twelve: '12',
    thirteen: '13',
    fourteen: '14',
    fifteen: '15',
    twenty: '20',
    thirty: '30',
    forty: '40',
    fifty: '50',
    hundred: '100'
  };
  const CONTR = {
    "i'm": 'i am',
    "i'd": 'i would',
    "i'll": 'i will',
    "i've": 'i have',
    "you're": 'you are',
    "we're": 'we are',
    "we'll": 'we will',
    "they're": 'they are',
    "it's": 'it is',
    "that's": 'that is',
    "what's": 'what is',
    "there's": 'there is',
    "here's": 'here is',
    "let's": 'let us',
    "don't": 'do not',
    "doesn't": 'does not',
    "didn't": 'did not',
    "isn't": 'is not',
    "aren't": 'are not',
    "hasn't": 'has not',
    "haven't": 'have not',
    "can't": 'can not',
    cannot: 'can not',
    wifi: 'wi fi',
    checkout: 'check out',
    "won't": 'will not',
    ok: 'okay'
  };

  // Yazarken kesme işareti çoğu zaman atlanır (dont, hasnt). Başka bir kelimeyle karışanlar hariç.
  const CLASH = new Set([
    'its',
    'id',
    'ill',
    'well',
    'were',
    'wed',
    'shed',
    'hell',
    'lets',
    'wont'
  ]);
  for (const k of Object.keys(CONTR)) {
    const bare = k.replace(/'/g, '');
    if (bare !== k && !CLASH.has(bare) && !CONTR[bare]) CONTR[bare] = CONTR[k];
  }

  function normWord(w) {
    w = w.toLowerCase().replace(/[’‘`]/g, "'");
    w = w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
    if (!w) return [];
    if (CONTR[w]) return CONTR[w].split(' ');
    if (NUM[w]) return [NUM[w]];
    w = w.replace(/'/g, '');
    return w ? [w] : [];
  }

  // Hedef cümlenin görünen kelimeleri (noktalama hariç)
  function words(s) {
    return s
      .replace(/[.,?!]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  function flat(s) {
    const out = [];
    s.replace(/-/g, ' ')
      .split(/\s+/)
      .forEach(w => normWord(w).forEach(t => out.push(t)));
    return out;
  }

  // Söylenen ile hedefi kelime kelime eşle (en uzun ortak alt dizi).
  // score: hedef kelimelerin ne kadarı doğru sırayla söylendi. words: hedefin her kelimesi doğru mu.
  function match(said, target) {
    const tw = words(target);
    const tt = [];
    tw.forEach((w, i) => w.split('-').forEach(p => normWord(p).forEach(t => tt.push({ t, i }))));
    const st = flat(said);
    const n = tt.length,
      m = st.length;
    const L = [];
    for (let i = 0; i <= n; i++) L.push(new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        L[i][j] = tt[i].t === st[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const hit = new Array(n).fill(false);
    let i = 0,
      j = 0;
    while (i < n && j < m) {
      if (tt[i].t === st[j]) {
        hit[i] = true;
        i++;
        j++;
      } else if (L[i + 1][j] >= L[i][j + 1]) i++;
      else j++;
    }
    const okWord = tw.map(() => true);
    tt.forEach((x, k) => {
      if (!hit[k]) okWord[x.i] = false;
    });
    const score = n ? L[0][0] / n : 0;
    return { score, words: tw.map((w, k) => ({ w, ok: okWord[k] })) };
  }

  function best(alts, target) {
    let b = null;
    for (const a of alts) {
      const r = match(a, target);
      if (!b || r.score > b.score) b = Object.assign(r, { said: a });
    }
    return b || { score: 0, words: match('', target).words, said: '' };
  }

  // ---- karıştırma
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Kelime kartları: sırası asıl cümleyle aynı çıkmasın.
  function tiles(en, rnd) {
    const w = words(en);
    if (w.length < 2) return w;
    let s = shuffle(w, rnd);
    for (let k = 0; k < 5 && s.join(' ') === w.join(' '); k++) s = shuffle(w, rnd);
    if (s.join(' ') === w.join(' ')) s = w.slice(1).concat(w[0]);
    return s;
  }
  function sameOrder(placed, en) {
    return placed.join(' ') === words(en).join(' ');
  }
  // Dinle-anla seçenekleri: doğru anlam + farklı anlamlı 3 çeldirici (önce aynı sahneden).
  function options(card, pool, rnd, k) {
    k = k || 4;
    const seen = new Set([card.tr]);
    const out = [card.tr];
    const same = shuffle(
      pool.filter(c => c.scene === card.scene),
      rnd
    );
    const other = shuffle(
      pool.filter(c => c.scene !== card.scene),
      rnd
    );
    for (const c of same.concat(other)) {
      if (out.length >= k) break;
      if (!seen.has(c.tr)) {
        seen.add(c.tr);
        out.push(c.tr);
      }
    }
    return shuffle(out, rnd);
  }

  // "Ne cevap verirsin?" şıkları: doğru cevap + aynı sahnede senin söyleyeceğin başka cümleler.
  // Doğru sayılan öteki cevaplar çeldirici olmaz.
  function replyOptions(card, pool, rnd, k) {
    k = k || 4;
    const ok = new Set(card.reply);
    const out = [card.reply[0]];
    const same = shuffle(
      pool.filter(c => c.scene === card.scene),
      rnd
    );
    const other = shuffle(
      pool.filter(c => c.scene !== card.scene),
      rnd
    );
    for (const c of same.concat(other)) {
      if (out.length >= k) break;
      if (!ok.has(c.en) && !out.includes(c.en)) out.push(c.en);
    }
    return shuffle(out, rnd);
  }

  function streak(s, today) {
    s = s || { last: -1, n: 0 };
    if (s.last === today) return s;
    return { last: today, n: s.last === today - 1 ? s.n + 1 : 1 };
  }

  return {
    DAYS,
    dayOf,
    meet,
    known,
    grade,
    exercise,
    needHits,
    cueMode,
    replyOptions,
    plan,
    counts,
    match,
    best,
    words,
    tokens: flat,
    rng,
    shuffle,
    tiles,
    sameOrder,
    options,
    streak
  };
});
