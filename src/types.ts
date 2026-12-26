export type ContentCategory = 'versiculo' | 'reflexao' | 'hinario';

export type ContentMode = 'misto' | ContentCategory;

export type AmbientSoundId = 'off' | 'rain' | 'wind' | 'stream' | 'hymn';

export type SettingsTab = 'geral' | 'cenas' | 'som' | 'favoritos';

export interface DevotionalItem {
  id: string;
  category: ContentCategory;
  text: string;
  reference: string;
  subtitle?: string;
}

export interface CreationScene {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  fallbackGradient: string;
  scrimClass: string;
}

export interface SunsetPreset {
  id: string;
  city: string;
  fridaySunset: string;
  saturdaySunset: string;
}

export interface AppSettings {
  sceneMode: 'auto' | string;
  contentMode: ContentMode;
  rotationSeconds: number;
  use24h: boolean;
  showSeconds: boolean;
  showSabbathCountdown: boolean;
  showReferenceSubtitle: boolean;
  minimalMode: boolean;
  oledDrift: boolean;
  brightness: number; // 0.35 to 1.0
  fridaySunset: string; // "HH:MM"
  saturdaySunset: string; // "HH:MM"
  presetCityId: string;
  soundId: AmbientSoundId;
  volume: number; // 0 to 1
}

export interface SabbathStatus {
  isSabbath: boolean;
  label: string;
  detail: string;
  countdownText: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  progress: number; // 0..1 across week or Sabbath
  targetDate: Date;
}
