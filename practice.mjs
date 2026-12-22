import { evaluatePort, pinNumbers } from './model.mjs';

export function validReportCount(count) {
  return Number.isInteger(count) && count >= 1 && count <= 30;
}

function earlierDate(date, days) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export function makePracticePack({ count, historical, category, date, generated, lengths }) {
  if (!validReportCount(count) || !lengths.length) throw new RangeError('Invalid exercise count or ports.');
  if (historical && date > generated) throw new RangeError('Historical practice cannot use a future reference date.');
  return Array.from({ length: count }, (_, i) => {
    const exercise = `Practice scenario ${String(i + 1).padStart(2, '0')}`;
    const job = {
      category, site: 'Fictional training site', address: 'Training exercise only',
      tester: 'Simulated technician', exercise, historical,
      date: historical ? earlierDate(date, i + 1) : date, generated,
    };
    const results = lengths.map((base, j) => {
      const reference = Number.isFinite(base) && base > 0 ? Math.min(base, 130) : 35 + j * 7 % 50;
      const length = Math.max(1, Math.round((reference + ((i * 11 + j * 7) % 31) - 15) * 10) / 10);
      const map = [...pinNumbers];
      const fault = (i + j * 3) % 7;
      if (fault === 3) map[5] = 0;
      if (fault === 5) [map[2], map[5]] = [map[5], map[2]];
      if (fault === 6) map[5] = 3;
      return { id: `Port ${j + 1}`, length, map, ...evaluatePort(category, length, i * 1000 + j + 1, map) };
    });
    return { job, results };
  });
}
