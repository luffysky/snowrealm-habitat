import test from"node:test";import assert from"node:assert";import{readFileSync}from"node:fs";
test("env cleaning removes internal whitespace/newlines",()=>{const s=readFileSync("lib/env.ts","utf8");assert.match(s,/replace\(\/\\s\+\/g,""\)/);
const a=readFileSync("lib/auth.ts","utf8");assert.match(a,/cleanEnv\("GOOGLE_CLIENT_ID"\)/);assert.doesNotMatch(a,/process\.env\.GOOGLE/);});
