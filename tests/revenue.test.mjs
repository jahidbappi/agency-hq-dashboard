import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,totals} from '../lib/model.ts';
const entry=(kind,stage,value,date='2026-09-05')=>({id:crypto.randomUUID(),kind,stage,value,date,title:'Test',client:'',platform:'Direct',notes:'',url:'',created:''});
test('invoices, pipeline and out-of-week payments never count as received weekly revenue',()=>{
 const s={...initial,entries:[entry('finance','Invoice',10000),entry('opportunity','Negotiation',50000),entry('finance','Payment',800,'2026-09-04'),entry('finance','Payment',900,'2026-09-12'),entry('finance','Payment',2000),entry('finance','Payment',1000,'2026-09-11'),entry('finance','Expense',250)]};
 assert.equal(totals(s).revenue,3000);assert.equal(totals(s).pipeline,50000);assert.equal(totals(s).expenses,250);
});
test('closed deals, delivered projects and unsent drafts are excluded from active metrics',()=>{
 const s={...initial,entries:[entry('opportunity','Won',5000),entry('opportunity','Lost',8000),entry('project','Delivered',5000),entry('project','Review',1000),entry('proposal','Draft',500),entry('proposal','Sent',600)]};
 assert.deepEqual(totals(s),{revenue:0,pipeline:0,projects:1,proposals:1,expenses:0});
});
