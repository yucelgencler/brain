// Yolda İngilizce — sahneler ve kalıp cümleler.
// Her satır: ['m' | 't', İngilizce, Türkçe, not?]
//   m = sen söylersin (konuşma kartı), t = sana söylenir (dinleyip anlama kartı)
// Diyalog satırı: ['m' | 't', İngilizce, Türkçe?]. Kalıplardan biriyle aynıysa Türkçesi oradan gelir.
// sit:   kart oturdukça Türkçe çeviri yerine gösterilen durum ("Garsondan hesabı iste.")
// cue:   daha da oturunca ipucu karşı tarafın İngilizce sözü olur (yoksa diyalogdan alınır)
// reply: sana söylenen cümleye verilecek cevap(lar); ilki doğru şık, ötekiler de doğru sayılır
// Kart kimliği sahne + İngilizce metinden üretilir; metni değiştirirsen o kartın ilerlemesi sıfırlanır.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_DATA = factory();
})(this, function () {
  'use strict';

  const GROUPS = [
    { key: 'travel', title: 'Seyahat' },
    { key: 'fair', title: 'Fuar' }
  ];

  const RAW = [
    {
      key: 'rescue',
      group: 'travel',
      emoji: '🛟',
      title: 'Kurtarıcı cümleler',
      en: 'asking for help when I do not understand',
      role: 'a friendly local person on the street',
      sit: {
        'Sorry, could you say that again?':
          'Karşındakinin dediğini kaçırdın; tekrar etmesini iste.',
        'Could you speak more slowly, please?': 'Çok hızlı konuşuyor; yavaşlamasını rica et.',
        "I don't understand.": 'Söyleneni hiç anlamadın; bunu açıkça söyle.',
        'What does this mean?': 'Tabelada bilmediğin bir kelime var; gösterip anlamını sor.',
        'How do you say this in English?': 'Bir şeyi gösteriyorsun; İngilizcede adını sor.',
        'Can you write it down, please?':
          'Adresi söyledi ama aklında tutamayacaksın; yazmasını iste.',
        'Excuse me, can you help me?': 'Sokakta birine yaklaşıp yardım iste.',
        'Just a moment, please.': 'Pasaportunu çantada arıyorsun; biraz beklemesini iste.',
        "Thank you, that's very kind.": 'Biri sana yol tarif etti; nazikçe teşekkür et.'
      },
      cue: {
        'Sorry, could you say that again?':
          'You need platform nine, the train leaves in five minutes.',
        "I don't understand.": 'You have to validate the ticket before boarding.',
        'Just a moment, please.': 'Can I see your passport, please?'
      },
      reply: {},
      lines: [
        ['m', 'Sorry, could you say that again?', 'Pardon, tekrar söyler misiniz?'],
        [
          'm',
          'Could you speak more slowly, please?',
          'Biraz daha yavaş konuşur musunuz?',
          'Could you …? = “…-ebilir misiniz?” Her ricada işe yarayan en kibar kalıp.'
        ],
        ['m', "I don't understand.", 'Anlamadım.'],
        ['t', 'Sorry, what was that?', 'Pardon, ne dediniz?'],
        ['m', 'What does this mean?', 'Bu ne demek?'],
        ['m', 'How do you say this in English?', 'Bunun İngilizcesi ne?'],
        ['m', 'Can you write it down, please?', 'Yazabilir misiniz?'],
        ['m', 'Excuse me, can you help me?', 'Affedersiniz, yardım edebilir misiniz?'],
        ['t', 'How can I help you?', 'Nasıl yardımcı olabilirim?'],
        ['m', 'Just a moment, please.', 'Bir saniye lütfen.'],
        ['m', "Thank you, that's very kind.", 'Teşekkürler, çok naziksiniz.']
      ],
      dialog: [
        ['t', 'Hi! Can I help you?', 'Merhaba! Yardım edebilir miyim?'],
        ['m', 'Sorry, could you say that again?'],
        [
          't',
          'Of course. Can I help you? You look lost.',
          'Tabii. Yardım edebilir miyim? Kaybolmuş gibisiniz.'
        ],
        ['m', 'Could you speak more slowly, please?'],
        ['t', 'Sure. Where are you going?', 'Tabii. Nereye gidiyorsunuz?'],
        ['m', "I'm going to this hotel.", 'Bu otele gidiyorum.'],
        [
          't',
          "Ah, it's near here. Second street on the left.",
          'Ah, yakında. Soldan ikinci sokak.'
        ],
        ['m', 'Can you write it down, please?'],
        ['t', 'No problem. Here you go.', 'Sorun değil. Buyurun.'],
        ['m', "Thank you, that's very kind."]
      ]
    },
    {
      key: 'airport',
      group: 'travel',
      emoji: '✈️',
      title: 'Havalimanı',
      en: 'check-in and passport control at the airport',
      role: 'an airline check-in agent, then a passport control officer',
      sit: {
        "I'd like to check in, please.":
          'Check-in bankosundasın; check-in yaptırmak istediğini söyle.',
        'Can I have a window seat?': 'Uçakta cam kenarında oturmak istiyorsun.',
        'I have one bag to check.': 'Bagaja vereceğin tek bir bavulun var.',
        'Where is gate 12?': 'Biniş kartında kapı 12 yazıyor; nerede olduğunu sor.',
        'Is this the right line?': 'Uzun bir kuyruktasın; doğru sırada olup olmadığını sor.',
        "I'm here on holiday.": 'Pasaport polisi neden geldiğini soruyor: tatil için.',
        "I'm here for a trade fair.": 'Pasaport polisi neden geldiğini soruyor: fuar için.',
        "I'm staying for five days.": 'Kaç gün kalacağını soruyorlar: beş gün.'
      },
      cue: {
        "I'd like to check in, please.": 'Good morning! How can I help you?',
        'Can I have a window seat?': 'Window or aisle?',
        'I have one bag to check.': 'Do you have any bags to check?',
        "I'm here on holiday.": "What's the purpose of your visit?"
      },
      reply: {
        'Can I see your passport, please?': ['Here you are.'],
        'Window or aisle?': ['Window, please.'],
        'Did you pack your bag yourself?': ['Yes, I did.'],
        "What's the purpose of your visit?": ["I'm here for a trade fair.", "I'm here on holiday."],
        'How long are you staying?': ["I'm staying for five days."]
      },
      lines: [
        [
          'm',
          "I'd like to check in, please.",
          'Check-in yaptırmak istiyorum.',
          "I'd like = I would like. “I want”ten kibar; bir şey isterken en güvenli kalıp."
        ],
        ['t', 'Can I see your passport, please?', 'Pasaportunuzu görebilir miyim?'],
        ['t', 'Window or aisle?', 'Cam kenarı mı, koridor mu?'],
        [
          'm',
          'Can I have a window seat?',
          'Cam kenarı alabilir miyim?',
          'Can I have …? = “… alabilir miyim?” Kafede, otelde, her yerde.'
        ],
        ['m', 'I have one bag to check.', 'Vereceğim bir bavul var.'],
        ['t', 'Did you pack your bag yourself?', 'Bavulunuzu kendiniz mi hazırladınız?'],
        ['t', 'Boarding starts at 9:40.', 'Biniş 9:40’ta başlıyor.'],
        ['m', 'Where is gate 12?', '12 numaralı kapı nerede?'],
        ['t', 'Please take off your shoes and belt.', 'Ayakkabınızı ve kemerinizi çıkarın lütfen.'],
        ['m', 'Is this the right line?', 'Doğru sırada mıyım?'],
        ['t', "What's the purpose of your visit?", 'Ziyaretinizin amacı nedir?'],
        ['m', "I'm here on holiday.", 'Tatil için buradayım.'],
        ['m', "I'm here for a trade fair.", 'Bir fuar için buradayım.'],
        ['t', 'How long are you staying?', 'Ne kadar kalacaksınız?'],
        ['m', "I'm staying for five days.", 'Beş gün kalacağım.']
      ],
      dialog: [
        [
          't',
          'Good afternoon. Can I see your passport, please?',
          'İyi günler. Pasaportunuzu görebilir miyim?'
        ],
        ['m', 'Here you are.', 'Buyurun.'],
        ['t', "What's the purpose of your visit?"],
        ['m', "I'm here for a trade fair."],
        ['t', 'How long are you staying?'],
        ['m', "I'm staying for five days."],
        ['t', 'Where are you staying?', 'Nerede kalacaksınız?'],
        ['m', 'At the Park Hotel, in the city centre.', 'Şehir merkezindeki Park Otel’de.'],
        ['t', 'OK. Enjoy your stay.', 'Tamam. İyi vakit geçirin.'],
        ['m', 'Thank you.', 'Teşekkürler.']
      ]
    },
    {
      key: 'hotel',
      group: 'travel',
      emoji: '🏨',
      title: 'Otel',
      en: 'checking in at a hotel',
      role: 'a hotel receptionist',
      sit: {
        'I have a reservation for three nights.': 'Resepsiyondasın; üç gecelik rezervasyonun var.',
        'What time is breakfast?': 'Kahvaltının saatini öğrenmek istiyorsun.',
        "What's the Wi-Fi password?": 'İnternete bağlanamıyorsun; şifreyi sor.',
        'Could I have another towel, please?': 'Odada tek havlu var; bir tane daha iste.',
        "The air conditioning doesn't work.": 'Oda çok sıcak, klima açılmıyor; resepsiyona bildir.',
        'Can I leave my luggage here?':
          'Odadan çıktın ama uçağın akşam; bavulunu otelde bırakmak istiyorsun.',
        'What time is check-out?': 'Yarın odadan en geç ne zaman çıkman gerektiğini sor.',
        'Could you call a taxi for me?':
          'Havalimanına gideceksin; resepsiyondan taksi çağırmasını iste.'
      },
      cue: {
        'I have a reservation for three nights.': 'Good evening! Welcome to the Park Hotel.',
        'What time is breakfast?': 'Is there anything else I can help you with?',
        'Could I have another towel, please?': 'Housekeeping. How can I help?',
        "The air conditioning doesn't work.": 'Reception, how can I help you?'
      },
      reply: {
        'Can I have your name, please?': ["It's Demir. D-E-M-I-R."],
        'Could you fill in this form?': ['Sure. Do you have a pen?'],
        'Would you like help with your bags?': ["No, thanks. I'm fine."]
      },
      lines: [
        ['m', 'I have a reservation for three nights.', 'Üç gecelik rezervasyonum var.'],
        ['t', 'Can I have your name, please?', 'Adınızı alabilir miyim?'],
        ['t', 'Could you fill in this form?', 'Bu formu doldurur musunuz?'],
        ['t', 'Your room is on the fourth floor.', 'Odanız dördüncü katta.'],
        ['m', 'What time is breakfast?', 'Kahvaltı saat kaçta?'],
        ['t', 'Breakfast is served from seven to ten.', 'Kahvaltı yediden ona kadar.'],
        ['m', "What's the Wi-Fi password?", 'Wi-Fi şifresi ne?'],
        ['m', 'Could I have another towel, please?', 'Bir havlu daha alabilir miyim?'],
        [
          'm',
          "The air conditioning doesn't work.",
          'Klima çalışmıyor.',
          "doesn't work = çalışmıyor. Televizyon, duş, anahtar kartı… hepsine uyar."
        ],
        ['m', 'Can I leave my luggage here?', 'Bavulumu burada bırakabilir miyim?'],
        ['m', 'What time is check-out?', 'Çıkış saat kaçta?'],
        ['m', 'Could you call a taxi for me?', 'Bana bir taksi çağırır mısınız?'],
        ['t', 'Would you like help with your bags?', 'Bavullarınız için yardım ister misiniz?']
      ],
      dialog: [
        ['m', 'I have a reservation for three nights.'],
        ['t', 'Can I have your name, please?'],
        ['m', "It's Demir. D-E-M-I-R.", 'Demir. D-E-M-İ-R.'],
        [
          't',
          'Thank you, Mr Demir. Could you fill in this form?',
          'Teşekkürler Bay Demir. Bu formu doldurur musunuz?'
        ],
        ['m', "What's the Wi-Fi password?"],
        [
          't',
          "It's on your key card. Your room is on the fourth floor.",
          'Anahtar kartınızın üstünde. Odanız dördüncü katta.'
        ],
        ['m', 'What time is breakfast?'],
        ['t', 'Breakfast is served from seven to ten.'],
        ['m', 'Could you call a taxi for me?'],
        [
          't',
          'Of course. Would you like help with your bags?',
          'Tabii. Bavullarınız için yardım ister misiniz?'
        ],
        ['m', "No, thanks. I'm fine.", 'Hayır, teşekkürler. Gerek yok.']
      ]
    },
    {
      key: 'cafe',
      group: 'travel',
      emoji: '☕',
      title: 'Kafe ve restoran',
      en: 'ordering food and drinks at a restaurant',
      role: 'a waiter',
      sit: {
        'A table for two, please.': 'Restorana bir arkadaşınla girdin; masa iste.',
        'Can I see the menu, please?': 'Oturdun ama menü gelmedi; menüyü iste.',
        'What do you recommend?': 'Ne yiyeceğine karar veremedin; garsona öneri sor.',
        'Is it spicy?': 'Yemeğin acı olup olmadığını sor.',
        "I don't eat pork.": 'Domuz eti yemediğini söyle.',
        "I'd like a coffee, please.": 'Kafede tezgâhtasın; bir kahve iste.',
        'Can I have the bill, please?': 'Yemek bitti; garsondan hesabı iste.',
        'Can I pay by card?': 'Nakit paran yok; kartla ödeyip ödeyemeyeceğini sor.'
      },
      cue: {
        'A table for two, please.': 'Good evening! How many people?',
        "I don't eat pork.": 'The sausages are very popular here.',
        "I'd like a coffee, please.": 'Hi! What can I get you?',
        'Can I have the bill, please?': 'Can I get you anything else?'
      },
      reply: {
        'Are you ready to order?': ['What do you recommend?', "I'd like a coffee, please."],
        'For here or to go?': ['To go, please.'],
        'Still or sparkling?': ['Still, please.'],
        'Anything else?': ["No, that's all, thanks.", 'Can I have the bill, please?'],
        'Is everything okay?': ["Yes, it's delicious."]
      },
      lines: [
        ['m', 'A table for two, please.', 'İki kişilik masa lütfen.'],
        ['m', 'Can I see the menu, please?', 'Menüyü görebilir miyim?'],
        ['t', 'Are you ready to order?', 'Sipariş vermeye hazır mısınız?'],
        ['m', 'What do you recommend?', 'Ne önerirsiniz?'],
        ['m', 'Is it spicy?', 'Acı mı?'],
        ['m', "I don't eat pork.", 'Domuz eti yemiyorum.'],
        ['m', "I'd like a coffee, please.", 'Bir kahve istiyorum.'],
        ['t', 'For here or to go?', 'Burada mı, götürmek için mi?'],
        [
          't',
          'Still or sparkling?',
          'Sade mi, maden suyu mu?',
          'Su soruluyor: still = gazsız, sparkling = gazlı.'
        ],
        ['t', 'Anything else?', 'Başka bir şey?'],
        ['t', 'Is everything okay?', 'Her şey yolunda mı?'],
        [
          'm',
          'Can I have the bill, please?',
          'Hesabı alabilir miyim?',
          'Amerika’da “bill” yerine “check” denir.'
        ],
        ['m', 'Can I pay by card?', 'Kartla ödeyebilir miyim?']
      ],
      dialog: [
        ['m', 'A table for two, please.'],
        ['t', "Sure, this way. Here's the menu.", 'Tabii, buradan. Buyurun menü.'],
        ['t', 'Are you ready to order?'],
        ['m', 'What do you recommend?'],
        ['t', 'The fish is very good today.', 'Bugün balık çok güzel.'],
        ['m', 'Is it spicy?'],
        ['t', 'No, not at all. Anything to drink?', 'Hayır, hiç değil. İçecek bir şey?'],
        ['m', 'Water, please.', 'Su lütfen.'],
        ['t', 'Still or sparkling?'],
        ['m', 'Still, please.', 'Gazsız lütfen.'],
        ['t', 'Is everything okay?'],
        [
          'm',
          "Yes, it's delicious. Can I have the bill, please?",
          'Evet, çok lezzetli. Hesabı alabilir miyim?'
        ],
        ['t', 'Cash or card?', 'Nakit mi, kart mı?'],
        ['m', 'Can I pay by card?']
      ]
    },
    {
      key: 'transport',
      group: 'travel',
      emoji: '🚕',
      title: 'Yol ve ulaşım',
      en: 'asking for directions and taking public transport or a taxi',
      role: 'a local person at a bus stop, then a taxi driver',
      sit: {
        'Excuse me, how do I get to the city centre?':
          'Havalimanından çıktın; şehir merkezine nasıl gideceğini sor.',
        'Is it far from here?': 'Gideceğin yerin uzak olup olmadığını sor.',
        'Can I walk there?': 'Yürüyerek gidilip gidilemeyeceğini sor.',
        'Which bus goes to the airport?': 'Duraktasın; havalimanına giden otobüsü sor.',
        'A ticket to the station, please.': 'Gişedesin; istasyona bir bilet iste.',
        'Could you take me to this address?': 'Taksiye bindin; telefondaki adresi gösteriyorsun.',
        'How much is it to the airport?': 'Taksiye binmeden havalimanına ne kadar tutacağını sor.',
        'Please stop here.': 'Taksi gideceğin yere geldi; durmasını söyle.'
      },
      cue: {
        'A ticket to the station, please.': 'Where to?',
        'Could you take me to this address?': 'Hi, where would you like to go?',
        'Please stop here.': 'Where exactly do you want to stop?'
      },
      reply: {
        'Go straight on, then turn left.': ['Straight on, then left. Thank you!'],
        'Single or return?': ['Return, please.'],
        'You need to change at Central Station.': ['OK, I change at Central Station.']
      },
      lines: [
        [
          'm',
          'Excuse me, how do I get to the city centre?',
          'Affedersiniz, şehir merkezine nasıl giderim?',
          'How do I get to …? = “…ne nasıl giderim?” Her yer için. (Amerikan yazımı: center.)'
        ],
        ['t', 'Go straight on, then turn left.', 'Düz gidin, sonra sola dönün.'],
        ['t', "It's on your right.", 'Sağ tarafınızda.'],
        ['m', 'Is it far from here?', 'Buraya uzak mı?'],
        ['t', "It's about ten minutes on foot.", 'Yürüyerek on dakika kadar.'],
        ['m', 'Can I walk there?', 'Yürüyerek gidebilir miyim?'],
        ['m', 'Which bus goes to the airport?', 'Havalimanına hangi otobüs gidiyor?'],
        ['m', 'A ticket to the station, please.', 'İstasyona bir bilet lütfen.'],
        [
          't',
          'Single or return?',
          'Tek yön mü, gidiş-dönüş mü?',
          'Amerika’da: “One way or round trip?”'
        ],
        [
          't',
          'You need to change at Central Station.',
          'Merkez İstasyon’da aktarma yapmanız lazım.'
        ],
        ['m', 'Could you take me to this address?', 'Beni bu adrese götürür müsünüz?'],
        ['m', 'How much is it to the airport?', 'Havalimanına ne kadar tutar?'],
        ['m', 'Please stop here.', 'Burada durun lütfen.']
      ],
      dialog: [
        ['m', 'Excuse me, how do I get to the city centre?'],
        [
          't',
          'Take the number 5 bus. The stop is over there.',
          '5 numaralı otobüse binin. Durak şurada.'
        ],
        ['m', 'Is it far from here?'],
        ['t', "It's about twenty minutes by bus.", 'Otobüsle yirmi dakika kadar.'],
        ['m', 'Can I walk there?'],
        [
          't',
          "Yes, but it's a long walk. About forty minutes.",
          'Evet ama uzun bir yürüyüş. Kırk dakika kadar.'
        ],
        ['m', "OK, I'll take the bus. Thank you!", 'Tamam, otobüse bineyim. Teşekkürler!']
      ]
    },
    {
      key: 'shopping',
      group: 'travel',
      emoji: '🛍️',
      title: 'Alışveriş',
      en: 'buying clothes in a shop',
      role: 'a shop assistant',
      sit: {
        "I'm just looking, thanks.": 'Satıcı yaklaştı ama sen sadece bakıyorsun.',
        'How much is this?': 'Elindeki ürünün fiyatını sor.',
        'Do you have this in a larger size?': 'Gömlek dar geldi; bir büyük bedenini sor.',
        'Can I try it on?': 'Ceketi beğendin; üstünde denemek istiyorsun.',
        'Do you have a cheaper one?': 'Fiyat yüksek; daha ucuzunu sor.',
        "I'll take it.": 'Beğendin, satın almaya karar verdin.',
        'Can I get a receipt, please?': 'Ödedin; fiş iste.'
      },
      cue: {
        'Do you have this in a larger size?': 'How does it fit?',
        'Do you have a cheaper one?': 'That one is two hundred euros.',
        "I'll take it.": 'So, what do you think?',
        'Can I get a receipt, please?': 'Here you go. Have a nice day!'
      },
      reply: {
        'What size are you?': ['Large, I think.'],
        'Would you like a bag?': ['No, thanks.'],
        'Cash or card?': ['Card, please.', 'Can I pay by card?']
      },
      lines: [
        ['t', 'Can I help you with anything?', 'Yardımcı olabileceğim bir şey var mı?'],
        ['m', "I'm just looking, thanks.", 'Sadece bakıyorum, teşekkürler.'],
        ['m', 'How much is this?', 'Bu ne kadar?'],
        ['m', 'Do you have this in a larger size?', 'Bunun bir büyük bedeni var mı?'],
        ['t', 'What size are you?', 'Bedeniniz ne?'],
        ['m', 'Can I try it on?', 'Deneyebilir miyim?'],
        ['t', 'The fitting rooms are over there.', 'Deneme kabinleri şurada.'],
        ['m', 'Do you have a cheaper one?', 'Daha ucuzu var mı?'],
        ['m', "I'll take it.", 'Bunu alıyorum.'],
        ['t', 'Would you like a bag?', 'Poşet ister misiniz?'],
        ['t', 'Cash or card?', 'Nakit mi, kart mı?'],
        ['m', 'Can I get a receipt, please?', 'Fiş alabilir miyim?']
      ],
      dialog: [
        [
          't',
          'Hi! Can I help you with anything?',
          'Merhaba! Yardımcı olabileceğim bir şey var mı?'
        ],
        ['m', "I'm just looking, thanks."],
        [
          'm',
          'Excuse me, do you have this in a larger size?',
          'Affedersiniz, bunun bir büyük bedeni var mı?'
        ],
        ['t', 'What size are you?'],
        ['m', 'Large, I think.', 'Large sanırım.'],
        ['t', 'Here you are.', 'Buyurun.'],
        ['m', 'Can I try it on?'],
        ['t', 'Of course. The fitting rooms are over there.', 'Tabii. Deneme kabinleri şurada.'],
        ['m', "I'll take it."],
        [
          't',
          "That's forty-five euros. Would you like a bag?",
          'Kırk beş avro. Poşet ister misiniz?'
        ],
        ['m', 'No, thanks. Can I get a receipt, please?', 'Hayır, teşekkürler. Fiş alabilir miyim?']
      ]
    },
    {
      key: 'problem',
      group: 'travel',
      emoji: '🆘',
      title: 'Bir sorun var',
      en: 'solving problems while travelling: a lost bag, feeling ill, a wrong bill',
      role: 'an airline baggage desk agent',
      sit: {
        "I've lost my passport.": 'Pasaportunu bulamıyorsun; polise söyle.',
        'My flight was cancelled.': 'Havayolu bankosundasın; uçuşun iptal olmuş.',
        "My bag hasn't arrived.": 'Bagaj bandı boşaldı, senin bavulun yok.',
        "I don't feel well.": 'Otelde hastalandın; kendini iyi hissetmediğini söyle.',
        'Where is the nearest pharmacy?': 'İlaç alman lazım; en yakın eczaneyi sor.',
        'I need something for a headache.': 'Eczanedesin; başın ağrıyor.',
        'Please call an ambulance.': 'Biri yere düştü; ambulans çağırılmasını iste.',
        "I think there's a mistake on the bill.": 'Hesapta yemediğin bir şey var; kibarca söyle.'
      },
      cue: {
        "I've lost my passport.": "Police. What's the problem?",
        'My flight was cancelled.': 'Next, please. How can I help?',
        "I don't feel well.": 'Are you okay? You look pale.',
        'I need something for a headache.': 'Hello, what can I do for you?',
        "I think there's a mistake on the bill.": "Here's your bill."
      },
      reply: {
        'We can put you on the next flight.': ['What time is the next flight?'],
        'Can you describe your bag?': ["It's a large black suitcase."],
        'Do you have any allergies?': ["No, I don't."],
        'Take one tablet twice a day.': ['Twice a day. Thank you.']
      },
      lines: [
        [
          'm',
          "I've lost my passport.",
          'Pasaportumu kaybettim.',
          "I've = I have. Az önce olmuş, etkisi süren şeyler için."
        ],
        ['m', 'My flight was cancelled.', 'Uçuşum iptal edildi.'],
        ['t', 'We can put you on the next flight.', 'Sizi bir sonraki uçuşa alabiliriz.'],
        ['m', "My bag hasn't arrived.", 'Bavulum gelmedi.'],
        ['t', 'Can you describe your bag?', 'Bavulunuzu tarif eder misiniz?'],
        ['m', "I don't feel well.", 'Kendimi iyi hissetmiyorum.'],
        ['m', 'Where is the nearest pharmacy?', 'En yakın eczane nerede?'],
        ['m', 'I need something for a headache.', 'Baş ağrısı için bir şey lazım.'],
        ['t', 'Do you have any allergies?', 'Alerjiniz var mı?'],
        ['t', 'Take one tablet twice a day.', 'Günde iki kez birer tablet alın.'],
        ['m', 'Please call an ambulance.', 'Lütfen ambulans çağırın.'],
        ['m', "I think there's a mistake on the bill.", 'Sanırım hesapta bir hata var.']
      ],
      dialog: [
        ['m', "My bag hasn't arrived."],
        [
          't',
          "I'm sorry to hear that. Can I see your boarding pass?",
          'Üzüldüm. Biniş kartınızı görebilir miyim?'
        ],
        ['m', 'Here you are.', 'Buyurun.'],
        ['t', 'Can you describe your bag?'],
        ['m', "It's a large black suitcase.", 'Büyük, siyah bir valiz.'],
        ['t', "We'll send it to your hotel tomorrow.", 'Yarın otelinize göndereceğiz.'],
        ['m', 'Can you write it down, please?', 'Yazabilir misiniz?'],
        ['t', "Sure. Here's your reference number.", 'Tabii. Bu da takip numaranız.']
      ]
    },
    {
      key: 'meet',
      group: 'fair',
      emoji: '🤝',
      title: 'Standda tanışma',
      en: 'meeting people at a trade fair stand',
      role: 'an exhibitor at a trade fair stand',
      sit: {
        'Hi, nice to meet you.': 'Standdaki kişiyle el sıkışıyorsun.',
        "I'm just looking around today.": 'Satıcı ilgilendi ama bugün sadece geziyorsun.',
        "We're looking for new suppliers.":
          'Neden geldiğini soruyorlar: yeni tedarikçi arıyorsunuz.',
        'I work for a software company in Turkey.':
          'Ne iş yaptığını soruyorlar: Türkiye’de bir yazılım şirketindesin.',
        'Could you tell me a bit about your company?':
          'Karşındaki şirketi tanımıyorsun; biraz anlatmasını iste.',
        'Where are you based?': 'Şirketin merkezinin hangi şehirde olduğunu sor.',
        'Is there someone I can talk to about this?':
          'Standdaki kişi konuyu bilmiyor; bilen birini sor.'
      },
      cue: {
        'Hi, nice to meet you.': "Hi, I'm Tom from Nordtech.",
        "I'm just looking around today.": 'Can I tell you about our products?',
        'Is there someone I can talk to about this?': "Sorry, I'm not sure about that."
      },
      reply: {
        'What brings you to the fair?': [
          "We're looking for new suppliers.",
          "I'm just looking around today."
        ],
        'What line of business are you in?': ['I work for a software company in Turkey.'],
        'Are you here as a visitor or an exhibitor?': ['As a visitor.'],
        'Let me get my colleague.': ["Thank you, that's very kind."]
      },
      lines: [
        ['t', 'Hi there! Can I help you?', 'Merhaba! Yardımcı olabilir miyim?'],
        ['m', 'Hi, nice to meet you.', 'Merhaba, tanıştığıma memnun oldum.'],
        ['t', 'What brings you to the fair?', 'Fuara ne için geldiniz?'],
        ['m', "I'm just looking around today.", 'Bugün sadece etrafa bakıyorum.'],
        ['m', "We're looking for new suppliers.", 'Yeni tedarikçiler arıyoruz.'],
        [
          't',
          'What line of business are you in?',
          'Hangi sektördesiniz?',
          'line of business = iş kolu, sektör.'
        ],
        [
          'm',
          'I work for a software company in Turkey.',
          'Türkiye’de bir yazılım şirketinde çalışıyorum.',
          'Kendi işini anlatan cümleleri “Benim cümlelerim”e ekle.'
        ],
        [
          't',
          'Are you here as a visitor or an exhibitor?',
          'Ziyaretçi olarak mı, katılımcı olarak mı buradasınız?'
        ],
        [
          'm',
          'Could you tell me a bit about your company?',
          'Şirketiniz hakkında biraz bilgi verir misiniz?'
        ],
        ['m', 'Where are you based?', 'Merkeziniz nerede?'],
        ['t', 'Let me get my colleague.', 'Bir arkadaşımı çağırayım.'],
        [
          'm',
          'Is there someone I can talk to about this?',
          'Bu konuda konuşabileceğim biri var mı?'
        ]
      ],
      dialog: [
        ['t', 'Hi there! Can I help you?'],
        ['m', 'Hi, nice to meet you.'],
        [
          't',
          'Nice to meet you too. What brings you to the fair?',
          'Ben de memnun oldum. Fuara ne için geldiniz?'
        ],
        ['m', "We're looking for new suppliers."],
        ['t', 'What line of business are you in?'],
        ['m', 'I work for a software company in Turkey.'],
        ['t', 'Interesting! Let me get my colleague.', 'İlginç! Bir arkadaşımı çağırayım.'],
        ['t', "Hi, I'm Anna. I'm the sales manager.", 'Merhaba, ben Anna. Satış müdürüyüm.'],
        ['m', 'Could you tell me a bit about your company?'],
        ['t', "We're a family company from Munich.", 'Münihli bir aile şirketiyiz.']
      ]
    },
    {
      key: 'product',
      group: 'fair',
      emoji: '🔍',
      title: 'Ürünü anlamak',
      en: 'asking about a product at a trade fair',
      role: 'a product specialist at a trade fair stand',
      sit: {
        'What does this do?': 'Standda tanımadığın bir cihaz var; ne işe yaradığını sor.',
        'How does it work?': 'Ürünün nasıl çalıştığını sor.',
        'Can you show me a demo?': 'Ürünü çalışırken görmek istiyorsun.',
        'What makes it different from others?': 'Rakiplerinden farkını sor.',
        'Does it work with other systems?': 'Sizin kullandığınız sistemlerle uyumlu mu, sor.',
        'Who are your main customers?': 'Ürünü kimlerin kullandığını öğrenmek istiyorsun.',
        'Do you have a brochure?': 'Sonra okumak için basılı bir tanıtım iste.'
      },
      cue: {
        'How does it work?': 'This machine sorts packages automatically.',
        'Can you show me a demo?': "It's much faster than the old model."
      },
      reply: { 'What would you use it for?': ['For our customers in Turkey.'] },
      lines: [
        ['m', 'What does this do?', 'Bu ne işe yarıyor?'],
        ['t', "It's our newest model.", 'Bu en yeni modelimiz.'],
        ['m', 'How does it work?', 'Nasıl çalışıyor?'],
        ['t', 'Let me show you how it works.', 'Nasıl çalıştığını göstereyim.'],
        ['m', 'Can you show me a demo?', 'Bir demo gösterebilir misiniz?'],
        ['m', 'What makes it different from others?', 'Diğerlerinden farkı ne?'],
        ['m', 'Does it work with other systems?', 'Başka sistemlerle çalışıyor mu?'],
        ['t', "It's used mainly in the food industry.", 'Daha çok gıda sektöründe kullanılıyor.'],
        ['t', 'What would you use it for?', 'Ne için kullanacaksınız?'],
        ['m', 'Who are your main customers?', 'Başlıca müşterileriniz kimler?'],
        ['m', 'Do you have a brochure?', 'Broşürünüz var mı?']
      ],
      dialog: [
        ['m', 'What does this do?'],
        [
          't',
          "It's our newest model. Let me show you how it works.",
          'Bu en yeni modelimiz. Nasıl çalıştığını göstereyim.'
        ],
        ['m', 'What makes it different from others?'],
        ['t', "It's faster and it uses less energy.", 'Daha hızlı ve daha az enerji harcıyor.'],
        ['m', 'Does it work with other systems?'],
        [
          't',
          'Yes, it does. What would you use it for?',
          'Evet, çalışıyor. Ne için kullanacaksınız?'
        ],
        ['m', 'For our customers in Turkey.', 'Türkiye’deki müşterilerimiz için.'],
        ['m', 'Do you have a brochure?'],
        [
          't',
          'Here you go. Our website has more details.',
          'Buyurun. Web sitemizde daha fazla ayrıntı var.'
        ]
      ]
    },
    {
      key: 'price',
      group: 'fair',
      emoji: '💶',
      title: 'Fiyat ve sipariş',
      en: 'talking about prices, orders and delivery at a trade fair',
      role: 'a sales manager at a trade fair stand',
      sit: {
        "What's the price?": 'Ürünün fiyatını sor.',
        "What's the minimum order?": 'En az kaç adet sipariş vermen gerektiğini sor.',
        'Is there a discount for larger orders?': 'Çok alırsan indirim olup olmadığını sor.',
        'Does the price include shipping?': 'Nakliyenin fiyata dahil olup olmadığını sor.',
        'How long does delivery take?': 'Siparişin ne kadar sürede geleceğini sor.',
        'Do you ship to Turkey?': 'Türkiye’ye gönderim yapıp yapmadıklarını sor.',
        'Could you send me a quote?': 'Yazılı bir fiyat teklifi iste.'
      },
      cue: {
        'Is there a discount for larger orders?': "For five hundred, it's twelve euros per unit.",
        'Do you ship to Turkey?': 'We deliver all over Europe.'
      },
      reply: { 'How many units do you need?': ['About five hundred.'] },
      lines: [
        ['m', "What's the price?", 'Fiyatı ne?'],
        ['t', 'It depends on the quantity.', 'Miktara bağlı.'],
        ['t', 'How many units do you need?', 'Kaç adet lazım?'],
        ['m', "What's the minimum order?", 'Asgari sipariş miktarı ne?'],
        ['m', 'Is there a discount for larger orders?', 'Büyük siparişlerde indirim var mı?'],
        ['m', 'Does the price include shipping?', 'Fiyata nakliye dahil mi?'],
        ['t', "The price doesn't include VAT.", 'Fiyata KDV dahil değil.', 'VAT = KDV.'],
        ['m', 'How long does delivery take?', 'Teslimat ne kadar sürer?'],
        ['t', 'Delivery takes about four weeks.', 'Teslimat yaklaşık dört hafta sürüyor.'],
        ['m', 'Do you ship to Turkey?', 'Türkiye’ye gönderiyor musunuz?'],
        [
          'm',
          'Could you send me a quote?',
          'Bana bir teklif gönderebilir misiniz?',
          'quote = fiyat teklifi.'
        ]
      ],
      dialog: [
        ['m', "What's the price?"],
        [
          't',
          'It depends on the quantity. How many units do you need?',
          'Miktara bağlı. Kaç adet lazım?'
        ],
        ['m', 'About five hundred.', 'Yaklaşık beş yüz.'],
        [
          't',
          "For five hundred, it's twelve euros per unit.",
          'Beş yüz adet için birimi on iki avro.'
        ],
        ['m', 'Does the price include shipping?'],
        ['t', "No, and the price doesn't include VAT.", 'Hayır, fiyata KDV de dahil değil.'],
        ['m', 'How long does delivery take?'],
        ['t', 'Delivery takes about four weeks.'],
        ['m', 'Could you send me a quote?']
      ]
    },
    {
      key: 'followup',
      group: 'fair',
      emoji: '📇',
      title: 'Kartvizit ve takip',
      en: 'exchanging business cards and planning the next step',
      role: 'a sales manager at a trade fair stand',
      sit: {
        "Here's my card.": 'Kartvizitini uzatıyorsun.',
        'Could I have your card?': 'Karşındakinin kartvizitini iste.',
        "What's the best way to contact you?": 'Ona en kolay nasıl ulaşacağını sor.',
        'I need to discuss it with my team.': 'Hemen karar veremezsin; ekibinle konuşman lazım.',
        'Can we set up a call?': 'Fuardan sonra bir görüntülü görüşme ayarlamak istiyorsun.',
        "I'll send you an email next week.": 'Gelecek hafta e-posta atacağına söz ver.',
        'It was great talking to you.': 'Sohbet bitti; ayrılırken nazik bir şey söyle.'
      },
      cue: {
        "Here's my card.": 'Do you have a business card?',
        'I need to discuss it with my team.': 'So, can we count on your order?',
        "I'll send you an email next week.": 'When will I hear from you?',
        'It was great talking to you.': 'Well, thanks for stopping by!'
      },
      reply: { 'Are you free for a call on Tuesday?': ['Yes, Tuesday is fine.'] },
      lines: [
        ['m', "Here's my card.", 'Buyurun kartvizitim.'],
        ['m', 'Could I have your card?', 'Kartvizitinizi alabilir miyim?'],
        ['m', "What's the best way to contact you?", 'Size en iyi nasıl ulaşırım?'],
        ['t', "I'll send you our catalogue.", 'Size kataloğumuzu gönderirim.'],
        ['m', 'I need to discuss it with my team.', 'Ekibimle konuşmam gerek.'],
        ['m', 'Can we set up a call?', 'Bir görüşme ayarlayabilir miyiz?'],
        ['t', 'Are you free for a call on Tuesday?', 'Salı günü görüşmeye uygun musunuz?'],
        ['m', "I'll send you an email next week.", 'Gelecek hafta size e-posta atarım.'],
        ['t', "Let's keep in touch.", 'İrtibatta kalalım.'],
        ['m', 'It was great talking to you.', 'Sizinle konuşmak çok güzeldi.']
      ],
      dialog: [
        ['m', 'It was great talking to you.'],
        ['t', "Likewise. Let's keep in touch.", 'Ben de öyle. İrtibatta kalalım.'],
        ['m', "Here's my card."],
        ['m', 'Could I have your card?'],
        ['t', "Of course. I'll send you our catalogue.", 'Tabii. Size kataloğumuzu gönderirim.'],
        ['m', 'I need to discuss it with my team.'],
        [
          't',
          'No problem. Are you free for a call on Tuesday?',
          'Sorun değil. Salı günü görüşmeye uygun musunuz?'
        ],
        ['m', 'Yes, Tuesday is fine.', 'Evet, salı uygun.']
      ]
    }
  ];

  function slug(s) {
    return s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  const SCENES = RAW.map(s => {
    const cards = s.lines.map(([w, en, tr, note]) => ({
      id: s.key + ':' + slug(en),
      scene: s.key,
      who: w === 'm' ? 'me' : 'them',
      en,
      tr,
      note: note || '',
      sit: (s.sit || {})[en] || '',
      cue: (s.cue || {})[en] || '',
      reply: (s.reply || {})[en] || null
    }));
    const byEn = new Map(cards.map(c => [c.en, c]));
    const dialog = s.dialog.map(([w, en, tr]) => {
      const c = byEn.get(en);
      return { who: w === 'm' ? 'me' : 'them', en, tr: tr || (c ? c.tr : ''), card: c ? c.id : '' };
    });
    // Elle yazılmış İngilizce ipucu yoksa diyalogda bu cümleden hemen önce karşı tarafın dediği kullanılır.
    dialog.forEach((l, i) => {
      const c = byEn.get(l.en),
        prev = dialog[i - 1];
      if (c && c.who === 'me' && !c.cue && prev && prev.who === 'them') c.cue = prev.en;
    });
    return {
      key: s.key,
      group: s.group,
      emoji: s.emoji,
      title: s.title,
      en: s.en,
      role: s.role,
      extra: { sit: s.sit || {}, cue: s.cue || {}, reply: s.reply || {} },
      cards,
      dialog
    };
  });

  return { GROUPS, SCENES, slug };
});
