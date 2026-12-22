import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categories } from '../model.mjs';
import { makePracticePack, validReportCount } from '../practice.mjs';
const args = { category: categories['5e'], date: '2027-01-01', generated: '2027-01-01', lengths: [45, 80, NaN] };
test('counts must be integers between 1 and 30', () => {
  for (const count of [0, 31, 1.5, NaN]) assert.equal(validReportCount(count), false);
  assert.equal(validReportCount(1), true);
  assert.equal(validReportCount(30), true);
});
test('class reports are distinct fictional scenarios and use configured ports', () => {
  const pack = makePracticePack({...args, count:30, historical:false});
  assert.equal(pack.length,30);
  assert.equal(new Set(pack.map(x=>x.job.exercise)).size,30);
  for(const { job, results } of pack) {
    assert.equal(job.tester,'Simulated technician');
    assert.equal(job.site,'Fictional training site');
    assert.equal(results.length,3);
    assert.equal(job.date,args.date);
    assert.ok(results.every(r=>r.length>0 && Number.isFinite(r.loss) && Number.isFinite(r.next)));
  }
  assert.ok(pack.flatMap(x=>x.results).some(r=>!r.overall));
  assert.ok(pack.flatMap(x=>x.results).some(r=>r.overall));
});
test('past exercise dates cross calendar and leap year boundaries safely', () => {
  const pack = makePracticePack({...args, count:3, historical:true});
  assert.deepEqual(pack.map(x=>x.job.date),['2026-12-31','2026-12-30','2026-12-29']);
  assert.ok(pack.every(x=>x.job.generated===args.generated));
  const leap = makePracticePack({...args, date:'2024-03-01', count:1, historical:true});
  assert.equal(leap[0].job.date,'2024-02-29');
  assert.throws(()=>makePracticePack({...args, date:'2027-01-02', count:1, historical:true}));
});
