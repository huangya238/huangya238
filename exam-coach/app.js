'use strict';
const $ = id => document.getElementById(id);
const key = 'exam-coach:session:v1';
let state = Practice.fresh(Practice.example);
try {
  const stored = localStorage.getItem(key);
  if (stored) state = Practice.restore(stored);
} catch {
  $('storage').textContent = '暂时无法读取上次记录，当前使用示例题库。';
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    $('storage').textContent = '已保存到本机浏览器';
  } catch {
    $('storage').textContent = '保存失败，当前进度仅在本页有效。';
  }
}

// 用户导入的文字只作为纯文本插入。
function element(tag, content, className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  node.className = className;
  return node;
}

function update(focus = true) {
  save();
  render();
  if (focus) {
    const target = $(state[state.mode].finished ? 'message' : 'question');
    target.focus({preventScroll:true});
    const top = target.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * .55) target.scrollIntoView({block:'start'});
  }
}

function go(index) {
  const r = state[state.mode];
  r.finished = false;
  r.index = index;
  update();
}

function render() {
  const r = state[state.mode], review = state.mode === 'review';
  const {done, right, left} = Practice.stats(state);
  $('title').textContent = state.bank.name;
  $('count').textContent = state.mistakes.length;
  $('practice').setAttribute('aria-pressed', !review);
  $('review').setAttribute('aria-pressed', review);
  $('review').disabled = review || !state.mistakes.length;
  $('progress').textContent = done;
  $('total').textContent = '/ ' + r.ids.length;
  $('roundTitle').textContent = review ? '重练进度' : '本轮进度';
  $('tip').textContent = review
    ? '这里仅练习错题。答对后自动移出错题本，首轮成绩保持不变。'
    : state.mistakes.length
      ? '错题本还有 ' + state.mistakes.length + ' 题待复习。点击「错题重练」可单独练习。'
      : '点击题号跳转，选择答案后即刻查看解析。答错的题会自动加入错题本。';
  $('fill').style.width = (100 * done / r.ids.length) + '%';
  $('right').textContent = right;
  $('wrong').textContent = done - right;
  $('pending').textContent = left;
  $('restart').disabled = review && !state.mistakes.length;
  $('numbers').replaceChildren(...r.ids.map((id, i) => {
    const correct = 'ABCDEF'[r.answers[id]] === state.bank.questions[id].answer;
    const status = !(id in r.answers) ? '' : correct ? 'ok' : 'bad';
    const btn = element('button', i + 1, status);
    btn.setAttribute('aria-label', '第 ' + (i + 1) + ' 题，' + ({ok:'答对', bad:'答错'}[status] || '未答'));
    if (!r.finished && i === r.index) btn.setAttribute('aria-current', 'step');
    btn.onclick = () => go(i);
    return btn;
  }));

  const current = $('numbers').querySelector('[aria-current]');
  if (current) {
    const box = $('numbers').getBoundingClientRect(), item = current.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) $('numbers').scrollTop += item.top - box.top - 6;
  }
  $('workspace').hidden = r.finished;
  document.querySelector('.shortcuts').hidden = r.finished;
  $('result').hidden = !r.finished;
  if (r.finished) {
    $('rate').textContent = Math.round(100 * right / done) + '%';
    $('message').textContent = review ? '本轮重练完成' : '本轮练习完成';
    $('summary').textContent = '答对 ' + right + ' 题，共 ' + done + ' 题。错题本还剩 ' + state.mistakes.length + ' 题。';
    $('retry').textContent = state.mistakes.length ? '重练错题 →' : '再练一轮 →';
    $('recap').replaceChildren();
    for (const miss of Practice.misses(state)) {
      const btn = element('button', '第 ' + (miss.index + 1) + ' 题 · ' + miss.topic);
      btn.append(element('span', miss.chosen + ' → ' + miss.answer + '   查看解析'));
      btn.onclick = () => go(miss.index);
      $('recap').append(btn);
    }
    return;
  }

  const id = r.ids[r.index], q = state.bank.questions[id], selected = r.answers[id];
  const answered = selected !== undefined;
  $('topic').textContent = q.topic;
  $('lastKey').textContent = 'ABCDEF'[q.options.length - 1];
  $('position').textContent = '第 ' + (r.index + 1) + ' 题 / 共 ' + r.ids.length + ' 题';
  $('question').textContent = q.title;
  $('answers').replaceChildren(...q.options.map((option, i) => {
    const letter = 'ABCDEF'[i], correct = q.answer === letter;
    const btn = element('button', '', 'option');
    btn.append(element('b', letter), element('span', option));
    btn.disabled = answered;
    if (answered && (correct || i === selected)) {
      btn.classList.add(correct ? 'ok' : 'bad');
      btn.append(element('strong', correct ? '✓' : '×'));
    }
    btn.onclick = () => {
      Practice.answer(state, i);
      update(false);
      $('next').focus({preventScroll:true});
      const feedback = $('feedback');
      if ($('next').getBoundingClientRect().bottom > innerHeight) {
        if (feedback.offsetHeight > innerHeight * .5) feedback.scrollIntoView({block:'start'});
        else $('next').scrollIntoView({block:'nearest'});
      }
    };
    return btn;
  }));
  $('feedback').replaceChildren();
  $('feedback').classList.toggle('missed', answered && q.answer !== 'ABCDEF'[selected]);
  if (answered) {
    const matched = q.answer === 'ABCDEF'[selected];
    $('feedback').append(
      element('strong', matched
        ? (review ? '回答正确，已移出错题本' : '回答正确，答案为 ' + q.answer)
        : '你选了 ' + 'ABCDEF'[selected] + '，正确答案为 ' + q.answer),
      element('p', q.explanation)
    );
  }
  $('next').disabled = !answered;
  $('nextLabel').textContent = left ? '下一题' : '查看结果';
  $('previous').disabled = r.index === 0;
}

$('next').onclick = () => { Practice.next(state); update(); };
$('previous').onclick = () => go(state[state.mode].index - 1);
$('practice').onclick = () => { state.mode = 'practice'; update(); };
$('jump').onclick = () => {
  const current = $('numbers').querySelector('[aria-current]');
  if (current) current.focus();
};
$('guide').onclick = $('help').onclick = () => $('bankHelp').showModal();

document.addEventListener('keydown', event => {
  if (event.repeat || event.isComposing || event.altKey || event.metaKey || event.ctrlKey ||
      $('bankHelp').open || event.target.matches('input,textarea,select,[contenteditable]')) return;
  const r = state[state.mode];
  if (r.finished) return;
  const cmd = Practice.shortcut(event.key, state.bank.questions[r.ids[r.index]].options.length);
  if (cmd === null) return;
  event.preventDefault();
  if (typeof cmd === 'number') $('answers').children[cmd].click();
  else if (cmd === 'previous') $('previous').click();
  else if (!$('next').disabled) $('next').click();
  else if (r.index + 1 < r.ids.length) go(r.index + 1);
});
$('review').onclick = () => { Practice.review(state); update(); };
$('restart').onclick = () => {
  if (!confirm('重新开始本轮练习？错题本会保留。')) return;
  if (state.mode === 'review') Practice.review(state);
  else state.practice = Practice.round(state.practice.ids);
  update();
};
$('retry').onclick = () => {
  if (state.mistakes.length) Practice.review(state);
  else { state.mode = 'practice'; state.practice = Practice.round(state.practice.ids); }
  update();
};

function replaceBank(bank) {
  const fresh = Practice.fresh(bank);
  if (!confirm('切换到《' + bank.name + '》会清空当前题库、进度和错题，确定继续？')) return;
  state = fresh;
  if ($('bankHelp').open) $('bankHelp').close();
  $('warning').hidden = true;
  update();
}
$('reset').onclick = () => replaceBank(Practice.example);
$('import').onclick = () => $('file').click();
$('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 512 * 1024) throw Error('文件不能超过 512 KB。');
    replaceBank(JSON.parse(await file.text()));
  } catch (error) {
    $('warning').textContent = error instanceof SyntaxError ? '无法读取 JSON，请检查文件格式。' : error.message;
    $('warning').hidden = false;
  }
};
$('download').onclick = () => {
  const blob = new Blob([JSON.stringify(Practice.example, null, 2)], {type:'application/json'});
  const a = element('a', '');
  a.href = URL.createObjectURL(blob);
  a.download = 'questions.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

if (!$('storage').textContent) $('storage').textContent = '练习记录保存在本机浏览器';
render();
