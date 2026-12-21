import test from"node:test";import assert from"node:assert";import{blindPool,drawBlind}from"../lib/blind.mjs";
test("blind probabilities sum 100 and pity",()=>{assert.equal(blindPool.reduce((a,x)=>a+x.weight,0),100);assert.notEqual(drawBlind(()=>0.99,9).rarity,"common")});
