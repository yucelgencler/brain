// Yolda İngilizce — Yolculuk: fuar gezisini anlatan tek, süren bir hikâye.
// Neden: yeni kalıplarla amacı olan bir olayın içinde tanışmak anlam ve gerçek kullanıma benzer koşul verir;
// her oynayışta başka sözler, başka sayılar ve bir aksilik gelir, böylece kalıp tek bir senaryoya bağlanmaz.
// Kalıcılığı hikâye değil, sonrasındaki aralıklı tekrar sağlar (bkz. YONTEM.md, KANIT.md).
//
// Adım biçimi:
//   ['t', [aynı şeyi söylemenin farklı yolları], 'Türkçe özet']      karşı taraf konuşur
//   ['m', 'niyet (Türkçe)', [kabul edilen cevaplar], 'kart?']          sen konuşursun
// Kart verilmezse ilk kabul edilen cevap bir kartın İngilizcesiyle aynıysa o karta bağlanır.
// {x} değişkeni her oynayışta başka bir değer alır; {x_tr} aynı değerin Türkçesi.
// Aksilik: { at: adım sırası, skip: kaç adımın yerine geçtiği, steps: [...] }. İlk oynayışta aksilik yoktur.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_STORY = factory();
})(this, function () {
  'use strict';

  const THANKS = [
    'Thank you.',
    'Thank you very much.',
    'Thanks a lot.',
    "Thank you, that's very kind."
  ];

  const RAW = [
    {
      key: 'checkin',
      scene: 'airport',
      title: 'Yola çıkış: check-in',
      story: 'Fuar için yurt dışına uçuyorsun. Havalimanındasın, sıra sana geldi.',
      goal: 'Check-in yap, cam kenarı al, kapını öğren.',
      vars: { g: ['12', '23', '31'], h: ['9:40', '10:15', '11:30'] },
      steps: [
        [
          'm',
          'Check-in yaptırmak istediğini söyle.',
          [
            "I'd like to check in, please.",
            'Can I check in, please?',
            'I want to check in, please.'
          ]
        ],
        [
          't',
          [
            'Good morning. Can I see your passport, please?',
            'Hello! Your passport, please.',
            'Hi there. May I have your passport?'
          ],
          'Pasaportunu istiyor.'
        ],
        ['m', 'Pasaportunu uzat.', ['Here you are.', 'Here it is.', 'Here you go.']],
        [
          't',
          [
            'Window or aisle?',
            'Would you like a window or an aisle seat?',
            'Do you prefer a window or an aisle seat?'
          ],
          'Cam kenarı mı, koridor mu?'
        ],
        [
          'm',
          'Cam kenarı iste.',
          [
            'Can I have a window seat?',
            'Window, please.',
            "I'd like a window seat, please.",
            'A window seat, please.'
          ]
        ],
        [
          't',
          [
            'Do you have any bags to check?',
            'Are you checking any bags today?',
            'Any luggage to check in?'
          ],
          'Bagaja verecek bavulun var mı?'
        ],
        [
          'm',
          'Bir bavulun olduğunu söyle.',
          ['I have one bag to check.', 'Yes, one bag.', 'Just one bag.', 'Yes, I have one bag.']
        ],
        [
          't',
          [
            "Here's your boarding pass. Boarding starts at {h}, gate {g}.",
            'All done. Boarding is at {h} from gate {g}.',
            'Here you go. Gate {g}, boarding at {h}.'
          ],
          'Biniş kartın: kapı {g}, biniş {h}.'
        ],
        [
          'm',
          'Kapının nerede olduğunu sor.',
          ['Where is gate {g}?', 'How do I get to gate {g}?', 'Excuse me, where is gate {g}?'],
          'Where is gate 12?'
        ],
        [
          't',
          [
            'Go through security and turn right.',
            "It's after security, on your right.",
            'Through security, then follow the signs.'
          ],
          'Güvenlikten geç, sonra sağa.'
        ],
        ['m', 'Teşekkür et.', THANKS]
      ],
      twists: [
        {
          at: 3,
          skip: 2,
          steps: [
            [
              't',
              [
                "I'm sorry, the flight is very full. There are only aisle seats left.",
                "I'm afraid we only have aisle seats left."
              ],
              'Uçak dolu, yalnız koridor kalmış.'
            ],
            [
              'm',
              'Sorun olmadığını söyle.',
              ["That's fine.", 'OK, no problem.', 'An aisle seat is fine.', 'No problem.']
            ]
          ]
        },
        {
          at: 7,
          skip: 0,
          steps: [
            [
              't',
              ['Did you pack your bag yourself?', 'Did you pack this bag yourself?'],
              'Bavulunu kendin mi hazırladın?'
            ],
            ['m', 'Evet de.', ['Yes, I did.', 'Yes.', 'Yes, I packed it myself.']]
          ]
        }
      ]
    },
    {
      key: 'plane',
      scene: 'rescue',
      title: 'Uçakta yan koltuk',
      story: 'Yanındaki yolcu çok konuşkan ve hızlı konuşuyor.',
      goal: 'Anlamadığında durdur, yavaşlat, konuşmayı sürdür.',
      steps: [
        [
          't',
          [
            "Hi! Is this your first time going there? It's a great city, especially in autumn!",
            "Hello! First time there? You'll love it, it's beautiful this time of year!"
          ],
          'Hızlı hızlı oraya ilk kez mi gittiğini soruyor.'
        ],
        [
          'm',
          'Tekrar etmesini rica et.',
          [
            'Sorry, could you say that again?',
            'Sorry, can you say that again?',
            'Sorry, could you repeat that?'
          ]
        ],
        [
          't',
          ['Sure! Is it your first time there?', 'Of course. Your first time there?'],
          'İlk kez mi, diye soruyor.'
        ],
        [
          'm',
          'Daha yavaş konuşmasını rica et.',
          [
            'Could you speak more slowly, please?',
            'Can you speak more slowly, please?',
            'Could you speak slowly, please?'
          ]
        ],
        [
          't',
          ['Oh, sorry! Is it your first visit?', 'Sorry. Is this your first visit?'],
          'Yavaşça: ilk ziyaretin mi?'
        ],
        [
          'm',
          'Evet de; fuar için gittiğini söyle.',
          [
            "Yes. I'm here for a trade fair.",
            "Yes, I'm going to a trade fair.",
            'Yes, for a trade fair.'
          ],
          "I'm here for a trade fair."
        ],
        [
          't',
          [
            'Nice! You should try a beer garden in the old town.',
            'Great! You must visit a beer garden in the old town.'
          ],
          'Eski şehirde bir “beer garden” öneriyor.'
        ],
        [
          'm',
          '“Beer garden” ne demek, sor.',
          ['What does beer garden mean?', 'What does that mean?', 'What is a beer garden?'],
          'What does this mean?'
        ],
        [
          't',
          [
            "It's a big garden where people drink beer and eat outside.",
            "It's a place outside with long tables, where you eat and drink."
          ],
          'Dışarıda yiyip içilen büyük bir bahçe.'
        ],
        [
          'm',
          'Adını yazmasını rica et.',
          [
            'Can you write it down, please?',
            'Could you write it down, please?',
            'Can you write it, please?'
          ]
        ],
        ['t', ['Sure, here you go.', 'Of course. Here.'], 'Yazıp veriyor.'],
        [
          'm',
          'Nazikçe teşekkür et.',
          [
            "Thank you, that's very kind.",
            "Thanks, that's very kind.",
            'Thank you, you are very kind.'
          ]
        ]
      ],
      twists: [
        {
          at: 6,
          skip: 0,
          steps: [
            [
              't',
              [
                "Well, it's a bit of a tourist trap, but when in Rome, right?",
                "Honestly, it's touristy, but hey, when in Rome!"
              ],
              'Bir deyim kullandı; anlaşılması zor.'
            ],
            [
              'm',
              'Anlamadığını söyle.',
              ["I don't understand.", "Sorry, I don't understand.", "I didn't understand."],
              "I don't understand."
            ]
          ]
        },
        {
          at: 10,
          skip: 1,
          steps: [
            ['t', ["Sorry, I don't have a pen.", "Oh, I don't have a pen, sorry."], 'Kalemi yok.'],
            [
              'm',
              'Bunun İngilizcede nasıl yazıldığını sor.',
              ['How do you spell it?', 'How do you write it?', 'Can you spell it, please?']
            ],
            [
              't',
              ['B-E-E-R, beer. G-A-R-D-E-N, garden.', 'Beer garden. B-E-E-R and G-A-R-D-E-N.'],
              'Harf harf söylüyor.'
            ]
          ]
        }
      ]
    },
    {
      key: 'passport',
      scene: 'airport',
      title: 'Pasaport kontrolü',
      story: 'İndin. Pasaport polisinin önündesin.',
      goal: 'Sorulara kısa ve net cevap ver.',
      vars: {
        n: [
          ['five', 'beş'],
          ['four', 'dört'],
          ['six', 'altı']
        ]
      },
      steps: [
        [
          't',
          [
            'Good afternoon. Passport, please.',
            'Hello. Can I see your passport, please?',
            'Next, please. Passport?'
          ],
          'Pasaportunu istiyor.'
        ],
        ['m', 'Pasaportunu uzat.', ['Here you are.', 'Here it is.', 'Here you go.']],
        [
          't',
          ["What's the purpose of your visit?", 'Why are you visiting?', 'Business or pleasure?'],
          'Ziyaretinin amacını soruyor.'
        ],
        [
          'm',
          'Fuar için geldiğini söyle.',
          [
            "I'm here for a trade fair.",
            'For a trade fair.',
            'Business. A trade fair.',
            "I'm visiting a trade fair."
          ]
        ],
        [
          't',
          [
            'How long are you staying?',
            'How long will you stay?',
            'How many days are you here for?'
          ],
          'Ne kadar kalacağını soruyor.'
        ],
        [
          'm',
          '{n_tr} gün kalacağını söyle.',
          ["I'm staying for {n} days.", 'For {n} days.', '{n} days.'],
          "I'm staying for five days."
        ],
        [
          't',
          ['Where are you staying?', 'Where will you stay?', "What's your address here?"],
          'Nerede kalacağını soruyor.'
        ],
        [
          'm',
          'Şehir merkezindeki Park Otel’de kalacağını söyle.',
          [
            'At the Park Hotel, in the city centre.',
            'At the Park Hotel.',
            "I'm staying at the Park Hotel."
          ]
        ],
        [
          't',
          ['OK. Enjoy your stay.', 'Thank you. Welcome.', 'All right. Have a nice stay.'],
          'İyi vakit geçirmeni diliyor.'
        ],
        ['m', 'Teşekkür et.', ['Thank you.', 'Thanks.', 'Thank you very much.']]
      ],
      twists: [
        {
          at: 6,
          skip: 0,
          steps: [
            [
              't',
              ['Do you have a return ticket?', 'Can I see your return ticket?'],
              'Dönüş biletini soruyor.'
            ],
            ['m', 'Evet de, göster.', ['Yes, here it is.', 'Yes, here you are.', 'Yes. Here.']]
          ]
        },
        {
          at: 2,
          skip: 0,
          steps: [
            ['t', ['Is this your first visit?', 'Have you been here before?'], 'İlk gelişin mi?'],
            [
              'm',
              'Evet, ilk ziyaretin olduğunu söyle.',
              ["Yes, it's my first visit.", 'Yes, it is.', 'No, this is my first time.']
            ]
          ]
        }
      ]
    },
    {
      key: 'tocity',
      scene: 'transport',
      title: 'Şehre ulaşım',
      story: 'Havalimanından çıktın. Otel şehir merkezinde.',
      goal: 'Merkeze nasıl gideceğini öğren ve bileti al.',
      steps: [
        [
          'm',
          'Birine şehir merkezine nasıl gideceğini sor.',
          [
            'Excuse me, how do I get to the city centre?',
            'How do I get to the city centre?',
            'Excuse me, how can I get to the city centre?'
          ]
        ],
        [
          't',
          [
            'Take the train. The station is downstairs.',
            'The train is the easiest. Go downstairs.',
            'You can take the train from downstairs.'
          ],
          'Treni öneriyor; istasyon aşağıda.'
        ],
        [
          'm',
          'Uzak olup olmadığını sor.',
          ['Is it far from here?', 'Is it far?', 'How far is it?']
        ],
        [
          't',
          [
            "It's about forty minutes by train.",
            'Around forty minutes.',
            'Not really. About forty minutes.'
          ],
          'Trenle kırk dakika kadar.'
        ],
        [
          't',
          ['Hi, where to?', 'Where would you like to go?', 'Hello. Where to?'],
          'Gişe: nereye?'
        ],
        [
          'm',
          'İstasyona bir bilet iste.',
          [
            'A ticket to the station, please.',
            'A ticket to the central station, please.',
            'One ticket to the city centre, please.'
          ]
        ],
        [
          't',
          ['Single or return?', 'One way or return?', 'Just one way?'],
          'Tek yön mü, gidiş-dönüş mü?'
        ],
        ['m', 'Tek yön de.', ['Single, please.', 'One way, please.', 'Just one way, please.']],
        [
          't',
          ["That's twelve euros.", 'Twelve euros, please.', "It's twelve euros."],
          'On iki avro.'
        ],
        [
          'm',
          'Kartla ödeyip ödeyemeyeceğini sor.',
          ['Can I pay by card?', 'Can I pay with a card?', 'Do you take cards?']
        ],
        [
          't',
          ['Sure, just tap here.', 'Of course. Tap your card here.'],
          'Tabii, kartı buraya dokundur.'
        ]
      ],
      twists: [
        {
          at: 4,
          skip: 7,
          steps: [
            [
              't',
              [
                "Sorry, the trains aren't running today. You'll need a taxi.",
                "I'm afraid there are no trains today. Take a taxi."
              ],
              'Trenler bugün çalışmıyor; taksi lazım.'
            ],
            ['t', ['Hi, where would you like to go?', 'Hello. Where to?'], 'Taksici: nereye?'],
            [
              'm',
              'Telefondaki adrese götürmesini iste.',
              [
                'Could you take me to this address?',
                'Can you take me to this address, please?',
                'This address, please.'
              ]
            ],
            [
              't',
              ["Sure. It's about fifty euros.", "No problem. That's around fifty euros."],
              'Elli avro kadar.'
            ],
            [
              'm',
              'Kartla ödeyip ödeyemeyeceğini sor.',
              ['Can I pay by card?', 'Can I pay with a card?', 'Do you take cards?']
            ],
            ['t', ['Yes, card is fine.', 'Sure, I take cards.'], 'Kart olur.']
          ]
        },
        {
          at: 2,
          skip: 2,
          steps: [
            [
              'm',
              'Yürüyerek gidilip gidilemeyeceğini sor.',
              ['Can I walk there?', 'Can I go on foot?', 'Is it possible to walk?']
            ],
            [
              't',
              [
                "No, it's too far. It's about forty minutes by train.",
                'Not really, it is far. Take the train, forty minutes.'
              ],
              'Çok uzak; trenle kırk dakika.'
            ]
          ]
        }
      ]
    },
    {
      key: 'hotel',
      scene: 'hotel',
      title: 'Otele giriş',
      story: 'Otelin resepsiyonundasın; saat geç oldu.',
      goal: 'Odanı al; Wi-Fi’ı ve kahvaltı saatini öğren.',
      vars: {
        n: [
          ['three', 'üç'],
          ['two', 'iki'],
          ['four', 'dört']
        ]
      },
      steps: [
        [
          't',
          [
            'Good evening! Welcome to the Park Hotel.',
            'Hi, welcome. How can I help?',
            'Good evening. Checking in?'
          ],
          'Hoş geldin diyor.'
        ],
        [
          'm',
          '{n_tr} gecelik rezervasyonun olduğunu söyle.',
          [
            'I have a reservation for {n} nights.',
            'I have a reservation.',
            'Hi, I have a booking for {n} nights.'
          ],
          'I have a reservation for three nights.'
        ],
        [
          't',
          ['Can I have your name, please?', "What's the name, please?", 'Under what name?'],
          'Adını soruyor.'
        ],
        [
          'm',
          'Soyadını harf harf söyle: Demir.',
          ["It's Demir. D-E-M-I-R.", 'Demir. D-E-M-I-R.', 'D-E-M-I-R.']
        ],
        [
          't',
          [
            'Thank you, Mr Demir. Could you fill in this form?',
            'Thanks. Please fill in this form.',
            'Great. Can you sign here, please?'
          ],
          'Bir form doldurmanı istiyor.'
        ],
        [
          'm',
          'Wi-Fi şifresini sor.',
          [
            "What's the Wi-Fi password?",
            'What is the Wi-Fi password?',
            'Can I have the Wi-Fi password?'
          ]
        ],
        [
          't',
          [
            "It's on your key card.",
            'The password is on the card with your key.',
            "It's written on your key card."
          ],
          'Şifre anahtar kartında.'
        ],
        [
          'm',
          'Kahvaltının saatini sor.',
          ['What time is breakfast?', 'When is breakfast?', 'What time is breakfast served?']
        ],
        [
          't',
          [
            'From seven to ten, on the first floor.',
            'Breakfast is from seven to ten.',
            "It's served from seven until ten."
          ],
          'Kahvaltı yediden ona.'
        ],
        ['m', 'Teşekkür et.', ['Thank you.', 'Thank you very much.', 'Great, thank you.']]
      ],
      twists: [
        {
          at: 2,
          skip: 0,
          steps: [
            [
              't',
              [
                "I'm sorry, your room isn't ready yet. It will be ready in an hour.",
                "I'm afraid the room isn't ready yet."
              ],
              'Odan henüz hazır değil.'
            ],
            [
              'm',
              'Bavulunu burada bırakıp bırakamayacağını sor.',
              [
                'Can I leave my luggage here?',
                'Can I leave my bag here?',
                'Could I leave my luggage here?'
              ]
            ],
            ['t', ['Of course. We can keep it for you.', 'Sure, no problem.'], 'Tabii, saklarız.']
          ]
        },
        {
          at: 9,
          skip: 0,
          steps: [
            [
              't',
              ['Is there anything else?', 'Anything else I can help with?'],
              'Başka bir şey var mı?'
            ],
            [
              'm',
              'Yarın sabah için taksi çağırmalarını iste.',
              [
                'Could you call a taxi for me tomorrow morning?',
                'Could you call a taxi for me?',
                'Can you call me a taxi tomorrow?'
              ],
              'Could you call a taxi for me?'
            ],
            ['t', ['Of course. What time?', 'Sure. At what time?'], 'Saat kaçta?'],
            ['m', 'Sekizde de.', ['At eight, please.', "Eight o'clock, please.", 'At eight.']]
          ]
        }
      ]
    },
    {
      key: 'dinner',
      scene: 'cafe',
      title: 'Akşam yemeği',
      story: 'Bir iş arkadaşınla akşam yemeğine çıktın.',
      goal: 'Masa al, sipariş ver, hesabı iste.',
      steps: [
        [
          'm',
          'İki kişilik masa iste.',
          ['A table for two, please.', 'Table for two, please.', 'Do you have a table for two?']
        ],
        [
          't',
          ["Sure, this way. Here's the menu.", 'Of course, follow me.', 'Right this way.'],
          'Masaya götürüyor.'
        ],
        [
          't',
          ['Are you ready to order?', 'What can I get you?', 'Have you decided?'],
          'Siparişi soruyor.'
        ],
        [
          'm',
          'Ne önerdiğini sor.',
          ['What do you recommend?', 'What would you recommend?', 'What is good here?']
        ],
        [
          't',
          [
            'The fish is very good today.',
            'I recommend the fish.',
            'Our fish is really fresh today.'
          ],
          'Balığı öneriyor.'
        ],
        ['m', 'Acı olup olmadığını sor.', ['Is it spicy?', 'Is the fish spicy?', 'Is it hot?']],
        [
          't',
          ['No, not at all.', "Not at all, it's very mild.", "No, it's not spicy."],
          'Hiç acı değil.'
        ],
        [
          'm',
          'Balık alacağını söyle.',
          ["I'll have the fish, please.", 'The fish, please.', "I'd like the fish, please."]
        ],
        [
          't',
          ['Anything to drink?', 'And to drink?', 'What would you like to drink?'],
          'İçecek ne olsun?'
        ],
        [
          'm',
          'Su iste.',
          ['Water, please.', 'Some water, please.', "I'd like some water, please."]
        ],
        ['t', ['Still or sparkling?', 'Sparkling or still?'], 'Gazsız mı, gazlı mı?'],
        ['m', 'Gazsız de.', ['Still, please.', 'Still water, please.']],
        [
          't',
          ['Is everything okay?', 'How is everything?', 'Are you enjoying your meal?'],
          'Her şey yolunda mı?'
        ],
        [
          'm',
          'Hesabı iste.',
          [
            'Can I have the bill, please?',
            'Could we have the bill, please?',
            'The bill, please.',
            'Can we have the check, please?'
          ]
        ]
      ],
      twists: [
        {
          at: 4,
          skip: 4,
          steps: [
            [
              't',
              [
                "I'm sorry, the fish is finished for today.",
                'Sorry, we have no fish left tonight.'
              ],
              'Balık bitmiş.'
            ],
            [
              'm',
              'O zaman ne önerdiğini sor.',
              [
                'What do you recommend?',
                'What else do you recommend?',
                'What would you recommend then?'
              ]
            ],
            [
              't',
              ['The chicken is also very good.', "Try the chicken, it's excellent."],
              'Tavuğu öneriyor.'
            ],
            [
              'm',
              'Acı olup olmadığını sor.',
              ['Is it spicy?', 'Is the chicken spicy?', 'Is it hot?']
            ],
            ['t', ['Just a little.', 'A little bit, not much.'], 'Biraz.'],
            [
              'm',
              'Tavuk alacağını söyle.',
              [
                "I'll have the chicken, please.",
                'The chicken, please.',
                "I'd like the chicken, please."
              ]
            ]
          ]
        },
        {
          at: 14,
          skip: 0,
          steps: [
            [
              't',
              [
                "Sorry, our card machine isn't working. Cash only today.",
                "I'm afraid we only take cash today."
              ],
              'Kart makinesi çalışmıyor; yalnız nakit.'
            ],
            [
              'm',
              'Yakında bankamatik olup olmadığını sor.',
              [
                'Is there a cash machine near here?',
                'Is there an ATM near here?',
                'Where is the nearest cash machine?'
              ]
            ],
            ['t', ["There's one across the street.", 'Yes, just across the road.'], 'Karşıda var.']
          ]
        }
      ]
    },
    {
      key: 'stand',
      scene: 'meet',
      title: 'Fuar, 1. gün: standda',
      story: 'Fuardasın. İlginç bir standın önünde duruyorsun.',
      goal: 'Tanış, ne aradığını anlat, şirketi tanı.',
      steps: [
        [
          't',
          [
            'Hi there! Can I help you?',
            'Hello! Are you looking for anything special?',
            'Hi! Welcome to our stand.'
          ],
          'Standdaki kişi seni karşılıyor.'
        ],
        [
          'm',
          'Tanıştığına memnun olduğunu söyle.',
          ['Hi, nice to meet you.', 'Nice to meet you.', 'Hello, nice to meet you.']
        ],
        [
          't',
          [
            'Nice to meet you too. What brings you to the fair?',
            'Likewise. What brings you here?',
            'Nice to meet you. Are you looking for something in particular?'
          ],
          'Fuara neden geldiğini soruyor.'
        ],
        [
          'm',
          'Yeni tedarikçiler aradığınızı söyle.',
          [
            "We're looking for new suppliers.",
            'We are looking for new suppliers.',
            "I'm looking for new suppliers."
          ]
        ],
        [
          't',
          [
            'What line of business are you in?',
            'What kind of company are you with?',
            'What does your company do?'
          ],
          'Hangi sektörde olduğunu soruyor.'
        ],
        [
          'm',
          'Türkiye’de bir yazılım şirketinde çalıştığını söyle.',
          [
            'I work for a software company in Turkey.',
            "I'm with a software company in Turkey.",
            'We are a software company from Turkey.'
          ]
        ],
        [
          't',
          ['Interesting! Let me get my colleague.', 'Oh, great. Let me call my colleague.'],
          'Bir arkadaşını çağırıyor.'
        ],
        [
          't',
          ["Hi, I'm Anna, the sales manager.", "Hello, I'm Anna. I look after sales."],
          'Anna, satış müdürü.'
        ],
        [
          'm',
          'Şirketlerini biraz anlatmasını iste.',
          [
            'Could you tell me a bit about your company?',
            'Can you tell me about your company?',
            'Could you tell me about your company?'
          ]
        ],
        [
          't',
          [
            "We're a family company. We make sorting machines.",
            'We are a family business, and we build sorting machines.'
          ],
          'Aile şirketi; ayırma makineleri yapıyorlar.'
        ],
        [
          'm',
          'Merkezlerinin nerede olduğunu sor.',
          ['Where are you based?', 'Where is your company based?', 'Where is your head office?']
        ],
        ['t', ["We're based in Munich.", 'Our head office is in Munich.'], 'Merkezleri Münih’te.']
      ],
      twists: [
        {
          at: 6,
          skip: 1,
          steps: [
            [
              't',
              [
                "Sorry, I don't know much about that. I just hand out flyers.",
                "I'm afraid I can't help with that. I only work on the stand."
              ],
              'Bu konuyu bilmiyor.'
            ],
            [
              'm',
              'Bu konuda konuşabileceğin biri olup olmadığını sor.',
              [
                'Is there someone I can talk to about this?',
                'Is there someone else I can talk to?',
                'Can I talk to someone else?'
              ]
            ],
            [
              't',
              ['Yes, Anna can help you. One moment.', "Sure, wait a second. I'll get Anna."],
              'Anna’yı çağırıyor.'
            ]
          ]
        },
        {
          at: 2,
          skip: 0,
          steps: [
            [
              't',
              [
                'Are you here as a visitor or an exhibitor?',
                'Are you visiting, or do you have a stand too?'
              ],
              'Ziyaretçi mi, katılımcı mı?'
            ],
            [
              'm',
              'Ziyaretçi olduğunu söyle.',
              ['As a visitor.', "I'm a visitor.", "I'm here as a visitor."]
            ]
          ]
        }
      ]
    },
    {
      key: 'product',
      scene: 'product',
      title: 'Fuar, 1. gün: ürün',
      story: 'Anna sana yeni makinelerini gösteriyor.',
      goal: 'Ürünü anla: ne işe yarar, farkı ne, sizin sistemle çalışır mı.',
      steps: [
        [
          't',
          [
            'This is our newest model.',
            'Let me show you our new model.',
            'Here is our latest machine.'
          ],
          'En yeni modeli gösteriyor.'
        ],
        [
          'm',
          'Ne işe yaradığını sor.',
          ['What does this do?', 'What does it do?', 'What is it for?']
        ],
        [
          't',
          [
            'It sorts packages automatically.',
            'It sorts parcels by size and weight.',
            'It sorts packages for warehouses.'
          ],
          'Paketleri otomatik ayırıyor.'
        ],
        [
          'm',
          'Nasıl çalıştığını sor.',
          ['How does it work?', 'Can you explain how it works?', 'How does this work?']
        ],
        [
          't',
          ['Let me show you. It uses cameras and software.', 'It scans every box with a camera.'],
          'Kamerayla tarıyor.'
        ],
        [
          'm',
          'Diğerlerinden farkını sor.',
          [
            'What makes it different from others?',
            'How is it different from others?',
            'What is different about it?'
          ]
        ],
        [
          't',
          ["It's faster and it uses less energy.", "It's twice as fast and uses less energy."],
          'Daha hızlı, daha az enerji.'
        ],
        [
          'm',
          'Başka sistemlerle çalışıp çalışmadığını sor.',
          [
            'Does it work with other systems?',
            'Does it work with our systems?',
            'Can it work with other systems?'
          ]
        ],
        [
          't',
          [
            'Yes, it does. What would you use it for?',
            'Yes, it has an open interface. What would you use it for?'
          ],
          'Evet; ne için kullanacağını soruyor.'
        ],
        [
          'm',
          'Türkiye’deki müşterileriniz için olduğunu söyle.',
          [
            'For our customers in Turkey.',
            'For our customers.',
            'We would use it for our customers in Turkey.'
          ]
        ],
        [
          'm',
          'Broşür iste.',
          ['Do you have a brochure?', 'Can I have a brochure?', 'Do you have a catalogue?']
        ],
        ['t', ['Here you go.', 'Sure, here you are.'], 'Buyurun.']
      ],
      twists: [
        {
          at: 11,
          skip: 1,
          steps: [
            [
              't',
              [
                "Sorry, we're out of brochures. I can email you one.",
                'We have no brochures left, but I can send you one.'
              ],
              'Broşür bitmiş; e-postayla gönderebilir.'
            ],
            [
              'm',
              'Kartvizitini ver.',
              ["Here's my card.", 'Here is my card.', 'Here is my business card.']
            ],
            ['t', ['Perfect, thank you.', 'Great, thanks.'], 'Harika.']
          ]
        },
        {
          at: 9,
          skip: 0,
          steps: [
            [
              't',
              [
                'Can I ask what kind of software you make?',
                'What kind of software does your company make?'
              ],
              'Ne tür yazılım yaptığınızı soruyor.'
            ],
            [
              'm',
              'Şirketler için yazılım yaptığınızı söyle.',
              [
                'We make software for companies.',
                'We develop software for companies.',
                'Business software.'
              ]
            ]
          ]
        }
      ]
    },
    {
      key: 'pharmacy',
      scene: 'problem',
      title: 'Akşam: baş ağrısı',
      story: 'Uzun bir günün sonunda başın ağrıyor.',
      goal: 'Eczaneyi bul, derdini anlat, ilacı nasıl alacağını anla.',
      steps: [
        [
          'm',
          'Yoldan birine en yakın eczaneyi sor.',
          [
            'Where is the nearest pharmacy?',
            'Excuse me, where is the nearest pharmacy?',
            'Is there a pharmacy near here?'
          ]
        ],
        [
          't',
          [
            "Go straight on, then turn left. It's on your right.",
            "Straight ahead, then left. You'll see it on the right."
          ],
          'Düz git, sola dön; sağda.'
        ],
        [
          't',
          ['Hello, what can I do for you?', 'Hi, how can I help?', 'Good evening. Can I help you?'],
          'Eczacı: nasıl yardımcı olabilirim?'
        ],
        [
          'm',
          'Baş ağrısı için bir şey istediğini söyle.',
          [
            'I need something for a headache.',
            'Do you have something for a headache?',
            'I have a headache.'
          ]
        ],
        [
          't',
          ['Do you have any allergies?', 'Are you allergic to anything?', 'Any allergies?'],
          'Alerjin var mı?'
        ],
        ['m', 'Hayır de.', ["No, I don't.", 'No.', 'No allergies.']],
        [
          't',
          [
            'Take one tablet twice a day.',
            'One tablet, twice a day, after food.',
            'Take one of these two times a day.'
          ],
          'Günde iki kez birer tablet.'
        ],
        [
          'm',
          'Tekrar ederek teyit et.',
          ['Twice a day. Thank you.', 'One tablet twice a day?', 'Twice a day, OK.']
        ],
        [
          't',
          ["Yes, exactly. That's eight euros fifty.", "That's right. Eight fifty, please."],
          'Evet. Sekiz elli.'
        ],
        [
          'm',
          'Kartla ödeyip ödeyemeyeceğini sor.',
          ['Can I pay by card?', 'Do you take cards?', 'Can I pay with a card?']
        ]
      ],
      twists: [
        {
          at: 6,
          skip: 0,
          steps: [
            [
              't',
              [
                "We don't have that brand. Is this one OK?",
                "We're out of that one, but this one is the same."
              ],
              'O marka yok; bu olur mu?'
            ],
            ['m', 'Olur de.', ["Yes, that's fine.", "That's fine.", 'OK, no problem.']]
          ]
        },
        {
          at: 1,
          skip: 1,
          steps: [
            ['t', ["Sorry, I'm not from here.", "Sorry, I don't know."], 'Buralı değil.'],
            [
              'm',
              'Başka birine yardım edip edemeyeceğini sor.',
              ['Excuse me, can you help me?', 'Excuse me, could you help me?']
            ],
            [
              't',
              [
                "Sure. The pharmacy? It's just around the corner.",
                "Yes, there's one around the corner."
              ],
              'Köşede.'
            ]
          ]
        }
      ]
    },
    {
      key: 'deal',
      scene: 'price',
      title: 'Fuar, 2. gün: fiyat',
      story: 'Anna’nın standına geri döndün; fiyat konuşacaksınız.',
      goal: 'Fiyatı, nakliyeyi ve teslimatı öğren; teklif iste.',
      vars: {
        q: [
          ['five hundred', 'beş yüz'],
          ['three hundred', 'üç yüz'],
          ['one thousand', 'bin']
        ]
      },
      steps: [
        ['m', 'Fiyatı sor.', ["What's the price?", 'How much is it?', 'What does it cost?']],
        [
          't',
          [
            'It depends on the quantity. How many units do you need?',
            'That depends. How many do you need?'
          ],
          'Miktara bağlı; kaç adet lazım?'
        ],
        ['m', 'Yaklaşık {q_tr} adet de.', ['About {q}.', 'Around {q} units.', 'About {q} units.']],
        [
          't',
          ["For {q}, it's twelve euros per unit.", 'For {q} units, twelve euros each.'],
          '{q_tr} adet için birimi on iki avro.'
        ],
        [
          'm',
          'Büyük siparişlerde indirim olup olmadığını sor.',
          [
            'Is there a discount for larger orders?',
            'Is there a discount for bigger orders?',
            'Can you give a discount?'
          ]
        ],
        [
          't',
          [
            'Yes, five percent above two thousand units.',
            'We can offer five percent for more than two thousand.'
          ],
          'İki bin adet üstüne yüzde beş.'
        ],
        [
          'm',
          'Fiyata nakliyenin dahil olup olmadığını sor.',
          [
            'Does the price include shipping?',
            'Is shipping included?',
            'Does that include shipping?'
          ]
        ],
        [
          't',
          ["No, and the price doesn't include VAT.", 'No, shipping is extra. And VAT too.'],
          'Nakliye ve KDV hariç.'
        ],
        [
          'm',
          'Teslimatın ne kadar sürdüğünü sor.',
          ['How long does delivery take?', 'How long is delivery?', 'When can you deliver?']
        ],
        ['t', ['About four weeks.', 'Delivery takes about four weeks.'], 'Yaklaşık dört hafta.'],
        [
          'm',
          'Yazılı bir teklif iste.',
          ['Could you send me a quote?', 'Can you send me a quote?', 'Could you send me an offer?']
        ]
      ],
      twists: [
        {
          at: 9,
          skip: 1,
          steps: [
            [
              't',
              [
                'Delivery takes about eight weeks at the moment.',
                "Right now it's around eight weeks."
              ],
              'Şu an sekiz hafta.'
            ],
            [
              'm',
              'Çok uzun olduğunu söyle; daha hızlı bir seçenek sor.',
              [
                "That's too long. Is there a faster option?",
                'Is there a faster option?',
                'Can it be faster?'
              ]
            ],
            [
              't',
              ['With express shipping, we can do three weeks.', 'For an extra fee, three weeks.'],
              'Ek ücretle üç hafta.'
            ]
          ]
        },
        {
          at: 4,
          skip: 0,
          steps: [
            [
              'm',
              'Asgari sipariş miktarını sor.',
              [
                "What's the minimum order?",
                'What is the minimum order?',
                'Is there a minimum order?'
              ]
            ],
            [
              't',
              ['The minimum order is two hundred units.', 'At least two hundred units.'],
              'En az iki yüz adet.'
            ]
          ]
        }
      ]
    },
    {
      key: 'goodbye',
      scene: 'followup',
      title: 'Fuar, 2. gün: veda',
      story: 'Görüşme iyi geçti; ayrılma zamanı.',
      goal: 'Kartvizit değiş, sonraki adımı ayarla, nazikçe ayrıl.',
      steps: [
        [
          'm',
          'Konuşmanın çok güzel olduğunu söyle.',
          ['It was great talking to you.', 'It was nice talking to you.', 'Great talking to you.']
        ],
        [
          't',
          ["Likewise. Let's keep in touch.", "You too. Let's stay in touch."],
          'Ben de; irtibatta kalalım.'
        ],
        ['m', 'Kartvizitini ver.', ["Here's my card.", 'Here is my card.', 'This is my card.']],
        [
          'm',
          'Onun kartvizitini iste.',
          ['Could I have your card?', 'Can I have your card?', 'Could I have your business card?']
        ],
        [
          't',
          ["Of course. I'll send you our catalogue.", "Sure, here. I'll email you our catalogue."],
          'Kataloğu gönderecek.'
        ],
        [
          'm',
          'Ekibinle konuşman gerektiğini söyle.',
          [
            'I need to discuss it with my team.',
            'I need to talk to my team.',
            'I have to discuss it with my team.'
          ]
        ],
        [
          't',
          [
            'No problem. Are you free for a call on Tuesday?',
            'Sure. Can we have a call on Tuesday?'
          ],
          'Salı görüşelim mi?'
        ],
        [
          'm',
          'Salının uygun olduğunu söyle.',
          ['Yes, Tuesday is fine.', 'Tuesday is fine.', 'Yes, Tuesday works.']
        ],
        ['t', ['Great. Have a safe trip home!', 'Perfect. Safe travels!'], 'İyi yolculuklar.'],
        [
          'm',
          'Teşekkür et ve vedalaş.',
          ['Thank you. See you!', 'Thank you, you too.', 'Thanks, bye!']
        ]
      ],
      twists: [
        {
          at: 6,
          skip: 2,
          steps: [
            [
              't',
              ['When will I hear from you?', 'So when can I expect your answer?'],
              'Ne zaman haber vereceğini soruyor.'
            ],
            [
              'm',
              'Gelecek hafta e-posta atacağını söyle.',
              [
                "I'll send you an email next week.",
                'I will email you next week.',
                'Next week, by email.'
              ]
            ]
          ]
        },
        {
          at: 6,
          skip: 2,
          steps: [
            [
              'm',
              'Bir görüşme ayarlamayı öner.',
              ['Can we set up a call?', 'Could we set up a call?', 'Can we have a call next week?']
            ],
            ['t', ['Sure. Is Tuesday OK?', 'Of course. How about Tuesday?'], 'Salı olur mu?'],
            [
              'm',
              'Salının uygun olduğunu söyle.',
              ['Yes, Tuesday is fine.', 'Tuesday is fine.', 'Yes, Tuesday works.']
            ]
          ]
        }
      ]
    },
    {
      key: 'home',
      scene: 'shopping',
      title: 'Dönüş: hediye ve aksilik',
      story: 'Dönüş günü. Havalimanında hediye bakıyorsun.',
      goal: 'Hediye al; uçuşta bir sorun çıkarsa çöz.',
      steps: [
        [
          't',
          [
            'Hi! Can I help you with anything?',
            'Hello, are you looking for something?',
            'Can I help you?'
          ],
          'Satıcı yardım teklif ediyor.'
        ],
        [
          'm',
          'Sadece baktığını söyle.',
          ["I'm just looking, thanks.", 'Just looking, thank you.', "I'm only looking, thanks."]
        ],
        [
          'm',
          'Biraz sonra: bir ürünün fiyatını sor.',
          ['How much is this?', 'Excuse me, how much is this?', 'How much does this cost?']
        ],
        ['t', ["That's forty-five euros.", "It's forty-five euros."], 'Kırk beş avro.'],
        [
          'm',
          'Daha ucuzu olup olmadığını sor.',
          ['Do you have a cheaper one?', 'Is there a cheaper one?', 'Do you have anything cheaper?']
        ],
        ['t', ['This one is twenty euros.', 'Yes, this one is only twenty.'], 'Bu yirmi avro.'],
        [
          'm',
          'Onu alacağını söyle.',
          ["I'll take it.", "OK, I'll take this one.", "I'll take this one, please."]
        ],
        ['t', ['Would you like a bag?', 'Do you need a bag?'], 'Poşet ister misin?'],
        [
          'm',
          'Hayır de; fiş iste.',
          [
            'No, thanks. Can I get a receipt, please?',
            'No, thank you. Can I have a receipt?',
            'Can I get a receipt, please?'
          ],
          'Can I get a receipt, please?'
        ],
        [
          't',
          [
            'Attention, please. Flight TK sixteen thirty has been cancelled.',
            'We are sorry to announce that your flight has been cancelled.'
          ],
          'Anons: uçuşun iptal.'
        ],
        [
          'm',
          'Bankoya git: uçuşunun iptal edildiğini söyle.',
          [
            'My flight was cancelled.',
            'My flight has been cancelled.',
            'Hi, my flight was cancelled.'
          ]
        ],
        [
          't',
          [
            "I'm sorry. We can put you on the next flight.",
            'Sorry about that. We can rebook you on the next flight.'
          ],
          'Bir sonraki uçuşa alabilirler.'
        ],
        [
          'm',
          'Saatini sor.',
          ['What time is the next flight?', 'When is the next flight?', 'What time does it leave?']
        ],
        ['t', ['At eight p.m. tonight.', 'It leaves at eight this evening.'], 'Bu akşam sekizde.'],
        [
          'm',
          'Yazmasını rica et.',
          ['Can you write it down, please?', 'Could you write it down, please?']
        ]
      ],
      twists: [
        {
          at: 11,
          skip: 4,
          steps: [
            [
              't',
              [
                "I'm afraid there are no more flights today, but we'll give you a hotel.",
                'There are no more flights today. We will book you a hotel for tonight.'
              ],
              'Bugün başka uçuş yok; otel verecekler.'
            ],
            [
              'm',
              'Otelin nerede olduğunu sor.',
              ['Where is the hotel?', 'Where is the hotel, please?', 'How do I get to the hotel?']
            ],
            [
              't',
              [
                "There's a free shuttle bus outside, door four.",
                'Take the free shuttle from door four.'
              ],
              'Ücretsiz servis, dört numaralı kapı.'
            ],
            [
              'm',
              'Yazmasını rica et.',
              ['Can you write it down, please?', 'Could you write it down, please?']
            ]
          ]
        },
        {
          at: 5,
          skip: 2,
          steps: [
            [
              't',
              ["Sorry, that's our cheapest one.", "I'm afraid that's the cheapest."],
              'En ucuzu bu.'
            ],
            [
              'm',
              'Onu alacağını söyle.',
              ["OK, I'll take it.", "I'll take it.", "Fine, I'll take it."],
              "I'll take it."
            ]
          ]
        }
      ]
    }
  ];

  function parse(s) {
    if (s[0] === 't') return { who: 'them', t: s[1], tr: s[2] };
    return { who: 'me', m: s[1], ok: s[2], card: s[3] || s[2][0] };
  }
  const EPISODES = RAW.map(e =>
    Object.assign({}, e, {
      steps: e.steps.map(parse),
      twists: (e.twists || []).map(t => ({ at: t.at, skip: t.skip, steps: t.steps.map(parse) })),
      vars: e.vars || {}
    })
  );

  function fill(s, vals) {
    return s.replace(/\{(\w+?)(_tr)?\}/g, (m, k, tr) => {
      const v = vals[k];
      if (v == null) return m;
      return Array.isArray(v) ? v[tr ? 1 : 0] : v;
    });
  }

  // run: kaçıncı oynayış (0'dan). İlk oynayışta aksilik yok; sonra her seferinde başka bir aksilik,
  // başka bir söyleyiş ve başka değerler gelir.
  function buildRun(ep, run) {
    const vals = {};
    for (const k of Object.keys(ep.vars)) vals[k] = ep.vars[k][run % ep.vars[k].length];
    const steps = ep.steps.slice();
    let twist = null;
    if (run > 0 && ep.twists.length) {
      twist = ep.twists[(run - 1) % ep.twists.length];
      steps.splice(twist.at, twist.skip, ...twist.steps);
    }
    return {
      twist: !!twist,
      steps: steps.map((s, i) =>
        s.who === 'them'
          ? { who: 'them', en: fill(s.t[(run + i) % s.t.length], vals), tr: fill(s.tr, vals) }
          : { who: 'me', intent: fill(s.m, vals), ok: s.ok.map(o => fill(o, vals)), card: s.card }
      )
    };
  }

  // Bir bölümün (aksilikler dahil) bağlı olduğu kart metinleri
  function cardTexts(ep) {
    const all = ep.steps.concat(...ep.twists.map(t => t.steps));
    return [...new Set(all.filter(s => s.who === 'me').map(s => s.card))];
  }

  return { EPISODES, buildRun, cardTexts, fill };
});
