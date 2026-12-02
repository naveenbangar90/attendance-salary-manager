// What the check-in station shows and says for each scan outcome (see applyScan in
// attendanceRules.js). Shared by the owner's check-in page and the check-in-only login.
// `clips` are the recordings to play (voiceLines.js); the browser's voice says them if any is missing.

import { CHECKOUT_MIN_GAP_MIN } from '../../utils/attendanceRules.js';
import { messageClips } from '../../utils/voiceLines.js';

const line = (kind, employee, times) => ({ clips: messageClips(kind, employee, times) });

// `times` are that employee's rule times ({ lateAfter, earlyLeaveBefore, absentAfter }, timesFor).
export function scanMessage(kind, { employeeId, name, checkIn, checkOut, status, late, earlyLeave }, times, score) {
  const match = score != null ? ` · match score ${Math.round(score)}` : '';
  const say = (k) => line(k, { id: employeeId, name }, times);
  switch (kind) {
    case 'checked_in':
      return late
        ? { tone: 'warn', title: `Welcome, ${name} — late`, detail: `Checked in at ${checkIn} (after ${times.lateAfter}) · ${status}${match}`, ...say('welcome_late') }
        : { tone: 'ok', title: `Welcome, ${name}`, detail: `Checked in at ${checkIn} · ${status}${match}`, ...say('welcome') };
    case 'after_cutoff':
      return status === 'Absent'
        ? { tone: 'warn', title: `${name}, marked Absent today`, detail: `Checked in at ${checkIn}, after ${times.absentAfter}. Ask the owner if this is wrong.`, ...say('after_cutoff') }
        : { tone: 'ok', title: `Welcome, ${name}`, detail: `Checked in at ${checkIn} · ${status}${match}`, ...say('welcome') };
    case 'checked_out':
      return earlyLeave
        ? { tone: 'warn', title: `Goodbye, ${name} — left early`, detail: `Checked out at ${checkOut}, before ${times.earlyLeaveBefore} · marked ${status}`, ...say('goodbye_early') }
        : { tone: 'ok', title: `Goodbye, ${name}`, detail: `Checked in ${checkIn} · checked out ${checkOut}`, ...say('goodbye') };
    case 'already':
      return { tone: 'info', title: `${name}, you're already checked in`, detail: `Checked in at ${checkIn}. To check out, scan again at least ${CHECKOUT_MIN_GAP_MIN} minutes later.`, ...say('already') };
    default:
      return { tone: 'warn', title: 'Fingerprint belongs to an inactive or deleted employee', detail: name || '', ...line('inactive') };
  }
}

// The station's own messages (no employee).
export const stationLine = (kind) => line(kind);
