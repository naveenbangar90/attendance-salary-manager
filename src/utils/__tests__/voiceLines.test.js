import { describe, it, expect } from 'vitest';
import { messageClips, messageText, allClips, spokenTime } from '../voiceLines.js';

const naveen = { id: 'e1', name: 'Naveen' };

describe('voiceLines', () => {
  it('speaks times the way people say them', () => {
    expect(spokenTime('14:00')).toBe('2 PM');
    expect(spokenTime('09:15')).toBe('9:15 AM');
  });

  it('a message is the person\'s clip followed by a shared one', () => {
    const late = messageClips('welcome_late', naveen);
    expect(late.map((c) => c.id)).toEqual(['welcome:e1', 'late']);
    expect(messageText(late)).toBe('Welcome, Naveen. You are late today.');
    expect(messageText(messageClips('goodbye_early', naveen))).toBe('Goodbye, Naveen. Early leave, marked half day.');
    expect(messageText(messageClips('after_cutoff', naveen, { absentAfter: '14:00' }))).toBe('You came after 2 PM. Today is marked absent.');
    expect(messageClips('press_again').map((c) => c.id)).toEqual(['press_again']);
    expect(messageClips('nope', naveen)).toEqual([]);
  });

  it('lists 2 recordings per employee plus the shared ones, with file names', () => {
    const clips = allClips([naveen, { id: 'e2', name: 'Asha Rani' }], { absentAfter: '14:00' });
    expect(clips).toHaveLength(9 + 4);
    expect(clips.find((c) => c.id === 'goodbye:e2')).toMatchObject({ text: 'Goodbye, Asha Rani.', fileName: 'Asha Rani - goodbye.mp3' });
    expect(clips.find((c) => c.id === 'late').fileName).toBe('everyone - late.mp3');
  });
});
