// Sprachwahl über ?lang=en, Standard: Deutsch.
import de from './de.js';
import en from './en.js';

const LANGS = { de, en };
const req = new URLSearchParams(location.search).get('lang');

export const T = LANGS[req] || de;
