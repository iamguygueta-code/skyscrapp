/* ===== Numerology engine: Pythagorean (Latin) + Gematria (Hebrew, reduced) ===== */
const HEB = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
const HEB_VOW = 'אהוי';
const LAT_VOW = 'AEIOU';
const digitSum = n => String(n).split('').reduce((s, c) => s + +c, 0);
function reduce(n, keepMaster = true) {
  const trail = [n];
  while (n > 9 && !(keepMaster && (n === 11 || n === 22 || n === 33))) { n = digitSum(n); trail.push(n); }
  return { v: n, trail };
}
const KARMIC = [13, 14, 16, 19];
function letterVal(ch) {
  if (HEB[ch]) return { v: reduce(HEB[ch], false).v, heb: true, vowel: HEB_VOW.includes(ch) };
  const c = ch.toUpperCase();
  if (c >= 'A' && c <= 'Z') return { v: ((c.charCodeAt(0) - 65) % 9) + 1, heb: false, vowel: LAT_VOW.includes(c) };
  return null;
}
function nameNumbers(name) {
  const letters = [...name].map(letterVal).filter(Boolean);
  const sum = f => letters.filter(f).reduce((s, l) => s + l.v, 0);
  const all = sum(() => true), vow = sum(l => l.vowel), con = sum(l => !l.vowel);
  const counts = Array(10).fill(0); letters.forEach(l => counts[l.v]++);
  const max = Math.max(...counts.slice(1));
  const strong = max > 0 ? counts.map((c, i) => i).filter(i => i > 0 && counts[i] === max) : [];
  const missing = counts.map((c, i) => i).filter(i => i > 0 && counts[i] === 0);
  const hebrew = letters.some(l => l.heb);
  return { letters: letters.length, expression: reduce(all), soul: reduce(vow), personality: reduce(con), counts, strong, missing, hebrew };
}
function dateNumbers(y, m, d, today = new Date()) {
  const rm = reduce(m).v, rd = reduce(d).v, ry = reduce(digitSum(y)).v;
  const raw = rm + rd + ry;
  const life = reduce(raw);
  const cy = today.getFullYear();
  const pyRaw = reduce(m, false).v + reduce(d, false).v + reduce(digitSum(cy), false).v;
  const personalYear = reduce(pyRaw, false).v;
  const personalMonth = reduce(personalYear + today.getMonth() + 1, false).v;
  const nextYear = reduce(personalYear + 1, false).v;
  return { life, birthday: reduce(d), personalYear, personalMonth, nextYear, year: cy };
}
function fullNumerology(name, y, m, d) {
  const N = nameNumbers(name), D = dateNumbers(y, m, d);
  const maturity = reduce(D.life.v + N.expression.v);
  const karmicDebt = [N.expression, N.soul, N.personality, D.life, D.birthday].flatMap(r => r.trail).filter(x => KARMIC.includes(x));
  return { ...N, ...D, maturity, karmicDebt: [...new Set(karmicDebt)] };
}
if (typeof module !== 'undefined') module.exports = { fullNumerology, reduce };
