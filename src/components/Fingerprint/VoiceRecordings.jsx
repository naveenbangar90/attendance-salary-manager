import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Copy, Upload, Play, Trash2, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { allClips } from '../../utils/voiceLines.js';
import { loadRecordings, saveRecording, deleteRecording } from '../../utils/voiceStore.js';
import { preview, reloadRecordings } from '../../utils/speech.js';

// Matches a downloaded file to a clip by its file name, ignoring case, spaces and the extension.
const norm = (s) => String(s).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^\p{L}\p{N}]/gu, '');

function scriptFor(clips, company) {
  return [
    `Voice recordings for the ${company || 'shop'} check-in station`,
    '',
    'Make each line below as its own clip on elevenlabs.io (Text to Speech).',
    '- Use the same voice for every clip: a warm, clear, friendly Indian English voice.',
    '- Model: Eleven Multilingual v2. Speed about 0.95. Keep the default stability.',
    '- Say exactly the words given, with no extra words before or after.',
    '- Download each clip as MP3 and save it with the file name shown.',
    '- Then on the check-in screen open "Voice recordings" and click "Add files", or upload each one next to its line.',
    '',
    ...clips.map((c, i) => `${i + 1}. "${c.text}"  →  ${c.fileName}`),
  ].join('\n');
}

// The check-in station's voice recordings, stored on this device. Lists every line to record,
// copies the whole script for ElevenLabs, and takes the downloaded MP3s.
export default function VoiceRecordings({ employees, absentAfter, company }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(new Map());
  const [msg, setMsg] = useState(null);
  const bulkRef = useRef(null);
  const oneRef = useRef(null);
  const target = useRef(null);

  const clips = useMemo(
    () => allClips([...employees].sort((a, b) => a.name.localeCompare(b.name)), { absentAfter }),
    [employees, absentAfter],
  );
  const refresh = useCallback(async () => {
    setSaved(await loadRecordings().catch(() => new Map()));
    reloadRecordings();
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const stateOf = (c) => {
    const r = saved.get(c.id);
    return !r ? 'missing' : r.text === c.text ? 'ok' : 'outdated';
  };
  const done = clips.filter((c) => stateOf(c) === 'ok').length;

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg({ ok: true, text: `${what} copied.` });
    } catch {
      setMsg({ ok: false, text: 'Could not copy — select the text and copy it by hand.' });
    }
  };

  const addFiles = async (files) => {
    const byName = new Map(clips.map((c) => [norm(c.fileName), c]));
    let added = 0;
    const unknown = [];
    for (const f of files) {
      const c = byName.get(norm(f.name));
      if (!c) { unknown.push(f.name); continue; }
      await saveRecording(c.id, f, c.text);
      added++;
    }
    await refresh();
    setMsg(unknown.length
      ? { ok: added > 0, text: `Added ${added}. Not matched (rename to a listed file name, or upload next to its line): ${unknown.join(', ')}` }
      : { ok: true, text: `Added ${added} recording${added === 1 ? '' : 's'}.` });
  };

  const addOne = async (file) => {
    const c = target.current;
    if (!file || !c) return;
    await saveRecording(c.id, file, c.text);
    await refresh();
    setMsg({ ok: true, text: `Saved "${c.text}"` });
  };

  const remove = async (c) => {
    await deleteRecording(c.id);
    await refresh();
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full px-4 py-3 flex items-center justify-between text-left">
        <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
          <Mic size={15} className="text-blue-600" /> Voice recordings
          <span className="font-normal text-gray-400">· {done} of {clips.length} recorded on this device</span>
        </span>
        {open ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>

      {open && (
        <div className="border-t border-gray-100 p-4 space-y-3">
          <p className="text-xs text-gray-500">
            Recordings are kept in this browser on this computer and played at check-in. Lines without a recording are
            spoken by the computer's own voice. Keep the MP3 files in a folder as a backup — clearing Chrome's site data
            removes them.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => copy(scriptFor(clips, company), 'Script')}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
              <Copy size={14} /> Copy script for ElevenLabs
            </button>
            <button type="button" onClick={() => bulkRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50">
              <Upload size={14} /> Add files
            </button>
            <input ref={bulkRef} type="file" accept="audio/*" multiple className="hidden"
              onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
            <input ref={oneRef} type="file" accept="audio/*" className="hidden"
              onChange={(e) => { addOne(e.target.files[0]); e.target.value = ''; }} />
          </div>
          {msg && <p className={`text-sm rounded-lg px-3 py-2 ${msg.ok ? 'text-green-700 bg-green-50' : 'text-amber-800 bg-amber-50'}`}>{msg.text}</p>}

          <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
            {clips.map((c) => {
              const st = stateOf(c);
              return (
                <li key={c.id} className="px-3 py-2 flex items-center gap-3 text-sm">
                  {st === 'ok' ? <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                    : st === 'outdated' ? <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                    : <span className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-gray-800 truncate">“{c.text}”</p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {c.fileName}{st === 'outdated' && <span className="text-amber-700"> · words changed — record again</span>}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button type="button" title="Copy text" onClick={() => copy(c.text, 'Line')} className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Copy size={14} /></button>
                    <button type="button" title="Upload recording" onClick={() => { target.current = c; oneRef.current?.click(); }}
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Upload size={14} /></button>
                    {saved.get(c.id) && (
                      <>
                        <button type="button" title="Play" onClick={() => preview(saved.get(c.id).blob)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Play size={14} /></button>
                        <button type="button" title="Delete recording" onClick={() => remove(c)} className="p-1.5 rounded hover:bg-red-50 text-red-500"><Trash2 size={14} /></button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
