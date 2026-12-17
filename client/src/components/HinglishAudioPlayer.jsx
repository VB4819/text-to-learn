import { useEffect, useState } from 'react';
import { Languages, LoaderCircle } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { errorMessage } from '../utils/api';

const VOICES = ['Kore', 'Puck', 'Charon', 'Aoede'];

/** Milestone 10: Hinglish narration via the backend (Gemini translate + TTS). */
export default function HinglishAudioPlayer({ lessonId, lessonTitle }) {
  const api = useApi();
  const [voice, setVoice] = useState(VOICES[0]);
  const [audioUrl, setAudioUrl] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // reset when moving to another lesson, and free the blob URL
  useEffect(() => {
    setAudioUrl(null);
    setTranscript(null);
    setShowTranscript(false);
    setError(null);
  }, [lessonId]);
  useEffect(() => () => audioUrl && URL.revokeObjectURL(audioUrl), [audioUrl]);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const blob = await api.getHinglishAudio(lessonId, voice);
      setAudioUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(await errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function toggleTranscript() {
    if (!transcript) {
      try {
        const { text } = await api.getHinglishText(lessonId);
        setTranscript(text);
      } catch (err) {
        setError(await errorMessage(err));
        return;
      }
    }
    setShowTranscript((s) => !s);
  }

  return (
    <section className="card p-4" aria-label="Hinglish explanation">
      <div className="flex flex-wrap items-center gap-3">
        <Languages className="size-5 text-indigo-500" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Hinglish explanation</p>
          <p className="text-xs text-slate-500">Listen to this lesson explained in Hinglish.</p>
        </div>
        {!audioUrl && (
          <>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              aria-label="Voice"
            >
              {VOICES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <button onClick={generate} disabled={loading} className="btn btn-primary">
              {loading && <LoaderCircle className="size-4 animate-spin" />}
              {loading ? 'Creating audio…' : 'Listen'}
            </button>
          </>
        )}
        <button onClick={toggleTranscript} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          {showTranscript ? 'Hide' : 'Show'} text
        </button>
      </div>

      {audioUrl && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <audio controls autoPlay src={audioUrl} className="w-full flex-1 sm:w-auto" />
          <a href={audioUrl} download={`${lessonTitle}-hinglish.wav`} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Download .wav
          </a>
        </div>
      )}
      {showTranscript && transcript && (
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 whitespace-pre-line dark:bg-slate-800/60">{transcript}</p>
      )}
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </section>
  );
}
