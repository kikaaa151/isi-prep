// Sanity check of the built js/data.js against the app logic. Run: node tools/check-data.js [path to data.js]
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const L = require(path.join(__dirname, '..', 'js', 'logic.js'));

const file = process.argv[2] || path.join(__dirname, '..', 'js', 'data.js');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox);
const data = sandbox.window.ISI_DATA;
assert.ok(data && Array.isArray(data.topics), 'window.ISI_DATA is missing');

const problems = [];
function check(condition, message) {
  if (!condition) problems.push(message);
}

const topicIds = new Set(data.topics.map((t) => t.id));
const parts = {};
data.topics.forEach((t) => { parts[t.id] = t.part || 1; });
const clozeSizes = [];

data.codes.forEach((code) => {
  const lines = code.code.split('\n');
  check(topicIds.has(code.topicId), code.id + ': unknown topic');
  check(L.highlightPython(code.code).length === lines.length, code.id + ': highlighter changed the line count');
  check(L.tokenizePython(code.code).map((t) => t.s).join('') === code.code, code.id + ': tokens do not reproduce the code');
  const same = L.diffCode(code.code, code.code, code.keyLines);
  check(same.score === 1 && same.rows.every((row) => row.type === 'ok'), code.id + ': the reference does not match itself');
  check(same.refLines > 0, code.id + ': no code lines');
  check(!code.core === !code.simpleHtml, code.id + ': a walkthrough belongs to core exercises only');
  check(code.keyLines.every((index) => index >= 0 && index < lines.length && lines[index].trim()), code.id + ': key line out of range or blank');
  check(code.keyLines.length === 0 || same.rows.some((row) => row.isKey), code.id + ': key lines map to no logical line');
  L.fillLines(code.code, code.keyLines).forEach((index) => {
    check(L.normalizeFragment(lines[index]) !== '', code.id + ': blanked line ' + (index + 1) + ' has no code');
    check(L.fragmentsEqual(lines[index], lines[index].trim() + '  # comment'), code.id + ': blanked line ' + (index + 1) + ' does not match itself');
  });
  // The comparison must not depend on the indentation width, blank lines or comments.
  if (code.code.indexOf('"""') < 0 && code.code.indexOf("'''") < 0) {
    const reformatted = lines
      .filter((line) => line.trim() && line.trim()[0] !== '#')
      .map((line) => line.replace(/^( {4})+/, (indent) => '  '.repeat(indent.length / 4)))
      .join('\n\n');
    const diff = L.diffCode(code.code, reformatted, code.keyLines);
    check(diff.score === 1, code.id + ': a 2-space re-indented copy scores ' + diff.percent + ' %');
  }
  const withoutFirst = L.diffCode(code.code, lines.slice(1).join('\n'), code.keyLines);
  check(withoutFirst.score < 1 || !lines[0].trim() || lines[0].trim()[0] === '#', code.id + ': removing the first line is not detected');
  // The dropdown mode: every blanked line has its own text among the options and something to confuse it with.
  const cloze = L.codeCloze(code, data.codes.filter((c) => c.topicId === code.topicId));
  check(cloze.blanks.length > 0, code.id + ': the dropdown mode has no gap');
  check(cloze.options.length >= 3 && cloze.options.length <= 8 || cloze.options.length === new Set(cloze.answers).size,
    code.id + ': the dropdown mode offers ' + cloze.options.length + ' options');
  check(new Set(cloze.options).size === cloze.options.length, code.id + ': a dropdown option twice');
  cloze.blanks.forEach((index, at) => {
    check(L.fragmentsEqual(cloze.options[cloze.answers[at]], lines[index]), code.id + ': line ' + (index + 1) + ' is not its own answer');
  });
  clozeSizes.push(cloze.options.length);
});

data.questions.forEach((q) => {
  check(q.topicId === null || topicIds.has(q.topicId), q.id + ': unknown topic');
  // A word problem whose `code` is a picture in text must be recognised, otherwise it is shown as raw text.
  if (q.source === 'zapocet' && q.code && ['strom', 'graf', 'hlavolam', 'sudoku', 'damy', 'metriky'].includes(q.kind) &&
      !/^(import |from |def |\w+ = )/m.test(q.code.split('\n')[0])) {
    const fig = L.parseFigure(q);
    check(fig !== null, q.id + ': the picture in `code` is not recognised (see parseFigure)');
    if (fig && L.isCloze(q)) check(q.code.split('{{').length === fig.rest.split('{{').length, q.id + ': a gap lies inside the picture');
  }
  if (L.isCloze(q)) {
    check(q.options.length === 0 && !L.isFillIn(q), q.id + ': a dropdown question has options or answers');
    const markers = (q.code || '').match(/\{\{\d+\}\}/g) || [];
    check(markers.length === q.gaps.length, q.id + ': ' + markers.length + ' markers for ' + q.gaps.length + ' gaps');
    q.gaps.forEach((gap, index) => {
      check(gap.options.length >= 2 && gap.options.length <= 8, q.id + ': gap ' + (index + 1) + ' has ' + gap.options.length + ' options');
      check(gap.correct.length > 0 && gap.correct.length < gap.options.length, q.id + ': gap ' + (index + 1) + ' has no right or no wrong option');
      check(gap.correct.every((k) => k >= 0 && k < gap.options.length), q.id + ': gap ' + (index + 1) + ' points outside its options');
    });
    const right = q.gaps.map((gap) => gap.correct[0]);
    check(L.isAnswerCorrect(q, right), q.id + ': the correct answer is not accepted');
    check(!L.isAnswerCorrect(q, []), q.id + ': an empty answer is accepted');
    q.gaps.forEach((gap, index) => {
      const wrong = right.slice();
      wrong[index] = gap.options.findIndex((_, k) => gap.correct.indexOf(k) < 0);
      check(!L.isAnswerCorrect(q, wrong), q.id + ': a wrong option in gap ' + (index + 1) + ' is accepted');
    });
  } else if (L.isFillIn(q)) {
    check(q.options.length === 0, q.id + ': a fill-in question has options');
    q.answers.forEach((answer) => {
      check(L.isAnswerCorrect(q, answer), q.id + ': the accepted answer "' + answer + '" is not accepted');
      check(L.normalizeAnswer(answer) !== '', q.id + ': the answer "' + answer + '" normalises to nothing');
    });
    check(!L.isAnswerCorrect(q, ''), q.id + ': an empty answer is accepted');
  } else {
    check(L.isAnswerCorrect(q, L.correctIndexes(q)), q.id + ': the correct answer is not accepted');
    check(!L.isAnswerCorrect(q, []), q.id + ': an empty answer is accepted');
  }
  check(L.inlineHtml(q.text).indexOf('<script') < 0, q.id + ': unescaped HTML');
  if (q.code) check(L.highlightPython(q.code).length === q.code.split('\n').length, q.id + ': highlighter changed the line count');
});

if (data.questions.length) {
  const twoParts = new Set(Object.values(parts)).size > 1;
  const tally = { practical: 0, second: 0, quizlet: 0, drop: 0, fill: 0, total: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    const picked = L.composeTest(data.questions, { count: 15, parts: parts }, L.mulberry32(seed));
    const points = L.distributePoints(picked.map((q) => q.type), 100);
    check(new Set(picked.map((q) => q.id)).size === picked.length, 'seed ' + seed + ': a question twice in one test');
    check(points.reduce((a, b) => a + b, 0) === 100, 'seed ' + seed + ': points do not sum to 100');
    check(!picked.some((q) => q.practiceOnly), 'seed ' + seed + ': a practice-only question in a test');
    if (data.questions.length >= 100) {
      const practical = picked.filter((q) => q.type === 'practical').length;
      const second = picked.filter((q) => parts[q.topicId] === 2).length;
      const kinds = {};
      picked.forEach((q) => { if (q.kind) kinds[q.kind] = (kinds[q.kind] || 0) + 1; });
      check(picked.length === 15, 'seed ' + seed + ': ' + picked.length + ' questions');
      check(practical === 10 || practical === 11, 'seed ' + seed + ': ' + practical + ' practical questions');
      if (twoParts) check(second === 9 || second === 10, 'seed ' + seed + ': ' + second + ' questions of part 2');
      check(Object.values(kinds).every((n) => n <= 2), 'seed ' + seed + ': more than two tasks of a kind ' + JSON.stringify(kinds));
      check(picked.filter((q) => q.source === 'quizlet').length <= 3, 'seed ' + seed + ': more than three Quizlet questions');
      tally.practical += practical;
      tally.second += second;
      tally.quizlet += picked.filter((q) => q.source === 'quizlet').length;
      tally.drop += picked.filter(L.isCloze).length;
      tally.fill += picked.filter(L.isFillIn).length;
      tally.total += picked.length;
    }
  }
  const sample = L.composeTest(data.questions, { count: 15, parts: parts }, L.mulberry32(7));
  const practical = sample.filter((q) => q.type === 'practical').length;
  console.log('Sample test: ' + sample.length + ' questions, ' + (sample.length - practical) + ' theory + ' + practical +
    ' practical, topics: ' + new Set(sample.map((q) => q.topicId)).size + ', points: ' +
    L.distributePoints(sample.map((q) => q.type), 100).join(' '));
  if (tally.total) {
    const share = (n) => Math.round((100 * n) / tally.total) + ' %';
    console.log('300 tests: practical ' + share(tally.practical) + ', part 2 ' + share(tally.second) + ', dropdown ' + share(tally.drop) +
      ', typed ' + share(tally.fill) + ', Quizlet ' + share(tally.quizlet));
  }
}
if (clozeSizes.length) {
  console.log('Dropdown mode of the codes: ' + Math.min(...clozeSizes) + '-' + Math.max(...clozeSizes) + ' options per exercise');
}

console.log(data.topics.length + ' topics, ' + data.codes.length + ' codes, ' + data.questions.length + ' questions checked');
if (problems.length) {
  problems.forEach((message) => console.error('PROBLEM  ' + message));
  process.exit(1);
}
console.log('OK');
