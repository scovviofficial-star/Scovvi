// Turns "best cafés in Ballari" or "events this weekend" into a structured query. Shared by API and app.
export type Kind = 'news'|'businesses'|'shorts'|'events'|'jobs';
export interface Intent { terms: string[]; kinds: Kind[]; category?: string; near: boolean; best: boolean; open: boolean; when?: 'today'|'weekend' }
const KIND: [Kind, RegExp][] = [
  ['news', /\b(news|headlines?|stor(?:y|ies)|updates?)\b|ಸುದ್ದಿ|వార్త\S*|समाचार|खबर\S*/giu],
  ['events', /\b(events?|festivals?|concerts?|exhibitions?|happening)\b|ಕಾರ್ಯಕ್ರಮ\S*|ఈవెంట్\S*|कार्यक्रम/giu],
  ['jobs', /\b(jobs?|vacanc(?:y|ies)|hiring|openings)\b|ಉದ್ಯೋಗ\S*|ఉద్యోగ\S*|नौकरी|नौकरियां/giu],
  ['shorts', /\b(videos?|shorts|reels?)\b|ವಿಡಿಯೋ\S*|వీడియో\S*|वीडियो/giu],
];
const CATEGORY: [string, RegExp][] = [
  ['cafe', /\b(caf[eé]s?|coffee)(?=\s|$)|ಕೆಫೆ|ಕಾಫಿ|కేఫ్|कैफे/giu], ['restaurant', /\b(restaurants?|food|biryani|meals|dinner|lunch)\b|ಹೋಟೆಲ್ ಊಟ|రెస్టారెంట్\S*|रेस्टोरेंट/giu],
  ['hospital', /\bhospitals?\b|ಆಸ್ಪತ್ರೆ\S*|ఆసుపత్రి|ఆసుపత్రులు|अस्पताल/giu], ['clinic', /\b(clinics?|doctors?)\b|ಕ್ಲಿನಿಕ್|ವೈದ್ಯ\S*|డాక్టర్\S*|डॉक्टर|क्लिनिक/giu],
  ['pharmacy', /\b(pharmac(?:y|ies)|medicals?|medicines?|chemists?)\b|ಔಷಧ\S*|మందు\S*|दवा\S*/giu], ['hotel', /\b(hotels?|lodges?|rooms)\b|ಹೋಟೆಲ್|హోటల్|होटल/giu],
  ['clothing', /\b(cloth(?:es|ing)|jeans|sarees?|garments)\b|ಬಟ್ಟೆ|బట్టలు|कपड़े/giu], ['salon', /\b(salons?|parlou?rs?|haircut)\b|ಸಲೂನ್|సెలూన్|सैलून/giu],
  ['gym', /\b(gyms?|fitness)\b|ಜಿಮ್|జిమ్|जिम/giu], ['college', /\bcolleges?\b|ಕಾಲೇಜು\S*|కళాశాల\S*|कॉलेज/giu], ['mechanic', /\b(mechanics?|garages?|puncture)\b|ಮೆಕ್ಯಾನಿಕ್|మెకానిక్|मैकेनिक/giu],
  ['school', /\b(schools?|coaching)\b|ಶಾಲೆ\S*|పాఠశాల\S*|स्कूल/giu], ['bank', /\b(banks?|atms?)\b|ಬ್ಯಾಂಕ್|బ్యాంక్|बैंक/giu], ['cinema', /\b(cinemas?|theatres?|movies?)\b|ಸಿನಿಮಾ|సినిమా|सिनेमा/giu], ['sights', /\b(tourist places?|places to visit|sightseeing)\b|ಪ್ರೇಕ್ಷಣೀಯ\S*/giu],
  ['supermarket', /\b(supermarkets?|grocer(?:y|ies))\b|ಸೂಪರ್ ?ಮಾರ್ಕೆಟ್|సూపర్ ?మార్కెట్|सुपरमार्केट/giu], ['electrician', /\b(electricians?|wiring)\b|ಎಲೆಕ್ಟ್ರಿಷಿಯನ್|ఎలక్ట్రీషియన్|इलेक्ट्रीशियन/giu], ['plumber', /\b(plumbers?|plumbing)\b|ಪ್ಲಂಬರ್|ప్లంబర్|प्लंबर/giu], ['tailor', /\b(tailors?|stitching)\b|ಟೈಲರ್|టైలర్|दर्ज़ी/giu], ['repair', /\b(repairs?|service cent(?:re|er)s?)\b|ದುರಸ್ತಿ|రిపేర్|मरम्मत/giu],
  ['jewellery', /\b(jewell?er(?:y|s)?|gold)\b|ಆಭರಣ|నగలు|आभूषण/giu], ['bakery', /\b(baker(?:y|ies)|sweets?|cakes?)\b|ಬೇಕರಿ|బేకరీ|बेकरी/giu], ['furniture', /\bfurniture\b|ಪೀಠೋಪಕರಣ|ఫర్నిచర్|फ़र्नीचर/giu], ['fuel', /\b(petrol|diesel|fuel)( ?(?:pumps?|bunks?|stations?))?\b|ಪೆಟ್ರೋಲ್ ಬಂಕ್|పెట్రోల్ బంకు|पेट्रोल पंप/giu], ['worship', /\b(temples?|mosques?|church(?:es)?)\b|ದೇವಸ್ಥಾನ|దేవాలయం|मंदिर/giu],
  ['electronics', /\b(electronics|mobiles?|phones?)\b|ಮೊಬೈಲ್|మొబైల్|मोबाइल/giu],
];
const STOP = new Set('store stores shop shops best top good popular famous near nearby me in at the a an of for and to on this my around all any latest find show s'.split(' '));
export function parseIntent(raw: string, cityWords: string[] = []): Intent {
  let q = ' ' + raw.normalize('NFC').toLowerCase().replace(/[?!.,’']/g, ' ') + ' ';
  const has = (r: RegExp) => { r.lastIndex = 0; return r.test(q); };
  const near = /\bnear(by)?\b|\baround me\b|ಹತ್ತಿರ|దగ్గర|पास/u.test(q), best = /\b(best|top|popular|famous)\b|ಅತ್ಯುತ್ತಮ|ఉత్తమ|सबसे अच्छे/u.test(q), open = /\bopen(?: now)?\b/.test(q);
  const when = /\bweekend\b|ವಾರಾಂತ್ಯ|వారాంతం|वीकेंड/u.test(q) ? 'weekend' : /\btoday\b|ಇಂದಿನ|ಇಂದು|ఈరోజు|ఈ రోజు|आज/u.test(q) ? 'today' : undefined;
  for (const w of [...cityWords].sort((a,b)=>b.length-a.length)) q = q.split(w.toLowerCase()).join(' ');
  const kinds: Kind[] = []; let category: string | undefined;
  for (const [k,r] of KIND) if (has(r)) { kinds.push(k); q = q.replace(r, ' '); }
  for (const [c,r] of CATEGORY) if (has(r)) { category = c; if (!kinds.length) kinds.push('businesses'); q = q.replace(r, ' '); break; }
  q = q.replace(/\b(weekend|today|open now|open|now)\b|ವಾರಾಂತ್ಯ|వారాంతం|वीकेंड|ಇಂದಿನ|ಇಂದು|ఈరోజు|ఈ రోజు|आज|ಹತ್ತಿರ|దగ్గర|ಅತ್ಯುತ್ತಮ|ఉత్తమ/gu, ' ');
  return { terms: q.split(/\s+/).filter(t => t && !STOP.has(t)), kinds, category, near, best, open, when };
}
/** Start and end of "today" or the coming (or current) Saturday and Sunday, in India time. */
export function range(when: 'today'|'weekend', at = new Date()): [Date, Date] {
  const off = 330*60000, day = 86400000, ist = Math.floor((at.getTime()+off)/day)*day, dow = new Date(ist).getUTCDay();
  if (when === 'today') return [new Date(ist-off), new Date(ist-off+day)];
  const sat = dow === 0 ? ist-day : ist+(6-dow)*day;
  return [new Date(sat-off), new Date(sat-off+2*day)];
}
