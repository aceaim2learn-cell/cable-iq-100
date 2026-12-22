import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { categories } from '../model.mjs';
import { makePracticePack } from '../practice.mjs';
import { buildReportPack, buildReport } from '../pdf.mjs';
const require = createRequire(import.meta.url);
const { jsPDF } = require('../vendor/jspdf.umd.min.js');
const args={category:categories['5e'],date:'2026-12-01',generated:'2026-12-22',lengths:[45],historical:true,count:3};
test('eight-port teacher reports retain separate page boundaries', () => {
 const pack=makePracticePack(args);
 const pdf=buildReportPack(jsPDF,pack);
 assert.equal(pdf.getNumberOfPages(),pack.reduce((sum,p)=>sum+buildReport(jsPDF,p.job,p.results).getNumberOfPages(),0));
 assert.ok(buildReport(jsPDF,pack[0].job,pack[0].results).getNumberOfPages()>1);
 assert.equal(buildReport(jsPDF,pack[0].job,pack[0].results.slice(0,1)).getNumberOfPages(),1);
 const large=buildReportPack(jsPDF,makePracticePack({...args,count:30,historical:false}));
 assert.ok(large.getNumberOfPages()>=60);
});
test('multipage exercises begin on a separate page',()=>{
 const pack=makePracticePack({...args,count:2,lengths:Array(12).fill(45)});
 const one=buildReport(jsPDF,pack[0].job,pack[0].results).getNumberOfPages();
 const two=buildReport(jsPDF,pack[1].job,pack[1].results).getNumberOfPages();
 assert.ok(one>1 && two>1);
 assert.equal(buildReportPack(jsPDF,pack).getNumberOfPages(),one+two);
});

test('assigned worksheet labels fit within historical report layouts',()=>{
 const learners=['Practice Learner A','Practice Learner B','Practice Learner C'];
 const pack=makePracticePack({...args,learners});
 const pdf=buildReportPack(jsPDF,pack);
 assert.ok(pdf.getNumberOfPages()>=6);
 for(const job of pack.map(p=>p.job))assert.equal(job.tester,'Simulated technician');
});
