import React from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AmbientSoundId } from '../types';

interface ControlBarProps {
  visible: boolean;
  isFavorite: boolean;
  soundId: AmbientSoundId;
  minimalMode: boolean;
  isFullscreen: boolean;
  sceneTitle: string;
  onPrev: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
  onToggleSound: () => void;
  onToggleMinimal: () => void;
  onOpenPrayer: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  visible,
  isFavorite,
  soundId,
  minimalMode,
  isFullscreen,
  sceneTitle,
  onPrev,
  onNext,
  onToggleFavorite,
  onToggleSound,
  onToggleMinimal,
  onOpenPrayer,
  onOpenSettings,
  onToggleFullscreen,
}) => {
  const isMuted = soundId === 'off';

  return (
    <footer
      className={`fixed inset-x-0 bottom-0 z-20 flex flex-col items-center justify-between gap-3 px-5 pb-5 pt-8 transition-opacity duration-500 sm:flex-row sm:px-8 sm:pb-7 ${
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Subtle scene caption on desktop */}
      <div className="hidden text-xs tracking-wide text-stone-200/75 sm:block">
        <span>{sceneTitle}</span>
      </div>

      {/* Centered quiet controls */}
      <div
        className="flex max-w-[calc(100vw-24px)] items-center gap-0.5 rounded-full border border-white/14 bg-slate-950/55 p-1 shadow-lg backdrop-blur-xl sm:gap-1 sm:p-1.5"
        role="toolbar"
        aria-label="Controles do ambiente"
      >
        <IconButton onClick={onPrev} label="Trecho anterior">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <IconButton onClick={onNext} label="Próximo trecho">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </IconButton>

        <span className="mx-0.5 h-4 w-px bg-white/15 sm:h-5" aria-hidden="true" />

        <IconButton
          onClick={onToggleFavorite}
          label={isFavorite ? 'Remover dos salvos' : 'Salvar trecho'}
          active={isFavorite}
        >
          <Bookmark
            className="h-4 w-4"
            fill={isFavorite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </IconButton>

        <IconButton
          onClick={onToggleSound}
          label={isMuted ? 'Ativar som ambiente' : 'Silenciar som ambiente'}
          active={!isMuted}
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </IconButton>

        <IconButton
          onClick={onToggleMinimal}
          label={minimalMode ? 'Mostrar versículo' : 'Modo apenas relógio'}
          active={minimalMode}
        >
          {minimalMode ? (
            <Eye className="h-4 w-4" aria-hidden="true" />
          ) : (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          )}
        </IconButton>

        <span className="mx-0.5 h-4 w-px bg-white/15 sm:h-5" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenPrayer}
          aria-label="Momento de oração"
          title="Momento de oração"
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap text-stone-100 transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-9 sm:px-3"
        >
          <Timer className="h-3.5 w-3.5 shrink-0 text-amber-200" aria-hidden="true" />
          <span className="hidden sm:inline">Oração</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir ajustes"
          title="Ajustes"
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap text-stone-100 transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-9 sm:px-3"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Ajustes</span>
        </button>

        <IconButton
          onClick={onToggleFullscreen}
          label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        >
          {isFullscreen ? (
            <Minimize2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          )}
        </IconButton>
      </div>

      {/* Right spacer / quiet hint */}
      <div className="hidden text-xs text-stone-200/60 sm:block">
        <span>Pausa &amp; Esperança</span>
      </div>
    </footer>
  );
};

interface IconButtonProps {
  onClick: () => void;
  label: string;
  active?: boolean;
  children: React.ReactNode;
}

const IconButton: React.FC<IconButtonProps> = ({ onClick, label, active = false, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-9 sm:w-9 ${
      active
        ? 'bg-amber-200/20 text-amber-200'
        : 'text-stone-200 hover:bg-white/12 hover:text-white'
    }`}
  >
    {children}
  </button>
);
