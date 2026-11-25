/** Read-aloud for pre-readers (Explorer stage) via the Web Speech API. */
import { speakable } from './markup';
import { save } from './state';

let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  const vs = window.speechSynthesis?.getVoices() ?? [];
  const prefs = ['Samantha', 'Google US English', 'Karen', 'Moira', 'Microsoft Aria', 'Microsoft Jenny', 'Allison', 'Ava'];
  for (const p of prefs) {
    const v = vs.find((x) => x.name.includes(p));
    if (v) return v;
  }
  return vs.find((v) => v.lang.startsWith('en')) ?? null;
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => (voice = pickVoice());
  voice = pickVoice();
}

export function canSpeak() {
  return typeof window !== 'undefined' && !!window.speechSynthesis;
}

export function say(text: string, force = false) {
  if (!canSpeak()) return;
  if (!force && !save().settings.voice) return;
  const s = speakable(text);
  if (!s) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(s);
  if (voice) u.voice = voice;
  u.rate = 0.95;
  u.pitch = 1.08;
  window.speechSynthesis.speak(u);
}

export function hush() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
