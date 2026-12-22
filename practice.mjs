import { evaluatePort, pinNumbers } from './model.mjs';

export function validReportCount(count) {
  return Number.isInteger(count) && count >= 1 && count <= 30;
}

export function parseRoster(value) {
  const names = String(value ?? '').split(/\r?\n|\r/).map(name => name.trim()).filter(Boolean);
  if (names.length > 30) throw new RangeError('Enter a maximum of 30 learner names.');
  if (names.some(name => name.length > 100)) throw new RangeError('Keep each learner name to 100 characters or fewer.');
  return names;
}

function earlierDate(date, days) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export const TEACHER_PORT_COUNT = 8;

export const practiceFaults = ['open', 'reversed', 'duplicate', 'length', 'attenuation', 'next'];

export function makePracticePack({ count, historical, category, date, generated, lengths, learners = [], faults = practiceFaults }) {
  if (!validReportCount(count)) throw new RangeError('Invalid exercise count or ports.');
  if (!faults.length || faults.some(f => !practiceFaults.includes(f))) throw new RangeError('Select at least one supported fault.');
  if (learners.length && learners.length !== count) throw new RangeError('Learner count must match report count.');
  if (historical && date > generated) throw new RangeError('Historical practice cannot use a future reference date.');
  const practiceLengths = Array.from({length: TEACHER_PORT_COUNT}, (_, i) => lengths?.[i]);
  return Array.from({ length: count }, (_, i) => {
    const exercise = `Practice scenario ${String(i + 1).padStart(2, '0')}`;
    const job = {
      category, site: 'Fictional training site', address: 'Training exercise only',
      tester: 'Simulated technician', exercise, historical, assignedTo: learners[i] || '',
      date: historical ? earlierDate(date, i + 1) : date, generated,
    };
    // Spread selected faults across exercises. Good ports keep a safe length so
    // unselected wiremap or measurement faults are not introduced accidentally.
    const assignedFaults = new Map();
    const numberOfFaults = Math.min(faults.length, Math.max(1, Math.ceil(practiceLengths.length / 2)));
    for (let k = 0; k < numberOfFaults; k++) {
      assignedFaults.set((i + k) % practiceLengths.length, faults[(i + k) % faults.length]);
    }
    const results = practiceLengths.map((base, j) => {
      const reference = Number.isFinite(base) && base > 0 ? Math.min(base, 85) : 35 + j * 7 % 50;
      let length = Math.max(1, Math.min(85, Math.round((reference + ((i * 11 + j * 7) % 31) - 15) * 10) / 10));
      const map = [...pinNumbers];
      const fault = assignedFaults.get(j);
      if (fault === 'open') map[(i + j + 5) % 8] = 0;
      if (fault === 'reversed') [map[2], map[5]] = [map[5], map[2]];
      if (fault === 'duplicate') map[5] = 3;
      if (fault === 'length') length = category.maxLength + 3 + (i + j) % 12;
      const result = evaluatePort(category, length, i * 1000 + j + 1, map);
      // Explicitly synthetic poor termination/other channel fault measurements.
      if (fault === 'attenuation') {
        result.loss = Number((category.maxLoss + 0.5 + ((i+j)%11)/2).toFixed(1));
        result.lossPass = false;
      }
      if (fault === 'next') {
        result.next = Number((category.minNext - 0.5 - ((i+j)%11)/2).toFixed(1));
        result.nextPass = false;
      }
      result.overall = result.lengthPass && result.lossPass && result.nextPass && result.correct;
      return { id: `Port ${j + 1}`, length, map, ...result };
    });
    return { job, results };
  });
}
