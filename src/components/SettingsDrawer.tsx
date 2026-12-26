import React, { useEffect } from 'react';
import {
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Download,
  Image as ImageIcon,
  Pause,
  Play,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CREATION_SCENES, SUNSET_PRESETS } from '../data/content';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type {
  AmbientSoundId,
  AppSettings,
  ContentMode,
  DevotionalItem,
  SettingsTab,
} from '../types';
import { getCategoryLabel } from '../utils/sabbath';

interface SettingsDrawerProps {
  open: boolean;
  activeTab: SettingsTab;
  settings: AppSettings;
  favorites: DevotionalItem[];
  onClose: () => void;
  onTabChange: (tab: SettingsTab) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSelectFavorite: (item: DevotionalItem) => void;
  onRemoveFavorite: (id: string) => void;
  onTogglePauseRotation: () => void;
  isRotationPaused: boolean;
}

const SOUND_OPTIONS: { id: AmbientSoundId; title: string; detail: string }[] = [
  { id: 'off', title: 'Silêncio', detail: 'Apenas o cenário e a leitura' },
  { id: 'hymn', title: 'Acorde de Hino', detail: 'Harmonia suave e contemplativa' },
  { id: 'rain', title: 'Chuva Suave', detail: 'Ruído tranquilo de fim de tarde' },
  { id: 'wind', title: 'Vento nos Pinheiros', detail: 'Brisa leve pelas montanhas' },
  { id: 'stream', title: 'Riacho Calmo', detail: 'Águas tranquilas em movimento' },
];

const CONTENT_OPTIONS: { id: ContentMode; label: string }[] = [
  { id: 'misto', label: 'Misto' },
  { id: 'versiculo', label: 'Escrituras' },
  { id: 'reflexao', label: 'Reflexões' },
  { id: 'hinario', label: 'Hinário' },
];

const INTERVAL_OPTIONS = [
  { seconds: 15, label: '15s' },
  { seconds: 30, label: '30s' },
  { seconds: 45, label: '45s' },
  { seconds: 60, label: '1 min' },
  { seconds: 300, label: '5 min' },
  { seconds: 0, label: 'Manual' },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  activeTab,
  settings,
  favorites,
  onClose,
  onTabChange,
  onUpdateSettings,
  onSelectFavorite,
  onRemoveFavorite,
  onTogglePauseRotation,
  isRotationPaused,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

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

  if (!open) return null;

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'geral', label: 'Geral', icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'cenas', label: 'Cenas', icon: <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'som', label: 'Som', icon: <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'favoritos', label: 'Salvos', icon: <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  const handleCityChange = (cityId: string) => {
    const preset = SUNSET_PRESETS.find((p) => p.id === cityId);
    if (!preset) return;
    onUpdateSettings({
      presetCityId: cityId,
      fridaySunset: preset.fridaySunset,
      saturdaySunset: preset.saturdaySunset,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Ajustes de Pausa e Esperança"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Fechar painel de ajustes"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-200"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-[400px] flex-col border-l border-white/10 bg-[#0d1118]/94 text-stone-100 shadow-2xl backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-tight text-stone-50">Ajustes</h2>
            <p className="mt-0.5 text-xs text-stone-400">Personalize seu momento de descanso</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ajustes"
            className="flex h-10 w-10 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Navigation Tabs */}
        <div
          className="grid grid-cols-4 gap-1 border-b border-white/10 px-4 py-2.5"
          role="tablist"
          aria-label="Seções de ajustes"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isActive
                    ? 'bg-amber-200/15 text-amber-200'
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-100'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="drawer-scroll flex-1 overflow-y-auto px-6 py-5">
          {activeTab === 'geral' && (
            <div className="space-y-7">
              {/* Conteúdo exibido */}
              <section className="space-y-3">
                <h3 className="text-xs font-medium text-stone-400">Conteúdo em destaque</h3>
                <div className="grid grid-cols-2 gap-2">
                  {CONTENT_OPTIONS.map((option) => {
                    const active = settings.contentMode === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => onUpdateSettings({ contentMode: option.id })}
                        className={`flex min-h-[40px] items-center justify-center rounded-lg border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          active
                            ? 'border-amber-300/60 bg-amber-200/12 font-medium text-amber-100'
                            : 'border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Rotação */}
              <section className="space-y-3 border-t border-white/10 pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium text-stone-400">Troca automática</h3>
                  <button
                    type="button"
                    onClick={onTogglePauseRotation}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 transition-colors hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    {isRotationPaused ? (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retomar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pausar</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {INTERVAL_OPTIONS.map((item) => {
                    const active = settings.rotationSeconds === item.seconds;
                    return (
                      <button
                        key={item.seconds}
                        type="button"
                        onClick={() => onUpdateSettings({ rotationSeconds: item.seconds })}
                        className={`min-h-[38px] rounded-lg border px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          active
                            ? 'border-amber-300/60 bg-amber-200/12 text-amber-100'
                            : 'border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Relógio */}
              <section className="space-y-3 border-t border-white/10 pt-6">
                <div className="flex items-center gap-2 text-xs font-medium text-stone-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Relógio e tela</span>
                </div>
                <div className="space-y-2.5">
                  <ToggleRow
                    label="Formato 24 horas"
                    checked={settings.use24h}
                    onChange={(use24h) => onUpdateSettings({ use24h })}
                  />
                  <ToggleRow
                    label="Exibir segundos"
                    checked={settings.showSeconds}
                    onChange={(showSeconds) => onUpdateSettings({ showSeconds })}
                  />
                  <ToggleRow
                    label="Contagem para o Sábado"
                    checked={settings.showSabbathCountdown}
                    onChange={(showSabbathCountdown) => onUpdateSettings({ showSabbathCountdown })}
                  />
                  <ToggleRow
                    label="Modo mínimo (apenas hora)"
                    checked={settings.minimalMode}
                    onChange={(minimalMode) => onUpdateSettings({ minimalMode })}
                  />
                  <ToggleRow
                    label="Proteção de tela (deslocamento sutil)"
                    checked={settings.oledDrift}
                    onChange={(oledDrift) => onUpdateSettings({ oledDrift })}
                  />
                </div>
              </section>

              {/* Pôr do Sol do Sábado */}
              <section className="space-y-3 border-t border-white/10 pt-6">
                <h3 className="text-xs font-medium text-stone-400">Pôr do sol para o Sábado</h3>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="city-preset" className="mb-1.5 block text-xs text-stone-300">
                      Referência aproximada da cidade
                    </label>
                    <select
                      id="city-preset"
                      value={settings.presetCityId}
                      onChange={(e) => handleCityChange(e.target.value)}
                      className="h-10 w-full rounded-lg border border-white/15 bg-white/[0.06] px-3 text-sm text-stone-100 focus:border-amber-300/70 focus:outline-none"
                    >
                      {SUNSET_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id} className="bg-slate-900 text-stone-100">
                          {preset.city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="fri-sunset" className="mb-1 block text-xs text-stone-300">
                        Sexta-feira
                      </label>
                      <input
                        id="fri-sunset"
                        type="time"
                        value={settings.fridaySunset}
                        onChange={(e) =>
                          onUpdateSettings({ fridaySunset: e.target.value, presetCityId: 'custom' })
                        }
                        className="h-10 w-full rounded-lg border border-white/15 bg-white/[0.06] px-3 text-sm tabular-nums text-stone-100 focus:border-amber-300/70 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="sat-sunset" className="mb-1 block text-xs text-stone-300">
                        Sábado
                      </label>
                      <input
                        id="sat-sunset"
                        type="time"
                        value={settings.saturdaySunset}
                        onChange={(e) =>
                          onUpdateSettings({ saturdaySunset: e.target.value, presetCityId: 'custom' })
                        }
                        className="h-10 w-full rounded-lg border border-white/15 bg-white/[0.06] px-3 text-sm tabular-nums text-stone-100 focus:border-amber-300/70 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Instalar no computador */}
              {!isInstalled && (
                <section className="space-y-3 border-t border-white/10 pt-6">
                  <h3 className="text-xs font-medium text-stone-400">Aplicativo no computador</h3>
                  {isInstallable ? (
                    <>
                      <p className="text-xs leading-relaxed text-stone-300">
                        Instale em janela própria na área de trabalho do Windows para abrir com um clique e usar offline.
                      </p>
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-amber-200 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-300"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Instalar como app no PC</span>
                      </button>
                    </>
                  ) : isIOS ? (
                    <p className="text-xs leading-relaxed text-stone-400">
                      No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-stone-400">
                      Abra o link publicado no Chrome ou Edge e clique no ícone de instalação na barra de endereço para adicionar um atalho em janela própria (funciona offline).
                    </p>
                  )}
                </section>
              )}
            </div>
          )}

          {activeTab === 'cenas' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-stone-400">Escolha uma paisagem da Criação</p>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ sceneMode: 'auto' })}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    settings.sceneMode === 'auto'
                      ? 'bg-amber-200/18 text-amber-100'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  Alternar cenas
                </button>
              </div>

              <div className="space-y-3">
                {CREATION_SCENES.map((scene) => {
                  const selected = settings.sceneMode === scene.id;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => onUpdateSettings({ sceneMode: scene.id })}
                      className={`group relative flex w-full items-center gap-3.5 rounded-xl border p-2 text-left transition-all focus-visible:outline-2 focus-visible:outline-amber-300 ${
                        selected
                          ? 'border-amber-300/70 bg-amber-200/10'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div
                        className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg"
                        style={{ background: scene.fallbackGradient }}
                      >
                        <img
                          src={scene.imageUrl}
                          alt={scene.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-stone-100">
                            {scene.title}
                          </span>
                          {selected && (
                            <Check className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-stone-400">
                          {scene.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <section className="space-y-2.5 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="brightness-slider" className="text-stone-300">
                    Luminosidade da tela
                  </label>
                  <span className="tabular-nums text-stone-400">
                    {Math.round(settings.brightness * 100)}%
                  </span>
                </div>
                <input
                  id="brightness-slider"
                  type="range"
                  min={0.35}
                  max={1}
                  step={0.05}
                  value={settings.brightness}
                  onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-amber-300"
                />
                <p className="text-xs text-stone-500">
                  Reduza o brilho à noite para descanso visual ou uso em segundo monitor.
                </p>
              </section>
            </div>
          )}

          {activeTab === 'som' && (
            <div className="space-y-6">
              <p className="text-xs text-stone-400">
                Paisagens sonoras suaves geradas no próprio navegador, sem precisar de internet.
              </p>

              <div className="space-y-2.5">
                {SOUND_OPTIONS.map((option) => {
                  const active = settings.soundId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onUpdateSettings({ soundId: option.id })}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                        active
                          ? 'border-amber-300/70 bg-amber-200/12'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-stone-100">{option.title}</div>
                        <div className="mt-0.5 text-xs text-stone-400">{option.detail}</div>
                      </div>
                      {option.id === 'off' ? (
                        <VolumeX
                          className={`h-4 w-4 shrink-0 ${active ? 'text-amber-200' : 'text-stone-500'}`}
                          aria-hidden="true"
                        />
                      ) : (
                        <Volume2
                          className={`h-4 w-4 shrink-0 ${active ? 'text-amber-200' : 'text-stone-500'}`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <section className="space-y-2.5 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="volume-slider" className="text-stone-300">
                    Volume
                  </label>
                  <span className="tabular-nums text-stone-400">
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
                <input
                  id="volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={settings.volume}
                  onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-amber-300"
                />
              </section>
            </div>
          )}

          {activeTab === 'favoritos' && (
            <div className="space-y-4">
              {favorites.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-6 py-12 text-center">
                  <Bookmark className="mb-3 h-6 w-6 text-stone-500" aria-hidden="true" />
                  <p className="text-sm font-medium text-stone-200">Nenhum trecho salvo ainda</p>
                  <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-stone-400">
                    Clique no ícone de marcador na barra inferior para guardar versículos e reflexões.
                  </p>
                </div>
              ) : (
                favorites.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-white/20"
                  >
                    <p className="font-serif text-base leading-relaxed text-stone-100">
                      “{item.text}”
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-stone-400">
                      <span className="truncate">
                        {item.reference} · {getCategoryLabel(item.category)}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectFavorite(item)}
                          aria-label={`Mostrar ${item.reference}`}
                          className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-amber-200 transition-colors hover:bg-amber-200/15 focus-visible:outline-2 focus-visible:outline-amber-300"
                        >
                          <span>Exibir</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(item.id)}
                          aria-label={`Remover ${item.reference} dos salvos`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-stone-400 transition-colors hover:bg-white/10 hover:text-stone-100 focus-visible:outline-2 focus-visible:outline-amber-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer keyboard legend */}
        <div className="border-t border-white/10 px-6 py-3.5 text-xs text-stone-500">
          Atalhos: Espaço (próximo) · Setas (cena) · M (som) · F (tela cheia)
        </div>
      </aside>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, checked, onChange }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[40px] w-full items-center justify-between gap-4 rounded-lg px-1 py-1 text-left text-sm text-stone-200 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300"
    >
      <span>{label}</span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? 'bg-amber-300' : 'bg-white/20'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-slate-950 transition-transform duration-200 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
};
