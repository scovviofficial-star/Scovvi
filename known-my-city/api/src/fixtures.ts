// Invented records for the automated tests only (`npm run seed -- --demo`). Never shown in the app or its preview.
const L = (s: string) => { const [en, kn, te, hi] = s.split('|'); return { en, ...(kn && { kn }), ...(te && { te }), ...(hi && { hi }) }; };
const rows = (s: string) => s.trim().split('\n').map((l, i) => { const [id, ...n] = l.trim().split('|'); return { id, name: L(n.join('|')), sort: i + 1 }; });

export const languages = [{ id: 'kn', name: 'ಕನ್ನಡ' }, { id: 'en', name: 'English' }, { id: 'te', name: 'తెలుగు' }, { id: 'hi', name: 'हिन्दी' }];
export const cities = [
  { id: 'ballari', name: L('Ballari|ಬಳ್ಳಾರಿ|బళ్ళారి|बल्लारी'), lat: 15.1394, lng: 76.9214, live: true, match_terms: ['Ballari','Bellary','ಬಳ್ಳಾರಿ','బళ్ళారి','బళ్లారి','बल्लारी','बेल्लारी'] },
  { id: 'bengaluru', name: L('Bengaluru|ಬೆಂಗಳೂರು|బెంగళూరు|बेंगलुरु'), lat: 12.9716, lng: 77.5946, live: false, match_terms: ['Bengaluru','Bangalore','ಬೆಂಗಳೂರು','బెంగళూరు','बेंगलुरु'] },
  { id: 'hosapete', name: L('Hosapete|ಹೊಸಪೇಟೆ|హోసపేట|होसपेट'), lat: 15.2689, lng: 76.3909, live: false, match_terms: ['Hosapete','Hospet','Hosapet','ಹೊಸಪೇಟೆ','హోసపేట','होसपेट'] },
  { id: 'gangavathi', name: L('Gangavathi|ಗಂಗಾವತಿ|గంగావతి|गंगावती'), lat: 15.4313, lng: 76.5315, live: false, match_terms: ['Gangavathi','Gangavati','ಗಂಗಾವತಿ','గంగావతి','गंगावती'] },
  { id: 'belagavi', name: L('Belagavi|ಬೆಳಗಾವಿ|బెళగావి|बेलगावी'), lat: 15.8497, lng: 74.4977, live: false, match_terms: ['Belagavi','Belgaum','ಬೆಳಗಾವಿ','బెళగావి','बेलगावी'] },
].map((c, i) => ({ ...c, state: 'Karnataka', enabled: true, sort: i + 1 }));

const SENSITIVE = ['breaking', 'politics', 'crime'];
export const categories = [
  ...rows(`breaking|Breaking news|ಬ್ರೇಕಿಂಗ್ ನ್ಯೂಸ್|బ్రేకింగ్ న్యూస్|ब्रेकिंग न्यूज़
    politics|Politics|ರಾಜಕೀಯ|రాజకీయాలు|राजनीति
    development|City development|ನಗರ ಅಭಿವೃದ್ಧಿ|నగర అభివృద్ధి|शहर का विकास
    crime|Crime and safety|ಅಪರಾಧ ಮತ್ತು ಸುರಕ್ಷತೆ|నేరాలు, భద్రత|अपराध और सुरक्षा
    education|Education|ಶಿಕ್ಷಣ|విద్య|शिक्षा
    business|Business|ವ್ಯಾಪಾರ|వ్యాపారం|कारोबार
    sports|Sports|ಕ್ರೀಡೆ|క్రీడలు|खेल
    entertainment|Entertainment|ಮನರಂಜನೆ|వినోదం|मनोरंजन
    weather|Weather|ಹವಾಮಾನ|వాతావరణం|मौसम
    announcements|Public announcements|ಸಾರ್ವಜನಿಕ ಪ್ರಕಟಣೆ|ప్రజా ప్రకటనలు|सार्वजनिक सूचनाएं`).map(c => ({ ...c, kind: 'news', sensitive: SENSITIVE.includes(c.id) })),
  ...rows(`restaurant|Restaurants|ರೆಸ್ಟೋರೆಂಟ್|రెస్టారెంట్లు|रेस्टोरेंट
    cafe|Cafés|ಕೆಫೆ|కేఫ్‌లు|कैफे
    hotel|Hotels|ಹೋಟೆಲ್|హోటళ్లు|होटल
    hospital|Hospitals|ಆಸ್ಪತ್ರೆ|ఆసుపత్రులు|अस्पताल
    clinic|Clinics|ಕ್ಲಿನಿಕ್|క్లినిక్‌లు|क्लिनिक
    pharmacy|Medical stores|ಔಷಧ ಅಂಗಡಿ|మందుల షాపులు|दवा दुकान
    clothing|Clothing|ಬಟ್ಟೆ ಅಂಗಡಿ|బట్టల షాపులు|कपड़े
    supermarket|Supermarkets|ಸೂಪರ್‌ಮಾರ್ಕೆಟ್|సూపర్‌మార్కెట్లు|सुपरमार्केट
    mall|Shopping centres|ಶಾಪಿಂಗ್ ಸೆಂಟರ್|షాపింగ్ సెంటర్లు|शॉपिंग सेंटर
    salon|Salons|ಸಲೂನ್|సెలూన్లు|सैलून
    school|Schools and coaching|ಶಾಲೆ ಮತ್ತು ಕೋಚಿಂಗ್|పాఠశాలలు, కోచింగ్|स्कूल और कोचिंग
    college|Colleges|ಕಾಲೇಜು|కళాశాలలు|कॉलेज
    realestate|Real estate|ರಿಯಲ್ ಎಸ್ಟೇಟ್|రియల్ ఎస్టేట్|रियल एस्टेट
    construction|Construction|ಕಟ್ಟಡ ನಿರ್ಮಾಣ|నిర్మాణం|निर्माण
    automobile|Automobile|ವಾಹನ ಸೇವೆ|వాహన సేవలు|वाहन सेवा
    mechanic|Mechanics|ಮೆಕ್ಯಾನಿಕ್|మెకానిక్‌లు|मैकेनिक
    electronics|Electronics|ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್|ఎలక్ట్రానిక్స్|इलेक्ट्रॉनिक्स
    planner|Event planners|ಕಾರ್ಯಕ್ರಮ ಆಯೋಜಕರು|ఈవెంట్ ప్లానర్లు|इवेंट प्लानर
    travel|Travel agencies|ಪ್ರವಾಸ ಏಜೆನ್ಸಿ|ట్రావెల్ ఏజెన్సీలు|ट्रैवल एजेंसी
    gym|Gyms|ಜಿಮ್|జిమ్‌లు|जिम
    professional|Professional services|ವೃತ್ತಿಪರ ಸೇವೆ|వృత్తి సేవలు|पेशेवर सेवाएं
    other|Other|ಇತರೆ|ఇతరాలు|अन्य`).map(c => ({ ...c, kind: 'business', sensitive: false })),
  ...rows(`festival|Festivals|ಹಬ್ಬ|పండుగలు|त्योहार
    concert|Concerts|ಸಂಗೀತ|సంగీతం|संगीत
    college|College events|ಕಾಲೇಜು ಕಾರ್ಯಕ್ರಮ|కళాశాల ఈవెంట్లు|कॉलेज इवेंट
    launch|Business launches|ಹೊಸ ವ್ಯಾಪಾರ|కొత్త వ్యాపారాలు|नई शुरुआत
    exhibition|Exhibitions|ಪ್ರದರ್ಶನ|ప్రదర్శనలు|प्रदर्शनी
    community|Community|ಸಮುದಾಯ|సమాజం|समुदाय`).map(c => ({ ...c, kind: 'event', sensitive: false })),
];

const N = (category: string, art: string, publisher: string, url: string, published_at: string, title: string, summary: string, o: any = {}) =>
  ({ category, art, publisher, url, published_at, title: L(title), summary: L(summary), lang: 'en', status: 'approved', sensitive: SENSITIVE.includes(category), top: false, views: 0, is_demo: false, ...o });
export const news = [
  N('announcements', 'city', 'Udayavani', 'https://udayavani.com/karnataka/anupam-agarwal-takes-charge-as-ballari-range-igp-244960?lang=en', '2026-12-28T10:10:00Z',
    'Ballari police range has a new IGP|ಬಳ್ಳಾರಿ ಪೊಲೀಸ್ ವಲಯಕ್ಕೆ ಹೊಸ ಐಜಿಪಿ',
    'Anupam Agarwal took over as Inspector General of Police on Monday. The post had been empty since Dr P.S. Harsha moved to Bengaluru in November.|ಅನುಪಮ್ ಅಗರ್ವಾಲ್ ಸೋಮವಾರ ಅಧಿಕಾರ ವಹಿಸಿಕೊಂಡರು. ಡಾ. ಪಿ.ಎಸ್. ಹರ್ಷ ಅವರ ವರ್ಗಾವಣೆಯ ನಂತರ ನವೆಂಬರ್‌ನಿಂದ ಹುದ್ದೆ ಖಾಲಿ ಇತ್ತು.', { top: true }),
  N('sports', 'stadium', 'Association of Indian Universities', 'https://aiu.ac.in/wp-content/uploads/docs/2026/12/Updated-AIU-Sports-Cal-2026-27-24.12.2026.pdf', '2026-12-24T06:00:00Z',
    'VSK University to host a South Zone sports event in January|ಜನವರಿಯಲ್ಲಿ ವಿಎಸ್‌ಕೆ ವಿವಿಯಲ್ಲಿ ದಕ್ಷಿಣ ವಲಯ ಕ್ರೀಡಾಕೂಟ',
    'The national university sports calendar lists the Ballari campus as a South Zone venue from 6 to 10 January 2027.|ರಾಷ್ಟ್ರೀಯ ವಿಶ್ವವಿದ್ಯಾಲಯ ಕ್ರೀಡಾ ವೇಳಾಪಟ್ಟಿಯಂತೆ 2027ರ ಜನವರಿ 6ರಿಂದ 10ರವರೆಗೆ ಬಳ್ಳಾರಿಯಲ್ಲಿ ನಡೆಯಲಿದೆ.', { top: true }),
  N('development', 'airport', 'IANS via Lokmat Times', 'https://www.lokmattimes.com/national/proposed-ballari-airport-to-boost-access-to-hampi-nearby-regions-ktaka-minister/amp', '2026-03-13T11:45:00Z',
    'Two new sites identified for a Ballari airport|ಬಳ್ಳಾರಿ ವಿಮಾನ ನಿಲ್ದಾಣಕ್ಕೆ ಎರಡು ಹೊಸ ಜಾಗ ಗುರುತು',
    'Minister M.B. Patil said land parcels of about 800 and 1,200 acres in the district are being considered. An earlier spot between Hampi and the city was found unworkable.|ಜಿಲ್ಲೆಯಲ್ಲಿ ಸುಮಾರು 800 ಮತ್ತು 1,200 ಎಕರೆಯ ಎರಡು ಜಾಗಗಳನ್ನು ಗುರುತಿಸಲಾಗಿದೆ ಎಂದು ಸಚಿವ ಎಂ.ಬಿ. ಪಾಟೀಲ್ ತಿಳಿಸಿದ್ದಾರೆ.', { top: true }),
  N('announcements', 'highway', 'Belagayithu', 'https://belagayithu.in/category/ballari-district/ballari/', '2026-12-02T06:00:00Z',
    'Follow traffic rules, Ballari drivers are urged|ಸಂಚಾರ ನಿಯಮ ಪಾಲಿಸಿ: ವಾಹನ ಸವಾರರಿಗೆ ಮನವಿ',
    'A road safety appeal in the city asked drivers and riders to follow traffic rules so that fewer lives are lost in accidents.|ಅಪಘಾತಗಳನ್ನು ತಡೆಯಲು ಸಂಚಾರ ನಿಯಮಗಳನ್ನು ಪಾಲಿಸುವಂತೆ ಸವಾರರಿಗೆ ಮನವಿ ಮಾಡಲಾಗಿದೆ.', { top: true }),
  N('announcements', 'campus', 'Public App', 'https://public.app/district/news-in-ballari', '2026-12-01T06:00:00Z',
    'Drive against child marriage begins; call 1098 to report|ಬಾಲ್ಯವಿವಾಹ ವಿರುದ್ಧ ಅಭಿಯಾನ; 1098ಕ್ಕೆ ಕರೆ ಮಾಡಿ',
    'A campaign to end child marriage has started in Ballari. Residents can pass on information by calling the 1098 child helpline.|ಬಳ್ಳಾರಿಯಲ್ಲಿ ಬಾಲ್ಯವಿವಾಹ ಮುಕ್ತ ಅಭಿಯಾನಕ್ಕೆ ಚಾಲನೆ ನೀಡಲಾಗಿದೆ. ಮಾಹಿತಿ ನೀಡಲು 1098ಕ್ಕೆ ಕರೆ ಮಾಡಬಹುದು.'),
  N('crime', 'police', 'Belagayithu', 'https://belagayithu.in/category/ballari-district/ballari/', '2026-12-01T05:00:00Z',
    'Prisoner who escaped from Ballari jail is caught|ಜೈಲಿನಿಂದ ಪರಾರಿಯಾಗಿದ್ದ ಕೈದಿ ಸೆರೆ',
    'A life-term prisoner who walked out of the Ballari central jail on 29 November has been arrested, according to the local report.|ನವೆಂಬರ್ 29ರಂದು ಬಳ್ಳಾರಿ ಕೇಂದ್ರ ಕಾರಾಗೃಹದಿಂದ ಪರಾರಿಯಾಗಿದ್ದ ಕೈದಿಯನ್ನು ಬಂಧಿಸಲಾಗಿದೆ.'),
  N('development', 'fort', 'Public App', 'https://public.app/district/news-in-ballari', '2026-11-30T06:00:00Z',
    'New community hall for workers opens in Guggarahatti|ಗುಗ್ಗರಹಟ್ಟಿಯಲ್ಲಿ ಕಾರ್ಮಿಕ ಸಮುದಾಯ ಭವನ ಉದ್ಘಾಟನೆ',
    'A newly built hall meant for the labour community was inaugurated in the Guggarahatti area of Ballari.|ಬಳ್ಳಾರಿಯ ಗುಗ್ಗರಹಟ್ಟಿ ಪ್ರದೇಶದಲ್ಲಿ ಕಾರ್ಮಿಕರಿಗಾಗಿ ನಿರ್ಮಿಸಿದ ಹೊಸ ಭವನವನ್ನು ಉದ್ಘಾಟಿಸಲಾಯಿತು.', { top: true }),
  N('development', 'street', 'Belagayithu', 'https://belagayithu.in/category/ballari-district/ballari/', '2026-11-21T06:00:00Z',
    'Street carts cleared from outside the district hospital|ಜಿಲ್ಲಾಸ್ಪತ್ರೆ ಮುಂದಿನ ಬೀದಿ ಬದಿ ಬಂಡಿಗಳ ತೆರವು',
    'Vendors’ carts that lined the road outside the district hospital have been removed.|ಜಿಲ್ಲಾಸ್ಪತ್ರೆಯ ಹೊರಭಾಗದಲ್ಲಿದ್ದ ಬೀದಿ ಬದಿ ವ್ಯಾಪಾರಿಗಳ ಬಂಡಿಗಳನ್ನು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ.'),
  N('sports', 'stadium', 'Veerashaiva College', 'https://www.veerashaivacollege.org/', '2026-11-14T12:00:00Z',
    'Veerashaiva College reports a boxing bronze from Mysuru|ಮೈಸೂರು ದಸರಾ ಬಾಕ್ಸಿಂಗ್: ವೀರಶೈವ ಕಾಲೇಜಿಗೆ ಕಂಚು',
    'The Ballari college says it earned a bronze medal at the Mysuru Dasara Chief Minister’s Cup boxing championship, held from 11 to 14 November.|ನವೆಂಬರ್ 11ರಿಂದ 14ರವರೆಗೆ ನಡೆದ ಮುಖ್ಯಮಂತ್ರಿ ಕಪ್ ಬಾಕ್ಸಿಂಗ್‌ನಲ್ಲಿ ಕಂಚಿನ ಪದಕ ಬಂದಿದೆ ಎಂದು ಕಾಲೇಜು ತಿಳಿಸಿದೆ.'),
  N('sports', 'stadium', 'Belagayithu', 'https://belagayithu.in/category/uncategorized/', '2026-10-02T06:00:00Z',
    'Ballari athlete picked for state Dasara games|ದಸರಾ ಕ್ರೀಡಾಕೂಟ: ಬಳ್ಳಾರಿಯ ಕುಶಾಲ್ ರಾಜ್ಯಮಟ್ಟಕ್ಕೆ',
    'Kushal R.S. from Ballari was selected to compete at the state level of the Dasara sports meet.|ಬಳ್ಳಾರಿಯ ಕುಶಾಲ್ ಆರ್.ಎಸ್. ದಸರಾ ಕ್ರೀಡಾಕೂಟದ ರಾಜ್ಯಮಟ್ಟಕ್ಕೆ ಆಯ್ಕೆಯಾಗಿದ್ದಾರೆ.'),
  // Waiting for an editor: serious, very recent, and the reports still need a second source.
  N('breaking', 'highway', 'Aaj Tak', 'https://aajtak.in/india/news/story/ballari-6-young-cricketers-were-killed-and-10-others-injured-after-lorry-rammed-into-toofan-vehicle-karnataka-andhra-pradesh-news-lcly-dskc-2732714-2026-12-28', '2026-12-28T02:34:00Z',
    'Six cricketers killed in crash on the Ballari–Kurnool highway', '', { status: 'pending', source_excerpt: 'Desk note: lorry hit a team vehicle in Kurnool district; ten hurt. Confirm toll and home towns with police before publishing.' }),
].map((n, i) => ({ id: i + 1, city_id: 'ballari', ...n, url: n.url + (n.url.includes('belagayithu') || n.url.includes('public.app') ? '#' + (i + 1) : '') }));

export const news_sources = [
  { id: 1, city_id: 'ballari', name: 'Udayavani', homepage: 'https://udayavani.com', feed_url: null, lang: 'en', permission: 'none', permission_note: 'Ask for RSS terms or a partnership', enabled: false, images_licensed: false },
  { id: 2, city_id: 'ballari', name: 'Belagayithu', homepage: 'https://belagayithu.in', feed_url: null, lang: 'kn', permission: 'none', permission_note: 'Local Ballari publisher: best first partner', enabled: false, images_licensed: false },
  { id: 3, city_id: 'ballari', name: 'Ballari district administration', homepage: 'https://ballari.nic.in', feed_url: null, lang: 'en', permission: 'government', permission_note: 'Official notices; entered by hand', enabled: false, images_licensed: false },
];

const D = { is_demo: true, city_id: 'ballari' };
export const users = [
  { id: 1, name: 'Ballari Bites', handle: 'ballaribites', bio: 'Demo creator. Street food and new cafés.', verified_creator: true },
  { id: 2, name: 'Fort City Walks', handle: 'fortcitywalks', bio: 'Demo creator. Hills, history and long walks.', verified_creator: true },
  { id: 3, name: 'Campus Ballari', handle: 'campusballari', bio: 'Demo creator. College life across the city.', verified_creator: false },
  { id: 4, name: 'KMC Desk', handle: 'kmcdesk', bio: 'Demo account for official news videos.', verified_creator: true, official_news: true },
  { id: 5, name: 'Sample Reader', handle: 'samplereader', bio: 'Demo reader.', verified_creator: false },
].map(u => ({ official_news: false, ...D, ...u, lang: 'en', role: 'user', status: 'active' }));

const all = (a: string, b: string) => Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(d => [d, [[a, b]]]));
const noSun = (a: string, b: string) => ({ ...all(a, b), sun: [] });
const B = (name: string, category: string, art: string, dlat: number, dlng: number, address: string, hours: any, en: string, kn: string, products: [string, string][], o: any = {}) =>
  ({ name, category, art, lat: 15.1394 + dlat / 1000, lng: 76.9214 + dlng / 1000, address, hours, description: { en, kn }, products: products.map(([n, p]) => ({ name: n, price: p })), offers: [], photos: [], logo_url: null, phone: '+91 00000 00000', whatsapp: '+91 00000 00000', verified: true, source: 'direct', status: 'approved', views: 40, owner_id: null, ...o });
export const businesses = [
  B('Kaapi Katte', 'cafe', 'cafe', 4, -3, 'Gandhinagar', all('06:30','22:30'), 'Filter coffee, benne dosa and a long veranda for slow mornings.', 'ಫಿಲ್ಟರ್ ಕಾಫಿ, ಬೆಣ್ಣೆ ದೋಸೆ ಮತ್ತು ತಂಪಾದ ಜಗಲಿ.', [['Filter coffee','₹25'],['Benne dosa','₹70'],['Khara bun','₹30']], { offers: ['Coffee and khara bun for ₹45 before 9 am'], views: 420 }),
  B('Gani Biryani House', 'restaurant', 'food', -5, 6, 'Cowl Bazaar', all('11:30','23:30'), 'Wood-fired biryani by the plate or the pot, with mirchi salan.', 'ಕಟ್ಟಿಗೆ ಒಲೆಯ ಬಿರಿಯಾನಿ.', [['Chicken biryani','₹180'],['Veg dum biryani','₹140'],['Family pot','₹950']], { views: 610 }),
  B('Rayala Meals', 'restaurant', 'food', 1, 3, 'Station Road', all('12:00','22:00'), 'Unlimited banana-leaf meals with jolada rotti at lunch.', 'ಬಾಳೆ ಎಲೆ ಊಟ ಮತ್ತು ಜೋಳದ ರೊಟ್ಟಿ.', [['Leaf meals','₹130'],['Jolada rotti plate','₹90']], { views: 300 }),
  B('Fortview Residency', 'hotel', 'hotel', 7, -7, 'Near Fort Road', all('00:00','00:00'), 'Forty quiet rooms with a view of the hill, ten minutes from the station.', 'ಕೋಟೆ ನೋಟದ ಶಾಂತ ಕೊಠಡಿಗಳು.', [['Double room','from ₹1,800'],['Family room','from ₹2,900']], { views: 210 }),
  B('Tungabhadra Care Hospital', 'hospital', 'hospital', -2, -9, 'Infantry Road', all('00:00','00:00'), 'General medicine, maternity and a 24-hour emergency desk.', 'ಸಾಮಾನ್ಯ ಚಿಕಿತ್ಸೆ, ಹೆರಿಗೆ ಮತ್ತು 24 ಗಂಟೆ ತುರ್ತು ಸೇವೆ.', [['Outpatient visit','₹400'],['Emergency','24 hours']], { views: 520 }),
  B('Smile Street Dental', 'clinic', 'hospital', 3, 4, 'Parvathi Nagar', noSun('09:30','20:00'), 'Family dentistry with evening appointments.', 'ಕುಟುಂಬ ದಂತ ಚಿಕಿತ್ಸಾಲಯ.', [['Check-up','₹300'],['Cleaning','₹900']], { views: 130 }),
  B('Day & Night Medicals', 'pharmacy', 'hospital', -1, 1, 'Royal Circle', all('00:00','00:00'), 'Prescription medicines at any hour, with home delivery nearby.', 'ದಿನದ 24 ಗಂಟೆಯೂ ಔಷಧ ಲಭ್ಯ.', [['Home delivery','free within 3 km']], { views: 260 }),
  B('Indigo Lane Jeans', 'clothing', 'shop', -7, 3, 'Bangalore Road', all('10:00','21:30'), 'Jeans cut and stitched in Ballari, altered while you wait.', 'ಬಳ್ಳಾರಿಯಲ್ಲೇ ಹೊಲಿದ ಜೀನ್ಸ್.', [['Straight fit','₹799'],['Alteration','₹60']], { offers: ['Two pairs for ₹1,399'], views: 380 }),
  B('Nammura Super Bazaar', 'supermarket', 'market', 5, 7, 'Satyanarayanapet', all('08:00','22:00'), 'Groceries, fresh vegetables and household needs.', 'ದಿನಸಿ ಮತ್ತು ತಾಜಾ ತರಕಾರಿ.', [['Home delivery','₹20']], { views: 170 }),
  B('Mirror & Comb', 'salon', 'salon', 2, -5, 'Club Road', { ...all('10:00','21:00'), tue: [] }, 'Haircuts, colour and bridal make-up.', 'ಕೇಶ ವಿನ್ಯಾಸ ಮತ್ತು ವಧುವಿನ ಅಲಂಕಾರ.', [['Haircut','₹250'],['Bridal package','from ₹6,500']], { views: 150 }),
  B('Iron Hill Fitness', 'gym', 'gym', -4, -4, 'Hospet Road', noSun('05:30','22:00'), 'Strength floor, morning yoga and coaches who know your name.', 'ವ್ಯಾಯಾಮ ಮತ್ತು ಬೆಳಗಿನ ಯೋಗ.', [['Monthly','₹1,200'],['Yearly','₹9,900']], { views: 190 }),
  B('Speedy Puncture & Garage', 'mechanic', 'garage', -8, -2, 'Bypass Road', all('08:00','20:30'), 'Two-wheeler repairs and roadside puncture help.', 'ದ್ವಿಚಕ್ರ ವಾಹನ ರಿಪೇರಿ.', [['Puncture','₹80'],['General service','from ₹450']], { verified: false, views: 90 }),
].map((b, i) => ({ id: i + 1, ...D, ...b }));

const R: [number, number, string][] = [[1,5,'Best filter coffee I have had this month. Go before nine.'],[1,4,'Lovely veranda, slow on Sundays.'],[2,5,'The family pot fed six of us.'],[2,4,'Good salan. Parking is hard.'],[3,4,'Proper leaf meals.'],[4,4,'Clean and quiet.'],[5,4,'The emergency desk was quick.'],[6,5,'Gentle and on time.'],[7,5,'Open at 2 am when we needed it.'],[8,5,'Alteration done in ten minutes.'],[8,4,'Good fit, small trial room.'],[9,3,'Fine for groceries.'],[10,5,'Great cut.'],[11,5,'Coaches pay attention.'],[12,4,'Came to the roadside fast.']];
export const reviews = R.map(([business_id, rating, body], i) => ({ id: i + 1, ...D, business_id, user_id: i > 0 && R[i-1][0] === business_id ? 1 : 5, rating, body, status: 'approved', days: i + 1 }));

export const shorts = [
  { user_id: 2, title: 'First light on the fort hill', description: 'Climb before six, carry water, and the whole city turns orange under you.', art: 'fort', place: 'Ballari Fort', lang: 'en', topic: 'explore', views: 1840 },
  { user_id: 1, title: 'A new café opens in Gandhinagar', description: 'Benne dosa, filter coffee and a veranda. We tried the menu.', art: 'cafe', place: 'Gandhinagar', lang: 'en', topic: 'cafe', business_id: 1, views: 1320 },
  { user_id: 4, title: 'ಸಂಚಾರ ಮಾಹಿತಿ: ಬೈಪಾಸ್ ರಸ್ತೆ', description: 'ಮಾದರಿ ವಿಡಿಯೋ. ಸಂಚಾರ ಮಾಹಿತಿ ಹೀಗೆ ಕಾಣಿಸುತ್ತದೆ.', art: 'highway', place: 'Bypass Road', lang: 'kn', topic: 'traffic', official_news: true, views: 960 },
  { user_id: 1, title: 'The pot that feeds six', description: 'Wood fire, copper pot, Cowl Bazaar at night.', art: 'food', place: 'Cowl Bazaar', lang: 'en', topic: 'food', business_id: 2, views: 2110 },
  { user_id: 3, title: 'Fest week on campus', description: 'Dance practice, stage lights and too much tea.', art: 'stage', place: 'College Road', lang: 'en', topic: 'campus', views: 740 },
  { user_id: 2, title: 'Lamps along the market street', description: 'An evening walk when every shop lights up.', art: 'festival', place: 'Bangalore Road', lang: 'en', topic: 'festival', views: 1505 },
].map((s, i) => ({ id: i + 1, ...D, official_news: false, business_id: null, ...s, video_url: `clips/${s.art}.mp4`, status: 'approved', days: i }));
export const comments = ([[1,5,'Which gate opens this early?'],[1,3,'Going this Sunday.'],[2,5,'Is there parking?'],[4,3,'That pot is huge.'],[4,2,'Go after eight, it is less crowded.'],[6,5,'This street is beautiful at night.']] as [number,number,string][])
  .map(([short_id, user_id, body], i) => ({ id: i + 1, ...D, short_id, user_id, body, status: 'approved', days: 0 }));

/** `day` is days from today, so the demo calendar never goes stale. */
export const events = [
  { title: L('South Zone inter-university sports event|ದಕ್ಷಿಣ ವಲಯ ಅಂತರ ವಿಶ್ವವಿದ್ಯಾಲಯ ಕ್ರೀಡಾಕೂಟ'), description: L('Listed for VSK University, Ballari in the Association of Indian Universities calendar. Check the calendar for the sport and daily schedule.'), category: 'college', venue: 'Vijayanagara Sri Krishnadevaraya University', starts: '2027-01-06T03:30:00Z', ends: '2027-01-10T12:30:00Z', price: '', url: 'https://aiu.ac.in/wp-content/uploads/docs/2026/12/Updated-AIU-Sports-Cal-2026-27-24.12.2026.pdf', art: 'stadium', is_demo: false },
  { title: L('Year-end street food evening|ವರ್ಷಾಂತ್ಯದ ಬೀದಿ ಆಹಾರ ಸಂಜೆ'), description: L('Thirty stalls, folk music and a children’s corner.'), category: 'community', venue: 'Municipal grounds', day: 3, hour: 17, hours: 5, price: 'Free entry', art: 'street' },
  { title: L('Made in Ballari denim show|ಬಳ್ಳಾರಿ ಜೀನ್ಸ್ ಪ್ರದರ್ಶನ'), description: L('Local makers show new cuts, washes and prices.'), category: 'exhibition', venue: 'Exhibition hall, Station Road', day: 5, hour: 11, hours: 9, price: '₹50', art: 'shop' },
  { title: L('Sankranti fair|ಸಂಕ್ರಾಂತಿ ಜಾತ್ರೆ'), description: L('Kites, sugarcane and evening lamps.'), category: 'festival', venue: 'Fort grounds', day: 16, hour: 16, hours: 6, price: 'Free entry', art: 'festival' },
  { title: L('Kannada indie night|ಕನ್ನಡ ಇಂಡೀ ಸಂಜೆ'), description: L('Four local bands on one open-air stage.'), category: 'concert', venue: 'Open-air theatre', day: 12, hour: 18, hours: 4, price: '₹199', art: 'stage' },
].map((e, i) => ({ id: i + 1, ...D, url: null as string | null, ...e, status: 'approved' }));
export const jobs = [
  { title: 'Café supervisor', company: 'Kaapi Katte', about_company: 'Sample business in this preview.', description: 'Run the morning shift, train two juniors and keep the counter moving. One year of café or restaurant work needed.', job_type: 'Full time', salary: '₹16,000–20,000 a month', area: 'Gandhinagar', business_id: 1 },
  { title: 'Tailor, denim line', company: 'Indigo Lane Jeans', about_company: 'Sample business in this preview.', description: 'Stitch and finish jeans on industrial machines. Piece-rate bonus on top of monthly pay.', job_type: 'Full time', salary: '₹14,000–22,000 a month', area: 'Bangalore Road', business_id: 8 },
  { title: 'Staff nurse, night shift', company: 'Tungabhadra Care Hospital', about_company: 'Sample business in this preview.', description: 'GNM or BSc Nursing with council registration. Twelve night shifts a month.', job_type: 'Shift work', salary: null, area: 'Infantry Road', business_id: 5 },
  { title: 'Delivery rider', company: 'Nammura Super Bazaar', about_company: 'Sample business in this preview.', description: 'Evening grocery deliveries within five kilometres. Own two-wheeler and licence needed.', job_type: 'Part time', salary: '₹9,000 a month plus fuel', area: 'Satyanarayanapet', business_id: 9 },
].map((j, i) => ({ id: i + 1, ...D, contact: 'Demo listing: no contact', apply_url: null, closes_at: null, ...j, status: 'approved', days: i }));

export const plans = [
  { id: 1, name: 'Business Free', price_inr: 0, months: 12, perks: ['Business profile', 'Reviews', 'One photo'], active: true },
  { id: 2, name: 'Business Plus', price_inr: 499, months: 1, perks: ['Offers and videos', 'WhatsApp button', 'Monthly report'], active: true },
  { id: 3, name: 'Business Premium', price_inr: 1499, months: 1, perks: ['Featured listing for 7 days a month', 'Job and event posts', 'Priority support'], active: true },
];
export const subscriptions = [{ id: 1, ...D, business_id: 1, plan_id: 3, day_from: -10, day_to: 20, status: 'active', payment_ref: null }];
export const promotions = [
  { id: 1, ...D, placement: 'featured_listing', target_type: 'businesses', target_id: 1, advertiser: 'Kaapi Katte', headline: '', body: '', art: 'cafe', budget_inr: 2500 },
  { id: 2, ...D, placement: 'banner', target_type: 'businesses', target_id: 8, advertiser: 'Indigo Lane Jeans', headline: 'Two pairs, ₹1,399', body: 'Stitched in Ballari, altered while you wait.', art: 'shop', budget_inr: 4000 },
  { id: 3, ...D, placement: 'sponsored_short', target_type: 'shorts', target_id: 4, advertiser: 'Gani Biryani House', headline: '', body: '', art: 'food', budget_inr: 3000 },
].map(p => ({ ...p, day_from: -5, day_to: 60, status: 'approved', impressions: 0, clicks: 0 }));
export const notifications = [
  { id: 1, city_id: 'ballari', is_demo: false, title: 'Ballari police range has a new IGP', body: 'Udayavani', link: 'news-1' },
  { id: 2, ...D, title: 'This weekend: street food evening', body: 'Municipal grounds', link: 'events-2' },
];
