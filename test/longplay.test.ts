/** 체스, 장기, 바둑: 저장과 되살리기를 섞어 가며 AI끼리 끝까지 둔다 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ENGINES } from '../shared/games/index.ts';

for (const id of (process.env.LONG ?? 'chess,janggi,baduk').split(',')) test(`${id}: AI끼리 끝까지 둔다`, () => {
  const e = ENGINES[id]; let s = e.create(2, Math.random), n = 0;
  while (!e.result(s)) {
    const p = e.actors(s)[0]; assert.equal(e.act(s, p, e.bot(e.view(s, p), p, Math.random), Math.random), null);
    if (n++ % 7 === 0) s = JSON.parse(JSON.stringify(s)); assert.ok(n < 700, '끝나지 않는다');
  }
});
