// Rule L30: nothing in Russian on the WEN sites or in git. Russian is only for the chat and the notes of the project.
// On December 24, 2026 one file of wen-media/ still had nineteen comments in Russian in its code; they are English now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('../../../', import.meta.url);
const bin = /\.(png|jpe?g|gif|webp|ico|mp4|webm|mov|zip|woff2?|ttf|pdf|ots|tsr|so|wasm|bin|lock)$/i;
test('no tracked text file holds Cyrillic letters', () => {
  const files = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files'], { cwd: new URL('.', root), encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((f) => f && !bin.test(f));
  const bad = [];
  for (const f of files) { let t; try { t = readFileSync(new URL(f, root), 'utf8'); } catch { continue; } if (/[\u0400-\u04FF]/.test(t)) bad.push(f); }
  assert.deepEqual(bad, []);
});
