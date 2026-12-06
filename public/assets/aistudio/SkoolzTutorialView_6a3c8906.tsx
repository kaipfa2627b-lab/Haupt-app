import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Lock,
  Loader2,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SKOOLZ_TUTORIAL_STEPS } from '../data/initialData';
import type { TutorialAudioMode } from '../types/os';
import { SkoolzCharacterStage } from './SkoolzCharacterStage';

interface SkoolzTutorialViewProps {
  onComplete: () => void;
  onClosePopup?: () => void;
  completedPreviously: boolean;
  masterVolume: number;
  wifiAllowed: boolean;
  schoolModeActive: boolean;
  initialAudioMode?: TutorialAudioMode;
  onAudioModeChange?: (mode: TutorialAudioMode) => void;
  onLogError?: (source: string, message: string) => void;
}

const CHARACTER_SPOTS = [
  { index: 0, name: 'Klinge', role: 'Schulmodus', accent: '#7C3AED' },
  { index: 1, name: 'Joint', role: 'CE-Ordner', accent: '#15803D' },
  { index: 2, name: 'Feuerzeug', role: 'KI & Scanner', accent: '#D97706' },
  { index: 3, name: 'Bong', role: 'Control & Watch', accent: '#0284C7' },
];

export const SkoolzTutorialView: React.FC<SkoolzTutorialViewProps> = ({
  onComplete,
  onClosePopup,
  completedPreviously,
  masterVolume,
  wifiAllowed,
  schoolModeActive,
  initialAudioMode = 'sound',
  onAudioModeChange,
  onLogError,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [maxReachedIndex, setMaxReachedIndex] = useState(
    completedPreviously ? SKOOLZ_TUTORIAL_STEPS.length - 1 : 0
  );
  const [audioMode, setAudioMode] = useState<TutorialAudioMode>(initialAudioMode);
  const [modeChosenExplicitly, setModeChosenExplicitly] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoplayNotice, setAutoplayNotice] = useState<string | null>(null);
  const [playbackTrigger, setPlaybackTrigger] = useState(0);

  // Interactive tutorial Q&A pop-up drawer
  const [qaOpen, setQaOpen] = useState(false);
  const [qaInput, setQaInput] = useState('');
  const [qaAnswer, setQaAnswer] = useState<{ speaker: string; text: string } | null>(null);
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioLevelRef = useRef<number>(0);
  const meterRafRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ttsCacheRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const ttsCooldownUntilRef = useRef(0);
  const requestGenRef = useRef(0);
  const silentTimerRef = useRef<number | null>(null);
  const startSentenceRef = useRef(0);

  const volumeRef = useRef(masterVolume);
  const voicesRef = useRef<SpeechSynthesisVoice[]>(
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis.getVoices()
      : []
  );

  const step = SKOOLZ_TUTORIAL_STEPS[stepIndex];
  const isLastStep = stepIndex === SKOOLZ_TUTORIAL_STEPS.length - 1;
  const onlineBlocked = schoolModeActive && !wifiAllowed;

  useEffect(() => {
    volumeRef.current = masterVolume;
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, masterVolume / 100));
    }
  }, [masterVolume]);

  const unlockAudioContext = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
    } catch {
      // Ignore Web Audio lock restrictions
    }
  };

  const stopAllPlayback = useCallback(() => {
    requestGenRef.current += 1;
    audioLevelRef.current = 0;
    if (meterRafRef.current) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = 0;
    }
    if (silentTimerRef.current !== null) {
      window.clearTimeout(silentTimerRef.current);
      silentTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const fetchTtsAudioBase64 = useCallback(
    (cacheKey: string, text: string, voiceName: string, style: string): Promise<string | null> => {
      const existing = ttsCacheRef.current.get(cacheKey);
      if (existing) return existing;

      if (
        onlineBlocked ||
        Date.now() < ttsCooldownUntilRef.current ||
        (typeof navigator !== 'undefined' && !navigator.onLine)
      ) {
        return Promise.resolve(null);
      }

      const promise = fetch('/api/gemini/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName, style }),
      })
        .then(async (res) => {
          if (res.status === 429) {
            ttsCooldownUntilRef.current = Date.now() + 65_000;
            ttsCacheRef.current.delete(cacheKey);
            return null;
          }
          if (!res.ok) {
            ttsCacheRef.current.delete(cacheKey);
            return null;
          }
          const data = (await res.json()) as { audioBase64?: string | null; fallback?: string };
          if (!data.audioBase64 || data.fallback === 'browser-tts') {
            if (data.fallback === 'browser-tts') {
              ttsCooldownUntilRef.current = Date.now() + 65_000;
            }
            ttsCacheRef.current.delete(cacheKey);
            return null;
          }
          return data.audioBase64;
        })
        .catch(() => {
          ttsCacheRef.current.delete(cacheKey);
          return null;
        });

      ttsCacheRef.current.set(cacheKey, promise);
      return promise;
    },
    [onlineBlocked]
  );

  const speakCharacterBrowserFallback = useCallback(
    (sentences: string[], pitch: number, rate: number, gen: number): Promise<void> =>
      new Promise((resolve) => {
        if (requestGenRef.current !== gen) {
          resolve();
          return;
        }

        const fullText = sentences.join(' ');
        const fallbackReadingMs = Math.max(3000, fullText.length * 48);
        if (typeof window === 'undefined') {
          resolve();
          return;
        }
        if (!('speechSynthesis' in window)) {
          silentTimerRef.current = window.setTimeout(resolve, fallbackReadingMs);
          return;
        }

        // A single utterance avoids the audible gaps and clipped consonants caused
        // by cancelling/restarting the system voice for every sentence.
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(fullText);
        utterance.lang = 'de-DE';
        utterance.pitch = Math.max(0.85, Math.min(1.15, pitch));
        utterance.rate = Math.max(0.88, Math.min(1.08, rate));
        utterance.volume = Math.max(0, Math.min(1, volumeRef.current / 100));

        const list =
          voicesRef.current.length > 0
            ? voicesRef.current
            : window.speechSynthesis.getVoices();
        const germanVoice =
          list.find((v) => v.lang.toLowerCase() === 'de-de') ??
          list.find((v) => v.lang.toLowerCase().startsWith('de'));
        if (germanVoice) utterance.voice = germanVoice;

        const sentenceStarts: number[] = [];
        let offset = 0;
        for (const sentence of sentences) {
          sentenceStarts.push(offset);
          offset += sentence.length + 1;
        }

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        utterance.onstart = () => {
          if (requestGenRef.current === gen) setAutoplayNotice(null);
        };
        utterance.onboundary = (event) => {
          if (requestGenRef.current !== gen || typeof event.charIndex !== 'number') return;
          let active = 0;
          for (let i = 0; i < sentenceStarts.length; i++) {
            if (event.charIndex >= sentenceStarts[i]) active = i;
          }
          setSentenceIndex(active);
        };
        utterance.onend = finish;
        utterance.onerror = (event) => {
          if (requestGenRef.current !== gen) {
            finish();
            return;
          }
          if (event.error === 'not-allowed') {
            setAutoplayNotice('Tippe auf „Sprechen“, um den Ton zu starten.');
            finish();
            return;
          }
          silentTimerRef.current = window.setTimeout(finish, fallbackReadingMs);
        };

        window.speechSynthesis.speak(utterance);
      }),
    []
  );

  const playWavWithSentenceTracking = useCallback(
    (
      b64: string,
      sentences: string[],
      startSentenceIdx: number,
      gen: number,
      onFallbackAudioError: () => void
    ): Promise<void> =>
      new Promise((resolve) => {
        if (requestGenRef.current !== gen) {
          resolve();
          return;
        }

        const totalChars = Math.max(
          1,
          sentences.reduce((acc, s) => acc + s.length, 0)
        );
        const startBoundaries: number[] = [];
        let cum = 0;
        for (const s of sentences) {
          startBoundaries.push(cum / totalChars);
          cum += s.length;
        }
        const initialFrac = startBoundaries[startSentenceIdx] ?? 0;

        const audio = new Audio(`data:audio/wav;base64,${b64}`);
        audio.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
        audioRef.current = audio;

        let sourceNode: MediaElementAudioSourceNode | null = null;
        let analyserNode: AnalyserNode | null = null;

        const cleanupAudio = () => {
          audioLevelRef.current = 0;
          if (meterRafRef.current) {
            window.cancelAnimationFrame(meterRafRef.current);
            meterRafRef.current = 0;
          }
          try {
            sourceNode?.disconnect();
            analyserNode?.disconnect();
          } catch {
            // Ignore node disconnect errors
          }
        };

        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            if (!audioCtxRef.current) {
              audioCtxRef.current = new AudioCtx();
            }
            const ctx = audioCtxRef.current;
            if (ctx.state === 'suspended') {
              void ctx.resume();
            }
            sourceNode = ctx.createMediaElementSource(audio);
            analyserNode = ctx.createAnalyser();
            analyserNode.fftSize = 256;
            sourceNode.connect(analyserNode);
            analyserNode.connect(ctx.destination);

            const bins = new Uint8Array(analyserNode.frequencyBinCount);
            const sampleLevel = () => {
              if (
                requestGenRef.current !== gen ||
                !analyserNode ||
                audio.paused ||
                audio.ended
              ) {
                audioLevelRef.current = 0;
                return;
              }
              analyserNode.getByteTimeDomainData(bins);
              let sumSq = 0;
              for (let k = 0; k < bins.length; k++) {
                const v = (bins[k] - 128) / 128;
                sumSq += v * v;
              }
              const rms = Math.sqrt(sumSq / bins.length);
              audioLevelRef.current = Math.min(1, rms * 3.4);
              meterRafRef.current = window.requestAnimationFrame(sampleLevel);
            };
            audio.addEventListener('play', () => {
              if (meterRafRef.current) window.cancelAnimationFrame(meterRafRef.current);
              meterRafRef.current = window.requestAnimationFrame(sampleLevel);
            });
          }
        } catch {
          // Fallback mouth cadence still runs whenever audio plays
        }

        audio.onloadedmetadata = () => {
          if (initialFrac > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = Math.min(audio.duration - 0.1, initialFrac * audio.duration);
          }
        };

        audio.ontimeupdate = () => {
          if (requestGenRef.current !== gen || !Number.isFinite(audio.duration) || audio.duration <= 0) {
            return;
          }
          const progress = audio.currentTime / audio.duration;
          let activeIdx = 0;
          for (let i = 0; i < startBoundaries.length; i++) {
            if (progress >= startBoundaries[i] - 0.015) {
              activeIdx = i;
            }
          }
          setSentenceIndex(activeIdx);
        };

        audio.onplay = () => {
          if (requestGenRef.current === gen) {
            setAutoplayNotice(null);
          }
        };
        audio.onended = () => {
          cleanupAudio();
          resolve();
        };
        audio.onerror = () => {
          cleanupAudio();
          onFallbackAudioError();
          resolve();
        };

        void audio.play().catch(() => {
          cleanupAudio();
          if (requestGenRef.current === gen) {
            setAutoplayNotice('Tippe auf „Sprechen“, um den Ton zu starten.');
          }
          resolve();
        });
      }),
    [audioLevelRef]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const handleVoicesChanged = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
      stopAllPlayback();
    };
  }, [stopAllPlayback]);

  // One cached TTS call per character turn + synced sentence highlighting + instant device voice fallback
  useEffect(() => {
    if (!modeChosenExplicitly) {
      stopAllPlayback();
      return;
    }

    const current = SKOOLZ_TUTORIAL_STEPS[stepIndex];
    if (!current) return;

    stopAllPlayback();
    const gen = requestGenRef.current;
    const startFrom = startSentenceRef.current;
    startSentenceRef.current = 0;

    if (audioMode === 'sound') {
      const speakFallbackSequence = async (fromIdx: number) => {
        if (requestGenRef.current !== gen) return;
        setSentenceIndex(fromIdx);
        await speakCharacterBrowserFallback(
          current.sentences.slice(fromIdx),
          current.pitch,
          current.rate,
          gen
        );
      };

      const runSoundSequence = async () => {
        setIsSpeaking(true);
        setSentenceIndex(startFrom);

        // Fetch full character turn once (reuses cached WAV if user clicked a later sentence)
        const b64 = await fetchTtsAudioBase64(
          current.id,
          current.text,
          current.voiceName,
          current.voiceStyle
        );
        if (requestGenRef.current !== gen) return;

        if (b64) {
          let needsFallback = false;
          await playWavWithSentenceTracking(b64, current.sentences, startFrom, gen, () => {
            needsFallback = true;
          });
          if (needsFallback && requestGenRef.current === gen) {
            await speakFallbackSequence(startFrom);
          }
        } else {
          await speakFallbackSequence(startFrom);
        }

        if (requestGenRef.current === gen) {
          setIsSpeaking(false);
        }
      };

      const startTimer = window.setTimeout(() => {
        if (requestGenRef.current === gen) {
          void runSoundSequence();
        }
      }, 40);

      return () => {
        window.clearTimeout(startTimer);
        stopAllPlayback();
      };
    }

    // Silent reading mode: step through each sentence along a natural reading cadence while character film plays
    const advanceSilentSentence = (idx: number) => {
      if (requestGenRef.current !== gen) return;
      if (idx >= current.sentences.length) {
        setIsSpeaking(false);
        return;
      }
      setIsSpeaking(true);
      setSentenceIndex(idx);
      const readingMs = Math.max(3200, current.sentences[idx].length * 54);
      silentTimerRef.current = window.setTimeout(() => {
        advanceSilentSentence(idx + 1);
      }, readingMs);
    };

    const initSilentTimer = window.setTimeout(() => {
      advanceSilentSentence(startFrom);
    }, 40);

    return () => {
      window.clearTimeout(initSilentTimer);
      stopAllPlayback();
    };
  }, [
    stepIndex,
    audioMode,
    modeChosenExplicitly,
    playbackTrigger,
    fetchTtsAudioBase64,
    playWavWithSentenceTracking,
    speakCharacterBrowserFallback,
    stopAllPlayback,
  ]);

  const handleSelectAudioMode = (nextMode: TutorialAudioMode) => {
    if (nextMode === 'sound') {
      unlockAudioContext();
    }
    stopAllPlayback();
    setIsSpeaking(false);
    setAutoplayNotice(null);
    startSentenceRef.current = 0;
    setSentenceIndex(0);
    setAudioMode(nextMode);
    onAudioModeChange?.(nextMode);
    setModeChosenExplicitly(true);
    setPlaybackTrigger((c) => c + 1);
  };

  const handleReplayCharacter = () => {
    unlockAudioContext();
    stopAllPlayback();
    setIsSpeaking(false);
    setAutoplayNotice(null);
    startSentenceRef.current = 0;
    setSentenceIndex(0);
    if (audioMode !== 'sound') {
      setAudioMode('sound');
      onAudioModeChange?.('sound');
    }
    setModeChosenExplicitly(true);
    setPlaybackTrigger((c) => c + 1);
  };

  const handleJumpToSentence = (idx: number) => {
    if (audioMode === 'sound') {
      unlockAudioContext();
    }
    stopAllPlayback();
    setIsSpeaking(false);
    setAutoplayNotice(null);
    startSentenceRef.current = idx;
    setSentenceIndex(idx);
    setModeChosenExplicitly(true);
    setPlaybackTrigger((c) => c + 1);
  };

  const goToStep = (nextIndex: number) => {
    stopAllPlayback();
    setIsSpeaking(false);
    setAutoplayNotice(null);
    setQaAnswer(null);
    setQaError(null);
    startSentenceRef.current = 0;
    setSentenceIndex(0);
    setStepIndex(nextIndex);
    setMaxReachedIndex((prev) => Math.max(prev, nextIndex));
  };

  const handleNext = () => {
    stopAllPlayback();
    setIsSpeaking(false);
    setAutoplayNotice(null);
    setQaAnswer(null);
    setQaError(null);
    startSentenceRef.current = 0;
    setSentenceIndex(0);
    if (isLastStep) {
      onComplete();
    } else {
      const next = Math.min(SKOOLZ_TUTORIAL_STEPS.length - 1, stepIndex + 1);
      setStepIndex(next);
      setMaxReachedIndex((prev) => Math.max(prev, next));
    }
  };

  const handlePrev = () => {
    stopAllPlayback();
    setIsSpeaking(false);
    setAutoplayNotice(null);
    setQaAnswer(null);
    setQaError(null);
    startSentenceRef.current = 0;
    setSentenceIndex(0);
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const handleAskTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = qaInput.trim();
    if (!q || qaLoading) return;
    if (onlineBlocked) {
      setQaError('WLAN ist im Schulmodus gesperrt.');
      return;
    }

    setQaLoading(true);
    setQaError(null);
    try {
      const res = await fetch('/api/gemini/tutorial-ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          speaker: step.speaker,
          question: q,
        }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        const msg = data.error ?? 'Antwort konnte nicht geladen werden.';
        setQaError(msg);
        onLogError?.('Tutorial-Q&A', msg);
        return;
      }
      setQaAnswer({ speaker: step.speaker, text: data.answer });
      setQaInput('');
      if (audioMode === 'sound') {
        unlockAudioContext();
        stopAllPlayback();
        const gen = requestGenRef.current;
        setIsSpeaking(true);
        const answerText = data.answer;
        void fetchTtsAudioBase64(
          `qa-${step.id}-${q.slice(0, 24)}`,
          answerText,
          step.voiceName,
          step.voiceStyle
        ).then(async (b64) => {
          if (requestGenRef.current !== gen) return;
          if (b64) {
            let fallbackNeeded = false;
            await playWavWithSentenceTracking(b64, [answerText], 0, gen, () => {
              fallbackNeeded = true;
            });
            if (fallbackNeeded && requestGenRef.current === gen) {
              await speakCharacterBrowserFallback([answerText], step.pitch, step.rate, gen);
            }
          } else {
            await speakCharacterBrowserFallback([answerText], step.pitch, step.rate, gen);
          }
          if (requestGenRef.current === gen) {
            setIsSpeaking(false);
          }
        });
      }
    } catch {
      const msg = 'Verbindung zum Tutorial-KI-Dienst fehlgeschlagen.';
      setQaError(msg);
      onLogError?.('Tutorial-Q&A', msg);
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Interaktives Skoolz Tutorial-Popup"
    >
      <div className="tutorial-3d-enter liquid-glass relative my-auto w-full max-w-3xl overflow-hidden rounded-3xl p-4 shadow-2xl sm:p-6">
        {!modeChosenExplicitly ? (
          /* EXPLICIT VOICE QUESTION GATE BEFORE TUTORIAL STARTS */
          <div>
            <div className="flex items-center justify-between pb-3.5">
              <div>
                <h1 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                  Skoolz Einführung
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Klinge, Joint, Feuerzeug, Bong &amp; Ratte warten auf dich
                </p>
              </div>
              {!completedPreviously ? (
                <span
                  title="Pflicht-Einführung beim ersten Start"
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Lock className="h-3 w-3 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                  <span>Pflicht</span>
                </span>
              ) : (
                onClosePopup && (
                  <button
                    type="button"
                    onClick={() => {
                      stopAllPlayback();
                      onClosePopup();
                    }}
                    aria-label="Tutorial-Popup schließen"
                    className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )
              )}
            </div>

            <SkoolzCharacterStage
              spotlightIndex={-1}
              isSpeaking={false}
              audioMode={audioMode}
              audioLevelRef={audioLevelRef}
            />

            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white/95 p-5 text-center dark:border-slate-700/70 dark:bg-slate-900/90">
              <h2 className="text-lg font-bold text-[#0F1E2E] sm:text-xl dark:text-slate-100">
                Willst du das Tutorial laut erklärt bekommen?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                Bei <span className="font-semibold">Ja</span> spricht jeder Charakter seine Sätze in seiner eigenen Filmsequenz mit Stimme. Bei <span className="font-semibold">Nein</span> läuft die Tour ohne Ton zum selber lesen.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectAudioMode('sound')}
                  className="flex items-center justify-center gap-3 rounded-2xl bg-[#1565A0] px-5 py-3.5 text-left text-white shadow-sm transition-colors hover:bg-[#115385]"
                >
                  <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold">Ja</p>
                    <p className="text-[11px] text-sky-100">Laut mit Stimmen erklären</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectAudioMode('silent')}
                  className="flex items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-slate-100/90 px-5 py-3.5 text-left text-[#0F1E2E] transition-colors hover:bg-slate-200/80 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <BookOpenText className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold">Nein</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Ohne Ton zum selber lesen
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVE CHARACTER-BY-CHARACTER FILM SEQUENCE & SPOKEN/READ SENTENCES */
          <div>
            {/* Compact Floating Pop-Up Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full ring-4 ring-white/40 dark:ring-slate-900/50"
                  style={{ backgroundColor: step.accentHex }}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-base font-bold text-[#0F1E2E] sm:text-lg dark:text-slate-100">
                      {step.speaker}
                    </h1>
                    <span className="rounded-md bg-[#1565A0]/12 px-2 py-0.5 text-[11px] font-bold text-[#1565A0] dark:bg-sky-500/20 dark:text-sky-300">
                      {stepIndex + 1}/{SKOOLZ_TUTORIAL_STEPS.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{step.roleSubtitle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Audio Choice Switch */}
                <div
                  role="group"
                  aria-label="Laut erklärt"
                  className="inline-flex rounded-xl border border-slate-200/80 bg-white/85 p-0.5 dark:border-slate-700 dark:bg-slate-900/85"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectAudioMode('sound')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      audioMode === 'sound'
                        ? 'bg-[#1565A0] text-white'
                        : 'text-slate-600 hover:text-[#0F1E2E] dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mit Ton</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectAudioMode('silent')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      audioMode === 'silent'
                        ? 'bg-[#0F1E2E] text-white dark:bg-sky-600'
                        : 'text-slate-600 hover:text-[#0F1E2E] dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ohne Ton</span>
                  </button>
                </div>

                {audioMode === 'sound' && (
                  <button
                    type="button"
                    onClick={handleReplayCharacter}
                    aria-label="Sätze erneut sprechen"
                    title="Sätze erneut sprechen"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-[#0F1E2E] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                    <span className="hidden sm:inline">Sprechen</span>
                  </button>
                )}

                {!completedPreviously ? (
                  <span
                    title="Pflicht-Einführung beim ersten Start"
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Lock className="h-3 w-3 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                    <span>Pflicht</span>
                  </span>
                ) : (
                  onClosePopup && (
                    <button
                      type="button"
                      onClick={() => {
                        stopAllPlayback();
                        onClosePopup();
                      }}
                      aria-label="Tutorial-Popup schließen"
                      className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Dedicated Per-Character Film Sequence running for as long as the character speaks/reads */}
            <SkoolzCharacterStage
              key={step.id}
              spotlightIndex={step.spotlightIndex}
              isSpeaking={isSpeaking}
              audioMode={audioMode}
              audioLevelRef={audioLevelRef}
              activeSentenceIndex={sentenceIndex}
            />

            {/* Synchronized Sentence-by-Sentence Speech Bubble */}
            <div
              key={`${step.id}-${audioMode}`}
              style={{ borderLeftColor: step.accentHex }}
              className="tutorial-step-flip-3d mt-3.5 rounded-2xl border border-slate-200/80 border-l-4 bg-white/92 p-4 dark:border-slate-700/70 dark:bg-slate-900/85"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: step.accentHex }}>
                {step.speaker}
              </p>

              <div className="mt-2 space-y-1.5">
                {step.sentences.map((sentence, idx) => {
                  const isActiveSentence = idx === sentenceIndex;
                  const isPastSentence = idx < sentenceIndex;
                  return (
                    <button
                      key={`${step.id}-sentence-${idx}`}
                      type="button"
                      onClick={() => handleJumpToSentence(idx)}
                      className={`block w-full rounded-xl px-2.5 py-1.5 text-left text-sm leading-relaxed transition-colors sm:text-[15px] ${
                        isActiveSentence
                          ? 'bg-slate-100/95 font-semibold text-[#0F1E2E] dark:bg-slate-800/90 dark:text-white'
                          : isPastSentence
                            ? 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {sentence}
                    </button>
                  );
                })}
              </div>

              {autoplayNotice && audioMode === 'sound' && (
                <p className="mt-2 rounded-lg bg-sky-50 px-3 py-1.5 text-xs text-sky-900 dark:bg-sky-950/60 dark:text-sky-200">
                  {autoplayNotice}
                </p>
              )}

              {/* Optional Compact Q&A Toggle + Character Jumpers */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setQaOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
                >
                  <MessageCircleQuestion className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{qaOpen ? 'Fragefeld schließen' : `Kurze Frage an ${step.speaker}?`}</span>
                </button>

                <div className="flex items-center gap-1">
                  {CHARACTER_SPOTS.map((char) => {
                    const targetStep = char.index + 1;
                    const unlocked = targetStep <= maxReachedIndex;
                    const focused = step.spotlightIndex === char.index;
                    return (
                      <button
                        key={char.name}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => goToStep(targetStep)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                          focused
                            ? 'text-white'
                            : unlocked
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                              : 'cursor-not-allowed bg-slate-100/50 text-slate-300 dark:bg-slate-800/40 dark:text-slate-600'
                        }`}
                        style={focused ? { backgroundColor: char.accent } : undefined}
                      >
                        {char.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {qaOpen && (
                <div className="mt-3 space-y-2">
                  <form onSubmit={handleAskTeam} className="flex gap-2">
                    <input
                      type="text"
                      value={qaInput}
                      onChange={(e) => setQaInput(e.target.value)}
                      placeholder={`Frag ${step.speaker}…`}
                      aria-label="Frage an das Skoolz-Team"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={qaLoading || !qaInput.trim()}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#1565A0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115385] disabled:opacity-50"
                    >
                      {qaLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Fragen</span>
                    </button>
                  </form>
                  {qaError && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">{qaError}</p>
                  )}
                  {qaAnswer && (
                    <p className="rounded-xl bg-slate-100/80 p-2.5 text-xs text-[#0F1E2E] dark:bg-slate-800 dark:text-slate-100">
                      <span className="font-bold text-[#1565A0] dark:text-sky-400">
                        {qaAnswer.speaker}:{' '}
                      </span>
                      {qaAnswer.text}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Pop-Up Footer: 6 Step Dots + Prev/Next */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrev}
                disabled={stepIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Zurück</span>
              </button>

              <div className="flex items-center gap-1.5" aria-label="Fortschritt">
                {SKOOLZ_TUTORIAL_STEPS.map((s, idx) => {
                  const active = idx === stepIndex;
                  const unlocked = idx <= maxReachedIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => goToStep(idx)}
                      aria-label={`Schritt ${idx + 1}: ${s.speaker}`}
                      className={`h-2.5 rounded-full transition-all ${
                        active
                          ? 'w-7 bg-[#1565A0] dark:bg-sky-400'
                          : unlocked
                            ? 'w-2.5 bg-slate-400/70 hover:bg-slate-500 dark:bg-slate-600'
                            : 'w-2.5 cursor-not-allowed bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#115385]"
              >
                {isLastStep ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Fertig &amp; Los</span>
                  </>
                ) : (
                  <>
                    <span>Weiter</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
