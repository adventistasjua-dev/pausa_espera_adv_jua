import type { ContentMode, DevotionalItem, SabbathStatus } from '../types';

const DAY_NAMES_PT = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const MONTH_NAMES_PT = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function parseHHMM(value: string, fallbackHour = 18, fallbackMinute = 0): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return { hour: fallbackHour, minute: fallbackMinute };
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { hour: fallbackHour, minute: fallbackMinute };
  }
  return { hour, minute };
}

function makeDateAt(base: Date, dayOffset: number, hour: number, minute: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function splitDurationMs(diffMs: number): { days: number; hours: number; minutes: number; seconds: number } {
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatCountdownShort(days: number, hours: number, minutes: number, seconds: number): string {
  if (days > 0) {
    return `${days}d ${pad2(hours)}h ${pad2(minutes)}m`;
  }
  if (hours > 0) {
    return `${hours}h ${pad2(minutes)}m ${pad2(seconds)}s`;
  }
  return `${pad2(minutes)}m ${pad2(seconds)}s`;
}

/**
 * Calculates Seventh-day Adventist Sabbath status from Friday sunset to Saturday sunset
 * in the user's local timezone.
 */
export function getSabbathStatus(
  now: Date,
  fridaySunsetHHMM = '18:00',
  saturdaySunsetHHMM = '18:00',
): SabbathStatus {
  const fri = parseHHMM(fridaySunsetHHMM, 18, 0);
  const sat = parseHHMM(saturdaySunsetHHMM, 18, 0);

  const day = now.getDay(); // 0=Sun .. 5=Fri .. 6=Sat

  // Compute the Friday sunset and Saturday sunset surrounding `now`.
  const daysFromFriday = day - 5; // Sun:-5, Mon:-4, ..., Thu:-1, Fri:0, Sat:1
  const thisFridaySunset = makeDateAt(now, -daysFromFriday, fri.hour, fri.minute);
  const thisSaturdaySunset = makeDateAt(now, 1 - daysFromFriday, sat.hour, sat.minute);

  // If currently Friday sunset <= now < Saturday sunset, we are IN the Sabbath.
  if (now.getTime() >= thisFridaySunset.getTime() && now.getTime() < thisSaturdaySunset.getTime()) {
    const remainingMs = thisSaturdaySunset.getTime() - now.getTime();
    const totalMs = Math.max(1, thisSaturdaySunset.getTime() - thisFridaySunset.getTime());
    const elapsedMs = now.getTime() - thisFridaySunset.getTime();
    const { days, hours, minutes, seconds } = splitDurationMs(remainingMs);
    return {
      isSabbath: true,
      label: 'Feliz Sábado',
      detail: `Término ao pôr do sol · ${pad2(sat.hour)}:${pad2(sat.minute)}`,
      countdownText: formatCountdownShort(days, hours, minutes, seconds),
      days,
      hours,
      minutes,
      seconds,
      progress: Math.min(1, Math.max(0, elapsedMs / totalMs)),
      targetDate: thisSaturdaySunset,
    };
  }

  // Otherwise find the next Friday sunset strictly after `now`.
  let nextFridaySunset = thisFridaySunset;
  let prevSaturdaySunset = thisSaturdaySunset;

  if (now.getTime() >= thisSaturdaySunset.getTime()) {
    // Saturday after sunset -> next Friday is +6 days from this Friday (+7 overall from this Friday)
    nextFridaySunset = makeDateAt(now, -daysFromFriday + 7, fri.hour, fri.minute);
    prevSaturdaySunset = thisSaturdaySunset;
  } else {
    // Sunday .. Friday before sunset
    prevSaturdaySunset = makeDateAt(now, 1 - daysFromFriday - 7, sat.hour, sat.minute);
  }

  const remainingMs = nextFridaySunset.getTime() - now.getTime();
  const totalWeekMs = Math.max(1, nextFridaySunset.getTime() - prevSaturdaySunset.getTime());
  const elapsedWeekMs = now.getTime() - prevSaturdaySunset.getTime();
  const { days, hours, minutes, seconds } = splitDurationMs(remainingMs);

  const isPreparationDay = day === 5 && now.getTime() < nextFridaySunset.getTime();

  return {
    isSabbath: false,
    label: isPreparationDay ? 'Dia da Preparação' : 'Próximo Sábado',
    detail: `Pôr do sol na sexta · ${pad2(fri.hour)}:${pad2(fri.minute)}`,
    countdownText: formatCountdownShort(days, hours, minutes, seconds),
    days,
    hours,
    minutes,
    seconds,
    progress: Math.min(1, Math.max(0, elapsedWeekMs / totalWeekMs)),
    targetDate: nextFridaySunset,
  };
}

export function formatClockTime(
  date: Date,
  use24h: boolean,
  showSeconds: boolean,
): { main: string; seconds: string; period: string } {
  let hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const seconds = showSeconds ? pad2(date.getSeconds()) : '';
  let period = '';

  if (!use24h) {
    period = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
  }

  return {
    main: `${use24h ? pad2(hours) : String(hours)}:${minutes}`,
    seconds,
    period,
  };
}

export function formatPortugueseDate(date: Date): string {
  const weekday = DAY_NAMES_PT[date.getDay()];
  const dayNum = date.getDate();
  const month = MONTH_NAMES_PT[date.getMonth()];
  const formatted = `${weekday}, ${dayNum} de ${month}`;
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatTimerRemaining(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${pad2(mins)}:${pad2(secs)}`;
}

export function filterItemsByMode(items: DevotionalItem[], mode: ContentMode): DevotionalItem[] {
  if (mode === 'misto') return items;
  const filtered = items.filter((item) => item.category === mode);
  return filtered.length > 0 ? filtered : items;
}

export function getNextIndex(currentIndex: number, length: number, direction: 1 | -1 = 1): number {
  if (length <= 0) return 0;
  return (currentIndex + direction + length) % length;
}

export function getCategoryLabel(category: DevotionalItem['category']): string {
  switch (category) {
    case 'versiculo':
      return 'Escritura';
    case 'reflexao':
      return 'Reflexão';
    case 'hinario':
      return 'Hinário';
  }
}

export function getGreetingByHour(date: Date, isSabbath: boolean): string {
  if (isSabbath) return 'Tempo de descanso e comunhão';
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia na paz de Cristo';
  if (hour >= 12 && hour < 18) return 'Boa tarde na presença de Deus';
  return 'Boa noite sob o cuidado do Criador';
}
