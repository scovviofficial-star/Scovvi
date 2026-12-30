// Starter content for Ballari. Everything here is real and was checked on 28 December 2026.
//  - News: our own headline and summary, the publisher's name and a link to its page.
//  - Businesses: name, address and phone as published at source_url. Hours only where the business publishes them. No ratings or prices, because we have none to vouch for.
//  - Jobs and events: open notices, each linked to where it was published.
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
    bank|Banks|ಬ್ಯಾಂಕ್|బ్యాంకులు|बैंक
    cinema|Cinemas|ಸಿನಿಮಾ|సినిమా హాళ్లు|सिनेमा
    sights|Places to visit|ಪ್ರೇಕ್ಷಣೀಯ ಸ್ಥಳ|చూడదగిన ప్రదేశాలు|घूमने की जगहें
    electrician|Electricians|ಎಲೆಕ್ಟ್ರಿಷಿಯನ್|ఎలక్ట్రీషియన్లు|इलेक्ट्रीशियन
    plumber|Plumbers|ಪ್ಲಂಬರ್|ప్లంబర్లు|प्लंबर
    tailor|Tailors|ಟೈಲರ್|టైలర్లు|दर्ज़ी
    repair|Phone and appliance repair|ಮೊಬೈಲ್ ಮತ್ತು ಉಪಕರಣ ದುರಸ್ತಿ|ఫోన్, ఉపకరణాల రిపేర్|फ़ोन और उपकरण मरम्मत
    homeservice|Home services|ಮನೆ ಸೇವೆ|గృహ సేవలు|घरेलू सेवाएं
    laundry|Laundry|ಲಾಂಡ್ರಿ|లాండ్రీ|लॉन्ड्री
    bakery|Bakeries and sweets|ಬೇಕರಿ ಮತ್ತು ಸಿಹಿ ತಿಂಡಿ|బేకరీలు, స్వీట్లు|बेकरी और मिठाई
    jewellery|Jewellery|ಆಭರಣ|నగలు|आभूषण
    furniture|Furniture|ಪೀಠೋಪಕರಣ|ఫర్నిచర్|फ़र्नीचर
    optician|Opticians|ಕನ್ನಡಕ ಅಂಗಡಿ|కళ్లద్దాల షాపులు|चश्मे की दुकान
    books|Books and stationery|ಪುಸ್ತಕ ಮತ್ತು ಸ್ಟೇಷನರಿ|పుస్తకాలు, స్టేషనరీ|किताबें और स्टेशनरी
    gifts|Gifts and flowers|ಉಡುಗೊರೆ ಮತ್ತು ಹೂವು|బహుమతులు, పూలు|उपहार और फूल
    sports|Sports|ಕ್ರೀಡೆ|క్రీడలు|खेल
    pets|Pets|ಸಾಕುಪ್ರಾಣಿ|పెంపుడు జంతువులు|पालतू जानवर
    photographer|Photographers|ಫೋಟೋಗ್ರಾಫರ್|ఫోటోగ్రాఫర్లు|फ़ोटोग्राफ़र
    printing|Printing|ಮುದ್ರಣ|ప్రింటింగ్|प्रिंटिंग
    courier|Courier and post|ಕೊರಿಯರ್ ಮತ್ತು ಅಂಚೆ|కొరియర్, పోస్ట్|कूरियर और डाक
    finance|Finance and insurance|ಹಣಕಾಸು ಮತ್ತು ವಿಮೆ|ఫైనాన్స్, బీమా|वित्त और बीमा
    fuel|Petrol pumps|ಪೆಟ್ರೋಲ್ ಬಂಕ್|పెట్రోల్ బంకులు|पेट्रोल पंप
    government|Government offices|ಸರ್ಕಾರಿ ಕಚೇರಿ|ప్రభుత్వ కార్యాలయాలు|सरकारी कार्यालय
    worship|Places of worship|ಪೂಜಾ ಸ್ಥಳ|ప్రార్థనా స్థలాలు|पूजा स्थल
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
const PA = 'https://public.app/video/', BG = 'https://belagayithu.in/';
export const news = [
  N('announcements', 'city', 'Udayavani', 'https://udayavani.com/karnataka/anupam-agarwal-takes-charge-as-ballari-range-igp-244960?lang=en', '2026-12-28T10:10:00Z',
    'Ballari police range has a new IGP|ಬಳ್ಳಾರಿ ಪೊಲೀಸ್ ವಲಯಕ್ಕೆ ಹೊಸ ಐಜಿಪಿ',
    'Anupam Agarwal took over as Inspector General of Police on Monday. The post had been empty since Dr P.S. Harsha moved to Bengaluru in November.|ಅನುಪಮ್ ಅಗರ್ವಾಲ್ ಸೋಮವಾರ ಅಧಿಕಾರ ವಹಿಸಿಕೊಂಡರು. ಡಾ. ಪಿ.ಎಸ್. ಹರ್ಷ ಅವರ ವರ್ಗಾವಣೆಯ ನಂತರ ನವೆಂಬರ್‌ನಿಂದ ಹುದ್ದೆ ಖಾಲಿ ಇತ್ತು.', { top: true }),
  N('development', 'street', 'Public App', PA + 'sp_xtmv2f8ulv1cm', '2026-12-22T06:00:00Z',
    'Twenty peepal trees moved, not cut, for road work|ರಸ್ತೆ ಕಾಮಗಾರಿ: 20 ಅರಳಿ ಮರಗಳ ಸ್ಥಳಾಂತರ',
    'The trees stood in the way of a road project and were due to be felled. They have been shifted to a new spot instead.|ರಸ್ತೆ ಅಭಿವೃದ್ಧಿಗಾಗಿ ಕಡಿಯಬೇಕಿದ್ದ ಮರಗಳನ್ನು ಬೇರೆಡೆಗೆ ಸ್ಥಳಾಂತರಿಸಲಾಗಿದೆ.', { top: true }),
  N('sports', 'stadium', 'Association of Indian Universities', 'https://aiu.ac.in/wp-content/uploads/docs/2026/12/Updated-AIU-Sports-Cal-2026-27-24.12.2026.pdf', '2026-12-24T06:00:00Z',
    'VSK University to host a South Zone sports event in January|ಜನವರಿಯಲ್ಲಿ ವಿಎಸ್‌ಕೆ ವಿವಿಯಲ್ಲಿ ದಕ್ಷಿಣ ವಲಯ ಕ್ರೀಡಾಕೂಟ',
    'The national university sports calendar lists the Ballari campus as a South Zone venue from 6 to 10 January 2027.|ರಾಷ್ಟ್ರೀಯ ವಿಶ್ವವಿದ್ಯಾಲಯ ಕ್ರೀಡಾ ವೇಳಾಪಟ್ಟಿಯಂತೆ 2027ರ ಜನವರಿ 6ರಿಂದ 10ರವರೆಗೆ ಬಳ್ಳಾರಿಯಲ್ಲಿ ನಡೆಯಲಿದೆ.', { top: true }),
  N('development', 'fort', 'News On Projects', 'https://newsonprojects.com/news/railways-invite-bids-for-5295-km-ballari-hosapete-railway-expansion-package', '2026-12-01T06:00:00Z',
    'Bids invited for two more tracks to Hosapete|ಬಳ್ಳಾರಿ–ಹೊಸಪೇಟೆ ಮತ್ತೆರಡು ರೈಲು ಹಳಿಗೆ ಟೆಂಡರ್',
    'Railways has opened bidding for a third and fourth line between Ballari Cantonment and Hosapete. The package covers about 53 km, with bridges, signals and electric wiring.|ಬಳ್ಳಾರಿ ಕಂಟೋನ್ಮೆಂಟ್ ಮತ್ತು ಹೊಸಪೇಟೆ ನಡುವೆ ಸುಮಾರು 53 ಕಿ.ಮೀ. ಮೂರನೇ ಮತ್ತು ನಾಲ್ಕನೇ ಹಳಿಗೆ ಟೆಂಡರ್ ಕರೆಯಲಾಗಿದೆ.', { top: true }),
  N('development', 'airport', 'IANS via Lokmat Times', 'https://www.lokmattimes.com/national/proposed-ballari-airport-to-boost-access-to-hampi-nearby-regions-ktaka-minister/amp', '2026-03-13T11:45:00Z',
    'Two new sites identified for a Ballari airport|ಬಳ್ಳಾರಿ ವಿಮಾನ ನಿಲ್ದಾಣಕ್ಕೆ ಎರಡು ಹೊಸ ಜಾಗ ಗುರುತು',
    'Minister M.B. Patil said land parcels of about 800 and 1,200 acres in the district are being considered. An earlier spot between Hampi and the city was found unworkable.|ಜಿಲ್ಲೆಯಲ್ಲಿ ಸುಮಾರು 800 ಮತ್ತು 1,200 ಎಕರೆಯ ಎರಡು ಜಾಗಗಳನ್ನು ಗುರುತಿಸಲಾಗಿದೆ ಎಂದು ಸಚಿವ ಎಂ.ಬಿ. ಪಾಟೀಲ್ ತಿಳಿಸಿದ್ದಾರೆ.', { top: true }),
  N('announcements', 'highway', 'Public App', PA + 'sp_gp97sc5fg39tn', '2026-12-24T06:00:00Z',
    'Self-help group members begin driving lessons|ಸ್ವ-ಸಹಾಯ ಸಂಘದ ಸದಸ್ಯರಿಗೆ ವಾಹನ ಚಾಲನಾ ತರಬೇತಿ',
    'A course in driving light vehicles has started in Ballari for members of self-help groups.|ಬಳ್ಳಾರಿಯಲ್ಲಿ ಸ್ವ-ಸಹಾಯ ಸಂಘಗಳ ಸದಸ್ಯರಿಗೆ ಲಘು ವಾಹನ ಚಾಲನಾ ತರಬೇತಿ ಆರಂಭವಾಗಿದೆ.'),
  N('announcements', 'police', 'Public App', PA + 'sp_341g1p1kh30hb', '2026-12-25T06:00:00Z',
    'Work begins on a model police station in Sandur|ಸಂಡೂರಿನಲ್ಲಿ ಮಾದರಿ ಪೊಲೀಸ್ ಠಾಣೆಗೆ ಭೂಮಿಪೂಜೆ',
    'A groundbreaking ceremony was held in Sandur town for the new building.|ಸಂಡೂರು ಪಟ್ಟಣದಲ್ಲಿ ಹೊಸ ಠಾಣೆಯ ಕಟ್ಟಡಕ್ಕೆ ಭೂಮಿಪೂಜೆ ನೆರವೇರಿಸಲಾಯಿತು.'),
  N('education', 'campus', 'Public App', PA + 'sp_7iwfk9ugocnmp', '2026-12-21T06:00:00Z',
    'VSK University event looks at the writing of Niranjana|ವಿಎಸ್‌ಕೆ ವಿವಿಯಲ್ಲಿ ನಿರಂಜನರ ಸಾಹಿತ್ಯದ ಚರ್ಚೆ',
    'A programme at the Ballari university held up Niranjana’s work as a model for Kannada literature.|ನಿರಂಜನರ ಸಾಹಿತ್ಯ ಕನ್ನಡ ಸಾಹಿತ್ಯಕ್ಕೆ ಮಾದರಿ ಎಂದು ಕಾರ್ಯಕ್ರಮದಲ್ಲಿ ಅಭಿಪ್ರಾಯಪಡಲಾಯಿತು.'),
  N('education', 'campus', 'Belagayithu', BG + 'vsk-university-exams-postponed-to-dec-21/', '2026-12-16T06:00:00Z',
    'VSK University moved its exams to 21 December|ವಿಎಸ್‌ಕೆ ವಿವಿ ಪರೀಕ್ಷೆ ಡಿ.21ಕ್ಕೆ ಮುಂದೂಡಿಕೆ',
    'Vijayanagara Sri Krishnadevaraya University put off its scheduled exams and set 21 December as the new date.|ವಿಜಯನಗರ ಶ್ರೀ ಕೃಷ್ಣದೇವರಾಯ ವಿಶ್ವವಿದ್ಯಾಲಯ ಪರೀಕ್ಷೆಗಳನ್ನು ಡಿಸೆಂಬರ್ 21ಕ್ಕೆ ಮುಂದೂಡಿದೆ.'),
  N('announcements', 'highway', 'Belagayithu', BG + 'adhering-to-traffic-rules-is-essential-to-save-precious-lives-from-accidents/', '2026-12-02T06:00:00Z',
    'Follow traffic rules, Ballari drivers are urged|ಸಂಚಾರ ನಿಯಮ ಪಾಲಿಸಿ: ವಾಹನ ಸವಾರರಿಗೆ ಮನವಿ',
    'A road safety appeal in the city asked drivers and riders to follow traffic rules so that fewer lives are lost in accidents.|ಅಪಘಾತಗಳನ್ನು ತಡೆಯಲು ಸಂಚಾರ ನಿಯಮಗಳನ್ನು ಪಾಲಿಸುವಂತೆ ಸವಾರರಿಗೆ ಮನವಿ ಮಾಡಲಾಗಿದೆ.'),
  N('announcements', 'campus', 'Public App', 'https://public.app/district/news-in-ballari', '2026-12-01T06:00:00Z',
    'Drive against child marriage begins; call 1098 to report|ಬಾಲ್ಯವಿವಾಹ ವಿರುದ್ಧ ಅಭಿಯಾನ; 1098ಕ್ಕೆ ಕರೆ ಮಾಡಿ',
    'A campaign to end child marriage has started in Ballari. Residents can pass on information by calling the 1098 child helpline.|ಬಳ್ಳಾರಿಯಲ್ಲಿ ಬಾಲ್ಯವಿವಾಹ ಮುಕ್ತ ಅಭಿಯಾನಕ್ಕೆ ಚಾಲನೆ ನೀಡಲಾಗಿದೆ. ಮಾಹಿತಿ ನೀಡಲು 1098ಕ್ಕೆ ಕರೆ ಮಾಡಬಹುದು.'),
  N('crime', 'police', 'Belagayithu', BG + 'yallappa-a-life-term-convict-who-had-escaped-from-prison-arrested/', '2026-12-01T05:00:00Z',
    'Prisoner who escaped from Ballari jail is caught|ಜೈಲಿನಿಂದ ಪರಾರಿಯಾಗಿದ್ದ ಕೈದಿ ಸೆರೆ',
    'A life-term prisoner who walked out of the Ballari central jail on 29 November has been arrested, according to the local report.|ನವೆಂಬರ್ 29ರಂದು ಬಳ್ಳಾರಿ ಕೇಂದ್ರ ಕಾರಾಗೃಹದಿಂದ ಪರಾರಿಯಾಗಿದ್ದ ಕೈದಿಯನ್ನು ಬಂಧಿಸಲಾಗಿದೆ.'),
  N('development', 'street', 'Belagayithu', BG + 'removal-of-street-vendors-carts/', '2026-11-21T06:00:00Z',
    'Street carts cleared from outside the district hospital|ಜಿಲ್ಲಾಸ್ಪತ್ರೆ ಮುಂದಿನ ಬೀದಿ ಬದಿ ಬಂಡಿಗಳ ತೆರವು',
    'Vendors’ carts that lined the road outside the district hospital have been removed.|ಜಿಲ್ಲಾಸ್ಪತ್ರೆಯ ಹೊರಭಾಗದಲ್ಲಿದ್ದ ಬೀದಿ ಬದಿ ವ್ಯಾಪಾರಿಗಳ ಬಂಡಿಗಳನ್ನು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ.'),
  N('sports', 'stadium', 'Veerashaiva College', 'https://www.veerashaivacollege.org/', '2026-11-14T12:00:00Z',
    'Veerashaiva College reports a boxing bronze from Mysuru|ಮೈಸೂರು ದಸರಾ ಬಾಕ್ಸಿಂಗ್: ವೀರಶೈವ ಕಾಲೇಜಿಗೆ ಕಂಚು',
    'The Ballari college says it earned a bronze medal at the Mysuru Dasara Chief Minister’s Cup boxing championship, held from 11 to 14 November.|ನವೆಂಬರ್ 11ರಿಂದ 14ರವರೆಗೆ ನಡೆದ ಮುಖ್ಯಮಂತ್ರಿ ಕಪ್ ಬಾಕ್ಸಿಂಗ್‌ನಲ್ಲಿ ಕಂಚಿನ ಪದಕ ಬಂದಿದೆ ಎಂದು ಕಾಲೇಜು ತಿಳಿಸಿದೆ.'),
  // Waiting for an editor: serious, very recent, and the reports still need a second source.
  N('breaking', 'highway', 'Aaj Tak', 'https://aajtak.in/india/news/story/ballari-6-young-cricketers-were-killed-and-10-others-injured-after-lorry-rammed-into-toofan-vehicle-karnataka-andhra-pradesh-news-lcly-dskc-2732714-2026-12-28', '2026-12-28T02:34:00Z',
    'Six cricketers killed in crash on the Ballari–Kurnool highway', '', { status: 'pending', source_excerpt: 'Desk note: lorry hit a team vehicle in Kurnool district; ten hurt. Confirm toll and home towns with police before publishing.' }),
].map((n, i) => ({ id: i + 1, city_id: 'ballari', ...n }));

export const news_sources = [
  { id: 1, city_id: 'ballari', name: 'Udayavani', homepage: 'https://udayavani.com', feed_url: null, lang: 'en', permission: 'none', permission_note: 'Ask for RSS terms or a partnership', enabled: false, images_licensed: false },
  { id: 2, city_id: 'ballari', name: 'Belagayithu', homepage: 'https://belagayithu.in', feed_url: null, lang: 'kn', permission: 'none', permission_note: 'Local Ballari publisher: best first partner', enabled: false, images_licensed: false },
  { id: 3, city_id: 'ballari', name: 'Ballari district administration', homepage: 'https://ballari.nic.in', feed_url: null, lang: 'en', permission: 'government', permission_note: 'Official notices; entered by hand', enabled: false, images_licensed: false },
];
export const users = [{ id: 1, city_id: 'ballari', name: 'Known My City Desk', handle: 'kmcdesk', bio: 'Stories and videos from our own team.', verified_creator: true, official_news: true, lang: 'en', role: 'user', status: 'active', is_demo: false }];

const GOV = 'https://ballari.nic.in/en/public-utility-category/hospitals', BJ = 'https://www.bajajfinservhealth.in/hospitals/bellary/', YP = 'https://yappe.in/karnataka/ballari/', CD = 'https://www.cardekho.com/';
const B = (name: string, category: string, address: string, phone: string | null, source_url: string, en: string, o: any = {}) =>
  ({ name, category, address, phone, source_url, description: { en }, whatsapp: null, hours: {}, products: [], offers: [], photos: [], logo_url: null, art: 'city', lat: null, lng: null, verified: false, source: 'public_record', status: 'approved', views: 0, owner_id: null, is_demo: false, city_id: 'ballari', ...o });
const daily = (a: string, b: string, noSunday = false) => Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(d => [d, noSunday && d === 'sun' ? [] : [[a, b]]]));
export const businesses = [
  B('Ballari Fort', 'sights', 'Fort hill', null, 'https://commons.wikimedia.org/wiki/Category:Bellary_Fort', 'A stone fort on the bare granite hill above the city, looked after by the Government of Karnataka. The ramparts look out over the whole of Ballari.', { lat: 15.14842, lng: 76.91058, photos: ['photos/fort.jpg'] }),
  B('Ballari Junction', 'sights', 'National Highway 150A', null, 'https://en.wikipedia.org/wiki/Ballari_Junction_railway_station', 'The city’s main railway station, on the Guntakal to Vasco da Gama line. Mahatma Gandhi spent about eight hours here on 1 October 1921.'),
  B('District Hospital Ballari', 'hospital', 'Anantapur Road', '08392-275255', GOV, 'Government district hospital.'),
  B('Vijayanagara Institute of Medical Sciences (VIMS)', 'hospital', 'Cantonment, 583104', '08392-235201', GOV, 'Government medical college and hospital.'),
  B('Danamma Super Speciality Hospital', 'hospital', 'Kolachalam Compound, opposite the old bus stand, Royal Circle, 583101', '08392-270361', BJ + 'danamma-super-speciality-hospital-satya-narayana-pet', 'Private hospital near Royal Circle.'),
  B('SK Panduranga Rao Hospital', 'hospital', 'Kalamma Street, 583101', '08392-275224', BJ + 'sk-panduranga-rao-hospital-ballari', 'Private hospital on Kalamma Street.'),
  B('Anushka Hospital', 'hospital', 'Mother Theresa Home Road, Cantonment, 583276', '08392-244566', BJ + 'anushka-hospital-ballari', 'Private hospital in the Cantonment area, listed for general medicine.'),
  B('Sree Thirumala Hospital', 'hospital', 'Sontha Linganna Colony, Gandhi Nagar, 583101', null, 'https://esi.in/health/hospitals/karnataka/ballari/sree-thirumala-hospital', 'Private hospital in Gandhi Nagar.'),
  B('Vijayanagara Sri Krishnadevaraya University', 'college', 'Jnana Sagara campus, Vinayaka Nagar, Cantonment, 583105', null, 'https://en.wikipedia.org/wiki/Vijayanagara_Sri_Krishnadevaraya_University', 'Public university founded in 2010. It covers Ballari, Koppal and Vijayanagara districts.'),
  B('Ballari Institute of Technology and Management (BITM)', 'college', 'Jnana Gangotri campus, Hosapete Road, near Allipura, 583104', '08392-237167', 'https://www.bitm.edu.in/Home?page_id=18', 'Private engineering and management college, started in 1997.'),
  B('RYM Engineering College (RYMEC)', 'college', 'Cantonment, 583104', '08392-244809', 'https://www.msmunify.com/in/college/rbymec', 'Engineering college run by the Veerashaiva Vidyavardhaka Sangha since 1980.'),
  B('Veerashaiva College', 'college', 'Ballari', null, 'https://www.veerashaivacollege.org/', 'Degree college founded in 1945 by the Veerashaiva Vidyavardhaka Sangha.'),
  B('Smt. ASM College for Women', 'college', 'Ballari', null, 'https://smtasmc.org/', 'Women’s degree college, affiliated to Akkamahadevi Women’s University.'),
  B('Hotel Royal Fort', 'hotel', 'New Trunk Road, near Infantry Road, 583104', '08392-243888', 'https://uk.trip.com/hotels/bellary-hotel-detail-9290767/hotel-royal-fort', 'City hotel with 54 rooms.'),
  B('iROOMZ Pranathi Comforts', 'hotel', 'Bangalore Road, beside Nataraj Theatre, 583101', '+91 95133 99983', 'https://ph.trip.com/hotels/bellary-hotel-detail-110380860/i-roomz-pranathi-comforts', 'Hotel with 47 rooms, opened in 2024.'),
  B('Hotel Bala Regency', 'hotel', 'Parvathi Nagar Main Road, 583103', null, YP + 'hotel-bala-regency/17456', 'Hotel with a banquet hall and a family restaurant.'),
  B('Hotel Allum', 'hotel', 'Beside Allum Bhavan, Ring Road, 583101', null, 'https://ph.trip.com/hotels/bellary-hotel-detail-12494552/hotel-allum/review.html', 'Hotel on the ring road, close to the Auto Nagar check post.'),
  B('Sudha Darshini', 'restaurant', '33 Infantry Road, Cantonment', null, YP + 'sudha-darshini/811895', 'South Indian vegetarian restaurant.'),
  B('Renuka’s Kitchen', 'restaurant', 'Moka Road, Gandhi Nagar', null, YP + 'renuka-s-kitchen/811675', 'Vegetarian restaurant with South Indian breakfast.'),
  B('Davanagere Benne Dose', 'restaurant', 'Station Road, opposite the BSNL office', null, YP + 'davanagere-benne-dose/811674', 'Known for butter dosa in the Davanagere style.'),
  B('The Hot Breads', 'restaurant', 'Infantry Road, Siddartha Nagar', null, YP + 'the-hot-breads/17345', 'North Indian dishes, pizza and fast food.'),
  B('Cubes', 'cafe', 'Infantry Road, beside the Nexa showroom', null, YP + 'cubes/48081', 'Café and restaurant.'),
  B('Nammura Coffee', 'cafe', 'Old Katte Gudda, Cowl Bazaar', null, YP + 'nammura-coffee/1964198', 'Coffee shop near the station side of town.'),
  B('Frenzo Cafe', 'cafe', 'Above Amma Super Market, Gandhi Nagar', null, YP + 'frenzo-cafe-phrenjoo-kephe/1949501', 'Café with coffee, pizza and ice cream.'),
  B('Tosta', 'cafe', '2nd Cross Road, Gandhi Nagar', null, YP + 'tosta-cafe/1949500', 'Neighbourhood café.'),
  B('Croma', 'electronics', 'Ground floor, 4th Cross, Infantry Road, near Vasavi School', null, 'https://store.croma.com/croma-electronics-retail-and-repair-shop-khb-colony-bellary-292722/Home', 'Electronics and home appliances.', { lat: 15.15337, lng: 76.90636 }),
  B('Levi’s', 'clothing', 'Infantry Road, near Kumaraswamy Temple, Siddartha Nagar', null, 'https://stores.levi.in/levi-s-exclusive-store-clothing-shop-infantry-road-bellary-358738/Home', 'Jeans and casual wear.', { lat: 15.15, lng: 76.91 }),
  B('Pantaloons', 'clothing', 'Siddartha Nagar', null, 'https://stores.pantaloons.com/pantaloons/ballari/siddartha-nagar/pantaloons--43TWih/home', 'Clothing for the family.'),
  B('BJS Toyota', 'automobile', 'Bisalahalli Road, off Anantapur Road, 583101', '+91 78299 27903', CD + 'Toyota/Bellary/car-service-center.htm', 'Toyota showroom and service centre.'),
  B('KPF Maruti Suzuki', 'automobile', 'Hosapete Road, Allipura', '08392-237575', CD + 'Maruti/Bellary/car-service-center.htm', 'Maruti Suzuki showroom and service.'),
  B('Bellary Motors (Mahindra)', 'automobile', 'NH 63, Anantapur Road, near Bisalahalli bridge, 583101', '+91 99455 97003', CD + 'Mahindra/Bellary/cardealers', 'Mahindra dealer.'),
  B('Anika Hyundai', 'automobile', 'Hosapete Road, Tilak Nagar, 583104', '+91 98400 23170', CD + 'hyundai/bellary/cardealers/anika-hyundai-193724.htm', 'Hyundai showroom and service centre.'),
  B('Apollo Pharmacy, Rahimabad Layout', 'pharmacy', 'Shop 3 and 4, opposite Surya Colony, Infantry Road, 583101', null, 'https://www.apollopharmacy.in/medical-stores/bellary/apollo_pharmacy_infantary_road_bellary-16306', 'Medical store.'),
  B('Apollo Pharmacy, Inna Reddy Colony', 'pharmacy', '30/158C Inna Reddy Colony, Infantry Road, Cantonment, 583104', '08392-242080', 'https://www.apollopharmacy.in/medical-stores/ballari/apollo_pharmacy_innareddy_colony_bellary-15645', 'Medical store.'),
  B('Apollo Pharmacy, Rangamandir Circle', 'pharmacy', 'Ground floor, Rangamandir Circle, 583101', null, 'https://www.apollopharmacy.in/medical-stores/ballari/apollo_pharmacy_ranga_mandir_circle_bellary-18172', 'Medical store.', { hours: daily('07:00','23:00') }),
  B('Apollo Pharmacy, Gandhi Nagar', 'pharmacy', '143 Gopalaswamy Road, Gandhi Nagar, 583103', '08392-255577', 'https://www.apollopharmacy.in/medical-stores/bellary/bellary_gandhi_nagar-16902', 'Medical store.'),
  B('Apollo Pharmacy, Talur Road', 'pharmacy', '2nd Cross, Renuka Nagar, Talur Road, 583103', null, 'https://www.apollopharmacy.in/medical-stores/bellary/apollo_pharmacy_talur_road_bellary-18263', 'Medical store.'),
  B('Apollo Pharmacy, Satyanarayanapet', 'pharmacy', 'Voddam Complex, near More supermarket, Sangankal Road, 583101', null, 'https://www.apollopharmacy.in/medical-stores/ballari/apollo_pharmacy_satya_narayana_pet-16020', 'Medical store.'),
  B('Apollo Pharmacy, Cowl Bazaar', 'pharmacy', '81 Cowl Bazaar Main Road, near the police station, 583101', null, 'https://www.apollopharmacy.in/medical-stores/ballari/apollo_pharmacy_cowl_bazaar_bellary-15626', 'Medical store.'),
  B('Apollo Pharmacy, Guggarahatti', 'pharmacy', 'Beside Minimax Super Market, Guggarahatti, 583102', null, 'https://www.apollopharmacy.in/medical-stores/bellary/apollo_pharmacy_bellary_guggarahatti-18380', 'Medical store.'),
  B('Apollo Pharmacy, Sangankal Road', 'pharmacy', 'Shop 1, Basaveshwar Nagar, Sangankal Road, 583103', null, 'https://www.apollopharmacy.in/medical-stores/bellary/apollo_pharmacy_bellary_gandhi_nagar-16902', 'Medical store.', { hours: daily('07:00','23:00') }),
  B('Apollo Pharmacy, Rupanagudi Road', 'pharmacy', 'Shop 1 and 2, near SLN Mall, Akkasaligara Street, 583101', null, 'https://www.apollopharmacy.in/medical-stores/bellary/apollo_pharmacy_bellary_gandhi_nagar-16902', 'Medical store.', { hours: daily('07:00','23:00') }),
  B('Apollo Pharmacy, Bangalore Road', 'pharmacy', 'Shop 1, PG Complex, Bangalore Road, 583101', null, 'https://www.apollopharmacy.in/medical-stores/bellary/apollo_pharmacy_bellary_gandhi_nagar-16902', 'Medical store.', { hours: daily('07:00','23:00') }),
  B('Dr Agarwals Eye Hospital', 'hospital', '1st Cross Road, beside Sadhana Silks, KHB Colony, Gandhi Nagar', null, 'https://dragarwal.com/?p=38306', 'Eye hospital.', { hours: daily('09:00','20:00', true) }),
  B('Y Mahabaleswarappa Memorial Eye Centre (LVPEI)', 'hospital', 'Talur Road, 583101', '+91 73382 84879', 'https://www.lvpei.org/appointments/centres/y-mahabaleswarappa-memorial-eye-centre/', 'Eye care centre of the L V Prasad Eye Institute, started in 2013. Covers cornea, glaucoma and retina care.'),
  B('Medstar Hospital', 'hospital', 'Near OPD Circle, Vidya Nagar', '+91 76769 05515', 'https://www.bajajfinservhealth.in/lab-tests/diagnostic-centers/Medstar-Hospital-And-Pharma', 'Private hospital with a pharmacy and lab.'),
  B('Rays Hospital', 'hospital', 'Rays Towers, Cowl Bazaar Main Road, 583102', null, 'https://www.starhealth.in/network-hospitals/star-health-network-hospitals-in-bellary-karnataka/?page=2', 'Private hospital in Cowl Bazaar.'),
  B('Mothers Hospital', 'hospital', 'Belagal Cross Circle, 583103', null, 'https://www.starhealth.in/network-hospitals/star-health-network-hospitals-in-bellary-karnataka/?page=2', 'Private hospital at Belagal Cross.'),
  B('Ballari Life Line Hospital', 'hospital', 'Behind Mayura Hostel, old KSRTC bus stand, 583101', null, 'https://www.starhealth.in/network-hospitals/star-health-network-hospitals-in-bellary-karnataka/?page=2', 'Private hospital near the old bus stand.'),
  B('Shivaparvathi Medical Services', 'clinic', 'Plot 23, 2nd Cross, KHB Colony, Gandhi Nagar, 583103', '+91 96326 09334', 'https://www.bajajfinservhealth.in/lab-tests/bellary/diagnostic-centers', 'Diagnostic centre.'),
  B('Siri Diagnostic Lab', 'clinic', 'Srijas Akula Arcade, Kappagal Road, near Max and Durgamma Gudi', '+91 78449 98844', 'https://www.bajajfinservhealth.in/lab-tests/bellary/diagnostic-centers', 'Diagnostic lab of Vijayanagara Health Care.'),
  B('PM SHRI Kendriya Vidyalaya Ballari', 'school', 'Cowl Bazaar', null, 'https://bellary.kvs.ac.in/about-us/about-kvs', 'Central government school, CBSE, classes 1 to 12.'),
  B('Bala Bharathi Kendriya Vidyalaya', 'school', 'Plot 214, Talur Road, Shridharagadde, 583103', null, 'https://saras.cbse.gov.in/SARAS/AffiliatedList/AfflicationDetails/830892', 'CBSE school, opened in 2015.'),
  B('Academic Heights Public School', 'school', 'Plot 16, Ramaiah Colony, near the Government Hospital, 583101', '+91 98860 40418', 'https://targetstudy.com/school/cbse-schools-in-bellary.html', 'CBSE school.'),
  B('Nandi International School', 'school', 'Nandi Nagar, Belagal village, 583115', '08392-210333', 'https://targetstudy.com/school/cbse-schools-in-bellary.html', 'Private CBSE school.'),
  B('International Delhi Public School', 'school', 'Ballari', null, 'https://idpsballari.com', 'CBSE school.'),
  B('Annapoorna Motors (Hero)', 'automobile', '17 Parvathi Nagar Main Road, 583103', null, 'https://dealers.heromotocorp.com/locator/bellary/parvathinagar-main-road/annapoorna-motors-hero-motocorp--4EuJC6/home', 'Hero motorcycle and scooter dealer.'),
  B('PM Bike Zone (TVS), Anantapur Road', 'automobile', 'Near RR Multiplex, Anantapur Road, 583101', null, 'https://www.91wheels.com/bike-dealers/tvs/bellary', 'TVS two-wheeler showroom.'),
  B('PM Bike Zone (TVS), Club Road', 'automobile', '1st floor, Club Road, Devi Nagar, 583104', null, 'https://www.91wheels.com/bike-dealers/tvs/bellary', 'TVS two-wheeler showroom.'),
  B('Royal Enfield Ballari', 'automobile', 'Dr Rajkumar Road, beside Taranath Ayurveda College, 583101', null, 'https://bikewale.com/dealer-showrooms/royalenfield/bellary', 'Royal Enfield showroom.'),
  B('Nandi Honda', 'automobile', '87/3B Bombay Madras Trunk Road, Cantonment, 583104', null, 'https://www.bikedekho.com/showrooms/honda/bellary', 'Honda two-wheeler showroom.'),
  B('MG Brothers (Yamaha)', 'automobile', 'Linganna Complex, Vishal Nagar, Anantapur Road, 583101', null, 'https://www.91wheels.com/bike-dealers/yamaha/bellary', 'Yamaha two-wheeler dealer.'),
  B('Ola Electric', 'automobile', 'SLV Plaza, Infantry Road, near SP Circle, 583101', null, 'https://www.91wheels.com/bike-dealers/ola-electric/bellary', 'Electric scooter showroom.'),
  B('Manikanta Tyres Centre (MRF)', 'mechanic', 'Shop 30A, Anantapur Road, opposite Zaffran Family Restaurant, Cowl Bazaar, 583101', null, 'https://dealers.mrftyres.com/mrf-tyres-manikanta-tyres-centre-tyre-shop-cowl-bazaar-bellary-373045/Home', 'MRF tyre dealer.'),
  B('Mahaveer Tyre Zone (MRF)', 'mechanic', 'Laxmi Complex, Anantapur Road, near Step In Restaurant', null, 'https://dealers.mrftyres.com/mrf-tyres-t-s-mahaveer-tyre-zone-tyre-shop-bandimot-bellary-409695/Home', 'MRF tyre dealer.'),
  B('Sri Hari Tyres (MRF)', 'mechanic', 'Yallareddy Complex, Bandimot, Bangalore Main Road', null, 'https://tractorgyan.com/tyre-dealers/bellary/karnataka/sri-hari-tyres/19253', 'MRF tyre dealer.'),
  B('Sangeetha Mobiles, Station Road', 'electronics', 'Opposite the BSNL office, Station Road, 583101', null, 'https://www.bajajfinserv.in/shop-on-emi-at-sangeetha-mobiles-in-bellary', 'Mobile phone shop.'),
  B('Sangeetha Mobiles, Infantry Road', 'electronics', 'MIG 2-55, Netaji Nagar, Infantry Road, 583104', null, 'https://www.bajajfinserv.in/shop-on-emi-at-sangeetha-mobiles-in-bellary', 'Mobile phone shop.'),
  B('Manyavar', 'clothing', 'Beside Vasavi School, Infantry Road, Cantonment, 583104', null, 'https://stores.manyavar.com/amp/manyavar-mens-clothing-sanjay-gandhi-nagar-bellary-235180/Home', 'Wedding and festive wear.', { lat: 15.15348, lng: 76.90599 }),
  B('The Arvind Store', 'clothing', '58 MIG Flats, Netaji Nagar, Infantry Road, 583104', null, 'https://www.weddingwire.in/sherwani/the-arvind-store-bellary--e197327', 'Menswear and fabrics.'),
  B('Bata', 'clothing', 'D-16 Station Road, opposite the BSNL office, 583101', null, 'https://magicpin.in/Ballari/Cowl-Bazaar/Fashion/Bata/store/726aac', 'Shoes and sandals.'),
  B('Titan World', 'other', 'Tunga Complex, Kalamma Street, opposite SRR Theatre, 583101', null, 'https://www.titan.co.in/stores?storeId=WVTWS', 'Watch store with a service centre.', { hours: daily('10:00','20:30') }),
  B('Lenskart', 'other', 'Plot 9, Parvathi Nagar, near HDFC Bank, 583103', null, 'https://www.district.in/stores/lenskart-bellary-locality-SDP-92482546', 'Spectacles and eye tests.'),
  B('Wakefit', 'other', '84 Kalamma Street, 583101', null, 'https://www.wakefit.co/furniture-store/bellary/Kalamma-Street', 'Mattress and furniture store.'),
  B('Pizza Hut', 'restaurant', 'Parvathi Nagar Main Road, KHB Colony, Devi Nagar, 583101', null, 'https://restaurants.pizzahut.co.in/pizza-hut-devi-ngr-pizza-restaurant-devi-ngr-bellary-107788/Home', 'Pizza, to eat in or for delivery.', { lat: 15.15175, lng: 76.92314 }),
  B('Movietime Cinemas, SLN Mall', 'cinema', 'SLN Mall', null, 'https://www.district.in/movies/cinemas-in-bellary', 'Cinema inside SLN Mall.'),
  B('SBI, Parvathi Nagar', 'bank', 'Swajay Center, Main Road, near SP Circle, Parvathi Nagar', null, 'https://www.bankbazaar.com/ifsc-code/state-bank-of-india/karnataka/bellary/parvathinagar-branch.html', 'State Bank of India branch. IFSC SBIN0041022.'),
  B('SBI, Devi Nagar', 'bank', '33 Club Main Road, near SP Circle, Devi Nagar, 583103', null, 'https://www.bankbazaar.com/ifsc-code/state-bank-of-india/karnataka/bellary/devi-nagar-bellary-branch.html', 'State Bank of India branch. IFSC SBIN0017793.'),
  B('SBI, Patel Nagar', 'bank', 'Opposite MG Automobiles, Anantapur Road, Patel Nagar', null, 'https://www.bankbazaar.com/ifsc-code/state-bank-of-india/karnataka/bellary/patel-nagar-branch.html', 'State Bank of India branch. IFSC SBIN0040945.'),
  B('SBI, Basaveshwara Nagar', 'bank', 'Gandhi Nagar 3rd Cross, opposite Basaveshwara Nagar 2nd Cross', null, 'https://www.bankbazaar.com/ifsc-code/state-bank-of-india/karnataka/bellary/basaveshwara-nagar-branch.html', 'State Bank of India branch. IFSC SBIN0040944.'),
  B('ICICI Bank, Dr Rajkumar Road', 'bank', 'SPL Complex, 3/91 Dr Rajkumar Road, 583101', null, 'https://www.icici.bank.in/branch/karnataka/ballari/icic0001092', 'Branch and ATM. IFSC ICIC0001092.'),
  B('ICICI Bank, APMC', 'bank', '5 Raghavendra Colony, Bandimot Road, 583101', null, 'https://www.icici.bank.in/branch/karnataka/ballari/icic0005787', 'Bank branch. IFSC ICIC0005787.'),
  B('Bandhan Bank', 'bank', 'Abhi Complex, near SP Circle, Parvathi Nagar Main Road, 583103', null, 'https://www.urbanmoney.com/banks-in-india/bandhan-bank/ifsc-code/karnataka/bellary/ballari', 'Bank branch. IFSC BDBL0002070.'),
  B('IDBI Bank', 'bank', 'Ganesh Complex, Parvathi Nagar, 583101', null, 'https://www.urbanmoney.com/banks-in-india/idbi-bank/ifsc-code/karnataka/bellary/bellary', 'Bank branch. IFSC IBKL0000285.'),
  B('Kumaraswamy Temple, Sandur', 'sights', 'Krauncha Giri, about 10 km from Sandur', null, 'https://ballari.nic.in/en/tourist-place/kumaraswamy-temple-sandur/', 'Hill temple in the forests near Sandur. The Parvati temple beside it dates to the 7th or 8th century.'),
  B('Daroji Bear Sanctuary', 'sights', 'Daroji', null, 'https://ballari.nic.in/?p=3362', 'Sloth bear sanctuary, listed by the district administration among places to visit.'),
  B('Sanganakallu Archaeological Museum', 'sights', 'Kannada and Culture Complex, Dr Rajkumar Road, 583101', null, 'https://de.wikivoyage.org/wiki/Bellary', 'Museum named after Robert Bruce Foote, on the Stone Age settlement at Sanganakallu.'),
].map((b, i) => ({ id: i + 1, ...b }));
export const reviews: any[] = [], comments: any[] = [], promotions: any[] = [], subscriptions: any[] = [];

// Photo films made from openly licensed pictures of Ballari Fort. Real footage comes from your creators.
export const shorts: any[] = [
  { title: 'Ballari at golden hour, from the fort', description: 'The whole city from the ramparts, as the light turns.', art: 'city' },
  { title: 'Along the walls of Ballari Fort', description: 'The rampart path on the granite hill.', art: 'fort' },
].map((s, i) => ({ id: i + 1, city_id: 'ballari', user_id: 1, business_id: 1, place: 'Ballari Fort', lang: 'en', topic: 'explore', official_news: false, views: 0, is_demo: false, ...s, video_url: `clips/${s.art}.mp4`, status: 'approved', days: i }));
// Other people's videos, played in YouTube's own player with their credit. Titles and channels as YouTube gave them on 30 December 2026. The wide ones wait for the owner's decision.
const Y = (youtube_id: string, channel: string, at: string, title: string, topic: string, place = '', wide = false) => ({ youtube_id, channel, channel_url: 'https://www.youtube.com/@' + at, title, topic, place, wide });
shorts.push(...[
  Y('S_dHoZdn7nM', 'Shudh Desi Foodies', 'ShudhDesiFoodies', 'Best breakfast in Bellary | Reddy Hotel Ballari #shorts', 'food', 'Reddy Hotel'),
  Y('FvXAmIf-Bqk', 'STM Anantapur', 'STManantapur', 'Bellary Durgamma || Ballari Durgamma Temple #bellary #ballari #viral #shorts #durgammatemple', 'explore'),
  Y('g4mPjmNJA_M', 'TheFoodQuest India', 'TheFoodQuestIndia', 'Ballari’s famous Mandakki Oggarane-40 year old eatery #bellaryfood #ballari #mandakki #bellarystreet', 'food'),
  Y('VPPw5HwWK_w', 'Shudh Desi Foodies', 'ShudhDesiFoodies', 'Best evening snacks in Bellary | Pampa Idli Bandi Ballari', 'food', 'Pampa Idli Bandi'),
  Y('x8gsGG97VVM', 'Thippesh vlogs', 'Thippeshvlogs', 'Bellary Durga temple puja #bellarydurgamma #kanakadurga #dharmasthala #travel #nature #hindutemple', 'explore'),
  Y('uzBPThTIuBM', 'Avinash Ballari Rider', 'AvinashBallariRider', 'View of The BELLARY FORT. Avinash Ballari Rider.', 'explore', 'Ballari Fort', true),
  Y('iuxsYhgNG84', 'Avinash Ballari Rider', 'AvinashBallariRider', 'S.N Pet Bridge Night View. Daily Observation Bellary.', 'explore', '', true),
  Y('ysAESCmqWrM', 'TheFoodQuest India', 'TheFoodQuestIndia', 'Making of Ballari Special Cycle Khova - a famous sweet started in 1942 #cyclekhova #ballari', 'food', '', true),
].map((v, i) => ({ id: i + 3, city_id: 'ballari', user_id: null, business_id: null, description: '', lang: 'en', official_news: false, views: 0, is_demo: false, art: 'city', ...v, video_url: 'https://www.youtube.com/shorts/' + v.youtube_id, thumb_url: `https://i.ytimg.com/vi/${v.youtube_id}/${v.wide ? 'hqdefault' : 'hq2'}.jpg`, status: v.wide ? 'pending' : 'approved', days: 1 + i / 100 })));
export const events = [
  { id: 1, city_id: 'ballari', category: 'college', title: L('South Zone inter-university sports event|ದಕ್ಷಿಣ ವಲಯ ಅಂತರ ವಿಶ್ವವಿದ್ಯಾಲಯ ಕ್ರೀಡಾಕೂಟ'), description: L('Listed for VSK University, Ballari in the Association of Indian Universities calendar. Check the calendar for the sport and daily schedule.'), venue: 'Vijayanagara Sri Krishnadevaraya University', starts: '2027-01-06T03:30:00Z', ends: '2027-01-10T12:30:00Z', price: '', url: 'https://aiu.ac.in/wp-content/uploads/docs/2026/12/Updated-AIU-Sports-Cal-2026-27-24.12.2026.pdf', art: 'stadium', status: 'approved', is_demo: false },
];
const NK = 'https://www.naukri.com/';
export const jobs = [
  { title: 'Community Health Officer (5 posts)', company: 'District AYUSH Office, Ballari', about_company: 'Government of Karnataka, under the Zilla Panchayat.', description: 'Contract posts at the Ayushman Arogya Mandir in H. Veerapura, Kurugodu taluk. You need a BAMS degree from a university recognised in Karnataka. Age 18 to 40, with relaxation for reserved categories. Apply on paper by 5:30 pm on the last date, in person or by registered post.', job_type: 'Contract', salary: '₹25,000 a month plus ₹15,000 linked to performance', area: 'H. Veerapura, Kurugodu taluk', contact: 'District AYUSH Office, Veeranagouda Colony, Ashoknagar, Ballari 583103', apply_url: 'https://cdn.s3waas.gov.in/s37c590f01490190db0ed02a5070e20f01/uploads/2026/12/17979378912508.pdf', closes_at: '2027-01-22' },
  { title: 'UGD Helper (45 posts)', company: 'Ballari City Corporation', about_company: 'The city’s municipal corporation.', description: 'Direct recruitment for underground drainage work. Applications go by post. The report we found does not state the qualification, so read the official notification first.', job_type: 'Government', salary: '₹27,000–46,675 a month', area: 'Ballari city', contact: 'Commissioner, Ballari City Corporation', apply_url: 'https://udyogadeepa24.malnadlive.net/ballari-municipal-corporation-recruitment/', closes_at: '2026-12-29' },
  { title: 'Frontline Executive, Operation Services', company: 'JSW Steel', about_company: 'Steel maker with a large plant at Vijayanagar, near Ballari.', description: 'Listed for engineers with two to six years of experience. Search for this title on the linked page for the full details.', job_type: 'Full time', salary: null, area: 'Ballari', contact: 'Apply on Naukri', apply_url: NK + 'jsw-steel-jobs-in-bellary', closes_at: null },
  { title: 'Electrical Shift Engineer', company: 'JSW Cement', about_company: '', description: 'Listed for people with five to ten years of experience who can read and modify electrical drawings. Search for this title on the linked page.', job_type: 'Full time', salary: null, area: 'Ballari', contact: 'Apply on Naukri', apply_url: NK + 'jsw-jobs-in-bellary', closes_at: null },
  { title: 'Team Lead', company: 'Delhivery', about_company: 'Courier and logistics company.', description: 'Lead a warehouse team handling incoming and outgoing parcels. Open to people with up to three years of experience. Search for this title on the linked page.', job_type: 'Full time', salary: '₹50,000–3 lakh a year', area: 'Ballari', contact: 'Apply on Naukri', apply_url: NK + 'jobs-in-bellary-ballari', closes_at: null },
].map((j, i) => ({ id: i + 1, city_id: 'ballari', ...j, status: 'approved', is_demo: false, days: i }));
/** Suggested price list for businesses. Change it in the dashboard. */
export const plans = [
  { id: 1, name: 'Business Free', price_inr: 0, months: 12, perks: ['Business profile', 'Reviews', 'One photo'], active: true },
  { id: 2, name: 'Business Plus', price_inr: 499, months: 1, perks: ['Offers and videos', 'WhatsApp button', 'Monthly report'], active: true },
  { id: 3, name: 'Business Premium', price_inr: 1499, months: 1, perks: ['Featured listing for 7 days a month', 'Job and event posts', 'Priority support'], active: true },
];
export const notifications = [
  { id: 1, city_id: 'ballari', is_demo: false, title: 'Five health officer posts open in Ballari', body: 'Apply by 22 January', link: 'jobs-1' },
  { id: 2, city_id: 'ballari', is_demo: false, title: 'Ballari police range has a new IGP', body: 'Udayavani', link: 'news-1' },
];
