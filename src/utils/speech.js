// Spoken check-in messages ("Welcome, Naveen"). Plays the voice recordings saved on this device
// (voiceStore.js); if any clip of a message is missing or outdated, the browser's built-in voice
// says the whole message instead. The on/off choice is kept per device and is not synced.

import { loadRecordings } from './voiceStore.js';
import { messageText } from './voiceLines.js';

const PREF_KEY = 'checkinVoice';

export function voiceEnabled() {
  try { return localStorage.getItem(PREF_KEY) !== 'off'; } catch { return true; }
}

export function setVoiceEnabled(on) {
  try { localStorage.setItem(PREF_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
  if (!on) stopAll();
}

// ── Recordings ───────────────────────────────────────────────────────────────

let recordings = null;  // Promise<Map id -> { blob, text }>, reloaded after changes
const urls = new Map(); // blob -> object URL
let playing = null;

export const reloadRecordings = () => { recordings = loadRecordings().catch(() => new Map()); };

const urlFor = (blob) => {
  if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
  return urls.get(blob);
};

function play(url, turn) {
  return new Promise((resolve, reject) => {
    if (speak.turn !== turn) return resolve();
    playing = new Audio(url);
    playing.onended = resolve;
    playing.onerror = () => reject(new Error('playback failed'));
    playing.play().catch(reject);
  });
}

function stopAll() {
  if (playing) { playing.pause(); playing = null; }
  window.speechSynthesis?.cancel();
}

// ── Browser voice (fallback) ─────────────────────────────────────────────────

// Prefer an Indian English voice, then any English one, then the browser's default.
function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'en-IN')
    || voices.find((v) => v.lang?.startsWith('en') && v.default)
    || voices.find((v) => v.lang?.startsWith('en'))
    || null;
}

function speakWithBrowser(text) {
  if (!text || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice();
  if (voice) { u.voice = voice; u.lang = voice.lang; }
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

// Say a message: `clips` = [{ id, text }] (voiceLines.js messageClips). The latest message wins;
// nothing queues up.
export async function speak(clips) {
  if (!voiceEnabled() || !clips?.length) return;
  stopAll();
  const turn = {};
  speak.turn = turn;
  if (!recordings) reloadRecordings();
  const saved = await recordings;
  const recs = clips.map((c) => saved.get(c.id));
  if (recs.every((r, i) => r && r.text === clips[i].text)) {
    try {
      for (const r of recs) await play(urlFor(r.blob), turn);
      return;
    } catch { /* fall back to the browser's voice */ }
  }
  if (speak.turn === turn) speakWithBrowser(messageText(clips));
}

// Play one recording (the Voice recordings panel's preview).
export async function preview(blob) {
  stopAll();
  const turn = {};
  speak.turn = turn;
  await play(urlFor(blob), turn).catch(() => {});
}
