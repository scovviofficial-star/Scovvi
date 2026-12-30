export type Lang = 'en'|'kn'|'te'|'hi';
const IX: Record<Lang, number> = { en: 0, kn: 1, te: 2, hi: 3 };
// key | English | Kannada | Telugu | Hindi. Have a native speaker read each column before launch.
const T = Object.fromEntries(`
tagline|Your City. Your Stories.|ನಿಮ್ಮ ನಗರ. ನಿಮ್ಮ ಕಥೆಗಳು.|మీ నగరం. మీ కథలు.|आपका शहर. आपकी कहानियाँ.
start|Get started|ಪ್ರಾರಂಭಿಸಿ|ప్రారంభించండి|शुरू करें
next|Continue|ಮುಂದುವರಿಸಿ|కొనసాగించండి|आगे बढ़ें
pickCity|Which city is yours?|ನಿಮ್ಮ ನಗರ ಯಾವುದು?|మీ నగరం ఏది?|आपका शहर कौन सा है?
pickCityBody|News, videos and places will all come from here.|ಸುದ್ದಿ, ವಿಡಿಯೋ ಮತ್ತು ಸ್ಥಳಗಳು ಇಲ್ಲಿಂದಲೇ ಬರುತ್ತವೆ.|వార్తలు, వీడియోలు, స్థలాలు ఇక్కడి నుంచే వస్తాయి.|खबरें, वीडियो और जगहें यहीं से आएँगी।
soon|Opening soon|ಶೀಘ್ರದಲ್ಲೇ|త్వరలో|जल्द आ रहा है
live|Live now|ಈಗ ಲಭ್ಯ|ఇప్పుడు అందుబాటులో|अभी उपलब्ध
pickLang|Which language do you read in?|ಯಾವ ಭಾಷೆಯಲ್ಲಿ ಓದುತ್ತೀರಿ?|ఏ భాషలో చదువుతారు?|आप किस भाषा में पढ़ते हैं?
locTitle|See what is close to you|ನಿಮ್ಮ ಹತ್ತಿರ ಏನಿದೆ ನೋಡಿ|మీ దగ్గర ఏముందో చూడండి|देखें आपके पास क्या है
locBody|Your location sorts businesses by distance. It stays on this phone and is not saved to your account.|ದೂರದ ಪ್ರಕಾರ ಅಂಗಡಿಗಳನ್ನು ತೋರಿಸಲು ಸ್ಥಳ ಬಳಸುತ್ತೇವೆ. ಅದನ್ನು ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ಉಳಿಸುವುದಿಲ್ಲ.|దూరం ప్రకారం చూపించడానికి మీ లొకేషన్ వాడతాం. దాన్ని మీ ఖాతాలో సేవ్ చేయం.|दूरी के हिसाब से दिखाने के लिए लोकेशन इस्तेमाल होती है। यह आपके खाते में सेव नहीं होती।
locOn|Use my location|ನನ್ನ ಸ್ಥಳ ಬಳಸಿ|నా లొకేషన్ వాడండి|मेरी लोकेशन इस्तेमाल करें
locOff|Not now|ಈಗ ಬೇಡ|ఇప్పుడు వద్దు|अभी नहीं
locFail|Location is off. Distances are from the city centre.|ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ನಗರ ಕೇಂದ್ರದಿಂದ ದೂರ ತೋರಿಸಲಾಗಿದೆ.|లొకేషన్ లేదు. నగర కేంద్రం నుంచి దూరం చూపిస్తున్నాం.|लोकेशन बंद है। दूरी शहर के केंद्र से है।
home|Home|ಮುಖಪುಟ|హోమ్|होम
news|News|ಸುದ್ದಿ|వార్తలు|खबरें
shorts|Shorts|ಶಾರ್ಟ್ಸ್|షార్ట్స్|शॉर्ट्स
explore|Explore|ಹುಡುಕಿ|అన్వేషించండి|खोजें
events|Events|ಕಾರ್ಯಕ್ರಮ|ఈవెంట్లు|कार्यक्रम
jobs|Jobs|ಉದ್ಯೋಗ|ఉద్యోగాలు|नौकरियाँ
top|Top stories|ಪ್ರಮುಖ ಸುದ್ದಿ|ముఖ్య వార్తలు|मुख्य खबरें
trending|Trending in {city}|{city} ಟ್ರೆಂಡಿಂಗ್|{city} ట్రెండింగ్|{city} में चर्चित
cityShorts|City Shorts|ಸಿಟಿ ಶಾರ್ಟ್ಸ್|సిటీ షార్ట్స్|सिटी शॉर्ट्स
latest|Latest updates|ಇತ್ತೀಚಿನ ಸುದ್ದಿ|తాజా వార్తలు|ताज़ा खबरें
discover|Discover local businesses|ಸ್ಥಳೀಯ ವ್ಯಾಪಾರಗಳು|స్థానిక వ్యాపారాలు|स्थानीय कारोबार
happening|What’s happening|ಏನೇನು ನಡೆಯುತ್ತಿದೆ|ఏం జరుగుతోంది|क्या हो रहा है
jobsIn|Jobs in {city}|{city} ಉದ್ಯೋಗಗಳು|{city} ఉద్యోగాలు|{city} में नौकरियाँ
seeAll|See all|ಎಲ್ಲಾ ನೋಡಿ|అన్నీ చూడండి|सब देखें
all|All|ಎಲ್ಲಾ|అన్నీ|सभी
demo|Demo|ಮಾದರಿ|నమూనా|नमूना
sponsored|Sponsored|ಪ್ರಾಯೋಜಿತ|ప్రాయోజితం|प्रायोजित
verified|Verified|ಪರಿಶೀಲಿಸಲಾಗಿದೆ|ధృవీకరించబడింది|सत्यापित
illustration|File photo|ಸಂಗ್ರಹ ಚಿತ್ರ|ఫైల్ ఫోటో|फ़ाइल फ़ोटो
readAt|Read the full story at {p}|{p} ನಲ್ಲಿ ಪೂರ್ತಿ ಓದಿ|{p} లో పూర్తిగా చదవండి|{p} पर पूरी खबर पढ़ें
ourSummary|This short summary was written by our desk. The full report belongs to the publisher.|ಈ ಸಾರಾಂಶ ನಮ್ಮ ತಂಡದ್ದು. ಪೂರ್ಣ ವರದಿ ಪ್ರಕಾಶಕರದ್ದು.|ఈ సారాంశం మా బృందం రాసింది. పూర్తి కథనం ప్రచురణకర్తది.|यह सारांश हमारी टीम ने लिखा है। पूरी रिपोर्ट प्रकाशक की है।
more|More from {city}|{city} ಇನ್ನಷ್ಟು|{city} నుంచి మరిన్ని|{city} से और
save|Save|ಉಳಿಸಿ|సేవ్|सेव करें
saved|Saved|ಉಳಿಸಲಾಗಿದೆ|సేవ్ అయింది|सेव किया
share|Share|ಹಂಚಿಕೊಳ್ಳಿ|షేర్|शेयर
copied|Link copied|ಲಿಂಕ್ ನಕಲಾಗಿದೆ|లింక్ కాపీ అయింది|लिंक कॉपी हुआ
copy|Copy link|ಲಿಂಕ್ ನಕಲಿಸಿ|లింక్ కాపీ చేయండి|लिंक कॉपी करें
report|Report|ವರದಿ ಮಾಡಿ|రిపోర్ట్|रिपोर्ट करें
reported|Thanks. A moderator will look at it.|ಧನ್ಯವಾದ. ನಮ್ಮ ತಂಡ ಪರಿಶೀಲಿಸುತ್ತದೆ.|ధన్యవాదాలు. మా బృందం పరిశీలిస్తుంది.|धन्यवाद। हमारी टीम इसे देखेगी।
like|Like|ಇಷ್ಟ|లైక్|लाइक
comments|Comments|ಕಾಮೆಂಟ್‌ಗಳು|కామెంట్లు|टिप्पणियाँ
addComment|Add a comment|ಕಾಮೆಂಟ್ ಬರೆಯಿರಿ|కామెంట్ రాయండి|टिप्पणी लिखें
noComments|No comments yet. Start the conversation.|ಇನ್ನೂ ಕಾಮೆಂಟ್ ಇಲ್ಲ. ನೀವೇ ಪ್ರಾರಂಭಿಸಿ.|ఇంకా కామెంట్లు లేవు. మీరే మొదలుపెట్టండి.|अभी कोई टिप्पणी नहीं। आप शुरू करें।
held|Your comment will appear after a check.|ಪರಿಶೀಲನೆಯ ನಂತರ ಕಾಮೆಂಟ್ ಕಾಣಿಸುತ್ತದೆ.|పరిశీలన తర్వాత కామెంట్ కనిపిస్తుంది.|जाँच के बाद टिप्पणी दिखेगी।
post|Post|ಪೋಸ್ಟ್|పోస్ట్|पोस्ट
watchYt|Watch on YouTube|YouTube ನಲ್ಲಿ ನೋಡಿ|YouTubeలో చూడండి|YouTube पर देखें
nextVid|Next video|ಮುಂದಿನ ವಿಡಿಯೋ|తర్వాతి వీడియో|अगला वीडियो
visit|See the business|ವ್ಯಾಪಾರ ನೋಡಿ|వ్యాపారం చూడండి|कारोबार देखें
follow|Follow|ಫಾಲೋ|ఫాలో|फ़ॉलो
following|Following|ಫಾಲೋ ಮಾಡುತ್ತಿದ್ದೀರಿ|ఫాలో అవుతున్నారు|फ़ॉलो कर रहे हैं
upload|Upload a Short|ಶಾರ್ಟ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ|షార్ట్ అప్‌లోడ్ చేయండి|शॉर्ट अपलोड करें
nearCentre|from centre|ಕೇಂದ್ರದಿಂದ|కేంద్రం నుంచి|केंद्र से
away|away|ದೂರ|దూరం|दूर
open|Open now|ಈಗ ತೆರೆದಿದೆ|ఇప్పుడు తెరిచి ఉంది|अभी खुला है
closed|Closed now|ಮುಚ್ಚಿದೆ|ఇప్పుడు మూసి ఉంది|अभी बंद है
filters|Filters|ಫಿಲ್ಟರ್|ఫిల్టర్లు|फ़िल्टर
sort|Sort by|ವಿಂಗಡಿಸಿ|క్రమబద్ధీకరించు|क्रम
distance|Distance|ದೂರ|దూరం|दूरी
rating|Rating|ರೇಟಿಂಗ್|రేటింగ్|रेटिंग
popularity|Popularity|ಜನಪ್ರಿಯತೆ|ప్రజాదరణ|लोकप्रियता
anyDistance|Any distance|ಎಷ್ಟೇ ದೂರ|ఎంత దూరమైనా|कोई भी दूरी
apply|Show results|ಫಲಿತಾಂಶ ತೋರಿಸಿ|ఫలితాలు చూపించు|नतीजे दिखाएँ
clear|Clear|ಅಳಿಸಿ|తీసివేయి|हटाएँ
list|List|ಪಟ್ಟಿ|జాబితా|सूची
map|Map|ನಕ್ಷೆ|మ్యాప్|नक्शा
call|Call|ಕರೆ ಮಾಡಿ|కాల్ చేయండి|कॉल करें
directions|Directions|ದಾರಿ ತೋರಿಸಿ|దారి చూపించు|रास्ता
about|About|ಬಗ್ಗೆ|గురించి|परिचय
hours|Opening hours|ಸಮಯ|సమయాలు|समय
products|Products and services|ಉತ್ಪನ್ನ ಮತ್ತು ಸೇವೆ|ఉత్పత్తులు, సేవలు|उत्पाद और सेवाएँ
offers|Offers|ಆಫರ್|ఆఫర్లు|ऑफ़र
videos|Videos|ವಿಡಿಯೋ|వీడియోలు|वीडियो
reviews|Reviews|ವಿಮರ್ಶೆ|సమీక్షలు|समीक्षाएँ
writeReview|Write a review|ವಿಮರ್ಶೆ ಬರೆಯಿರಿ|సమీక్ష రాయండి|समीक्षा लिखें
listedFrom|Listed from public information at|ಸಾರ್ವಜನಿಕ ಮಾಹಿತಿಯಿಂದ:|బహిరంగ సమాచారం నుంచి:|सार्वजनिक जानकारी से:
checkFirst|Check before you travel.|ಹೋಗುವ ಮೊದಲು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.|వెళ్ళే ముందు నిర్ధారించుకోండి.|जाने से पहले पक्का कर लें।
noReviews|No reviews yet. Be the first.|ಇನ್ನೂ ವಿಮರ್ಶೆ ಇಲ್ಲ. ನೀವೇ ಮೊದಲಿಗರಾಗಿ.|ఇంకా సమీక్షలు లేవు. మీరే మొదటివారు కండి.|अभी कोई समीक्षा नहीं। पहली आप लिखें।
moreGoogle|More on Google Maps|ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್‌ನಲ್ಲಿ ಇನ್ನಷ್ಟು|గూగుల్ మ్యాప్స్‌లో మరిన్ని|गूगल मैप्स पर और देखें
seeGoogle|Ratings and photos on Google Maps|ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್‌ನಲ್ಲಿ ರೇಟಿಂಗ್ ಮತ್ತು ಫೋಟೋ|గూగుల్ మ్యాప్స్‌లో రేటింగ్‌లు, ఫోటోలు|गूगल मैप्स पर रेटिंग और फ़ोटो
showMore|Show more|ಇನ್ನಷ್ಟು ತೋರಿಸಿ|మరిన్ని చూపించు|और दिखाएं
claim|Is this your business? Claim it|ಇದು ನಿಮ್ಮ ವ್ಯಾಪಾರವೇ? ನೋಂದಾಯಿಸಿ|ఇది మీ వ్యాపారమా? క్లెయిమ్ చేయండి|क्या यह आपका कारोबार है? दावा करें
addBusiness|Add your business|ನಿಮ್ಮ ವ್ಯಾಪಾರ ಸೇರಿಸಿ|మీ వ్యాపారాన్ని చేర్చండి|अपना कारोबार जोड़ें
search|Search {city}|{city} ಹುಡುಕಿ|{city} లో వెతకండి|{city} में खोजें
tryAsking|Try asking|ಹೀಗೆ ಕೇಳಿ|ఇలా అడగండి|ऐसे पूछें
recent|Recent|ಇತ್ತೀಚಿನ|ఇటీవలి|हाल के
noResults|Nothing found for “{q}”|“{q}” ಸಿಗಲಿಲ್ಲ|“{q}” దొరకలేదు|“{q}” नहीं मिला
noResultsBody|Try a shorter word, or browse the directory.|ಚಿಕ್ಕ ಪದ ಬಳಸಿ ನೋಡಿ.|చిన్న పదంతో ప్రయత్నించండి.|छोटा शब्द आज़माएँ।
today|Today|ಇಂದು|ఈరోజు|आज
weekend|This weekend|ಈ ವಾರಾಂತ್ಯ|ఈ వారాంతం|इस वीकेंड
salary|Salary|ಸಂಬಳ|జీతం|वेतन
noSalary|Salary not stated|ಸಂಬಳ ತಿಳಿಸಿಲ್ಲ|జీతం చెప్పలేదు|वेतन नहीं बताया
applyJob|Apply|ಅರ್ಜಿ ಸಲ್ಲಿಸಿ|దరఖాస్తు|आवेदन करें
contact|Contact|ಸಂಪರ್ಕ|సంప్రదించండి|संपर्क
company|About the company|ಕಂಪನಿ ಬಗ್ಗೆ|సంస్థ గురించి|कंपनी के बारे में
myProfile|My Profile|ನನ್ನ ಪ್ರೊಫೈಲ್|నా ప్రొఫైల్|मेरी प्रोफ़ाइल
myShorts|My Shorts|ನನ್ನ ಶಾರ್ಟ್ಸ್|నా షార్ట్స్|मेरे शॉर्ट्स
savedNews|Saved|ಉಳಿಸಿದವು|సేవ్ చేసినవి|सेव किए हुए
myFeed|My Feed|ನನ್ನ ಫೀಡ್|నా ఫీడ్|मेरी फ़ीड
myBusinesses|My Businesses|ನನ್ನ ವ್ಯಾಪಾರ|నా వ్యాపారాలు|मेरे कारोबार
notifications|Notifications|ಅಧಿಸೂಚನೆ|నోటిఫికేషన్లు|सूचनाएँ
settings|Settings|ಸೆಟ್ಟಿಂಗ್ಸ್|సెట్టింగ్‌లు|सेटिंग्स
help|Help and Support|ಸಹಾಯ|సహాయం|मदद
credits|Photo credits|ಚಿತ್ರ ಕೃಪೆ|ఫోటో క్రెడిట్స్|फ़ोटो साभार
privacy|Privacy Policy|ಗೌಪ್ಯತಾ ನೀತಿ|గోప్యతా విధానం|गोपनीयता नीति
logout|Log out|ಲಾಗ್ ಔಟ್|లాగ్ అవుట్|लॉग आउट
signin|Sign in|ಸೈನ್ ಇನ್|సైన్ ఇన్|साइन इन
signinWhy|Sign in to save, comment and post.|ಉಳಿಸಲು, ಕಾಮೆಂಟ್ ಮಾಡಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.|సేవ్, కామెంట్, పోస్ట్ కోసం సైన్ ఇన్ చేయండి.|सेव, टिप्पणी और पोस्ट के लिए साइन इन करें।
register|Create account|ಖಾತೆ ತೆರೆಯಿರಿ|ఖాతా తెరవండి|खाता बनाएँ
name|Name|ಹೆಸರು|పేరు|नाम
email|Email|ಇಮೇಲ್|ఈమెయిల్|ईमेल
password|Password|ಪಾಸ್‌ವರ್ಡ್|పాస్‌వర్డ్|पासवर्ड
city|City|ನಗರ|నగరం|शहर
language|Language|ಭಾಷೆ|భాష|भाषा
location|Location|ಸ್ಥಳ|లొకేషన్|लोकेशन
interests|Topics I follow|ನನ್ನ ಆಸಕ್ತಿಗಳು|నా ఆసక్తులు|मेरे पसंदीदा विषय
submit|Send for review|ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ|పరిశీలనకు పంపండి|जाँच के लिए भेजें
sent|Sent. It will appear once our team approves it.|ಕಳುಹಿಸಲಾಗಿದೆ. ಅನುಮೋದನೆಯ ನಂತರ ಕಾಣಿಸುತ್ತದೆ.|పంపాం. ఆమోదం తర్వాత కనిపిస్తుంది.|भेज दिया। मंज़ूरी के बाद दिखेगा।
submitNews|Share local news|ಸ್ಥಳೀಯ ಸುದ್ದಿ ಹಂಚಿ|స్థానిక వార్త పంచుకోండి|स्थानीय खबर भेजें
postJob|Post a job|ಉದ್ಯೋಗ ಪ್ರಕಟಿಸಿ|ఉద్యోగం పోస్ట్ చేయండి|नौकरी पोस्ट करें
postEvent|Post an event|ಕಾರ್ಯಕ್ರಮ ಪ್ರಕಟಿಸಿ|ఈవెంట్ పోస్ట్ చేయండి|कार्यक्रम पोस्ट करें
pending|In review|ಪರಿಶೀಲನೆಯಲ್ಲಿ|పరిశీలనలో|जाँच में
approved|Live|ಪ್ರಕಟವಾಗಿದೆ|ప్రచురించబడింది|प्रकाशित
rejected|Not approved|ಅನುಮೋದನೆ ಇಲ್ಲ|ఆమోదించలేదు|मंज़ूर नहीं
emptyCity|{city} is opening soon|{city} ಶೀಘ್ರದಲ್ಲೇ ಬರಲಿದೆ|{city} త్వరలో వస్తోంది|{city} जल्द आ रहा है
emptyCityBody|Our local desk is not running here yet. You can be the first to share a story, or switch to Ballari.|ನಮ್ಮ ಸ್ಥಳೀಯ ತಂಡ ಇನ್ನೂ ಇಲ್ಲಿ ಪ್ರಾರಂಭವಾಗಿಲ್ಲ. ಬಳ್ಳಾರಿಗೆ ಬದಲಾಯಿಸಬಹುದು.|మా స్థానిక బృందం ఇంకా ఇక్కడ మొదలవలేదు. బళ్ళారికి మారవచ్చు.|हमारी स्थानीय टीम यहाँ अभी शुरू नहीं हुई है। आप बल्लारी चुन सकते हैं।
goBallari|Go to Ballari|ಬಳ್ಳಾರಿಗೆ ಹೋಗಿ|బళ్ళారికి వెళ్ళండి|बल्लारी जाएँ
empty|Nothing here yet|ಇನ್ನೂ ಏನೂ ಇಲ್ಲ|ఇంకా ఏమీ లేదు|अभी कुछ नहीं है
error|We could not load this|ಲೋಡ್ ಆಗಲಿಲ್ಲ|లోడ్ కాలేదు|लोड नहीं हो सका
errorBody|Check your connection and try again.|ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.|ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.|इंटरनेट जाँचें और फिर कोशिश करें।
retry|Try again|ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ|మళ్ళీ ప్రయత్నించండి|फिर कोशिश करें
views|{n} views|{n} ವೀಕ್ಷಣೆ|{n} వీక్షణలు|{n} बार देखा
`.trim().split('\n').map(l => { const [k, ...v] = l.split('|'); return [k, v]; })) as Record<string, string[]>;
export const tr = (lang: Lang) => (k: string, v: Record<string, string | number> = {}) => (T[k]?.[IX[lang]] || T[k]?.[0] || k).replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? ''));
export const pickText = (x: any, lang: Lang): string => typeof x === 'string' ? x : x?.[lang] || x?.en || (Object.values(x ?? {})[0] as string) || '';
export const LOCALE: Record<Lang, string> = { en: 'en-IN', kn: 'kn-IN', te: 'te-IN', hi: 'hi-IN' };
export function ago(at: string, lang: Lang) {
  const s = (Date.now() - +new Date(at)) / 1000, f = new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: 'auto', style: 'short' });
  if (s < 3600) return f.format(-Math.max(1, Math.round(s / 60)), 'minute'); if (s < 86400) return f.format(-Math.round(s / 3600), 'hour'); if (s < 6 * 86400) return f.format(-Math.round(s / 86400), 'day');
  return new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(at));
}
