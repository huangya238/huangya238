'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {example, fresh, restore, answer, stats, next, review} = require('./practice.js');

test('内置 12 题的答案和题目数量', () => {
  const s = fresh(example);
  for (const key of 'CCBDABDBCADB') {
    answer(s, 'ABCDEF'.indexOf(key));
    next(s);
  }
  assert.deepEqual(stats(s), {done:12, right:12, left:0});
  assert.equal(s.practice.finished, true);
  assert.deepEqual(s.mistakes, []);
});

test('同题只判一次，错题保存后重练，答对移出且保留首轮成绩', () => {
  const s = fresh(example);
  answer(s, 0);
  answer(s, 2);
  assert.deepEqual(s.mistakes, [0]);
  const saved = restore(JSON.stringify(s));
  review(saved);
  answer(saved, 1);
  next(saved);
  assert.deepEqual(saved.mistakes, [0]);
  review(saved);
  answer(saved, 2);
  next(saved);
  assert.deepEqual(saved.mistakes, []);
  assert.equal(stats(saved).right, 1);
  saved.mode = 'practice';
  assert.deepEqual(stats(saved), {done:1, right:0, left:11});
});

test('从末题答起，下一题回到第一道未作答的题', () => {
  const s = fresh(example);
  s.practice.index = 11;
  answer(s, 1);
  next(s);
  assert.equal(s.practice.index, 0);
  assert.equal(s.practice.finished, false);
});

test('拒绝选项越界、重复选项、空题库和失效进度', () => {
  const q = example.questions[0];
  assert.throws(() => fresh({name:'练习',questions:[{...q,answer:'E'}]}));
  assert.throws(() => fresh({name:'练习',questions:[{...q,options:['甲','甲'],answer:'A'}]}));
  assert.throws(() => fresh({name:'练习',questions:[]}));
  const s = fresh(example);
  s.practice.index = -1;
  assert.throws(() => restore(JSON.stringify(s)));
});

test('大小写快捷键、数字与方向键遵循题目选项范围', () => {
  const {shortcut} = require('./practice.js');
  assert.equal(shortcut('b', 4), 1);
  assert.equal(shortcut('F', 6), 5);
  assert.equal(shortcut('4', 4), 3);
  assert.equal(shortcut('3', 2), null);
  assert.equal(shortcut('ArrowRight', 2), 'next');
  assert.equal(shortcut('ArrowLeft', 2), 'previous');
  assert.equal(shortcut('Enter', 4), null);
});

test('旧存档的复盘保留首轮选择，重练后可逐题回看解析', () => {
  const {misses} = require('./practice.js');
  const raw = JSON.stringify({bank:example, mode:'practice', mistakes:[2],
    practice:{ids:example.questions.map((_,i) => i), index:2, answers:{2:3}, finished:false}, review:null});
  const s = restore(raw);
  const expected = [{index:2, topic:'工程效率', chosen:'D', answer:'B'}];
  assert.deepEqual(misses(s), expected);
  review(s);
  answer(s, 1);
  assert.deepEqual(misses(s), []);
  s.mode = 'practice';
  assert.deepEqual(misses(s), expected);
});
