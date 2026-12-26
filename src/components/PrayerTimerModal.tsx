import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { ambientAudio } from '../utils/ambientAudio';
import { formatTimerRemaining } from '../utils/sabbath';

interface PrayerTimerModalProps {
  open: boolean;
  onClose: () => void;
}

const DURATION_PRESETS = [
  { minutes: 3, label: '3 min' },
  { minutes: 5, label: '5 min' },
  { minutes: 10, label: '10 min' },
  { minutes: 15, label: '15 min' },
  { minutes: 20, label: '20 min' },
];

export const PrayerTimerModal: React.FC<PrayerTimerModalProps> = ({ open, onClose }) => {
  const [selectedMinutes, setSelectedMinutes] = useState(5);
  const [remainingSeconds, setRemainingSeconds] = useState(5 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          setCompleted(true);
          ambientAudio.playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  if (!open) return null;

  const selectPreset = (minutes: number) => {
    setSelectedMinutes(minutes);
    setRemainingSeconds(minutes * 60);
    setIsRunning(false);
    setCompleted(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setCompleted(false);
    setRemainingSeconds(selectedMinutes * 60);
  };

  const handleToggle = () => {
    if (completed || remainingSeconds === 0) {
      setRemainingSeconds(selectedMinutes * 60);
      setCompleted(false);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Momento de Oração"
    >
      <button
        type="button"
        aria-label="Fechar momento de oração"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-xl transition-opacity duration-200"
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-white/12 bg-[#0e131b]/90 px-8 py-10 text-center text-stone-100 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <p className="text-xs font-medium tracking-wide text-amber-200/85">
          Momento de Oração
        </p>
        <h2 className="mt-2 font-serif text-3xl font-normal text-stone-50">
          {completed ? 'Amém' : isRunning ? 'Silêncio diante de Deus' : 'Separe um instante de paz'}
        </h2>
        <p className="mt-2 max-w-[300px] text-sm leading-relaxed text-stone-400">
          {completed
            ? 'Seu tempo de oração e meditação foi concluído.'
            : '“Aquietai-vos e sabei que eu sou Deus.” — Salmo 46:10'}
        </p>

        {/* Breathing Circle + Countdown */}
        <div className="relative my-9 flex h-48 w-48 items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full border border-amber-200/25 bg-amber-200/[0.04] ${
              isRunning ? 'prayer-breathe-outer' : ''
            }`}
            aria-hidden="true"
          />
          <div
            className={`absolute inset-4 rounded-full border border-amber-200/35 bg-amber-200/[0.05] ${
              isRunning ? 'prayer-breathe-inner' : ''
            }`}
            aria-hidden="true"
          />
          <span
            className="relative font-sans text-4xl font-light tracking-tight text-stone-50 tabular-nums"
            aria-live="polite"
          >
            {formatTimerRemaining(remainingSeconds)}
          </span>
        </div>

        {/* Duration selector */}
        <div className="mb-7 flex flex-wrap items-center justify-center gap-1.5">
          {DURATION_PRESETS.map((preset) => {
            const active = selectedMinutes === preset.minutes;
            return (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => selectPreset(preset.minutes)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  active
                    ? 'bg-amber-200/20 text-amber-100'
                    : 'bg-white/[0.05] text-stone-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-amber-200 px-7 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-amber-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{completed ? 'Recomeçar' : 'Iniciar'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reiniciar cronômetro"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-stone-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
