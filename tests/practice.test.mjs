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
    assert.equal(results.length,8);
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

test('roster supports one name per line and validates limits', async () => {
 const {parseRoster}=await import('../practice.mjs');
 const learners=parseRoster('  Practice Learner A\r\n\r\nPractice Learner B  \nPractice Learner C');
 assert.deepEqual(learners,['Practice Learner A','Practice Learner B','Practice Learner C']);
 assert.throws(()=>parseRoster(Array(31).fill('Sample').join('\n')));
 assert.throws(()=>parseRoster('x'.repeat(101)));
 const pack=makePracticePack({...args,count:3,historical:true,learners});
 assert.deepEqual(pack.map(({job})=>job.assignedTo),learners);
 assert.ok(pack.every(({job})=>job.tester==='Simulated technician'));
 assert.throws(()=>makePracticePack({...args,count:2,historical:false,learners}));
});
test('every eight-port worksheet contains at least one fault',()=>{
 const pack=makePracticePack({...args,lengths:[45],count:30,historical:false});
 assert.ok(pack.every(x=>x.results.some(r=>!r.overall)));
 assert.ok(new Set(pack.flatMap(x=>x.results.map(r=>r.issues.join('|')+r.lengthPass))).size>=3);
});
test('tutor-selected fault types are respected',()=>{
 for (const fault of ['open','reversed','duplicate','length','attenuation','next']) {
  const pack=makePracticePack({...args,count:9, historical:false,lengths:[45,45,45],faults:[fault]});
  for (const {results} of pack) {
   const fails=results.filter(r=>!r.overall);
   assert.equal(fails.length,1);
   const r=fails[0];
   if(fault==='open') assert.equal(r.map.filter(x=>!x).length,1);
   if(fault==='reversed') assert.deepEqual([r.map[2],r.map[5]],[6,3]);
   if(fault==='duplicate') assert.equal(r.map[5],3);
   if(fault==='length') assert.equal(r.lengthPass,false);
   if(fault==='attenuation') assert.ok(!r.lossPass && r.lengthPass && r.nextPass && r.correct);
   if(fault==='next') assert.ok(!r.nextPass && r.lengthPass && r.lossPass && r.correct);
  }
 }
 assert.throws(()=>makePracticePack({...args,count:1,historical:false,faults:[]}));
});

test('teacher packs have exactly eight ports even with zero, one or twelve configured ports',()=>{
  for(const lengths of [[],[45],Array(12).fill(80)]) {
    for(const historical of [true,false]) {
      const pack=makePracticePack({...args,lengths,count:3,historical});
      assert.ok(pack.every(({results})=>results.length===8));
      assert.ok(pack.every(({results})=>results.map(r=>r.id).join(',')==='Port 1,Port 2,Port 3,Port 4,Port 5,Port 6,Port 7,Port 8'));
    }
  }
});
