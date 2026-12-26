import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterItemsByMode,
  formatClockTime,
  formatCountdownShort,
  formatPortugueseDate,
  formatTimerRemaining,
  getGreetingByHour,
  getNextIndex,
  getSabbathStatus,
  parseHHMM,
} from './sabbath';
import type { DevotionalItem } from '../types';

test('parseHHMM parses valid times and falls back cleanly', () => {
  assert.deepEqual(parseHHMM('17:42'), { hour: 17, minute: 42 });
  assert.deepEqual(parseHHMM('06:05'), { hour: 6, minute: 5 });
  assert.deepEqual(parseHHMM('99:99', 18, 15), { hour: 18, minute: 15 });
  assert.deepEqual(parseHHMM('invalid', 18, 0), { hour: 18, minute: 0 });
});

test('getSabbathStatus detects Friday preparation day before sunset', () => {
  // 2026-12-25 is a Friday
  const fridayAfternoon = new Date(2026, 11, 25, 15, 0, 0);
  const status = getSabbathStatus(fridayAfternoon, '18:00', '18:00');
  assert.equal(status.isSabbath, false);
  assert.equal(status.label, 'Dia da Preparação');
  assert.equal(status.days, 0);
  assert.equal(status.hours, 3);
  assert.equal(status.minutes, 0);
  assert.equal(status.seconds, 0);
  assert.equal(status.countdownText, '3h 00m 00s');
});

test('getSabbathStatus detects active Sabbath between Friday and Saturday sunset', () => {
  // Friday 18:30 local
  const fridayEvening = new Date(2026, 11, 25, 18, 30, 0);
  const status1 = getSabbathStatus(fridayEvening, '18:00', '18:10');
  assert.equal(status1.isSabbath, true);
  assert.equal(status1.label, 'Feliz Sábado');
  assert.equal(status1.hours, 23);
  assert.equal(status1.minutes, 40);

  // Saturday 17:55 local
  const saturdayLate = new Date(2026, 11, 26, 17, 55, 0);
  const status2 = getSabbathStatus(saturdayLate, '18:00', '18:00');
  assert.equal(status2.isSabbath, true);
  assert.equal(status2.hours, 0);
  assert.equal(status2.minutes, 5);
  assert.equal(status2.countdownText, '05m 00s');
});

test('getSabbathStatus transitions to next week after Saturday sunset', () => {
  // Saturday 19:00 local -> next Friday 18:00 is 5 days 23 hours away
  const saturdayNight = new Date(2026, 11, 26, 19, 0, 0);
  const status = getSabbathStatus(saturdayNight, '18:00', '18:00');
  assert.equal(status.isSabbath, false);
  assert.equal(status.label, 'Próximo Sábado');
  assert.equal(status.days, 5);
  assert.equal(status.hours, 23);
  assert.equal(status.countdownText, '5d 23h 00m');
});

test('formatClockTime handles 24h and 12h modes with optional seconds', () => {
  const afternoon = new Date(2026, 11, 25, 15, 7, 9);
  assert.deepEqual(formatClockTime(afternoon, true, true), {
    main: '15:07',
    seconds: '09',
    period: '',
  });
  assert.deepEqual(formatClockTime(afternoon, false, false), {
    main: '3:07',
    seconds: '',
    period: 'PM',
  });
  const midnight = new Date(2026, 11, 25, 0, 5, 0);
  assert.deepEqual(formatClockTime(midnight, false, false), {
    main: '12:05',
    seconds: '',
    period: 'AM',
  });
});

test('formatPortugueseDate produces natural Brazilian Portuguese date', () => {
  const christmas = new Date(2026, 11, 25, 10, 0, 0);
  assert.equal(formatPortugueseDate(christmas), 'Sexta-feira, 25 de dezembro');
});

test('formatTimerRemaining and formatCountdownShort format zero-padded outputs', () => {
  assert.equal(formatTimerRemaining(305), '05:05');
  assert.equal(formatTimerRemaining(-10), '00:00');
  assert.equal(formatCountdownShort(2, 4, 9, 5), '2d 04h 09m');
  assert.equal(formatCountdownShort(0, 0, 12, 3), '12m 03s');
});

test('filterItemsByMode and getNextIndex cycle safely', () => {
  const items: DevotionalItem[] = [
    { id: '1', category: 'versiculo', text: 'A', reference: 'Sl 23:1' },
    { id: '2', category: 'reflexao', text: 'B', reference: 'Caminho a Cristo' },
    { id: '3', category: 'hinario', text: 'C', reference: 'HASD' },
  ];
  assert.equal(filterItemsByMode(items, 'misto').length, 3);
  assert.equal(filterItemsByMode(items, 'versiculo').length, 1);
  assert.equal(getNextIndex(2, 3, 1), 0);
  assert.equal(getNextIndex(0, 3, -1), 2);
});

test('getGreetingByHour reflects Sabbath and time of day', () => {
  assert.equal(getGreetingByHour(new Date(2026, 11, 26, 10, 0), true), 'Tempo de descanso e comunhão');
  assert.equal(getGreetingByHour(new Date(2026, 11, 25, 8, 0), false), 'Bom dia na paz de Cristo');
  assert.equal(getGreetingByHour(new Date(2026, 11, 25, 14, 0), false), 'Boa tarde na presença de Deus');
  assert.equal(getGreetingByHour(new Date(2026, 11, 25, 21, 0), false), 'Boa noite sob o cuidado do Criador');
});
