// Text-to-speech via the browser's Web Speech API.
let voices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  if (typeof speechSynthesis === 'undefined') return;
  voices = speechSynthesis.getVoices();
}
if (typeof speechSynthesis !== 'undefined') {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

const matches = (v: SpeechSynthesisVoice, prefixes: string[]) =>
  prefixes.some((p) => v.lang.toLowerCase().replace('_', '-').startsWith(p));

export function voiceFor(_lang: 'de' = 'de'): SpeechSynthesisVoice | undefined {
  if (!voices.length) loadVoices();
  const order = [['de-de'], ['de']];
  for (const prefixes of order) {
    const v = voices.find((v) => matches(v, prefixes));
    if (v) return v;
  }
  return undefined;
}

export const ttsAvailable = () => typeof speechSynthesis !== 'undefined';
export const hasNativeVoice = (lang: 'de' = 'de') => !!voiceFor(lang);

let rate = 0.9;
export const setTtsRate = (r: number) => {
  rate = r;
};

export function speak(text: string, lang: 'de' = 'de', opts: { rate?: number; onEnd?: () => void } = {}) {
  if (!ttsAvailable() || !text) return opts.onEnd?.();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = voiceFor(lang);
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'de-DE';
  u.rate = opts.rate ?? rate;
  if (opts.onEnd) {
    u.onend = opts.onEnd;
    u.onerror = opts.onEnd;
  }
  speechSynthesis.speak(u);
}

export const stopSpeaking = () => ttsAvailable() && speechSynthesis.cancel();
