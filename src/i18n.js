// French and English. French is written in the code; src/en.js holds the English.
//   html`<p>Bonjour ${name}</p>`   the fixed text is translated by itself, never what the customer or the owner typed
//   tr('Bonjour') or tr`Bonjour ${name}`   everywhere else
import { AsyncLocalStorage } from 'node:async_hooks';
import { html as plain, raw } from 'hono/html';
import { EN } from './en.js';

const store = new AsyncLocalStorage();
export const LANGS = { fr: 'Français', en: 'English' };
export const lang = () => store.getStore()?.lang || 'fr';
export const place = () => store.getStore() || {};
export const withLang = (l, fn, more = {}) => store.run({ lang: l === 'en' ? 'en' : 'fr', ...more }, fn);
export const pl = n => lang() === 'en' ? n !== 1 : n > 1; // "0 customers", but "0 client"
export const missing = new Set(); // sentences without English, for the tests
const find = k => { const e = EN.get(k) ?? EN.get(k.replace(/\u00a0/g, ' ')); if (e === undefined && /[a-zà-ÿ]{2}/i.test(k.replace(/\{\d+\}/g, ''))) missing.add(k); return e; };

export function tr(text, ...values) {
  const list = Array.isArray(text), key = list ? text.reduce((a, s, i) => `${a}{${i - 1}}${s}`) : String(text ?? '');
  const out = lang() === 'en' ? find(key) ?? key : key;
  return list ? out.replace(/\{(\d+)\}/g, (_, i) => values[i]) : out;
}

// Splits the fixed part of a page into sentences: text between tags, and the attributes people read.
const HOLE = /\uE000(\d+)\uE001/g, ATTR = / (placeholder|aria-label|alt|title|data-confirm|data-text|data-yes)="([^"]*)"/g;
export function sentences(strings, each) {
  const all = strings.reduce((a, s, i) => `${a}\uE000${i - 1}\uE001${s}`);
  const one = text => {
    const [, a, mid, b] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text), holes = [...mid.matchAll(HOLE)].map(m => m[0]); let i = 0;
    const found = mid && each(mid.replace(/\s+/g, ' ').replace(HOLE, () => `{${i++}}`));
    return found == null || found === '' ? text : a + found.replace(/\{(\d+)\}/g, (m, n) => holes[n] ?? m) + b;
  };
  return all.replace(/<[^>]*>|[^<]+/g, x => x[0] === '<' ? x.replace(ATTR, (_, k, v) => ` ${k}="${one(v)}"`) : one(x));
}
// Two flags, on every screen. The name of the language is read by screen readers.
const flag = (k, name) => plain`<img src="/public/flag-${k}.svg" alt="${name}" width="33" height="22">`;
export const switcher = () => plain`<nav class="langs" aria-label="Langue / Language">${Object.entries(LANGS).map(([k, name]) => k === lang() ? plain`<b aria-current="true" lang="${k}" title="${name}">${flag(k, name)}</b>` : plain`<a href="/langue/${k}?de=${encodeURIComponent(place().back || '/')}" lang="${k}" title="${name}">${flag(k, name)}</a>`)}</nav>`;

const cache = new WeakMap();
export function html(strings, ...values) {
  if (lang() !== 'en') return plain(strings, ...values);
  let c = cache.get(strings);
  if (!c) {
    const parts = sentences(strings, find).split(/\uE000(\d+)\uE001/), text = parts.filter((_, i) => i % 2 === 0);
    c = { text: Object.assign(text, { raw: text }), order: parts.filter((_, i) => i % 2).map(Number) }; cache.set(strings, c);
  }
  return plain(c.text, ...c.order.map(i => values[i]));
}
export { raw };

// Dates and money in the right language, always Paris time.
const zone = { timeZone: 'Europe/Paris' };
export const dates = options => { const f = { fr: new Intl.DateTimeFormat('fr-FR', { ...zone, ...options }), en: new Intl.DateTimeFormat('en-GB', { ...zone, ...options }) }; return { format: x => lang() === 'en' ? f.en.format(x) : f.fr.format(x).replace(/^1 (?=[a-zéû])/, '1er ') }; };
export const money = (cents, digits) => new Intl.NumberFormat(lang() === 'en' ? 'en-IE' : 'fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(cents / 100);
