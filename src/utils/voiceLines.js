// The check-in station's spoken lines. Each message is a short sequence of clips: per person only
// "Welcome, Naveen." and "Goodbye, Naveen." are recorded, and the rest ("You are late today.") is
// recorded once for everyone and played straight after. Recordings are made by hand (e.g. on the
// ElevenLabs website) and stored on the check-in Mac (voiceStore.js); any line without a recording
// is spoken by the browser's own voice instead.

// "14:00" → "2 PM", "14:30" → "2:30 PM"
export const spokenTime = (t) => {
  const [h, m] = String(t || '').split(':').map(Number);
  if (Number.isNaN(h)) return t || '';
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

// Recorded once per employee.
export const NAME_CLIPS = {
  welcome: { label: 'Welcome', text: (name) => `Welcome, ${name}.` },
  goodbye: { label: 'Goodbye', text: (name) => `Goodbye, ${name}.` },
};

// Recorded once for everyone.
export const COMMON_CLIPS = {
  late:           { label: 'Late', text: () => 'You are late today.' },
  early_leave:    { label: 'Early leave', text: () => 'Early leave, marked half day.' },
  already:        { label: 'Already checked in', text: () => 'You are already checked in.' },
  after_cutoff:   { label: 'Came after the cut-off', text: ({ absentAfter }) => `You came after ${spokenTime(absentAfter)}. Today is marked absent.` },
  not_recognised: { label: 'Not recognised', text: () => 'Not recognised. Please try again.' },
  press_again:    { label: 'Press once more', text: () => 'Press once more.' },
  press_firmly:   { label: 'Press firmly', text: () => 'Press more firmly.' },
  save_failed:    { label: 'Could not save', text: () => 'Could not save. Please press again.' },
  inactive:       { label: 'Not active', text: () => 'Not an active employee.' },
};

// Which clips each message plays, in order.
const MESSAGES = {
  welcome: ['welcome'],
  welcome_late: ['welcome', 'late'],
  goodbye: ['goodbye'],
  goodbye_early: ['goodbye', 'early_leave'],
  already: ['already'],
  after_cutoff: ['after_cutoff'],
};

const fileSafe = (s) => String(s).replace(/[^\p{L}\p{N} .-]/gu, '').replace(/\s+/g, ' ').trim();

function clip(id, employee, opts) {
  const named = NAME_CLIPS[id];
  const def = named || COMMON_CLIPS[id];
  const name = String(employee?.name || '').trim();
  return named
    ? { id: `${id}:${employee.id}`, text: def.text(name), label: `${name} — ${def.label}`, fileName: `${fileSafe(name)} - ${id}.mp3` }
    : { id, text: def.text(opts), label: def.label, fileName: `everyone - ${id}.mp3` };
}

// The clips for one message: [{ id, text, label, fileName }]. `employee` = { id, name }.
export function messageClips(kind, employee, opts = {}) {
  return (MESSAGES[kind] || (COMMON_CLIPS[kind] ? [kind] : [])).map((id) => clip(id, employee, opts));
}

// The words of a message, for the screen and the browser's voice.
export const messageText = (clips) => clips.map((c) => c.text).join(' ');

// Every recording the station needs: the common ones, then two per employee.
export function allClips(employees, opts = {}) {
  return [
    ...Object.keys(COMMON_CLIPS).map((id) => clip(id, null, opts)),
    ...employees.flatMap((e) => Object.keys(NAME_CLIPS).map((id) => clip(id, e, opts))),
  ];
}
