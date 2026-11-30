// Yolda İngilizce — Kalıp avı: gün içinde gördüğün şeylerle, sabit bir kalıbın boşluğunu doldurarak cümle kurmak.
// Neden: kendi kurduğun cümle hazır okuduğundan iyi hatırlanır; aynı kalıbı farklı kelimelerle kullanmak
// cümleyi değil kalıbı öğretir. Risk: düzeltilmeyen hata. Bu yüzden iskelet sabit, yalnız boşluk değişir;
// en sık hatalar burada hemen yakalanır, gerisi akşam kontrol edilir; kontrol edilmemiş cümle tekrar edilmez.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./srs.js'));
  else root.YI_HUNT = factory(root.YI_SRS);
})(this, function (R) {
  'use strict';

  // pre ___ post. needDet: boşluk "a / an / some / the…" gibi bir belirleyiciyle başlamalı.
  const PATTERNS = [
    {
      key: 'have',
      pre: 'Can I have',
      post: '?',
      tr: '… alabilir miyim?',
      model: 'Can I have a coffee?',
      modelTr: 'Bir kahve alabilir miyim?',
      ex: ['a menu', 'a towel', 'the bill', 'some water'],
      needDet: true,
      tip: 'Tek bir şey için “a”, sesli harfle başlıyorsa “an”; su, ekmek, bilgi gibi sayılamayanlar için “some”.'
    },
    {
      key: 'where',
      pre: 'Where is the',
      post: '?',
      tr: '… nerede?',
      model: 'Where is the toilet?',
      modelTr: 'Tuvalet nerede?',
      ex: ['station', 'lift', 'exit', 'meeting room'],
      needDet: false,
      tip: '“the” kalıbın içinde; boşluğa yalnız şeyin adını koy.'
    },
    {
      key: 'need',
      pre: 'I need',
      post: '.',
      tr: '… lazım / … ihtiyacım var.',
      model: 'I need a taxi.',
      modelTr: 'Bir taksiye ihtiyacım var.',
      ex: ['a pen', 'a charger', 'an umbrella', 'some help'],
      needDet: true,
      tip: '“a / an / some” unutma: “I need a pen”, “I need some help”.'
    },
    {
      key: 'near',
      pre: 'Is there',
      post: 'near here?',
      tr: 'Yakında … var mı?',
      model: 'Is there a pharmacy near here?',
      modelTr: 'Yakında bir eczane var mı?',
      ex: ['a bank', 'a café', 'an ATM', 'a supermarket'],
      needDet: true,
      tip: 'Tek bir yer için “a / an”: “Is there an ATM near here?”'
    }
  ];

  // Türkçe konuşanların en sık yanıldığı sayılamayan isimler
  const UNCOUNT = new Set(
    'water information luggage baggage advice money bread furniture help milk rice music news homework traffic weather work equipment wifi paper toast juice'.split(
      ' '
    )
  );
  // Sesli harfle yazılıp ünsüzle okunanlar (a) ve tersi (an)
  const A_BEFORE = /^(uni|use|usu|euro|one|once)/;
  const AN_BEFORE = /^(hour|honest|honou?r|heir)/;
  const IRREG = new Set('people children men women feet teeth mice sheep fish'.split(' '));
  const DETS = new Set(
    'a an the some any my your his her our their this that these those another two three four five six seven eight nine ten'.split(
      ' '
    )
  );
  const NUMS = new Set('two three four five six seven eight nine ten'.split(' '));

  const low = s => s.toLowerCase().replace(/[’`]/g, "'");
  const toks = s =>
    low(s)
      .replace(/[^a-z0-9'é\s-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

  function vowelSound(w) {
    if (AN_BEFORE.test(w)) return true;
    if (A_BEFORE.test(w)) return false;
    if (/^[0-9]/.test(w)) return /^(8|11|18|80)/.test(w);
    return /^[aeiou]/.test(w);
  }

  // Cümleden boşluğu çıkar: kalıbın başı ve sonu arasında kalan kelimeler.
  function blank(p, text) {
    const t = toks(text),
      pre = toks(p.pre),
      post = toks(p.post);
    let i = 0;
    while (i < pre.length && t[i] === pre[i]) i++;
    if (i < pre.length) return null;
    let j = t.length;
    let k = post.length;
    while (k > 0 && t[j - 1] === post[k - 1]) {
      j--;
      k--;
    }
    if (k > 0) return null;
    return t.slice(i, j);
  }

  // Uyarılar: [{ msg, hint }]. Boş dizi = bilinen sık hatalardan biri yok (yine de akşam kontrol edilir).
  function check(p, text) {
    const out = [];
    const t = toks(text);
    if (!t.length) return [{ msg: 'Cümle boş.' }];
    const b = blank(p, text);
    if (!b) {
      const want = (p.pre + ' ___ ' + p.post).replace(/\s+([?.])/g, '$1');
      out.push({
        msg: `Kalıbın iskeleti değişmiş. Böyle kalmalı: “${want}”`,
        hint: 'İskelet sabit, yalnız boşluk değişir.'
      });
      return out;
    }
    if (!b.length) return [{ msg: 'Boşluğa bir şey koymadın.' }];
    for (let i = 0; i < t.length - 1; i++) {
      const w = t[i],
        n = t[i + 1];
      if (w === 'a' && vowelSound(n))
        out.push({
          msg: `“a ${n}” değil, “an ${n}”.`,
          hint: 'Sesli harfle okunan kelimeden önce “an”.'
        });
      if (w === 'an' && !vowelSound(n))
        out.push({ msg: `“an ${n}” değil, “a ${n}”.`, hint: 'Ünsüzle okunan kelimeden önce “a”.' });
      if ((w === 'a' || w === 'an') && UNCOUNT.has(n))
        out.push({
          msg: `“${n}” sayılamaz: “a ${n}” değil, “some ${n}” (ya da “the ${n}”).`,
          hint: 'Sayılamayan şeyler “a / an” almaz.'
        });
      if (
        (NUMS.has(w) || /^[2-9]$|^[1-9][0-9]+$/.test(w)) &&
        /^[a-z]{3,}$/.test(n) &&
        !/s$/.test(n) &&
        !IRREG.has(n) &&
        !UNCOUNT.has(n)
      )
        out.push({
          msg: `“${w} ${n}” değil, “${w} ${n}s”.`,
          hint: 'Birden fazlaysa isim -s alır.'
        });
    }
    if (
      p.needDet &&
      !DETS.has(b[0]) &&
      !UNCOUNT.has(b[b.length - 1]) &&
      !/s$/.test(b[b.length - 1])
    )
      out.push({
        msg: `“${b.join(' ')}” önüne büyük ihtimalle “a / an / some / the” gerekiyor.`,
        hint: p.tip
      });
    if (!p.needDet && DETS.has(b[0]) && b[0] !== 'my')
      out.push({ msg: `Kalıpta zaten “the” var; “${b[0]}” fazla.`, hint: p.tip });
    return out;
  }

  // Akşam kontrolü için Claude'a gidecek komut: önce ipucu, sonra doğrusu.
  function claudePrompt(items) {
    const list = items
      .slice()
      .sort((a, b) => (b.unsure ? 1 : 0) - (a.unsure ? 1 : 0))
      .map((x, i) => `${i + 1}. ${x.text}${x.unsure ? '   (not sure)' : ''}`)
      .join('\n');
    return [
      "I'm a Turkish learner of English (around A2). Today I made these sentences with simple patterns, about things I saw:",
      '',
      list,
      '',
      'For each sentence:',
      '- If it is correct and natural, just write ✓.',
      '- If it is wrong, do NOT give the correct sentence yet. Give a short hint in Turkish (for example: “a / an’a bak”, “bir kelime eksik”, “çoğul olmalı”).',
      'I will send my fixed versions. Then tell me if they are right; if a sentence is still wrong, give the correct form.'
    ].join('\n');
  }

  return { PATTERNS, check, blank, claudePrompt, vowelSound };
});
