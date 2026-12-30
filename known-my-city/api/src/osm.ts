// Imports real places from OpenStreetMap (Open Database Licence: storing is allowed, credit "© OpenStreetMap contributors").
//   node --env-file=.env --import tsx src/osm.ts ballari            adds new places for a Business Manager to approve
//   node --env-file=.env --import tsx src/osm.ts ballari --approve  puts them live at once
import { pathToFileURL } from 'node:url';
import { one, pool, q } from './db.js'; import { addCategories } from './import.js';
type Tags = Record<string, string>;
const AMENITY: Tags = { restaurant:'restaurant', fast_food:'restaurant', cafe:'cafe', ice_cream:'cafe', hospital:'hospital', clinic:'clinic', doctors:'clinic', dentist:'clinic', pharmacy:'pharmacy', college:'college', university:'college', school:'school', bank:'bank', cinema:'cinema', fuel:'fuel', post_office:'courier', police:'government', townhall:'government', place_of_worship:'worship' };
const SHOP: Tags = { clothes:'clothing', boutique:'clothing', tailor:'tailor', jewelry:'jewellery', furniture:'furniture', optician:'optician', books:'books', stationery:'books', gift:'gifts', florist:'gifts', bakery:'bakery', confectionery:'bakery', laundry:'laundry', dry_cleaning:'laundry', pet:'pets', sports:'sports', bicycle:'sports', copyshop:'printing', photo:'photographer', shoes:'clothing', supermarket:'supermarket', convenience:'supermarket', mall:'mall', department_store:'mall', hairdresser:'salon', beauty:'salon', electronics:'electronics', mobile_phone:'electronics', computer:'electronics', car:'automobile', motorcycle:'automobile', car_repair:'mechanic', motorcycle_repair:'mechanic', travel_agency:'travel', hardware:'construction', chemist:'pharmacy' };
export const category = (t: Tags) => AMENITY[t.amenity] ?? SHOP[t.shop] ?? ({ hotel:'hotel', guest_house:'hotel', attraction:'sights', museum:'sights' } as Tags)[t.tourism] ?? (t.historic ? 'sights' : t.leisure === 'fitness_centre' ? 'gym' : t.leisure === 'park' ? 'sights' : t.office === 'estate_agent' ? 'realestate' : t.shop ? 'other' : null);
export function toBusiness(e: any) {
  const t: Tags = e.tags ?? {}, c = category(t), lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon, name = t['name:en'] ?? t.name;
  if (!name || !c || lat == null) return null;
  const site = t.website ?? t['contact:website'];
  return { external_id: `osm:${e.type}/${e.id}`, category: c, name, lat, lng, phone: t.phone ?? t['contact:phone'] ?? null, address: [t['addr:housenumber'], t['addr:street'], t['addr:suburb'] ?? t['addr:neighbourhood']].filter(Boolean).join(', '),
    source_url: site && /^https?:/.test(site) ? site : `https://www.openstreetmap.org/${e.type}/${e.id}` };
}
export async function save(city: string, elements: any[], status = 'pending') {
  let added = 0; const where = (await one('SELECT name FROM cities WHERE id=$1', [city]))?.name?.en ?? city;
  for (const b of elements.map(toBusiness)) if (b) {
    // Skip a place we already list under the same name within 300 metres, or with no position yet.
    if (await one('SELECT 1 FROM businesses WHERE city_id=$1 AND similarity(name,$2)>0.6 AND (location IS NULL OR ST_DWithin(location,ST_SetSRID(ST_MakePoint($3,$4),4326)::geography,300))', [city, b.name, b.lng, b.lat])) continue;
    const r = await one(`INSERT INTO businesses(city_id,category,name,address,phone,location,source,source_url,external_id,status) VALUES ($1,$2,$3,$4,$5,ST_SetSRID(ST_MakePoint($6,$7),4326),'openstreetmap',$8,$9,$10) ON CONFLICT (external_id) DO NOTHING RETURNING id`, [city, b.category, b.name, b.address || where, b.phone, b.lng, b.lat, b.source_url, b.external_id, status]);
    if (r) added++;
  }
  return added;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const id = process.argv[2] ?? 'ballari', c = await one('SELECT ST_Y(centre::geometry) lat, ST_X(centre::geometry) lng FROM cities WHERE id=$1', [id]);
  if (!c) throw new Error('No such city: ' + id); await addCategories();
  const box = `(around:7000,${c.lat},${c.lng})`, query = `[out:json][timeout:90];(nwr["name"]["amenity"~"^(${Object.keys(AMENITY).join('|')})$"]${box};nwr["name"]["shop"]${box};nwr["name"]["tourism"~"^(hotel|guest_house|attraction|museum)$"]${box};nwr["name"]["leisure"~"^(fitness_centre|park)$"]${box};nwr["name"]["historic"]${box};);out center tags;`;
  // The main public server first, then a mirror of the same data. OVERPASS_URL uses one server of your own choice instead.
  const servers = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
  let found: any, why = '';
  for (const url of servers) try {
    const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(100000), headers: { 'User-Agent': 'KnownMyCity/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json() as any; if (j.remark) throw new Error(j.remark);   // a remark means the answer was cut short
    found = j; console.log('Using ' + new URL(url).host); break;
  } catch (x: any) { why = x.cause?.code ?? x.message; console.error(new URL(url).host + ' failed: ' + why); }
  if (!found) throw new Error('OpenStreetMap could not be reached (' + why + '). Try again in a few minutes.');
  const e = found.elements; console.log(`${e.length} places found, ${await save(id, e, process.argv.includes('--approve') ? 'approved' : 'pending')} added`); await pool.end();
}
