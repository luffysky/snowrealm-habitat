import test from"node:test";import assert from"node:assert";import{makeCode,validCodeFormat,tierOfCode}from"../lib/redeem.mjs";
test("redeem code format checksum tier",()=>{const c=makeCode("pass",()=>0.5);assert.ok(validCodeFormat(c));assert.equal(tierOfCode(c),"pass");assert.equal(validCodeFormat(c.slice(0,-1)+"9"),false)});
