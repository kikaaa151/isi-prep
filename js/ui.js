// DOM helpers and the pieces shared by the views.
(function () {
  'use strict';

  const L = window.ISILogic;
  const ISI = window.ISI = { views: {}, data: null, ui: {} };

  const SOURCE_LABELS = {
    zapocet: 'Zo zápočtu',
    moodle: 'Moodle', lecture: 'Prednáška', teams: 'Teams', archive: 'Archív', quizlet: 'Quizlet', generated: 'Doplnená'
  };
  const TYPE_LABELS = { theory: 'Teoretická', practical: 'Praktická' };
  const FORM_LABELS = { choice: 'Výberová', fill: 'Dopisovacia', drop: 'Dropdown' };
  // Task types of the real credit test (`kind` of a question).
  const KIND_LABELS = {
    strom: 'Poradie BFS / DFS (strom, graf)',
    graf: 'Graf: f(n), cena cesty, expanzia',
    hlavolam: 'Loydov hlavolam: f(n)',
    algoritmus: 'Spoznaj algoritmus z kódu',
    pseudokod: 'Doplň pseudokód',
    sudoku: 'Sudoku',
    damy: 'N dám: konflikty',
    kod: 'Doplň kód',
    dataset: 'Dataset: riadky a stĺpce',
    vystup: 'Výstup kódu',
    metriky: 'Metriky z TP, TN, FP, FN'
  };

  // ---------------------------------------------------------------- data access

  if (window.ISI_DATA && Array.isArray(window.ISI_DATA.topics)) {
    const raw = window.ISI_DATA;
    const data = {
      builtAt: raw.builtAt,
      topics: raw.topics,
      weeks: raw.weeks || [],
      codes: raw.codes || [],
      questions: raw.questions || [],
      speed: raw.speed || { levels: [], libraries: [] },
      topicById: {},
      codeById: {},
      questionById: {}
    };
    data.topics.forEach(function (t, index) { t.short = 'T' + (index + 1); data.topicById[t.id] = t; });
    data.codes.forEach(function (c) { data.codeById[c.id] = c; });
    data.questions.forEach(function (q) { data.questionById[q.id] = q; });
    ISI.data = data;
  }

  function topicTitle(topicId) {
    const topic = topicId && ISI.data.topicById[topicId];
    return topic ? topic.title : 'Bez témy';
  }

  function topicShort(topicId) {
    const topic = topicId && ISI.data.topicById[topicId];
    return topic ? topic.short : '–';
  }

  // Topic keys that have questions, in topic order; questions without a topic come last.
  function questionTopicKeys() {
    const keys = ISI.data.topics.map(function (t) { return t.id; });
    if (ISI.data.questions.some(function (q) { return !q.topicId; })) keys.push(L.NO_TOPIC);
    return keys;
  }

  // ---------------------------------------------------------------- semester parts

  function partOf(topicId) {
    const topic = topicId && ISI.data.topicById[topicId];
    return topic ? topic.part || 1 : 0;
  }

  // { topicId: part } for the test composition.
  function partMap() {
    const map = {};
    ISI.data.topics.forEach(function (t) { map[t.id] = t.part || 1; });
    return map;
  }

  // The halves of the semester that have topics: [{ part, title, range, topics, weeks }].
  function semesterParts() {
    const parts = [];
    ISI.data.topics.forEach(function (topic) {
      const number = topic.part || 1;
      let part = parts.find(function (p) { return p.part === number; });
      if (!part) parts.push(part = { part: number, title: number + '. časť semestra', topics: [], weeks: [] });
      part.topics.push(topic);
      topic.weeks.forEach(function (week) { if (part.weeks.indexOf(week) < 0) part.weeks.push(week); });
    });
    parts.sort(function (a, b) { return a.part - b.part; });
    // A week shared by two parts belongs to the earlier one.
    const taken = new Set();
    parts.forEach(function (part) {
      part.weeks = part.weeks.filter(function (week) { return !taken.has(week); }).sort(function (a, b) { return a - b; });
      part.weeks.forEach(function (week) { taken.add(week); });
      const first = part.topics[0];
      const last = part.topics[part.topics.length - 1];
      part.range = (first === last ? first.short : first.short + '–' + last.short) +
        (part.weeks.length ? ' · ' + (part.weeks.length === 1 ? part.weeks[0] + '. týždeň'
          : part.weeks[0] + '.–' + part.weeks[part.weeks.length - 1] + '. týždeň') : '');
    });
    return parts;
  }

  // The part a week belongs to (0 when no topic covers the week).
  function partOfWeek(week) {
    const part = semesterParts().find(function (p) { return p.weeks.indexOf(week) >= 0; });
    return part ? part.part : 0;
  }

  // The heading that separates the two halves of the semester in a list.
  function partHeading(part, tag) {
    return h(tag || 'h2', { class: 'part-heading part-' + part.part },
      h('span', { class: 'part-number', 'aria-hidden': 'true' }, String(part.part)),
      h('span', { class: 'part-title' }, part.title),
      h('span', { class: 'part-range' }, part.range));
  }

  // Renders `items` under one heading per semester part; partOfItem(item) -> part number.
  function byPart(items, partOfItem, render, tag) {
    const parts = semesterParts();
    if (parts.length < 2) return render(items, null);
    return parts.map(function (part) {
      const own = items.filter(function (item) { return partOfItem(item) === part.part; });
      return own.length ? h('section', { class: 'part-group part-group-' + part.part }, partHeading(part, tag), render(own, part)) : null;
    });
  }

  // ---------------------------------------------------------------- elements

  // A small, consistent line-icon set. No font or network dependency.
  function icon(name) {
    const paths = {
      dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
      speed: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
      test: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM9 12h6m-6 4h4"/>',
      practice: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3H13a8 8 0 0 1 8 8.5Z"/><path d="m8 12 3 3 5-6"/>',
      theory: '<path d="M12 5C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/>',
      algorithms: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M10.6 7.1 6.4 16.9m7-9.8 4.2 9.8"/>',
      codes: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/>',
      weeks: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-13 4h2m4 0h2"/>',
      settings: '<path d="m10 2-1 3-3 1-3-1-1 4 3 2v3l-3 2 2 4 3-1 3 1 1 3 4-1 1-3 3-1 3 1 1-4-3-2v-3l3-2-2-4-3 1-3-1-1-3Z" transform="translate(0 -1) scale(.95)"/><circle cx="12" cy="11" r="3"/>',
      arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
    };
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.65');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', 'ui-icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = paths[name] || paths.arrow;
    return svg;
  }

  ISI.ui.icon = icon;

  function append(parent, children) {
    for (const child of children) {
      if (child == null || child === false) continue;
      if (Array.isArray(child)) append(parent, child);
      else parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
    }
  }

  // h('a', { class: 'btn', href: '#/', onclick: fn }, 'text', child, [children])
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (name) {
        const value = attrs[name];
        if (value == null || value === false) return;
        if (name === 'class') el.className = value;
        else if (name === 'html') el.innerHTML = value;
        else if (name.slice(0, 2) === 'on' && typeof value === 'function') el.addEventListener(name.slice(2), value);
        else if (value === true) el.setAttribute(name, '');
        else el.setAttribute(name, value);
      });
    }
    append(el, Array.prototype.slice.call(arguments, 2));
    return el;
  }

  function inline(tag, text, attrs) {
    return h(tag, Object.assign({ html: L.inlineHtml(text) }, attrs || {}));
  }

  function button(label, onclick, kind, attrs) {
    return h('button', Object.assign({ type: 'button', class: 'btn' + (kind ? ' btn-' + kind : ''), onclick: onclick }, attrs || {}), label);
  }

  function link(label, href, kind, attrs) {
    return h('a', Object.assign({ href: href, class: kind ? 'btn btn-' + kind : null }, attrs || {}), label);
  }

  function badge(text, kind, title) {
    return h('span', { class: 'badge' + (kind ? ' badge-' + kind : ''), title: title }, text);
  }

  function sourceBadge(source) {
    const kind = source === 'quizlet' ? 'warn' : source === 'zapocet' ? 'accent' : null;
    return badge(SOURCE_LABELS[source] || source, kind, 'Zdroj otázky');
  }

  function questionBadges(question) {
    const form = L.questionForm(question);
    return h('div', { class: 'badges' },
      badge(topicShort(question.topicId), 'accent', topicTitle(question.topicId)),
      badge(TYPE_LABELS[question.type] || question.type),
      form === 'fill' ? badge(FORM_LABELS.fill, null, 'Odpoveď sa píše') : null,
      form === 'drop' ? badge(FORM_LABELS.drop, null, 'Odpoveď sa vyberá z rozbaľovacích zoznamov v kóde') : null,
      question.kind ? badge(KIND_LABELS[question.kind] || question.kind, 'tag', 'Typ úlohy') : null,
      question.week ? badge(question.week + '. týždeň') : null,
      sourceBadge(question.source),
      question.practiceOnly ? badge('Len precvičovanie', null, 'Táto otázka sa do testu nedostane') : null,
      question.disputed ? badge('Sporná', 'warn', 'Odpoveď z Quizletu je v rozpore s prednáškami') : null);
  }

  function progressBar(value, label, kind) {
    const percent = Math.round(Math.max(0, Math.min(1, value || 0)) * 100);
    return h('div', {
      class: 'bar' + (kind ? ' bar-' + kind : ''), role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100',
      'aria-valuenow': String(percent), 'aria-label': label
    }, h('span', { style: 'width:' + percent + '%' }));
  }

  function emptyState(title, text, action) {
    return h('div', { class: 'empty' }, h('h2', null, title), text ? h('p', null, text) : null, action || null);
  }

  // ---------------------------------------------------------------- code

  // Colour calls without touching strings, comments, or the underlying code text.
  function enhanceCodeCalls(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement.closest('[class^="tk-"]')) nodes.push(walker.currentNode);
    }
    nodes.forEach(function (node) {
      const pattern = /\b([A-Za-z_][A-Za-z_0-9]*)(?=\s*\()/g;
      const text = node.textContent;
      let match;
      let start = 0;
      const parts = document.createDocumentFragment();
      while ((match = pattern.exec(text))) {
        parts.appendChild(document.createTextNode(text.slice(start, match.index)));
        parts.appendChild(h('span', { class: /^[A-Z]/.test(match[0]) ? 'tk-class' : 'tk-call' }, match[0]));
        start = pattern.lastIndex;
      }
      if (start) {
        parts.appendChild(document.createTextNode(text.slice(start)));
        node.replaceWith(parts);
      }
    });
    return root;
  }

  // Exact course terms only. Each text block gets a small emphasis budget.
  const STUDY_TERMS = [
    'učenie s učiteľom', 'učenie bez učiteľa', 'učenie posilňovaním', 'strojové učenie',
    'lineárna regresia', 'logistická regresia', 'cieľová premenná', 'rozhodovacia hranica',
    'rozhodovací strom', 'náhodný les', 'krížová validácia', 'validačná množina', 'testovacia množina',
    'výber príznakov', 'štandardizácia', 'škálovanie', 'imputácia', 'stratifikácia',
    'matica zámen', 'hyperparametre', 'hyperparameter', 'klasifikácia', 'regresia',
    'generalizácia', 'príznak', 'vzorka', 'pipeline', 'train/test', 'hold-out', 'grid search',
    'overfitting', 'underfitting', 'data leakage', 'pretrénovanie', 'únik informácie',
    'NumPy', 'Matplotlib', 'Python', 'pandas', 'scikit-learn', 'kernel',
    'K-fold', 'PCA', 'K-means', 'DBSCAN', 'SVM', 'KNN', 'k-NN', 'BFS', 'DFS', 'UCS', 'A*',
    'Greedy', 'CSP', 'MRV', 'LCV', 'backtracking', 'forward checking', 'heuristika',
    'Manhattan', 'prioritný front', 'open list', 'closed list', 'hill climbing',
    'simulované žíhanie', 'genetický algoritmus', 'accuracy', 'precision', 'recall', 'R²'
  ];
  const STUDY_PATTERN = new RegExp('(?<![\\p{L}\\p{N}_])(?:' + STUDY_TERMS
    .slice().sort(function (a, b) { return b.length - a.length; })
    .map(function (term) { return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') +
    ')(?![\\p{L}\\p{N}_])', 'giu');
  const CAUTION_TERM = /^(overfitting|underfitting|data leakage|pretrénovanie|únik informácie)$/i;

  function emphasizeStudy(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    const counts = new WeakMap();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement.closest('pre, code, strong, b, a, h1, h2, h3, h4, .study-term')) nodes.push(node);
    }
    nodes.forEach(function (node) {
      const block = node.parentElement.closest('p, li, td, th') || node.parentElement;
      let count = counts.get(block) || 0;
      if (count >= 2) return;
      const text = node.textContent;
      const seen = new Set();
      const parts = document.createDocumentFragment();
      let start = 0;
      let match;
      STUDY_PATTERN.lastIndex = 0;
      while (count < 2 && (match = STUDY_PATTERN.exec(text))) {
        const term = match[0];
        if (seen.has(term.toLocaleLowerCase('sk'))) continue;
        seen.add(term.toLocaleLowerCase('sk'));
        parts.appendChild(document.createTextNode(text.slice(start, match.index)));
        parts.appendChild(h('strong', { class: 'study-term' + (CAUTION_TERM.test(term) ? ' study-term-caution' : '') }, term));
        start = STUDY_PATTERN.lastIndex;
        count++;
      }
      if (start) {
        parts.appendChild(document.createTextNode(text.slice(start)));
        node.replaceWith(parts);
        counts.set(block, count);
      }
    });
  }

  function organizeWeekNotes(root) {
    let section = null;
    Array.from(root.childNodes).forEach(function (node) {
      if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'H2') {
        const title = L.fold(node.textContent);
        const kind = title.includes('zapamatat') ? 'recap' : title.includes('robilo') ? 'work' : 'resources';
        section = h('section', { class: 'study-section study-section-' + kind, 'aria-labelledby': node.id || null });
        root.insertBefore(section, node);
      }
      if (section) section.appendChild(node);
    });
    root.querySelectorAll('.study-section-work > ol > li > strong:first-child:not(.study-term)').forEach(function (heading) {
      const next = heading.nextSibling;
      if (!next || next.nodeType !== Node.TEXT_NODE) return;
      const separator = /^\s*[–—:-]\s*/.exec(next.textContent);
      if (!separator) return;
      // Keep the original punctuation in the DOM while displaying a separate title.
      next.splitText(separator[0].length);
      heading.after(h('span', { class: 'study-step-separator', 'aria-hidden': 'true' }, next.textContent));
      next.remove();
    });
  }

  // The HTML of every line: highlighted Python, or the text as written (pictures, pseudocode in words).
  function codeLines(code, plain) {
    return plain ? code.split('\n').map(L.escapeHtml) : L.highlightPython(code);
  }

  // <pre> with one block element per line; opts: { keyLines, numbers, plain }
  function codeBlock(code, opts) {
    const o = opts || {};
    const keys = new Set(o.keyLines || []);
    const html = codeLines(code, o.plain).map(function (line, index) {
      return '<span class="line' + (keys.has(index) ? ' line-key' : '') + '">' + line + '\n</span>';
    }).join('');
    const block = h('code', { html: html });
    return h('pre', { class: 'code' + (o.numbers ? ' code-numbered' : ''), tabindex: '0', 'data-language': o.plain ? null : 'Python' },
      o.plain ? block : enhanceCodeCalls(block));
  }

  // Highlights the fenced Python blocks of build-time HTML.
  function enhanceArticle(root) {
    root.querySelectorAll('pre > code').forEach(function (code) {
      const pre = code.parentNode;
      pre.classList.add('code');
      pre.setAttribute('tabindex', '0');
      if (/language-(python|py)\b/.test(code.className)) {
        pre.setAttribute('data-language', 'Python');
        code.innerHTML = L.highlightPython(code.textContent.replace(/\n$/, '')).join('\n');
        enhanceCodeCalls(code);
      }
    });
    emphasizeStudy(root);
    if (root.classList.contains('week-notes')) organizeWeekNotes(root);
    return root;
  }

  function article(html, extraClass) {
    return enhanceArticle(h('div', { class: 'prose' + (extraClass ? ' ' + extraClass : ''), html: html }));
  }

  // ---------------------------------------------------------------- questions

  // The markers {{n}} travel through the highlighter as one private-use name token.
  const GAP_SOURCE = /\{\{(\d+)\}\}/g;
  const GAP_TOKEN = /\uE000(\d+)\uE001/g;
  // Task kinds whose `code` is a picture or pseudocode in words, not Python.
  const PLAIN_KINDS = { strom: true, graf: true, hlavolam: true, pseudokod: true, sudoku: true, damy: true, metriky: true };

  function isPlain(question) {
    return PLAIN_KINDS[question.kind] === true;
  }

  // One gap of a dropdown question: a <select> while answering, the evaluated choice afterwards.
  function gapControl(question, index, o) {
    const gap = question.gaps[index];
    const number = h('span', { class: 'gap-number', 'aria-hidden': 'true' }, String(index + 1));
    if (!gap) return h('span', { class: 'gap' }, number);
    const chosen = (o.selected || [])[index];
    const chosenText = gap.options[chosen];
    if (o.reveal) {
      const ok = gap.correct.indexOf(chosen) >= 0;
      return h('span', { class: 'gap gap-' + (ok ? 'ok' : 'bad') }, number,
        ok ? h('span', { class: 'gap-value' }, chosenText) : [
          h('s', { class: 'gap-value', title: 'Tvoja voľba' }, chosenText === undefined ? 'nevybrané' : chosenText),
          h('span', { class: 'gap-fix', title: 'Správne' }, gap.options[gap.correct[0]])]);
    }
    const order = (o.order || [])[index] || gap.options.map(function (_, k) { return k; });
    const select = h('select', {
      class: 'gap-select', 'aria-label': 'Medzera ' + (index + 1),
      onchange: function () { if (o.onSelect) o.onSelect(index, select.value === '' ? -1 : Number(select.value)); }
    }, h('option', { value: '' }, '– vyber –'), order.map(function (k) {
      return gap.options[k] === undefined ? null : h('option', { value: String(k) }, gap.options[k]);
    }));
    select.value = chosenText === undefined ? '' : String(chosen);
    return h('span', { class: 'gap' }, number, select);
  }

  /**
   * The code of a dropdown question with its gaps. opts: { order, selected, onSelect } while answering,
   * { selected, reveal: true } for the evaluated state; order[gap] = option order, selected[gap] = option index.
   */
  function clozeBlock(question, opts, text) {
    const o = opts || {};
    const source = (text === undefined ? question.code : text).replace(GAP_SOURCE, function (_, n) { return '\uE000' + n + '\uE001'; });
    const plain = isPlain(question);
    const html = codeLines(source, plain).map(function (line) {
      return '<span class="line">' + line.replace(GAP_TOKEN, '<span data-gap="$1"></span>') + '\n</span>';
    }).join('');
    const code = h('code', { html: html });
    if (!plain) enhanceCodeCalls(code);
    code.querySelectorAll('[data-gap]').forEach(function (slot) {
      slot.replaceWith(gapControl(question, Number(slot.getAttribute('data-gap')) - 1, o));
    });
    return h('pre', {
      class: 'code code-cloze' + (plain ? '' : ' code-numbered') + (o.reveal ? ' is-revealed' : ''), 'data-language': plain ? null : 'Python'
    }, code);
  }

  // The evaluated gaps as a list under the code (the wrong ones with the right option).
  function gapSummary(question, selected) {
    const picked = selected || [];
    return h('ul', { class: 'gap-summary' }, question.gaps.map(function (gap, index) {
      const ok = gap.correct.indexOf(picked[index]) >= 0;
      const chosen = gap.options[picked[index]];
      return h('li', { class: 'gap-line gap-line-' + (ok ? 'ok' : 'bad') },
        h('span', { class: 'gap-number', 'aria-hidden': 'true' }, String(index + 1)),
        h('span', null, 'Medzera ' + (index + 1) + ': ', chosen === undefined ? h('em', null, 'nevybrané') : h('code', null, chosen), ' ',
          h('span', { class: 'option-note' }, ok ? '✓ správne' : '✗ nesprávne'),
          ok ? null : [' – správne je ', gap.correct.map(function (k, at) { return [at ? ' alebo ' : null, h('code', null, gap.options[k])]; })]));
    }));
  }

  // ---------------------------------------------------------------- figures of the word problems

  function graphSvg(fig) {
    const labelled = fig.nodes.some(function (n) { return n.h !== undefined; });
    const DX = labelled ? 98 : 68;
    const DY = 76;
    const R = 17;
    const M = 30;
    const maxX = Math.max.apply(null, fig.nodes.map(function (n) { return n.x; }));
    const maxY = Math.max.apply(null, fig.nodes.map(function (n) { return n.y; }));
    const W = maxX * DX + 2 * M + (labelled ? 44 : 0);
    const H = maxY * DY + 2 * M;
    function px(p) { return [M + p[0] * DX, M + p[1] * DY]; }
    function toward(from, to, by) {
      const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      return [from[0] + (to[0] - from[0]) / len * by, from[1] + (to[1] - from[1]) / len * by];
    }
    const goalAt = {};
    fig.nodes.forEach(function (n) { if (n.goal) goalAt[n.x + ',' + n.y] = true; });
    let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">';
    if (fig.directed) {
      out += '<defs><marker id="qfig-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">' +
        '<path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
    }
    fig.edges.forEach(function (edge) {
      const pts = edge.points.map(px);
      const first = pts[0];
      const last = pts[pts.length - 1];
      const endGap = R + (goalAt[edge.points[edge.points.length - 1].join(',')] ? 4 : 0) + (fig.directed ? 2 : 0);
      let d;
      let at;
      if (edge.bow || pts.length === 3) {
        // A quadratic curve: bowed under the row, or through the free slot of a long edge.
        const ctrl = edge.bow ? [(first[0] + last[0]) / 2, first[1] + DY * 0.62]
          : [2 * pts[1][0] - (first[0] + last[0]) / 2, 2 * pts[1][1] - (first[1] + last[1]) / 2];
        const a = toward(first, ctrl, R);
        const b = toward(last, ctrl, endGap);
        d = 'M' + a + 'Q' + ctrl + ' ' + b;
        at = [(a[0] + 2 * ctrl[0] + b[0]) / 4, (a[1] + 2 * ctrl[1] + b[1]) / 4];
      } else {
        const a = toward(first, pts[1], R);
        const b = toward(last, pts[pts.length - 2], endGap);
        d = 'M' + [a].concat(pts.slice(1, -1), [b]).join('L');
        const mid = Math.floor((pts.length - 1) / 2);
        at = [(pts[mid][0] + pts[mid + 1][0]) / 2, (pts[mid][1] + pts[mid + 1][1]) / 2];
      }
      out += '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.5"' +
        (fig.directed ? ' marker-end="url(#qfig-arrow)"' : '') + '/>';
      if (edge.cost !== undefined) {
        const side = last[0] < first[0] - 1 ? -1 : 1;
        out += '<text class="qfig-cost" x="' + (at[0] + side * 9) + '" y="' + (at[1] + 5) + '" text-anchor="' +
          (side < 0 ? 'end' : 'start') + '">' + edge.cost + '</text>';
      }
    });
    fig.nodes.forEach(function (n) {
      const p = px([n.x, n.y]);
      if (n.goal) out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (R + 4) + '" fill="none" stroke="currentColor" stroke-width="1.5"/>';
      out += '<circle class="qfig-node" cx="' + p[0] + '" cy="' + p[1] + '" r="' + R + '"/>' +
        '<text class="qfig-id" x="' + p[0] + '" y="' + (p[1] + 5) + '" text-anchor="middle"' +
        (n.id.length > 1 ? ' font-size="13"' : '') + '>' + L.escapeHtml(n.id) + '</text>';
      if (n.h !== undefined) {
        out += '<text class="qfig-h" x="' + (p[0] + R + (n.goal ? 9 : 6)) + '" y="' + (p[1] + 5) + '">h=' + n.h + '</text>';
      }
    });
    return out + '</svg>';
  }

  function gridFigure(fig) {
    if (fig.type === 'sudoku') {
      const cells = [h('span', { class: 'qfig-lab' })];
      for (let c = 0; c < fig.size; c++) cells.push(h('span', { class: 'qfig-lab' }, 's' + (c + 1)));
      fig.rows.forEach(function (row, r) {
        cells.push(h('span', { class: 'qfig-lab' }, 'r' + (r + 1)));
        row.forEach(function (value, c) {
          const mark = /^[A-Za-z]$/.test(value);
          cells.push(h('span', {
            class: 'qfig-cell' + (mark ? ' qfig-mark' : '') + (c % fig.block === 0 ? ' edge-l' : '') + (r % fig.block === 0 ? ' edge-t' : '') +
              (c === fig.size - 1 ? ' edge-r' : '') + (r === fig.size - 1 ? ' edge-b' : '')
          }, value === '.' ? '' : value));
        });
      });
      return h('div', { class: 'qfig-grid', style: 'grid-template-columns: 30px repeat(' + fig.size + ', 36px)' }, cells);
    }
    if (fig.type === 'queens') {
      const cells = [h('span', { class: 'qfig-lab' })];
      for (let c = 0; c < fig.size; c++) cells.push(h('span', { class: 'qfig-lab' }, String(c)));
      fig.rows.forEach(function (row, r) {
        cells.push(h('span', { class: 'qfig-lab' }, String(r)));
        row.forEach(function (queen, c) {
          cells.push(h('span', { class: 'qfig-cell qfig-square' + ((r + c) % 2 ? ' is-dark' : '') + (queen ? ' qfig-queen' : '') }, queen ? '♛' : ''));
        });
      });
      return h('div', { class: 'qfig-axes' },
        h('span', { class: 'qfig-axis' }, 'stĺpec →'),
        h('div', { class: 'qfig-grid', style: 'grid-template-columns: 30px repeat(' + fig.size + ', 36px)' }, cells),
        h('span', { class: 'qfig-axis' }, '↓ riadok'));
    }
    if (fig.type === 'puzzle') {
      return h('div', { class: 'qfig-pair' }, fig.boards.map(function (board, k) {
        return h('div', { class: 'qfig-board' },
          h('span', { class: 'qfig-axis' }, fig.titles[k]),
          h('div', { class: 'qfig-grid qfig-tiles', style: 'grid-template-columns: repeat(' + board.length + ', 44px)' },
            [].concat.apply([], board).map(function (tile) {
              return h('span', { class: 'qfig-cell qfig-tile' + (tile === '_' ? ' is-blank' : '') }, tile === '_' ? '' : tile);
            })));
      }));
    }
    return h('table', { class: 'qfig-table' },
      h('thead', null, h('tr', null, fig.head.map(function (cell) { return h('th', null, cell); }))),
      h('tbody', null, fig.rows.map(function (row) {
        return h('tr', null, row.map(function (cell, k) { return h(k ? 'td' : 'th', null, cell); }));
      })));
  }

  // The drawn picture; the text it was read from stays available to screen readers.
  function figureBlock(fig, source) {
    const text = source.slice(0, source.length - fig.rest.length).replace(/\s+$/, '');
    return h('div', { class: 'qfig' },
      h('div', { class: 'qfig-art', role: 'img', 'aria-label': text },
        fig.type === 'graph' ? h('div', { class: 'qfig-svg', html: graphSvg(fig) }) : gridFigure(fig)),
      fig.legend ? h('p', { class: 'qfig-legend' }, fig.legend) : null);
  }

  // `cloze`: the state of a dropdown question (see clozeBlock); its code is where the answer goes.
  function questionBody(question, cloze) {
    const cloz = L.isCloze(question);
    let fig = question.source === 'zapocet' ? L.parseFigure(question) : null;
    // The gaps of a dropdown question must stay in the text under the picture.
    if (fig && cloz && question.code.split('{{').length !== fig.rest.split('{{').length) fig = null;
    const code = fig ? fig.rest : question.code;
    return [
      inline('p', question.text, { class: 'question-text' }),
      fig ? figureBlock(fig, question.code) : null,
      !code ? null : cloz ? clozeBlock(question, cloze, code)
        : codeBlock(code, { numbers: !isPlain(question), plain: isPlain(question) })
    ];
  }

  /**
   * The options as checkboxes. opts: { order, selected, onToggle } while answering,
   * { order, selected, reveal: true } for the evaluated state.
   */
  function optionList(question, opts) {
    const selected = new Set(opts.selected || []);
    return h('ul', { class: 'options' + (opts.reveal ? ' options-revealed' : '') }, opts.order.map(function (original, position) {
      const option = question.options[original];
      if (!option) return null;
      const ticked = selected.has(original);
      let state = '';
      let note = null;
      if (opts.reveal) {
        if (ticked && option.correct) { state = ' option-right'; note = '✓ správne označená'; }
        else if (ticked) { state = ' option-wrong'; note = '✗ nesprávne označená'; }
        else if (option.correct) { state = ' option-missed'; note = '○ správna, neoznačená'; }
      }
      const input = h('input', {
        type: 'checkbox', checked: ticked, disabled: !!opts.reveal, 'data-option': String(position),
        onchange: opts.onToggle ? function () { opts.onToggle(original, input.checked); } : null
      });
      input.checked = ticked;
      return h('li', null, h('label', { class: 'option' + state },
        input,
        h('span', { class: 'option-key', 'aria-hidden': 'true' }, String(position + 1)),
        inline('span', option.text, { class: 'option-text' }),
        note ? h('span', { class: 'option-note' }, note) : null));
    }));
  }

  /**
   * The text field of a fill-in question. opts: { value, onInput, onEnter } while answering,
   * { value, reveal: true } for the evaluated state (shows the accepted answers).
   */
  function fillInput(question, opts) {
    const value = opts.value || '';
    if (opts.reveal) {
      const ok = L.isAnswerCorrect(question, value);
      return h('div', { class: 'fill-answer fill-' + (ok ? 'ok' : 'bad') },
        h('p', null, h('span', { class: 'muted' }, 'Tvoja odpoveď: '),
          value.trim() ? h('code', null, value) : h('em', null, 'bez odpovede'),
          ' ', h('span', { class: 'option-note' }, ok ? '✓ správne' : '✗ nesprávne')),
        ok && question.answers.length === 1 ? null : h('p', null, h('span', { class: 'muted' },
          question.answers.length > 1 ? 'Uznávané odpovede: ' : 'Správna odpoveď: '),
        question.answers.map(function (answer, index) {
          return [index ? ' · ' : null, h('code', null, answer)];
        })));
    }
    const input = h('input', {
      type: 'text', class: 'fill-input', value: value, autocomplete: 'off', autocapitalize: 'off',
      autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Tvoja odpoveď', placeholder: 'Napíš odpoveď…',
      oninput: function () { if (opts.onInput) opts.onInput(input.value); },
      onkeydown: function (event) {
        if (event.key === 'Enter' && !event.repeat && opts.onEnter) {
          event.preventDefault();
          opts.onEnter();
        }
      }
    });
    input.value = value;
    return h('div', { class: 'fill-answer' }, input,
      h('small', { class: 'muted' }, (L.answerIgnoresCase(question)
        ? 'Na veľkých/malých písmenách,'
        : 'Ako v Pythone záleží na veľkých/malých písmenách; na') +
        ' diakritike, úvodzovkách a medzerách okolo zátvoriek či čiarok nezáleží.'));
  }

  function explanationBox(question) {
    return h('div', { class: 'explanation' },
      h('h3', null, 'Vysvetlenie'),
      inline('p', question.explanation),
      question.disputed ? h('p', { class: 'note note-warn' },
        'Sporná otázka: odpoveď z Quizletu je v rozpore s prednáškami – riaď sa vysvetlením.') : null);
  }

  // Digits 1-8 toggle the options, Enter confirms. Returns the function that removes the handler.
  function questionKeys(root, onEnter) {
    function handler(event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (document.querySelector('dialog[open]')) return;
      const target = event.target;
      const tag = target && target.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && target.type !== 'checkbox')) return;
      if (/^[1-8]$/.test(event.key)) {
        const input = root.querySelector('input[data-option="' + (Number(event.key) - 1) + '"]');
        if (input && !input.disabled) {
          input.click();
          input.focus();
          event.preventDefault();
        }
      } else if (event.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') {
        event.preventDefault();
        onEnter();
      }
    }
    document.addEventListener('keydown', handler);
    return function () { document.removeEventListener('keydown', handler); };
  }

  // ---------------------------------------------------------------- feedback

  function toast(message, kind) {
    const region = document.getElementById('toasts');
    if (!region) return;
    const item = h('div', { class: 'toast' + (kind ? ' toast-' + kind : '') }, message);
    region.appendChild(item);
    setTimeout(function () { item.remove(); }, 5000);
  }

  // Resolves to true when the user confirms. opts: { title, text, confirm, cancel, danger }
  function confirmDialog(opts) {
    return new Promise(function (resolve) {
      const dialog = h('dialog', { class: 'dialog', 'aria-labelledby': 'dialog-title' },
        h('h2', { id: 'dialog-title' }, opts.title),
        h('p', null, opts.text),
        h('div', { class: 'dialog-actions' },
          button(opts.cancel || 'Zrušiť', function () { dialog.close('cancel'); }),
          button(opts.confirm || 'Potvrdiť', function () { dialog.close('ok'); }, opts.danger ? 'danger' : 'primary')));
      if (typeof dialog.showModal !== 'function') {
        resolve(window.confirm(opts.title + '\n\n' + opts.text));
        return;
      }
      document.body.appendChild(dialog);
      dialog.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          dialog.close('cancel');
        }
      });
      dialog.addEventListener('close', function () {
        dialog.remove();
        resolve(dialog.returnValue === 'ok');
      });
      dialog.showModal();
    });
  }

  // ---------------------------------------------------------------- formatting

  function formatDate(timestamp) {
    const d = new Date(timestamp);
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes());
  }

  function formatDuration(seconds) {
    const total = Math.max(0, Math.round(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m ? m + ' min ' + (s ? s + ' s' : '') : s + ' s';
  }

  function percentText(value) {
    return value == null ? '–' : Math.round(value * 100) + ' %';
  }

  // Slovak plural: plural(5, 'otázka', 'otázky', 'otázok') -> '5 otázok'
  function plural(count, one, few, many) {
    return count + ' ' + (count === 1 ? one : count >= 2 && count <= 4 ? few : many);
  }

  // Inline SVG trend of values 0..1 (oldest first).
  function sparkline(values, label) {
    const width = 160;
    const height = 44;
    const pad = 5;
    const points = values.map(function (value, index) {
      const x = values.length === 1 ? width / 2 : pad + (index * (width - 2 * pad)) / (values.length - 1);
      const y = height - pad - Math.max(0, Math.min(1, value)) * (height - 2 * pad);
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    });
    const path = points.map(function (p, index) { return (index ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ');
    const dots = points.map(function (p, index) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (index === points.length - 1 ? 3.5 : 2) + '"/>';
    }).join('');
    return h('span', {
      class: 'sparkline', role: 'img', 'aria-label': label,
      html: '<svg viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" focusable="false">' +
        '<path d="' + path + '"/>' + dots + '</svg>'
    });
  }

  function rememberStudy(route, label) {
    window.ISIStore.update(function (state) {
      state.lastStudy = { route: route, label: label, at: Date.now() };
    });
  }

  Object.assign(ISI.ui, {
    SOURCE_LABELS: SOURCE_LABELS,
    TYPE_LABELS: TYPE_LABELS,
    FORM_LABELS: FORM_LABELS,
    KIND_LABELS: KIND_LABELS,
    topicTitle: topicTitle,
    topicShort: topicShort,
    questionTopicKeys: questionTopicKeys,
    partOf: partOf,
    partOfWeek: partOfWeek,
    partMap: partMap,
    semesterParts: semesterParts,
    partHeading: partHeading,
    byPart: byPart,
    clozeBlock: clozeBlock,
    gapSummary: gapSummary,
    h: h,
    inline: inline,
    button: button,
    link: link,
    badge: badge,
    sourceBadge: sourceBadge,
    questionBadges: questionBadges,
    progressBar: progressBar,
    emptyState: emptyState,
    codeBlock: codeBlock,
    enhanceArticle: enhanceArticle,
    article: article,
    questionBody: questionBody,
    optionList: optionList,
    fillInput: fillInput,
    explanationBox: explanationBox,
    questionKeys: questionKeys,
    toast: toast,
    confirmDialog: confirmDialog,
    formatDate: formatDate,
    formatDuration: formatDuration,
    percentText: percentText,
    plural: plural,
    sparkline: sparkline,
    rememberStudy: rememberStudy
  });
})();
