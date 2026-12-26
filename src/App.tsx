import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sunset } from 'lucide-react';
import { ControlBar } from './components/ControlBar';
import { PrayerTimerModal } from './components/PrayerTimerModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { CREATION_SCENES, DEFAULT_SETTINGS, DEVOTIONAL_ITEMS } from './data/content';
import type { AppSettings, DevotionalItem, SettingsTab } from './types';
import { ambientAudio } from './utils/ambientAudio';
import {
  filterItemsByMode,
  formatClockTime,
  formatPortugueseDate,
  getCategoryLabel,
  getGreetingByHour,
  getNextIndex,
  getSabbathStatus,
} from './utils/sabbath';

const STORAGE_SETTINGS_KEY = 'pausa-esperanca:settings:v1';
const STORAGE_FAVORITES_KEY = 'pausa-esperanca:favorites:v1';
const IDLE_HIDE_MS = 12000;
const SCENE_AUTO_INTERVAL_MS = 90000;

function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [now, setNow] = useState<Date>(() => new Date());

  const [itemIndex, setItemIndex] = useState(0);
  const [isQuoteFading, setIsQuoteFading] = useState(false);
  const [isRotationPaused, setIsRotationPaused] = useState(false);

  const [autoSceneIndex, setAutoSceneIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('geral');
  const [prayerOpen, setPrayerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [driftOffset, setDriftOffset] = useState({ x: 0, y: 0 });

  const idleTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const lastSoundBeforeMuteRef = useRef<AppSettings['soundId']>('hymn');

  // Persist settings and favorites
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  // Keep clock updated every second
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Gentle OLED burn-in drift (shifts slowly every 2 minutes)
  useEffect(() => {
    if (!settings.oledDrift) {
      setDriftOffset({ x: 0, y: 0 });
      return;
    }
    const positions = [
      { x: 0, y: 0 },
      { x: 8, y: -5 },
      { x: -7, y: 6 },
      { x: 5, y: 7 },
      { x: -8, y: -4 },
    ];
    let step = 0;
    const id = window.setInterval(() => {
      step = (step + 1) % positions.length;
      setDriftOffset(positions[step]);
    }, 120000);
    return () => window.clearInterval(id);
  }, [settings.oledDrift]);

  // Sync ambient sound engine
  useEffect(() => {
    if (settings.soundId !== 'off') {
      lastSoundBeforeMuteRef.current = settings.soundId;
    }
    ambientAudio.play(settings.soundId, settings.volume);
  }, [settings.soundId, settings.volume]);

  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  // Filtered devotional items based on user contentMode
  const activeItems = useMemo(
    () => filterItemsByMode(DEVOTIONAL_ITEMS, settings.contentMode),
    [settings.contentMode],
  );

  // Clamp index when content mode changes
  useEffect(() => {
    setItemIndex((prev) => (prev >= activeItems.length ? 0 : prev));
  }, [activeItems.length]);

  const currentItem = activeItems[itemIndex % activeItems.length] ?? DEVOTIONAL_ITEMS[0];

  const favoriteItems = useMemo(
    () =>
      favoriteIds
        .map((id) => DEVOTIONAL_ITEMS.find((item) => item.id === id))
        .filter((item): item is DevotionalItem => Boolean(item)),
    [favoriteIds],
  );

  const isCurrentFavorite = favoriteIds.includes(currentItem.id);

  // Current scene selection
  const currentSceneIndex = useMemo(() => {
    if (settings.sceneMode === 'auto') return autoSceneIndex % CREATION_SCENES.length;
    const found = CREATION_SCENES.findIndex((s) => s.id === settings.sceneMode);
    return found >= 0 ? found : 0;
  }, [settings.sceneMode, autoSceneIndex]);

  const currentScene = CREATION_SCENES[currentSceneIndex];

  // Auto-cycle scenes when in 'auto' mode
  useEffect(() => {
    if (settings.sceneMode !== 'auto') return;
    const id = window.setInterval(() => {
      setAutoSceneIndex((prev) => getNextIndex(prev, CREATION_SCENES.length, 1));
    }, SCENE_AUTO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [settings.sceneMode]);

  const goToItem = useCallback(
    (nextIndex: number) => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      setIsQuoteFading(true);
      fadeTimerRef.current = window.setTimeout(() => {
        setItemIndex(nextIndex);
        setIsQuoteFading(false);
      }, 320);
    },
    [],
  );

  const handleNextItem = useCallback(() => {
    goToItem(getNextIndex(itemIndex, activeItems.length, 1));
  }, [activeItems.length, goToItem, itemIndex]);

  const handlePrevItem = useCallback(() => {
    goToItem(getNextIndex(itemIndex, activeItems.length, -1));
  }, [activeItems.length, goToItem, itemIndex]);

  // Auto-rotate devotionals
  useEffect(() => {
    if (isRotationPaused || settings.rotationSeconds <= 0 || settings.minimalMode) return;
    const id = window.setInterval(() => {
      goToItem(getNextIndex(itemIndex, activeItems.length, 1));
    }, settings.rotationSeconds * 1000);
    return () => window.clearInterval(id);
  }, [activeItems.length, goToItem, isRotationPaused, itemIndex, settings.minimalMode, settings.rotationSeconds]);

  // Idle auto-hide for controls (true screensaver feel)
  const resetIdleTimer = useCallback(() => {
    setControlsVisible(true);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      if (!settingsOpen && !prayerOpen) {
        setControlsVisible(false);
      }
    }, IDLE_HIDE_MS);
  }, [prayerOpen, settingsOpen]);

  useEffect(() => {
    resetIdleTimer();
    const events = ['mousemove', 'mousedown', 'touchstart', 'keydown'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [resetIdleTimer]);

  // Keep controls visible while overlays are open
  useEffect(() => {
    if (settingsOpen || prayerOpen) {
      setControlsVisible(true);
    }
  }, [prayerOpen, settingsOpen]);

  // Fullscreen state listener
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {
        // Fullscreen may be restricted inside some embedded frames
      });
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      if (prev.soundId === 'off') {
        const restore = lastSoundBeforeMuteRef.current === 'off' ? 'hymn' : lastSoundBeforeMuteRef.current;
        return { ...prev, soundId: restore };
      }
      lastSoundBeforeMuteRef.current = prev.soundId;
      return { ...prev, soundId: 'off' };
    });
  }, []);

  const handleToggleFavorite = useCallback(() => {
    setFavoriteIds((prev) =>
      prev.includes(currentItem.id)
        ? prev.filter((id) => id !== currentItem.id)
        : [currentItem.id, ...prev],
    );
  }, [currentItem.id]);

  const handleSelectFavorite = useCallback(
    (item: DevotionalItem) => {
      if (settings.contentMode !== 'misto' && settings.contentMode !== item.category) {
        setSettings((prev) => ({ ...prev, contentMode: 'misto', minimalMode: false }));
        const fullIdx = DEVOTIONAL_ITEMS.findIndex((x) => x.id === item.id);
        if (fullIdx >= 0) goToItem(fullIdx);
      } else {
        setSettings((prev) => ({ ...prev, minimalMode: false }));
        const idx = activeItems.findIndex((x) => x.id === item.id);
        if (idx >= 0) goToItem(idx);
      }
      setSettingsOpen(false);
    },
    [activeItems, goToItem, settings.contentMode],
  );

  const handleCycleScene = useCallback(
    (direction: 1 | -1) => {
      const nextIdx = getNextIndex(currentSceneIndex, CREATION_SCENES.length, direction);
      setSettings((prev) => ({ ...prev, sceneMode: CREATION_SCENES[nextIdx].id }));
    },
    [currentSceneIndex],
  );

  // Keyboard shortcuts when overlays are closed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (settingsOpen || prayerOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleNextItem();
      } else if (e.key === 'ArrowRight') {
        handleCycleScene(1);
      } else if (e.key === 'ArrowLeft') {
        handleCycleScene(-1);
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleSound();
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      } else if (e.key.toLowerCase() === 'b') {
        handleUpdateSettings({ minimalMode: !settings.minimalMode });
      } else if (e.key.toLowerCase() === 'p') {
        setIsRotationPaused((prev) => !prev);
      } else if (e.key.toLowerCase() === 'c') {
        setSettingsOpen(true);
      } else if (e.key.toLowerCase() === 'o') {
        setPrayerOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleCycleScene,
    handleNextItem,
    handleToggleFullscreen,
    handleToggleSound,
    handleUpdateSettings,
    prayerOpen,
    settings.minimalMode,
    settingsOpen,
  ]);

  const clock = useMemo(
    () => formatClockTime(now, settings.use24h, settings.showSeconds),
    [now, settings.showSeconds, settings.use24h],
  );
  const dateText = useMemo(() => formatPortugueseDate(now), [now]);
  const sabbath = useMemo(
    () => getSabbathStatus(now, settings.fridaySunset, settings.saturdaySunset),
    [now, settings.fridaySunset, settings.saturdaySunset],
  );
  const greeting = useMemo(() => getGreetingByHour(now, sabbath.isSabbath), [now, sabbath.isSabbath]);

  const rotationLabel = isRotationPaused
    ? 'Rotação pausada'
    : settings.rotationSeconds === 0
      ? 'Modo manual'
      : getCategoryLabel(currentItem.category);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#070a10] text-stone-100"
      data-sabbath={sabbath.isSabbath ? 'active' : 'waiting'}
    >
      {/* Full-bleed crossfading creation backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        {CREATION_SCENES.map((scene, idx) => {
          const isActive = idx === currentSceneIndex;
          const isBroken = brokenImages[scene.id];
          return (
            <div
              key={scene.id}
              className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ background: scene.fallbackGradient }}
            >
              {!isBroken && (
                <img
                  src={scene.imageUrl}
                  alt={scene.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({
                      ...prev,
                      [scene.id]: true,
                    }))
                  }
                  className={`h-full w-full object-cover ${isActive ? 'scene-ken-burns' : ''}`}
                />
              )}
              <div className={`absolute inset-0 ${scene.scrimClass}`} />
            </div>
          );
        })}
        {/* Lightweight brightness dimming layer (avoids heavy CSS filter compositing) */}
        <div
          className="absolute inset-0 bg-black transition-opacity duration-500"
          style={{ opacity: Math.max(0, Math.min(0.65, 1 - settings.brightness)) }}
        />
      </div>

      {/* Subtle radial vignette for crisp center readability */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(7, 10, 16, 0.14) 0%, rgba(7, 10, 16, 0.52) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Quiet top info row (Sabbath status + Greeting — unboxed typography) */}
      <header className="relative z-10 flex w-full flex-col items-start justify-between gap-2 px-6 pt-6 sm:flex-row sm:items-center sm:px-10 sm:pt-8">
        <div className="text-xs font-medium tracking-wide text-stone-200/85 text-shadow-soft">
          <span>{greeting}</span>
        </div>

        {settings.showSabbathCountdown && (
          <div
            className="flex flex-col items-start gap-1 text-left sm:items-end sm:text-right"
            aria-label="Contagem para o Sábado"
          >
            <div className="flex items-center gap-2 text-xs text-stone-100/90 text-shadow-soft">
              <Sunset className="h-3.5 w-3.5 shrink-0 text-amber-200" aria-hidden="true" />
              <span className="font-medium text-amber-100">{sabbath.label}</span>
              <span className="text-stone-300/60" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums font-medium">{sabbath.countdownText}</span>
            </div>
            <div className="hidden items-center gap-2 text-[11px] text-stone-300/75 sm:flex">
              <span>{sabbath.detail}</span>
            </div>
            <div
              className="mt-0.5 h-px w-36 overflow-hidden bg-white/15 sm:w-44"
              aria-hidden="true"
            >
              <div
                className="h-full bg-amber-200/80 transition-all duration-1000"
                style={{ width: `${Math.round(sabbath.progress * 100)}%` }}
              />
            </div>
          </div>
        )}
      </header>

      {/* Main Focal Canvas: Clock & Scripture */}
      <main
        className="relative z-10 flex h-[calc(100%-130px)] w-full flex-col items-center justify-center px-6 text-center transition-transform duration-[4000ms] ease-in-out sm:px-12"
        style={{ transform: `translate3d(${driftOffset.x}px, ${driftOffset.y}px, 0)` }}
      >
        {/* Clock Block */}
        <div className="flex flex-col items-center">
          <div
            className="flex items-baseline justify-center font-sans font-light leading-none tracking-[-0.03em] text-stone-50 text-shadow-soft tabular-nums"
            aria-label={`Horário atual ${clock.main}${clock.seconds ? `:${clock.seconds}` : ''} ${clock.period}`}
          >
            <span className="text-[clamp(4.5rem,14vw,9.5rem)]">{clock.main}</span>
            {settings.showSeconds && (
              <span className="ml-2 text-[clamp(1.75rem,4vw,2.75rem)] font-light text-stone-200/75">
                {clock.seconds}
              </span>
            )}
            {!settings.use24h && clock.period && (
              <span className="ml-2.5 text-[clamp(1.1rem,2.2vw,1.5rem)] font-normal tracking-wide text-amber-200/85">
                {clock.period}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm font-normal tracking-wide text-stone-200/85 text-shadow-soft sm:text-base">
            {dateText}
          </p>
        </div>

        {/* Devotional Scripture / Reflection / Hymn block */}
        {!settings.minimalMode && (
          <div
            className={`mt-10 flex max-w-3xl flex-col items-center transition-opacity duration-500 sm:mt-14 ${
              isQuoteFading ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className="mb-5 h-px w-12 bg-amber-200/45" aria-hidden="true" />
            <blockquote className="font-serif text-[clamp(1.35rem,2.6vw,2.15rem)] font-normal leading-[1.38] text-stone-50 text-balance text-shadow-soft">
              “{currentItem.text.replace(/-/g, '\u2011')}”
            </blockquote>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs tracking-wide text-stone-200/85 text-shadow-soft sm:text-sm">
              <cite className="font-medium not-italic text-amber-100">
                {currentItem.reference}
              </cite>
              {settings.showReferenceSubtitle && currentItem.subtitle && (
                <>
                  <span className="text-stone-300/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-stone-200/75">{currentItem.subtitle}</span>
                </>
              )}
              <span className="text-stone-300/50" aria-hidden="true">
                ·
              </span>
              <span className="text-stone-300/70">{rotationLabel}</span>
            </div>
          </div>
        )}
      </main>

      {/* Auto-hiding Floating Control Bar */}
      <ControlBar
        visible={controlsVisible}
        isFavorite={isCurrentFavorite}
        soundId={settings.soundId}
        minimalMode={settings.minimalMode}
        isFullscreen={isFullscreen}
        sceneTitle={currentScene.title}
        onPrev={handlePrevItem}
        onNext={handleNextItem}
        onToggleFavorite={handleToggleFavorite}
        onToggleSound={handleToggleSound}
        onToggleMinimal={() => handleUpdateSettings({ minimalMode: !settings.minimalMode })}
        onOpenPrayer={() => setPrayerOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Settings Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        activeTab={settingsTab}
        settings={settings}
        favorites={favoriteItems}
        onClose={() => setSettingsOpen(false)}
        onTabChange={setSettingsTab}
        onUpdateSettings={handleUpdateSettings}
        onSelectFavorite={handleSelectFavorite}
        onRemoveFavorite={(id) => setFavoriteIds((prev) => prev.filter((fid) => fid !== id))}
        onTogglePauseRotation={() => setIsRotationPaused((prev) => !prev)}
        isRotationPaused={isRotationPaused}
      />

      {/* Contemplative Prayer Timer Modal */}
      <PrayerTimerModal open={prayerOpen} onClose={() => setPrayerOpen(false)} />
    </div>
  );
}
