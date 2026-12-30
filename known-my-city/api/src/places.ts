// Turns outside lists of places (Overture Maps, a staff spreadsheet) into listings. No database here: the API, the dashboard and the preview share it.
export interface Raw { id: string; name: string; type: string; basic: string; score: number; phone?: string; address?: string; lat: number; lng: number }
export interface Place { name: string; category: string; address: string; phone: string | null; whatsapp?: string | null; lat: number | null; lng: number | null; external_id?: string | null; source_url?: string | null; description?: any; hours?: any }

const words = (s: string) => Object.fromEntries(s.trim().split('\n').flatMap(l => { const [c, r] = l.trim().split(': '); return r.split(' ').map(x => [x, c]); })) as Record<string, string>;
/** Overture's own types, matched from the exact type first and the broad type second. A type that is in neither list is left out: offices, factories, bus stops and so on. */
const EXACT = words(`electrician: electrician solar_installation
  plumber: plumbing plumber well_drilling
  tailor: sewing_and_alterations tailor
  repair: appliance_repair_service mobile_phone_repair electronics_repair_shop it_service_and_computer_repair
  jewellery: jewelry_store gold_buyer
  furniture: furniture_store mattress_store lighting_store
  mechanic: automotive_repair tire_shop tire_dealer_and_repair auto_detailing automotive_service
  salon: beauty_salon hair_salon barber spa health_spa tattoo_and_piercing
  bakery: bakery dessert_shop ice_cream_shop cupcake_shop
  electronics: appliance_store battery_store
  photographer: event_photography_service photography_service
  pharmacy: medical_supply_store
  clinic: doctors_office laboratory_testing
  optician: eyewear_store sunglasses_store
  school: vocational_and_technical_school computer_coaching music_school driving_school specialty_school private_school public_school school
  college: medical_school
  gym: gym yoga_studio fitness_trainer
  cafe: tea_room
  sports: bike_store sporting_goods_store
  finance: accountant`);
const BROAD = words(`restaurant: restaurant casual_eatery fast_food_restaurant food_court
  cafe: cafe coffee_shop smoothie_juice_bar
  hotel: hotel lodging resort
  hospital: hospital
  clinic: dental_clinic specialized_health_care physical_medicine_and_rehabilitation primary_care_or_general_clinic outpatient_care_facility diagnostics_imaging_or_lab_service complementary_and_alternative_medicine reproductive_perinatal_and_womens_care
  optician: vision_or_eye_care_clinic
  pharmacy: pharmacy_and_drug_store
  clothing: fashion_and_apparel_store arts_crafts_and_hobby_store
  supermarket: food_and_beverage_store warehouse_club_store superstore convenience_store
  mall: shopping_mall department_store discount_store
  salon: personal_or_beauty_service wellness_service
  school: preschool high_school elementary_school tutoring_service
  college: college_university
  realestate: real_estate_service
  construction: hardware_home_and_garden_store building_or_construction_service
  automobile: auto_dealer vehicle_dealer vehicle_parts_store
  mechanic: automotive_service
  electronics: electronics_store
  homeservice: home_service design_service
  planner: event_or_party_service event_venue
  travel: travel_service taxi_or_ride_share_service
  gym: fitness_studio
  sports: sporting_goods_store sport_or_fitness_facility
  professional: attorney_or_law_firm professional_service
  finance: financial_service
  bank: bank_or_credit_union atm
  cinema: movie_theater
  sights: park historic_site monument
  worship: hindu_place_of_worship christian_place_of_worship muslim_place_of_worship place_of_worship
  fuel: gas_station fueling_station
  government: government_office police_station courthouse
  courier: shipping_or_delivery_service
  printing: printing_service
  laundry: laundry_service
  pets: animal_and_pet_store animal_or_pet_service
  books: books_music_and_video_store library
  gifts: flowers_and_gifts_store
  other: shopping specialty_store`);
export const overtureCategory = (r: { type: string; basic: string }) => EXACT[r.type] ?? BROAD[r.basic] ?? null;

const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const grams = (s: string) => { const o = new Set<string>(); for (const w of norm(s).split(' ')) { const p = '  ' + w + ' '; for (let i = 0; i < p.length - 2; i++) o.add(p.slice(i, i + 3)); } return o; };
const alike = (a: Set<string>, b: Set<string>) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
export const phoneKey = (p?: string | null) => (p ?? '').replace(/\D/g, '').slice(-10);
/** Drops places we already have: much the same name within 300 metres (or with no known position), or the same phone and a similar name. */
export function newOnly<T extends Place>(items: T[], have: { name: string; lat: number | null; lng: number | null; phone: string | null; external_id?: string | null }[]): T[] {
  const seen = have.map(h => ({ ...h, g: grams(h.name), p: phoneKey(h.phone) })), ids = new Set(have.map(h => h.external_id).filter(Boolean)), out: T[] = [];
  for (const x of items) {
    if (x.external_id && ids.has(x.external_id)) continue;
    const g = grams(x.name), p = phoneKey(x.phone);
    const dup = seen.some(h => { const near = x.lat == null || h.lat == null || Math.hypot((x.lat - h.lat) * 111000, (x.lng! - h.lng!) * 107000) < 300, phone = p.length === 10 && p === h.p; if (!near && !phone) return false; const s = alike(g, h.g); return near && s > .6 || phone && s > .3; });
    if (dup) continue;
    out.push(x); seen.push({ name: x.name, lat: x.lat, lng: x.lng, phone: x.phone, g, p });
  }
  return out;
}
/** Village and area names are often filed as sights or offices. Keep those two only when the name says what the place is. */
const REAL = /park|fort|museum|garden|police|office|court|statue|monument|hill|cave|lake|corporation|panchayat|department|zoo/i;
/** Overture rows to listings, best score first. `min` is Overture's own confidence that the place exists, 0 to 1. */
export function fromOverture(raw: Raw[], town: string, min = .7): Place[] {
  return raw.filter(r => r.score >= min && r.name.trim().length > 2 && /[\p{Script=Latin}\p{Script=Kannada}\p{Script=Telugu}\p{Script=Devanagari}]/u.test(r.name)).sort((a, b) => b.score - a.score).flatMap(r => { const category = overtureCategory(r);
    return category && (!['sights', 'government'].includes(category) || REAL.test(r.name)) ? [{ name: r.name.trim().replace(/\s+/g, ' ').slice(0, 100), category, address: r.address || town, phone: r.phone ?? null, lat: r.lat, lng: r.lng, external_id: 'overture:' + r.id, source_url: `https://explore.overturemaps.org/#18/${r.lat}/${r.lng}` }] : []; });
}

// ---- spreadsheet
export const COLUMNS = ['name', 'category', 'address', 'phone', 'whatsapp', 'lat', 'lng', 'opens', 'closes', 'closed_on', 'description'];
/** Reads CSV as Excel and Google Sheets write it: quotes, commas or semicolons or tabs, line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^\uFEFF/, ''), head = s.split(/\r?\n/, 1)[0], sep = ['\t', ';', ','].find(c => head.includes(c)) ?? ',', rows: string[][] = []; let row: string[] = [], v = '', quoted = false;
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (quoted) { if (c !== '"') v += c; else if (s[i + 1] === '"') { v += '"'; i++; } else quoted = false; }
    else if (c === '"' && !v) quoted = true; else if (c === sep) { row.push(v); v = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(v); rows.push(row); row = []; v = ''; } else v += c; }
  if (v || row.length) { row.push(v); rows.push(row); }
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean));
}
const WEEK = ['mon','tue','wed','thu','fri','sat','sun'];
/** Checks each row and says in plain words what is wrong with the ones it cannot use. */
export function readSheet(text: string, cats: { id: string; kind: string; name: any }[]): { good: Place[]; bad: { row: number; why: string }[] } {
  const [head = [], ...rows] = parseCsv(text), at = Object.fromEntries(head.map((h, i) => [h.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''), i])), good: Place[] = [], bad: { row: number; why: string }[] = [];
  const need = ['name', 'category', 'address'].filter(k => at[k] == null); if (need.length) return { good, bad: [{ row: 1, why: 'The first row must have these column names: ' + need.join(', ') }] };
  const biz = cats.filter(c => c.kind === 'business'), code = new Map(biz.flatMap(c => [[c.id, c.id], ...Object.values(c.name as Record<string, string>).map(n => [n.toLowerCase(), c.id])] as [string, string][]));
  const time = (t: string) => { const m = /^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*([ap]m)?$/i.exec(t); if (!m) return null; const h = m[3] ? +m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0) : +m[1], n = +(m[2] ?? 0); return h < 24 && n < 60 && (!m[3] || +m[1] <= 12) ? `${String(h).padStart(2, '0')}:${String(n).padStart(2, '0')}` : null; };
  rows.forEach((r, i) => { const g = (k: string) => (at[k] == null ? '' : r[at[k]] ?? ''), no = (why: string) => { bad.push({ row: i + 2, why }); }, category = code.get(g('category').toLowerCase());
    if (g('name').length < 2 || g('name').length > 100) return no('Name is missing or too long'); if (!category) return no(g('category') ? `“${g('category')}” is not one of our categories` : 'Category is missing'); if (g('address').length < 3 || g('address').length > 300) return no('Address is missing or too long');
    for (const k of ['phone', 'whatsapp']) if (g(k) && (/e\+/i.test(g(k)) || !/^\+?[\d\s()/-]{6,20}$/.test(g(k)))) return no(`The ${k} number is not readable. Format that column as text.`);
    const lat = g('lat') ? Number(g('lat')) : null, lng = g('lng') ? Number(g('lng')) : null; if ((lat == null) !== (lng == null) || lat != null && !(Math.abs(lat) <= 90 && Math.abs(lng!) <= 180)) return no('Give both lat and lng as numbers, or leave both empty');
    const a = g('opens') && time(g('opens')), b = g('closes') && time(g('closes')); if ((g('opens') || g('closes')) && !(a && b)) return no('Write opens and closes like 09:00 and 21:00');
    const off = g('closed_on').toLowerCase().split(/[\s,/]+/).filter(Boolean).map(d => d.slice(0, 3)); if (off.some(d => !WEEK.includes(d))) return no('Write closed_on as days, for example sun');
    good.push({ name: g('name'), category, address: g('address'), phone: g('phone') || null, whatsapp: g('whatsapp') || null, lat, lng, description: g('description') ? { en: g('description').slice(0, 1000) } : {}, hours: a && b ? Object.fromEntries(WEEK.map(d => [d, off.includes(d) ? [] : [[a, b]]])) : {} }); });
  return { good, bad };
}
