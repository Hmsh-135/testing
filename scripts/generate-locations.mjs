import fs from 'node:fs';
import path from 'node:path';
// Usage (from the project root, on a system with the Debian/Ubuntu "iso-codes" package):
//   node scripts/generate-locations.mjs . <iso-codes version>
const root = process.argv[2] ?? '.';
const c1 = JSON.parse(fs.readFileSync('/usr/share/iso-codes/json/iso_3166-1.json','utf8'))['3166-1'];
const c2 = JSON.parse(fs.readFileSync('/usr/share/iso-codes/json/iso_3166-2.json','utf8'))['3166-2'];
const dn = new Intl.DisplayNames(['en'], { type: 'region' });

// English names where the ISO 3166-2 name is a local romanisation that most
// English-speaking users would not search for.
const ENGLISH = {
  'AE-AJ': 'Ajman', 'AE-AZ': 'Abu Dhabi', 'AE-FU': 'Fujairah', 'AE-SH': 'Sharjah', 'AE-DU': 'Dubai', 'AE-RK': 'Ras Al Khaimah', 'AE-UQ': 'Umm Al Quwain',
  'CN-AH': 'Anhui', 'CN-BJ': 'Beijing', 'CN-CQ': 'Chongqing', 'CN-FJ': 'Fujian', 'CN-GS': 'Gansu', 'CN-GD': 'Guangdong', 'CN-GX': 'Guangxi', 'CN-GZ': 'Guizhou',
  'CN-HI': 'Hainan', 'CN-HE': 'Hebei', 'CN-HL': 'Heilongjiang', 'CN-HA': 'Henan', 'CN-HK': 'Hong Kong', 'CN-HB': 'Hubei', 'CN-HN': 'Hunan', 'CN-JS': 'Jiangsu',
  'CN-JX': 'Jiangxi', 'CN-JL': 'Jilin', 'CN-LN': 'Liaoning', 'CN-MO': 'Macao', 'CN-NM': 'Inner Mongolia', 'CN-NX': 'Ningxia', 'CN-QH': 'Qinghai', 'CN-SN': 'Shaanxi',
  'CN-SD': 'Shandong', 'CN-SH': 'Shanghai', 'CN-SX': 'Shanxi', 'CN-SC': 'Sichuan', 'CN-TW': 'Taiwan', 'CN-TJ': 'Tianjin', 'CN-XJ': 'Xinjiang', 'CN-XZ': 'Tibet',
  'CN-YN': 'Yunnan', 'CN-ZJ': 'Zhejiang',
  'SA-14': 'Asir', 'SA-11': 'Al Bahah', 'SA-08': 'Northern Borders', 'SA-12': 'Al Jawf', 'SA-03': 'Madinah', 'SA-05': 'Al Qassim', 'SA-01': 'Riyadh',
  'SA-04': 'Eastern Province', 'SA-06': 'Hail', 'SA-09': 'Jazan', 'SA-02': 'Makkah', 'SA-10': 'Najran', 'SA-07': 'Tabuk',
  'QA-DA': 'Doha', 'QA-KH': 'Al Khor and Al Thakhira', 'QA-WA': 'Al Wakrah', 'QA-RA': 'Al Rayyan', 'QA-MS': 'Al Shamal', 'QA-SH': 'Al-Shahaniya', 'QA-ZA': 'Al Daayen', 'QA-US': 'Umm Salal',
  'KW-KU': 'Capital (Al Asimah)', 'KW-AH': 'Al Ahmadi', 'KW-FA': 'Farwaniya', 'KW-JA': 'Jahra', 'KW-HA': 'Hawalli', 'KW-MU': 'Mubarak Al-Kabeer',
  'OM-DA': 'Ad Dakhiliyah', 'OM-BU': 'Al Buraimi', 'OM-WU': 'Al Wusta', 'OM-ZA': 'Ad Dhahirah', 'OM-BJ': 'South Al Batinah', 'OM-SJ': 'South Ash Sharqiyah',
  'OM-MA': 'Muscat', 'OM-MU': 'Musandam', 'OM-BS': 'North Al Batinah', 'OM-SS': 'North Ash Sharqiyah', 'OM-ZU': 'Dhofar',
  'BH-13': 'Capital', 'BH-14': 'Southern', 'BH-15': 'Muharraq', 'BH-17': 'Northern',
  'DE-BW': 'Baden-Württemberg', 'DE-BY': 'Bavaria', 'DE-HE': 'Hesse', 'DE-NI': 'Lower Saxony', 'DE-NW': 'North Rhine-Westphalia', 'DE-RP': 'Rhineland-Palatinate',
  'DE-SN': 'Saxony', 'DE-ST': 'Saxony-Anhalt', 'DE-TH': 'Thuringia', 'DE-MV': 'Mecklenburg-Western Pomerania',
  'MY-07': 'Penang', 'MY-14': 'Kuala Lumpur', 'MY-15': 'Labuan', 'MY-16': 'Putrajaya',
};
const fold = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const countries = c1.map((c) => ({ code: c.alpha_2, name: dn.of(c.alpha_2) || c.common_name || c.name }))
  .filter((c) => c.code !== 'AQ' || true);
const byCode = new Map(countries.map((c) => [c.code, c]));
const regions = {};
for (const s of c2) {
  if (s.parent) continue;
  const cc = s.code.slice(0, 2);
  if (!byCode.has(cc)) continue;
  // Indian English drops transliteration macrons (Maharashtra, not Mahārāshtra).
  // Drop bracketed alternates such as "Wales [Cymru GB-CYM]".
  const raw = ENGLISH[s.code] ?? s.name.replace(/\s*\[[^\]]*\]\s*$/, '');
  const name = cc === 'IN' ? fold(raw) : raw;
  (regions[cc] ||= []).push({ code: s.code, name, type: s.type });
}
let total = 0;
const withRegions = [];
fs.mkdirSync(path.join(root, 'public/data/regions'), { recursive: true });
for (const [cc, list] of Object.entries(regions)) {
  list.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const types = [...new Set(list.map((r) => r.type))];
  fs.writeFileSync(path.join(root, `public/data/regions/${cc}.json`), JSON.stringify({ country: cc, types, regions: list.map((r) => [r.code, r.name]) }));
  total += list.length;
  withRegions.push(cc);
}
countries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
const lines = countries.map((c) => `  ['${c.code}', ${JSON.stringify(c.name)}${regions[c.code] ? ', ' + JSON.stringify(regionLabel(c.code, [...new Set(regions[c.code].map((r) => r.type))])) : ''}],`);
function regionLabel(cc, types) {
  if (cc === 'IN') return 'State / union territory';
  if (cc === 'US') return 'State';
  if (cc === 'GB') return 'Nation';
  if (cc === 'AE') return 'Emirate';
  if (types.length === 1) return types[0];
  if (types.includes('State')) return 'State / region';
  if (types.includes('Province')) return 'Province / region';
  return 'Region';
}
const src = `// Generated from the ISO 3166-1 and ISO 3166-2 tables (Debian iso-codes ${process.argv[3]}).
// Country names are the English names from the Unicode CLDR (Intl.DisplayNames).
// Regions (first-level subdivisions) live in public/data/regions/<CODE>.json and load on demand.
// Regenerate with: node scripts/generate-locations.mjs . <iso-codes version>
/* eslint-disable */

/** [ISO code, English name, label for its first-level regions (only when region data exists)] */
export const COUNTRIES: ReadonlyArray<readonly [string, string, string?]> = [
${lines.join('\n')}
];
`;
fs.writeFileSync(path.join(root, 'src/data/countries.ts'), src);
console.log(countries.length, 'countries;', withRegions.length, 'with regions;', total, 'regions');
