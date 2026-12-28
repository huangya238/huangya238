'use strict';

// 题目使用稳定的数组下标，同一题库下的两种练习共用错题集合。
const Practice = (() => {
  const example = {
    name: '数量关系专项练习',
    questions: [
      ['工程效率', '甲单独完成一项工程需要 10 天，乙单独完成需要 15 天。两人合作 3 天后，剩余工程由甲单独完成，还需要多少天？', ['2 天', '3 天', '5 天', '7 天'], 'C', '两人每天合做 1/10 + 1/15 = 1/6，3 天完成一半。剩余一半由甲单独做，需要 10 × 1/2 = 5 天。'],
      ['工程效率', '甲的工作效率是乙的 2 倍。两人合作 6 小时完成一批订单，乙单独完成需要几小时？', ['9 小时', '12 小时', '18 小时', '24 小时'], 'C', '乙每小时做 1 份，甲每小时做 2 份。工作总量为 3 × 6 = 18 份，乙需要 18 小时。'],
      ['工程效率', '一支施工队原计划 20 天完工，实际日均效率比计划高 25%。实际工期是多少天？', ['15 天', '16 天', '18 天', '25 天'], 'B', '总工程量不变，实际工期为 20 ÷ 1.25 = 16 天。'],
      ['比例分配', '甲、乙两家店按 3 比 5 分配 96 箱饮料。乙店比甲店多分几箱？', ['12 箱', '18 箱', '36 箱', '24 箱'], 'D', '每份是 96 ÷ 8 = 12 箱，乙多得 2 份，共 24 箱。'],
      ['折扣计算', '一件标价 240 元的商品打八折，再用一张 20 元优惠券。应付多少钱？', ['172 元', '176 元', '188 元', '192 元'], 'A', '先算折扣再减券额，240 × 0.8 − 20 = 172 元。'],
      ['平均速度', '小林骑车原路往返，去时平均每小时 12 千米，回时平均每小时 18 千米。全程平均时速是多少？', ['13 千米', '14.4 千米', '15 千米', '16 千米'], 'B', '假设单程 36 千米，去时 3 小时，回时 2 小时。全程平均时速为 72 ÷ 5 = 14.4 千米。'],
      ['周期问题', '一组指示灯按红、黄、绿、蓝的顺序循环亮起。第一次亮红灯，第 39 次亮什么灯？', ['红灯', '蓝灯', '黄灯', '绿灯'], 'D', '每 4 次为一轮，39 ÷ 4 余 3，对应本轮第 3 个颜色。'],
      ['容斥原理', '班里 32 人都参加了至少一个社团，其中 19 人参加摄影社，21 人参加读书社，班里只有这两个社团。两社都参加的有多少人？', ['6 人', '8 人', '10 人', '12 人'], 'B', '把两个社团的人数相加，参加两个社团的同学会被多算一次。19 + 21 − 32 = 8 人。'],
      ['植树问题', '一条长 84 米的直路，在其中一侧每隔 7 米栽一棵树，两端都栽。一共需要多少棵？', ['11 棵', '12 棵', '13 棵', '14 棵'], 'C', '84 ÷ 7 = 12 个间隔。两端都栽树，棵数比间隔数多 1。'],
      ['增长率', '门店上月售出 800 件商品，本月售出 920 件。销量比上月增加了百分之几？', ['15%', '12%', '13%', '20%'], 'A', '用上月销量作基数，增长率为 (920 − 800) ÷ 800 = 15%。'],
      ['面积计算', '一个长 6 米、宽 4 米的长方形房间，铺满边长为 0.5 米的正方形地砖。忽略砖缝和损耗，需要几块地砖？', ['24 块', '48 块', '72 块', '96 块'], 'D', '长边排 12 块，宽边排 8 块，共 12 × 8 = 96 块。'],
      ['组合计数', '书架上有 5 本不同的小说和 3 本不同的散文集。各选一本，有几种选择？', ['8 种', '15 种', '20 种', '24 种'], 'B', '每本小说都能搭配 3 本散文集中的任意一本，共 5 × 3 = 15 种。']
    ].map(([topic, title, options, answer, explanation]) => ({topic, title, options, answer, explanation}))
  };

  function validText(value, limit) {
    return typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
  }

  function validate(bank) {
    if (!validText(bank?.name, 50) || !Array.isArray(bank.questions) ||
        bank.questions.length < 1 || bank.questions.length > 200) {
      throw Error('题库需包含名称 name 和 1 至 200 道题目 questions。');
    }
    bank.questions.forEach((q, i) => {
      if (!validText(q?.topic, 30) || !validText(q.title, 1000) || !validText(q.explanation, 2000) ||
          !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6 ||
          !q.options.every(v => validText(v, 500)) ||
          new Set(q.options.map(v => v.trim())).size !== q.options.length ||
          !validText(q.answer, 1) || !'ABCDEF'.slice(0, q.options.length).includes(q.answer)) {
        throw Error('第 ' + (i + 1) + ' 题格式有误，请核对题干、分类、解析、选项和答案。');
      }
    });
    return bank;
  }

  const round = ids => ({ids, index: 0, answers: {}, finished: false});
  const fresh = bank => ({
    bank: validate(bank), mode: 'practice', mistakes: [],
    practice: round(bank.questions.map((_, id) => id)), review: null
  });

  function restore(raw) {
    const s = JSON.parse(raw);
    const size = validate(s.bank).questions.length;
    const idsOK = ids => Array.isArray(ids) && ids.every(i => Number.isInteger(i) && i >= 0 && i < size)
      && new Set(ids).size === ids.length;
    const validRound = r => r && idsOK(r.ids) && Number.isInteger(r.index) && r.index >= 0 &&
      r.index < r.ids.length && Object.entries(r.answers).every(([key, value]) =>
        r.ids.includes(+key) && s.bank.questions[key].options[value] !== undefined && Number.isInteger(value))
      && typeof r.finished === 'boolean' && (!r.finished || r.ids.every(i => i in r.answers));
    if (!idsOK(s.mistakes) || !validRound(s.practice) || s.practice.ids.length !== size ||
        !['practice','review'].includes(s.mode) || (s.review && !validRound(s.review)) ||
        (s.mode === 'review' && !s.review)) throw Error('无法恢复练习记录');
    return s;
  }

  function answer(s, choice) {
    const r = s[s.mode], id = r.ids[r.index], q = s.bank.questions[id];
    if (r.finished || id in r.answers || !Number.isInteger(choice) || q.options[choice] === undefined) return;
    r.answers[id] = choice;
    const correct = q.answer === 'ABCDEF'[choice];
    if (correct) s.mistakes = s.mistakes.filter(i => i !== id);
    else if (!s.mistakes.includes(id)) s.mistakes.push(id);
  }

  function stats(s) {
    const r = s[s.mode];
    const done = Object.keys(r.answers).length;
    const right = r.ids.filter(id => s.bank.questions[id].answer === 'ABCDEF'[r.answers[id]]).length;
    return {done, right, left: r.ids.length - done};
  }

  function next(s) {
    const r = s[s.mode];
    for (let k = 1; k <= r.ids.length; k++) {
      const i = (r.index + k) % r.ids.length;
      if (!(r.ids[i] in r.answers)) { r.index = i; return; }
    }
    r.finished = true;
  }

  function review(s) {
    if (!s.mistakes.length) return;
    s.review = round([...s.mistakes]);
    s.mode = 'review';
  }

  // 用当前轮的答题记录生成复盘，不受错题本之后增减影响。
  function misses(s) {
    const r = s[s.mode];
    return r.ids.flatMap((id, index) => {
      const q = s.bank.questions[id];
      const chosen = 'ABCDEF'[r.answers[id]];
      return chosen && chosen !== q.answer ? [{index, topic:q.topic, chosen, answer:q.answer}] : [];
    });
  }

  function shortcut(key, count) {
    if (key === 'ArrowLeft') return 'previous';
    if (key === 'ArrowRight') return 'next';
    if (!/^[a-f1-6]$/i.test(key)) return null;
    const index = Number(key) ? Number(key) - 1 : 'ABCDEF'.indexOf(key.toUpperCase());
    return index < count ? index : null;
  }

  return {example, fresh, restore, answer, stats, next, review, round, misses, shortcut};
})();

if (typeof module !== 'undefined') module.exports = Practice;
