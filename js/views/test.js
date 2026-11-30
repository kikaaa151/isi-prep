// Test: the simulation of the credit test (start screen, sequential run, result with review).
(function () {
  'use strict';

  const ISI = window.ISI;
  const ui = ISI.ui;
  const h = ui.h;
  const L = window.ISILogic;
  const store = window.ISIStore;
  const WARN_SECONDS = 300;
  const CONFIG_PROFILE = 2;

  // ---------------------------------------------------------------- engine

  function allSources() {
    const present = new Set(ISI.data.questions.map(function (q) { return q.source; }));
    return Object.keys(ui.SOURCE_LABELS).filter(function (s) { return present.has(s); });
  }

  // The stored start-screen settings, limited to what the current content offers.
  function loadConfig() {
    const saved = store.state.testConfig || {};
    const topicKeys = ui.questionTopicKeys();
    const sources = allSources();
    function subset(list, all) {
      if (!Array.isArray(list)) return all.slice();
      const kept = all.filter(function (x) { return list.indexOf(x) >= 0; });
      return kept.length ? kept : all.slice();
    }
    return {
      profile: CONFIG_PROFILE,
      count: clamp(saved.count, 1, 60, L.TEST_DEFAULTS.count),
      // Settings stored before the real test was known to take 40 minutes start from the new default.
      minutes: clamp(saved.profile === CONFIG_PROFILE ? saved.minutes : undefined, 1, 180, L.TEST_DEFAULTS.minutes),
      topics: subset(saved.topics, topicKeys),
      sources: subset(saved.sources, sources),
      // Students report partial points on the real test, so that is the default (also for settings stored earlier).
      scoring: saved.profile === CONFIG_PROFILE && L.SCORING_MODES.indexOf(saved.scoring) >= 0 ? saved.scoring : 'partial',
      fillIn: saved.fillIn !== false
    };
  }

  const SCORING_LABELS = { all: 'Všetko alebo nič', partial: 'Čiastočné body' };

  function answerOf(question, item) {
    return L.isFillIn(question) ? item.text || '' : item.sel;
  }

  // The composition follows the reported shares of practical questions and of the semester parts.
  function compose(config, rng) {
    return L.composeTest(ISI.data.questions, Object.assign({}, config, { parts: ui.partMap() }), rng);
  }

  function clamp(value, min, max, fallback) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function start(config) {
    const picked = compose(config);
    if (!picked.length) return false;
    const points = L.distributePoints(picked.map(function (q) { return q.type; }), L.TEST_DEFAULTS.points);
    const now = Date.now();
    store.update(function (state) {
      state.testConfig = config;
      state.activeTest = {
        id: 'a' + now.toString(36),
        startedAt: now,
        endsAt: now + config.minutes * 60000,
        minutes: config.minutes,
        scoring: config.scoring,
        current: 0,
        warned: false,
        items: picked.map(function (q, index) {
          // A dropdown question keeps the option order and the chosen option (-1 = none) of every gap.
          const cloze = L.isCloze(q);
          return {
            q: q.id, type: q.type, topic: q.topicId || null, points: points[index],
            order: cloze
              ? q.gaps.map(function (gap) { return L.shuffle(gap.options.map(function (_, k) { return k; })); })
              : L.shuffle(q.options.map(function (_, k) { return k; })),
            sel: cloze ? q.gaps.map(function () { return -1; }) : [], text: '', hash: L.questionHash(q)
          };
        })
      };
    });
    return true;
  }

  // reason: 'done' (last question confirmed) | 'early' | 'timeout'. Returns the id of the stored attempt.
  function finish(reason) {
    const active = store.state.activeTest;
    if (!active) return null;
    const finishedAt = Math.min(Date.now(), active.endsAt);
    // The question on screen counts with its current ticks; the ones after it were never shown.
    const reached = reason === 'done' ? active.items.length : active.current + 1;
    const scoring = active.scoring === 'partial' ? 'partial' : 'all';
    const items = active.items.map(function (item, index) {
      const question = ISI.data.questionById[item.q];
      const wasReached = index < reached;
      const sel = wasReached ? item.sel : [];
      const text = wasReached ? item.text || '' : '';
      const score = wasReached && question ? L.answerScore(question, L.isFillIn(question) ? text : sel, scoring) : 0;
      return Object.assign({}, item, {
        reached: wasReached,
        sel: sel,
        text: text,
        ok: score === 1,
        earned: L.roundPoints(item.points * score)
      });
    });
    const grade = L.gradeItems(items);
    const attempt = {
      id: active.id, startedAt: active.startedAt, finishedAt: finishedAt, minutes: active.minutes,
      usedSec: Math.max(0, Math.round((finishedAt - active.startedAt) / 1000)), reason: reason, scoring: scoring,
      points: grade.points, max: grade.max, correct: grade.correct, items: items
    };
    store.update(function (state) {
      state.activeTest = null;
      state.attempts.unshift(attempt);
      state.attempts.length = Math.min(state.attempts.length, store.MAX_ATTEMPTS);
      items.forEach(function (item) {
        if (item.reached && ISI.data.questionById[item.q]) {
          state.questions[item.q] = L.updateQuestionStat(state.questions[item.q], item.ok, finishedAt);
        }
      });
    });
    return attempt.id;
  }

  function remainingSeconds() {
    const active = store.state.activeTest;
    return active ? (active.endsAt - Date.now()) / 1000 : 0;
  }

  ISI.test = { start: start, finish: finish, remainingSeconds: remainingSeconds };

  // ---------------------------------------------------------------- start screen

  function renderStart(ctx) {
    const config = loadConfig();
    const topicKeys = ui.questionTopicKeys();
    const sources = allSources();
    const parts = ui.semesterParts();
    const summary = h('p', { class: 'note', 'aria-live': 'polite' });
    const scoringRule = h('li');
    const startButton = ui.button('Spustiť test', function () {
      if (start(config)) ctx.refresh();
    }, 'primary btn-large');

    function update() {
      // The test is drawn anew every time, so the summary shows the range over a few sample draws.
      const samples = [];
      for (let seed = 1; seed <= 12; seed++) samples.push(compose(config, L.mulberry32(seed)));
      const picked = samples[0];
      function range(count) {
        const values = samples.map(count);
        const min = Math.min.apply(null, values);
        const max = Math.max.apply(null, values);
        return min === max ? String(min) : min + '–' + max;
      }
      scoringRule.textContent = '';
      scoringRule.appendChild(config.scoring === 'partial'
        ? h('span', null, h('strong', null, 'Čiastočné body (ako na zápočte):'), ' za každú označenú správnu možnosť dostaneš pomernú časť bodov ' +
          '(2 z 3 správnych = 2/3 bodov). Ak však označíš čo i len jednu nesprávnu, je to 0 bodov za otázku.')
        : h('span', null, h('strong', null, 'Všetko alebo nič (prísnejšie než zápočet):'),
          ' jedna nesprávne označená alebo jedna chýbajúca správna možnosť znamená 0 bodov za otázku.'));
      startButton.disabled = !picked.length;
      if (!picked.length) {
        summary.textContent = 'Pre tento výber nie sú žiadne otázky.';
        summary.className = 'note note-warn';
        return;
      }
      const lastPart = parts[parts.length - 1];
      const inLastPart = function (q) { return ui.partOf(q.topicId) === lastPart.part; };
      const bothParts = parts.length > 1 && picked.some(inLastPart) && !picked.every(inLastPart);
      summary.className = 'note' + (picked.length < config.count ? ' note-warn' : '');
      summary.textContent = (picked.length < config.count ? 'K dispozícii je len ' + ui.plural(picked.length, 'otázka', 'otázky', 'otázok') + ' – test bude kratší. ' : '') +
        'Otázky sa losujú pri každom teste nanovo: praktických ' +
        range(function (test) { return test.filter(function (q) { return q.type === 'practical'; }).length; }) +
        ', teoretických ' + range(function (test) { return test.filter(function (q) { return q.type === 'theory'; }).length; }) +
        (bothParts ? '; z ' + lastPart.part + '. časti semestra ' + range(function (test) { return test.filter(inLastPart).length; }) : '') +
        '. Spolu ' + L.TEST_DEFAULTS.points + ' bodov, ' + config.minutes + ' min.';
    }

    function scoringGroup() {
      return h('fieldset', { class: 'checks' }, h('legend', null, 'Bodovanie otázok s viacerými možnosťami'),
        ['partial', 'all'].map(function (mode) {
          const input = h('input', {
            type: 'radio', name: 'test-scoring', value: mode, checked: config.scoring === mode,
            onchange: function () {
              if (input.checked) config.scoring = mode;
              update();
            }
          });
          return h('label', { class: 'check' }, input, h('span', null, SCORING_LABELS[mode] + (mode === 'partial'
            ? ' – ako na zápočte: chýbajúca správna znižuje body, nesprávna = 0'
            : ' – prísnejšie: musí sedieť presne')));
        }));
    }

    function fillInToggle() {
      const total = countOf(function (q) { return L.isFillIn(q) && !q.practiceOnly; });
      if (!total) return null;
      const input = h('input', {
        type: 'checkbox', checked: config.fillIn,
        onchange: function () {
          config.fillIn = input.checked;
          update();
        }
      });
      return h('fieldset', { class: 'checks' }, h('legend', null, 'Forma otázok'),
        h('label', { class: 'check' }, input, h('span', null, 'Zahrnúť aj dopisovacie otázky (' + total + ')')));
    }

    function numberField(label, name, min, max, hint) {
      const input = h('input', {
        type: 'number', id: 'test-' + name, min: String(min), max: String(max), value: String(config[name]), inputmode: 'numeric',
        onchange: function () {
          config[name] = clamp(input.value, min, max, config[name]);
          input.value = String(config[name]);
          update();
        }
      });
      return h('div', { class: 'field' }, h('label', { for: 'test-' + name }, label), input, hint ? h('small', null, hint) : null);
    }

    function checkGroup(legend, name, values, labelOf) {
      return h('fieldset', { class: 'checks' }, h('legend', null, legend), values.map(function (value) {
        const input = h('input', {
          type: 'checkbox', checked: config[name].indexOf(value) >= 0,
          onchange: function () {
            config[name] = values.filter(function (v) { return v === value ? input.checked : config[name].indexOf(v) >= 0; });
            update();
          }
        });
        return h('label', { class: 'check' }, input, h('span', null, labelOf(value)));
      }));
    }

    function countOf(predicate) {
      return ISI.data.questions.filter(predicate).length;
    }

    function topicLabel(key) {
      const id = key === L.NO_TOPIC ? null : key;
      return ui.topicShort(id) + ' · ' + ui.topicTitle(id) + ' (' + countOf(function (q) { return L.topicKey(q) === key; }) + ')';
    }

    // The topics under one heading per semester part; the heading ticks or unticks the whole part.
    function topicGroup() {
      const boxes = {};
      function box(key) {
        const input = h('input', {
          type: 'checkbox', checked: config.topics.indexOf(key) >= 0,
          onchange: function () {
            config.topics = topicKeys.filter(function (k) { return k === key ? input.checked : config.topics.indexOf(k) >= 0; });
            update();
          }
        });
        boxes[key] = input;
        return h('label', { class: 'check' }, input, h('span', null, topicLabel(key)));
      }
      const grouped = new Set();
      const groups = parts.length > 1 ? parts.map(function (part) {
        const keys = part.topics.map(function (t) { return t.id; });
        keys.forEach(function (key) { grouped.add(key); });
        return h('div', { class: 'check-part' },
          h('div', { class: 'check-part-head' },
            ui.partHeading(part, 'h3'),
            ui.button('Len táto časť', function () {
              config.topics = keys.slice();
              topicKeys.forEach(function (key) { boxes[key].checked = config.topics.indexOf(key) >= 0; });
              update();
            }, 'ghost btn-small')),
          keys.map(box));
      }) : [];
      return h('fieldset', { class: 'checks' }, h('legend', null, 'Témy'), groups,
        topicKeys.filter(function (key) { return !grouped.has(key); }).map(box),
        parts.length > 1 ? h('div', null, ui.button('Celý semester', function () {
          config.topics = topicKeys.slice();
          topicKeys.forEach(function (key) { boxes[key].checked = true; });
          update();
        }, 'ghost btn-small')) : null);
    }

    update();
    ctx.container.appendChild(h('div', { class: 'page' },
      h('header', { class: 'page-head' },
        h('h1', null, 'Zápočtový test'),
        h('p', { class: 'lead' }, 'Simulácia skutočného testu: rovnaký počet otázok, čas, bodovanie aj pravidlo „bez návratu“.')),
      h('div', { class: 'grid grid-2' },
        h('section', { class: 'card' },
          h('h2', null, 'Pravidlá'),
          h('ul', { class: 'rules' },
            h('li', null, h('strong', null, '15 otázok, 40 minút, 100 bodov.'), ' Na zápočet treba ', h('strong', null, 'viac než 50 bodov'), '.'),
            h('li', null, 'Asi ', h('strong', null, '70 % otázok je praktických'), ' a asi 65 % je z 2. časti semestra – tak, ako to hlásili študenti zo zápočtu.'),
            h('li', null, 'Pri výberovej otázke môže byť správna ', h('strong', null, 'jedna alebo viac'), ' možností – preto sú to vždy zaškrtávacie políčka.'),
            scoringRule,
            h('li', null, h('strong', null, 'Dropdown otázky:'), ' do kódu sa nepíše – do každej medzery vyberieš možnosť z rozbaľovacieho zoznamu.'),
            h('li', null, h('strong', null, 'Dopisovacie otázky'), ' (ak sú zapnuté): píšeš len číslo alebo písmená, ktoré si vypočítal – buď je odpoveď správna celá, alebo je to 0 bodov.'),
            h('li', null, 'Test je ', h('strong', null, 'sekvenčný'), ' – po kliknutí na „Ďalšia otázka“ sa už nedá vrátiť.'),
            h('li', null, 'Praktické otázky (kód) majú vyššiu váhu než teoretické (4 : 3).'),
            h('li', null, 'Vyhodnotenie a vysvetlenia uvidíš až po odovzdaní. Po uplynutí času sa test odovzdá sám.')),
          h('p', { class: 'muted' }, 'Klávesy: 1–8 označia možnosť, Enter potvrdí otázku.')),
        h('section', { class: 'card' },
          h('h2', null, 'Nastavenie'),
          h('div', { class: 'field-row' },
            numberField('Počet otázok', 'count', 1, 60),
            numberField('Čas (minúty)', 'minutes', 1, 180)),
          topicGroup(),
          checkGroup('Zdroje otázok', 'sources', sources, function (source) {
            return ui.SOURCE_LABELS[source] + ' (' + countOf(function (q) { return q.source === source; }) + ')';
          }),
          scoringGroup(),
          fillInToggle(),
          summary,
          h('div', { class: 'actions' }, startButton))),
      renderHistory()));
  }

  function renderHistory() {
    const attempts = store.state.attempts;
    if (!attempts.length) return null;
    return h('section', { class: 'card' },
      h('h2', null, 'Predchádzajúce pokusy'),
      h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
        h('thead', null, h('tr', null,
          h('th', { scope: 'col' }, 'Dátum'), h('th', { scope: 'col', class: 'num' }, 'Body'),
          h('th', { scope: 'col', class: 'num' }, 'Správne'), h('th', { scope: 'col', class: 'num' }, 'Čas'), h('th', { scope: 'col' }, ''))),
        h('tbody', null, attempts.map(function (a) {
          return h('tr', null,
            h('td', null, ui.formatDate(a.finishedAt)),
            h('td', { class: 'num' }, h('strong', null, L.formatPoints(a.points) + ' / ' + a.max), ' ',
              L.isPass(a.points, a.max) ? ui.badge('✓', 'ok', 'Viac než polovica bodov – zápočet') : ui.badge('✗', 'bad', 'Menej než treba na zápočet')),
            h('td', { class: 'num' }, a.correct + ' / ' + a.items.length),
            h('td', { class: 'num' }, ui.formatDuration(a.usedSec)),
            h('td', null, h('a', { href: '#/test/vysledok/' + a.id }, 'Výsledok')));
        })))));
  }

  // ---------------------------------------------------------------- running test

  function renderRunning(ctx) {
    const active = store.state.activeTest;
    const index = active.current;
    const item = active.items[index];
    const question = ISI.data.questionById[item.q];
    const total = active.items.length;
    const isLast = index === total - 1;
    const shownAt = Date.now();

    const timer = h('div', { class: 'test-timer', role: 'timer', 'aria-label': 'Zostávajúci čas' });
    function tick() {
      const left = remainingSeconds();
      timer.textContent = L.formatClock(left);
      timer.classList.toggle('test-timer-warn', left <= WARN_SECONDS);
      if (left <= WARN_SECONDS && left > 0 && store.state.activeTest && !store.state.activeTest.warned) {
        store.update(function (state) { state.activeTest.warned = true; });
        ui.toast('Zostáva posledných 5 minút.', 'warn');
      }
    }
    tick();
    document.addEventListener('isi:tick', tick);

    function next() {
      if (!store.state.activeTest || store.state.activeTest.id !== active.id) return;
      if (isLast) {
        const id = finish('done');
        ISI.app.navigate('/test/vysledok/' + id, true);
      } else {
        store.update(function (state) { state.activeTest.current = index + 1; });
        ctx.refresh();
      }
    }

    const removeKeys = ui.questionKeys(ctx.container, function () {
      // A held or doubled Enter must not skip a question that cannot be revisited.
      if (Date.now() - shownAt > 600) next();
    });

    const fill = L.isFillIn(question);
    const drop = L.isCloze(question);
    const cloze = drop ? {
      order: item.order,
      selected: item.sel,
      onSelect: function (gap, choice) {
        store.update(function (state) {
          const current = state.activeTest && state.activeTest.items[index];
          if (current && Array.isArray(current.sel)) current.sel[gap] = choice;
        });
      }
    } : null;
    let answerArea = null;
    if (drop) {
      answerArea = null;
    } else if (question && fill) {
      answerArea = ui.fillInput(question, {
        value: item.text || '',
        onInput: function (text) {
          store.update(function (state) {
            const current = state.activeTest && state.activeTest.items[index];
            if (current) current.text = text;
          });
        },
        onEnter: function () { if (Date.now() - shownAt > 600) next(); }
      });
    } else if (question) {
      answerArea = ui.optionList(question, {
        order: item.order,
        selected: item.sel,
        onToggle: function (original, checked) {
          store.update(function (state) {
            const current = state.activeTest && state.activeTest.items[index];
            if (!current) return;
            current.sel = current.sel.filter(function (x) { return x !== original; });
            if (checked) current.sel.push(original);
          });
        }
      });
    }

    const card = h('article', { class: 'card question', 'aria-labelledby': 'test-position' },
      h('div', { class: 'question-head' },
        h('span', { class: 'question-points' }, ui.plural(item.points, 'bod', 'body', 'bodov')),
        h('span', { class: 'muted' }, fill ? 'Dopíš odpoveď.' : drop ? 'Vyber možnosť do každej medzery v kóde.'
          : 'Označ všetky správne možnosti (jedna alebo viac).')),
      question ? ui.questionBody(question, cloze) : h('p', { class: 'note note-warn' }, 'Táto otázka už nie je v obsahu – pokračuj ďalej.'),
      answerArea);

    ctx.container.appendChild(h('div', { class: 'page page-narrow test-run' },
      h('header', { class: 'test-bar' },
        h('div', { class: 'test-position' },
          h('span', { id: 'test-position' }, 'Otázka ', h('strong', null, String(index + 1)), ' / ' + total),
          ui.progressBar(index / total, 'Postup v teste')),
        timer),
      card,
      h('div', { class: 'actions actions-split' },
        ui.button('Odovzdať predčasne', function () {
          ui.confirmDialog({
            title: 'Odovzdať test predčasne?',
            text: 'Otázky, ku ktorým si sa ešte nedostal, budú za 0 bodov. Táto otázka sa započíta tak, ako je teraz označená.',
            confirm: 'Odovzdať', danger: true
          }).then(function (yes) {
            if (yes && store.state.activeTest && store.state.activeTest.id === active.id) {
              ISI.app.navigate('/test/vysledok/' + finish('early'), true);
            }
          });
        }, 'ghost'),
        ui.button(isLast ? 'Odovzdať test' : 'Ďalšia otázka →', next, 'primary btn-large')),
      h('p', { class: 'muted center' }, isLast
        ? 'Toto je posledná otázka – po odovzdaní uvidíš vyhodnotenie.'
        : 'K tejto otázke sa po pokračovaní už nedá vrátiť.')));
    if (fill && answerArea) {
      const field = answerArea.querySelector('.fill-input');
      if (field) field.focus({ preventScroll: true });
    }

    return function () {
      document.removeEventListener('isi:tick', tick);
      removeKeys();
    };
  }

  // ---------------------------------------------------------------- result

  function breakdownTable(caption, rows) {
    return h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
      h('caption', null, caption),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, ''), h('th', { scope: 'col', class: 'num' }, 'Správne'),
        h('th', { scope: 'col', class: 'num' }, 'Body'), h('th', { scope: 'col' }, 'Úspešnosť'))),
      h('tbody', null, rows.map(function (row) {
        const share = row.max ? row.points / row.max : 0;
        return h('tr', null,
          h('th', { scope: 'row' }, row.label),
          h('td', { class: 'num' }, row.correct + ' / ' + row.total),
          h('td', { class: 'num' }, L.formatPoints(row.points) + ' / ' + row.max),
          h('td', null, h('div', { class: 'bar-cell' },
            ui.progressBar(share, row.label, share >= 0.75 ? 'ok' : share < 0.5 ? 'bad' : null),
            h('span', null, ui.percentText(share)))));
      }))));
  }

  function renderResult(ctx, attemptId) {
    const attempt = store.state.attempts.find(function (a) { return a.id === attemptId; });
    if (!attempt) {
      ctx.container.appendChild(ui.emptyState('Pokus sa nenašiel', 'Tento výsledok už nie je uložený.', ui.link('Späť na test', '#/test', 'primary')));
      return;
    }
    const grade = L.gradeItems(attempt.items);
    const wrong = attempt.items.filter(function (item) { return !item.ok; });
    const reasonText = { timeout: 'Čas vypršal – test bol odovzdaný automaticky.', early: 'Test bol odovzdaný predčasne.' }[attempt.reason];
    const typeNames = { theory: 'Teoretické otázky', practical: 'Praktické otázky' };
    const typeRows = Object.keys(typeNames).filter(function (type) { return grade.byType[type]; }).map(function (type) {
      return Object.assign({ label: typeNames[type] }, grade.byType[type]);
    });
    const topicRows = ui.questionTopicKeys().filter(function (key) { return grade.byTopic[key]; }).map(function (key) {
      const id = key === L.NO_TOPIC ? null : key;
      return Object.assign({ label: ui.topicShort(id) + ' · ' + ui.topicTitle(id) }, grade.byTopic[key]);
    });
    const partRows = ui.semesterParts().map(function (part) {
      const row = { label: part.title + ' (' + part.range + ')', points: 0, max: 0, correct: 0, total: 0 };
      part.topics.forEach(function (topic) {
        const own = grade.byTopic[topic.id];
        if (!own) return;
        ['points', 'max', 'correct', 'total'].forEach(function (name) { row[name] += own[name]; });
      });
      row.points = L.roundPoints(row.points);
      return row;
    }).filter(function (row) { return row.total; });
    const passed = L.isPass(attempt.points, attempt.max);

    ctx.container.appendChild(h('div', { class: 'page' },
      h('header', { class: 'page-head' },
        h('h1', null, 'Výsledok testu'),
        h('p', { class: 'lead' }, ui.formatDate(attempt.finishedAt) + ' · Bodovanie: ' + SCORING_LABELS[attempt.scoring === 'partial' ? 'partial' : 'all'].toLowerCase() +
          (reasonText ? ' · ' + reasonText : ''))),
      h('section', { class: 'card result-summary' },
        h('div', { class: 'result-score' },
          h('span', { class: 'result-points' }, L.formatPoints(attempt.points)),
          h('span', { class: 'result-max' }, '/ ' + attempt.max + ' bodov')),
        h('p', { class: 'verdict verdict-' + (passed ? 'ok' : 'bad') }, passed
          ? 'Zápočet by si mal – je to viac než polovica bodov.'
          : 'Na zápočet by to nestačilo – treba viac než ' + L.formatPoints(attempt.max * L.TEST_DEFAULTS.passShare) + ' bodov.'),
        h('dl', { class: 'stats' },
          h('div', null, h('dt', null, 'Úspešnosť'), h('dd', null, ui.percentText(attempt.max ? attempt.points / attempt.max : 0))),
          h('div', null, h('dt', null, 'Správne otázky'), h('dd', null, attempt.correct + ' / ' + attempt.items.length +
            (grade.partial ? ' (+ ' + grade.partial + ' čiastočne)' : ''))),
          h('div', null, h('dt', null, 'Použitý čas'), h('dd', null, ui.formatDuration(attempt.usedSec) + ' z ' + attempt.minutes + ' min'))),
        h('div', { class: 'actions' },
          wrong.length ? ui.link('Precvičiť chybné (' + wrong.length + ')', '#/otazky?attempt=' + attempt.id, 'primary') : null,
          ui.link('Nový test', '#/test', wrong.length ? 'default' : 'primary'))),
      h('div', { class: 'grid grid-wide' },
        h('section', { class: 'card' }, breakdownTable('Podľa typu otázky', typeRows),
          partRows.length > 1 ? breakdownTable('Podľa časti semestra', partRows) : null),
        h('section', { class: 'card' }, breakdownTable('Podľa témy', topicRows))),
      h('section', null,
        h('h2', null, 'Prehľad otázok'),
        attempt.items.map(function (item, index) { return reviewCard(item, index); }))));
  }

  function reviewCard(item, index) {
    const question = ISI.data.questionById[item.q];
    const earned = L.itemEarned(item);
    const verdict = !item.reached ? ['Nezodpovedaná', 'bad'] : item.ok ? ['Správne', 'ok'] : earned > 0 ? ['Čiastočne', 'warn'] : ['Nesprávne', 'bad'];
    const head = h('div', { class: 'question-head' },
      h('h3', null, 'Otázka ' + (index + 1)),
      ui.badge(verdict[0], verdict[1]),
      h('span', { class: 'question-points' }, L.formatPoints(earned) + ' / ' + item.points + ' b'));
    if (!question) {
      return h('article', { class: 'card question review review-bad' }, head,
        h('p', { class: 'note note-warn' }, 'Otázka ' + item.q + ' už nie je v obsahu.'));
    }
    const sameOptions = item.order.length === question.options.length;
    const drop = L.isCloze(question);
    return h('article', { class: 'card question review review-' + (item.ok ? 'ok' : 'bad') },
      head,
      ui.questionBadges(question),
      item.hash !== L.questionHash(question)
        ? h('p', { class: 'note note-warn' }, 'Otázka bola od tohto pokusu upravená – zobrazené vyhodnotenie nemusí sedieť.') : null,
      ui.questionBody(question, drop ? { selected: item.sel, reveal: true } : null),
      drop ? ui.gapSummary(question, item.sel) : L.isFillIn(question)
        ? ui.fillInput(question, { value: answerOf(question, item), reveal: true })
        : ui.optionList(question, {
          order: sameOptions ? item.order : question.options.map(function (_, k) { return k; }),
          selected: item.sel, reveal: true
        }),
      ui.explanationBox(question));
  }

  ISI.views.test = function (ctx) {
    if (ctx.parts[0] === 'vysledok') return renderResult(ctx, ctx.parts[1]);
    if (store.state.activeTest) {
      if (remainingSeconds() <= 0) {
        ISI.app.navigate('/test/vysledok/' + finish('timeout'), true);
        return null;
      }
      // A test started before a content update may contain questions that were removed since.
      if (store.state.activeTest.items.every(function (item) { return ISI.data.questionById[item.q]; })) {
        return renderRunning(ctx);
      }
      store.update(function (state) { state.activeTest = null; });
      ui.toast('Rozpracovaný test obsahoval otázky, ktoré už nie sú v obsahu – bol zrušený.', 'warn');
    }
    return renderStart(ctx);
  };
})();
