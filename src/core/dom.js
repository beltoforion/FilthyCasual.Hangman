// Alle Elemente aus index.html an einer Stelle.
const $ = s => document.querySelector(s);

export const dom = {
  bg: $('#bg'), stage: $('#stage'),
  ui: $('#ui'), actlabel: $('#actlabel'), word: $('#word'), keys: $('#keys'),
  meter: $('#meter'), meterLabel: $('#meter span'), meterBar: $('#meter i'),
  secret: $('#secret'), secretIn: $('#secretIn'), secretBtn: $('#secret button'),
  exit: $('#exit'), outs: $('#outs'), sorry: $('#sorry'), dunno: $('#dunno'),
  dark: $('#dark'), sys: $('#system'), bubble: $('#bubble'), bubbleText: $('#bubble span'),
  card: $('#card'), credits: $('#credits'), end: $('#end'), over: $('#over'),
  boot: $('#boot'), bootText: $('#bootText'), bootNote: $('#bootNote'), start: $('#start'),
  fs: $('#fs'), mute: $('#mute'), version: $('#version'),
};

export function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text != null) e.textContent = text;
  return e;
}

export const hideCursor = on => document.body.classList.toggle('nocursor', on);
export const restart = () => location.reload();
