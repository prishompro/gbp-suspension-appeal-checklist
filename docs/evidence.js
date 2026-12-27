// Compares a document with the profile and writes the appeal note. No page code here.
const SHORT = {
  street: 'st', avenue: 'ave', av: 'ave', road: 'rd', boulevard: 'blvd', drive: 'dr', lane: 'ln', court: 'ct', place: 'pl', terrace: 'ter', circle: 'cir', parkway: 'pkwy', highway: 'hwy', trafficway: 'trfy', square: 'sq',
  suite: 'ste', unit: 'ste', apartment: 'apt', floor: 'fl', building: 'bldg', north: 'n', south: 's', east: 'e', west: 'w', northeast: 'ne', northwest: 'nw', southeast: 'se', southwest: 'sw',
  missouri: 'mo', kansas: 'ks', and: '&', company: 'co', incorporated: 'inc', corporation: 'corp', limited: 'ltd',
};
const LEGAL = new Set(['llc', 'inc', 'ltd', 'corp', 'co', 'pllc', 'pc', 'lp', 'llp']);

const tidy = (s) => s.trim().replace(/\s+/g, ' ');
export function words(s) {
  return tidy(s)
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\b(\d{5})-\d{4}\b/g, '$1')
    .replace(/\b(united states( of america)?|usa|u\.s\.a\.)(?=\W*$)/, '')
    .replace(/['’.]/g, '')
    .replace(/#\s*/g, ' ste ')
    .replace(/&/g, ' & ')
    .split(/[^a-z0-9&]+/).filter(Boolean)
    .map((w) => SHORT[w] ?? w);
}
function minus(a, b) {
  const left = [...b];
  return a.filter((w) => {
    const i = left.indexOf(w);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
}

// same: identical. style: only spelling, order or punctuation. legal: only LLC and the like. different: real difference.
export function compare(profile, doc) {
  if (!tidy(profile) || !tidy(doc)) return { result: 'empty', missing: [], extra: [] };
  if (tidy(profile) === tidy(doc)) return { result: 'same', missing: [], extra: [] };
  const p = words(profile);
  const d = words(doc);
  const missing = minus(p, d);
  const extra = minus(d, p);
  const all = [...missing, ...extra];
  const result = !all.length ? 'style' : all.every((w) => LEGAL.has(w)) ? 'legal' : 'different';
  return { result, missing, extra };
}

export function note({ name = '', address = '', about = '', wrong = '', changed = '', docs = [] }) {
  const out = [];
  const stop = (s) => (/[.!?]$/.test(tidy(s)) ? tidy(s) : `${tidy(s)}.`);
  if (tidy(name)) out.push(`Business: ${tidy(name)}${tidy(address) ? `\nAddress: ${tidy(address)}` : ''}`);
  if (tidy(about)) out.push(stop(about));
  if (tidy(wrong)) out.push(`What was wrong: ${stop(wrong)}`);
  if (tidy(changed)) out.push(`What we changed: ${stop(changed)}`);
  if (docs.length) {
    out.push(`Attached:\n${docs.map((d) => `- ${d.type}`).join('\n')}`);
    const good = (x) => x === 'same' || x === 'style';
    if (docs.every((d) => good(compare(name, d.name).result) && good(compare(address, d.address).result))) out.push('The name and address on each document match the profile.');
  }
  if (!out.length) return '';
  out.push('Please review the profile again.');
  return out.join('\n\n');
}
