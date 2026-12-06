// Hızlı konuşma — söylenen cümleyi hedefle karşılaştırma ve küçük yardımcılar (arayüzden bağımsız, test edilebilir).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_SRS = factory();
})(this, function () {
  'use strict';

  function dayOf(ms) {
    const off = new Date(ms).getTimezoneOffset() * 60000;
    return Math.floor((ms - off) / 86400000);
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
    "i'd": "i 'd",
    "i'll": 'i will',
    "i've": 'i have',
    "you're": 'you are',
    "we're": 'we are',
    "we'll": 'we will',
    "they're": 'they are',
    // "'s" hem is hem has, "'d" hem would hem had olabilir: eşleşmede ikisi de kabul (bkz. same)
    "he's": "he 's",
    "she's": "she 's",
    "it's": "it 's",
    "that's": "that 's",
    "what's": "what 's",
    "where's": "where 's",
    "who's": "who 's",
    "how's": "how 's",
    "there's": "there 's",
    "here's": "here 's",
    "he'd": "he 'd",
    "she'd": "she 'd",
    "you'd": "you 'd",
    "we'd": "we 'd",
    "they'd": "they 'd",
    "he'll": 'he will',
    "she'll": 'she will',
    "it'll": 'it will',
    "you'll": 'you will',
    "they'll": 'they will',
    "you've": 'you have',
    "we've": 'we have',
    "they've": 'they have',
    "wasn't": 'was not',
    "weren't": 'were not',
    "hadn't": 'had not',
    "couldn't": 'could not',
    "wouldn't": 'would not',
    "shouldn't": 'should not',
    "mustn't": 'must not',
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

  // Konuşma tanımanın sık yazdığı konuşma dili biçimleri
  const SPOKEN = {
    gonna: 'going to',
    wanna: 'want to',
    gotta: 'got to',
    cannot: 'can not',
    okay: 'ok'
  };
  // Sesteşler: tanıyıcı bağlamı bilmeden birini seçer ("too" yerine "to"); hepsi aynı sayılır.
  const HOMO = {
    too: 'to',
    2: 'to',
    4: 'for',
    hear: 'here',
    write: 'right',
    know: 'no',
    buy: 'by',
    bye: 'by',
    sea: 'see',
    weak: 'week',
    won: '1',
    knew: 'new',
    meat: 'meet',
    our: 'hour',
    weight: 'wait',
    ate: '8',
    whether: 'weather',
    wear: 'where'
  };
  function normWord(w) {
    w = w.toLowerCase().replace(/[’‘`]/g, "'");
    w = w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '').replace(/\./g, '');
    if (!w) return [];
    if (SPOKEN[w]) return SPOKEN[w].split(' ');
    let out;
    if (CONTR[w]) out = CONTR[w].split(' ');
    else if (NUM[w]) out = [NUM[w]];
    else {
      w = w.replace(/'/g, '');
      out = w ? [w] : [];
    }
    return out.map(t => HOMO[t] || t);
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

  // İki kelime aynı mı: "'s" = is / has, "'d" = would / had
  const S_FORMS = { "'s": ['is', 'has'], "'d": ['would', 'had'] };
  function same(a, b) {
    if (a === b) return true;
    return (S_FORMS[a] || []).includes(b) || (S_FORMS[b] || []).includes(a);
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
        L[i][j] = same(tt[i].t, st[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const hit = new Array(n).fill(false);
    let i = 0,
      j = 0;
    while (i < n && j < m) {
      if (same(tt[i].t, st[j])) {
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
  function streak(s, today) {
    s = s || { last: -1, n: 0 };
    if (s.last === today) return s;
    return { last: today, n: s.last === today - 1 ? s.n + 1 : 1 };
  }

  // Gevşek eşleme (yalnız seviye testi): istek kalıpları birbirine denk sayılır
  // (I'd like / I want / I'll have / can I have / could I have…), "please" ve a/an/the/some önemsenmez.
  const REQ = [
    ['i', 'would', 'like'],
    ['i', "'d", 'like'],
    ['i', 'want'],
    ['i', 'will', 'have'],
    ['can', 'i', 'have'],
    ['could', 'i', 'have'],
    ['may', 'i', 'have'],
    ['can', 'i', 'get'],
    ['could', 'i', 'get']
  ];
  const SKIP = new Set(['please', 'a', 'an', 'the', 'some']);
  function canon(s) {
    let t = flat(s);
    for (const r of REQ)
      if (r.every((w, i) => t[i] === w)) {
        t = ['REQ'].concat(t.slice(r.length));
        break;
      }
    return t.filter(w => !SKIP.has(w)).join(' ');
  }
  function looseOk(alts, target) {
    const c = canon(target);
    return alts.some(a => {
      const m = match(canon(a).replace('REQ', 'req'), c.replace('REQ', 'req'));
      return m.score >= 0.8;
    });
  }

  // Türkçede "o / onun / onu" cinsiyet bildirmez: Türkçeden söylerken he ↔ she (his / him ↔ her)
  // ikisi de doğrudur. Hedef cümlenin cinsiyeti değiştirilmiş söyleyişlerini döndürür.
  // "her" hem "his" hem "him" olabilir: ikisi de üretilir.
  function genderAlts(s) {
    if (!/\b(he|she|his|him|her|hers)\b/i.test(s)) return [];
    const keep = (w, to) => (/^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to);
    const swap = herTo =>
      s.replace(/\b(he|she|his|him|her|hers)\b/gi, w => {
        const l = w.toLowerCase();
        const to = { he: 'she', she: 'he', his: 'her', him: 'her', hers: 'his', her: herTo }[l];
        return keep(w, to);
      });
    return [...new Set([swap('his'), swap('him')])].filter(x => x !== s);
  }

  // ---- Türkçe anlam kontrolü ("Dinle, Türkçesini söyle"): Türkçe çok biçimli olduğundan kelime kökleri
  // (ilk 4 harf) aranır; olumlu / olumsuz uyumu ayrıca kontrol edilir ("içer" ≠ "içmez").
  // Yaklaşık bir kontrol: yanlış sayılırsa kullanıcı "Doğru söyledim" ile düzeltebilir.
  const TR_STOP = new Set(
    'o ben sen biz siz onlar bir bu şu mi mı mu mü misin mısın musun müsün miyim mıyım ve da de ile çok şu an genelde her benim senin onun bana sana ona beni seni onu bizi'.split(
      ' '
    )
  );
  function trTok(s) {
    return String(s || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/[’'`]/g, ' ')
      .replace(/[^a-zçğıöşü0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }
  function trKeys(ref) {
    return [...new Set(trTok(ref).filter(w => !TR_STOP.has(w) && w.length >= 2))];
  }
  // Aynı kökten mi: ortak başlangıç kısa kelimede (≤ 4 harf) en az 2, uzunda en az 3 harf
  // ("içmem" ~ "içmiyorum", "oynar" ~ "oynuyor", "değilim" ~ "değil").
  function sameRoot(ref, w) {
    let i = 0;
    while (i < ref.length && i < w.length && ref[i] === w[i]) i++;
    return i >= (ref.length <= 4 ? 2 : 3) && w.length >= 2;
  }
  // Olumsuzluk: değil / yok / -me- (-mez, -miyor, -medi, -meyecek, -memiş, -mem…); -meli zorunluluktur, sayılmaz
  function trNeg(s) {
    return trTok(s).some(
      w =>
        w === 'değil' ||
        w.startsWith('değil') ||
        w === 'yok' ||
        /m[ıiuü]yor/.test(w) ||
        /[^aeıioöuü]?m[ae](z|d[ıiuü]|y[ae]c|m[ıiuü]ş|s[ıi]n|m(?!ek|ak))/.test(w.slice(2))
    );
  }
  function trMeaning(alts, ref) {
    const keys = trKeys(ref);
    const neg = trNeg(ref);
    let best = { ok: false, score: 0, said: (alts && alts[0]) || '' };
    for (const a of alts || []) {
      const ws = trTok(a);
      const hit = keys.filter(k => ws.some(w => sameRoot(k, w)));
      const score = keys.length ? hit.length / keys.length : 0;
      const ok = score >= 0.6 && trNeg(a) === neg;
      if (ok && !best.ok) best = { ok, score, said: a };
      else if (!best.ok && score > best.score) best = { ok, score, said: a };
    }
    return best;
  }

  // ---- İngilizce soruya kısa cevap: "Does she like tea?" → "Yes, she does." / "No, she doesn't."
  // Evet/hayır soruları için; yardımcı fiil ve özne sorudan çıkarılır. Wh- sorularında null.
  const NEG = {
    do: "don't",
    does: "doesn't",
    did: "didn't",
    can: "can't",
    will: "won't",
    should: "shouldn't",
    is: "isn't",
    are: "aren't",
    was: "wasn't",
    were: "weren't",
    have: "haven't",
    has: "hasn't"
  };
  const SUBJ = {
    you: ['I', 'we'],
    i: ['you'],
    he: ['he'],
    she: ['she'],
    it: ['it'],
    we: ['we', 'you'],
    they: ['they']
  };
  function shortAnswers(q) {
    const w = q
      .replace(/[?.!,]/g, '')
      .trim()
      .split(/\s+/);
    const aux = (w[0] || '').toLowerCase();
    if (!NEG[aux] || !w[1]) return null;
    const subs = SUBJ[w[1].toLowerCase()] || ['it'];
    const out = [];
    for (const S of subs) {
      // be: you → I am / I was; I → you are / you were
      let a = aux;
      if (S === 'I' && (aux === 'are' || aux === 'were')) a = aux === 'are' ? 'am' : 'was';
      if (S === 'you' && (aux === 'is' || aux === 'was') && w[1].toLowerCase() === 'i')
        a = aux === 'is' ? 'are' : 'were';
      out.push(`Yes, ${S} ${a}.`);
      out.push(a === 'am' ? "No, I'm not." : `No, ${S} ${NEG[a] || a + ' not'}.`);
    }
    return out;
  }

  return {
    shortAnswers,
    dayOf,
    match,
    best,
    words,
    tokens: flat,
    rng,
    shuffle,
    streak,
    looseOk,
    genderAlts,
    trMeaning,
    trKeys,
    trNeg
  };
});
