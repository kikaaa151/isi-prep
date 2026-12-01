# Content format

Everything the app shows comes from this folder. `tools/build.py` validates it and bundles it into the generated
`js/data.js` (`window.ISI_DATA`). Never edit `js/data.js` by hand.

All learner-facing text is **Slovak with diacritics** (UTF-8, no BOM). Code, identifiers and file names are ASCII.

## Source priority

1. This year's Moodle weeks 1–10 (`materials/moodle/wNN`) and their activities – **the primary source**.
2. This year's Teams archive (`materials/teams/cv_NN`, includes some `_sol` solutions).
3. Lectures (`materials/text/isi_01..04.txt`), `pseudocodes.txt`, `exercise_07_dfs_and_bfs.txt`.
4. Last year's archive (`materials/archive-last-year`) and the Quizlet cards – supplements only.

## `topics.json`

Fixed list of topics: `id`, `order`, `weeks`, `part`, `title`. Topic ids are referenced everywhere else. Do not
add topics. `part` is the half of the semester: `1` = t1–t5 (machine learning), `2` = t6–t8 (search, CSP, local
search). The app shows the two parts under separate headings and the test takes about 65 % of its questions from
part 2.

## `theory/<topicId>.md`

One Markdown file per topic: the summarised theory a student must know for the test.

- Starts with `# <title>`; sections use `##`, sub-sections `###`.
- Allowed: paragraphs, bullet/numbered lists, **bold**, *italic*, `inline code`, fenced code blocks
  (```` ```python ````), tables, links, blockquotes (`>` – used for "Pozor" / "Na teste" call-outs).
- No images, no raw HTML, no LaTeX – write formulas in plain text / Unicode (`h(n) ≤ h*(n)`, `x' = (x − μ) / σ`).
- Dense and exam-oriented: definitions, properties, comparisons in tables, typical traps. Not an essay.
- End with a `## Rýchle zhrnutie` section: 8–15 one-line bullets to re-read right before the test.
- Optional `## Ťahák: algoritmy v skratke` section (t6–t8): one `###` per algorithm with 5–6 bullets (what it
  does, the frontier / heuristic, guarantees, how to recognise it in the exercise code). The app collects these
  sections on the page "Algoritmy" (menu item, `#/algoritmy`).

## `weeks/wNN.md` (`w01` … `w10`)

Simple summary of one Moodle week, same Markdown rules:

- `# <N>. týždeň – <short name>`
- `## Čo je na Moodli` – the materials and activities of that week (file names, what each one is).
- `## Čo sa robilo` – what the exercise teaches, step by step, in plain words.
- `## Čo si zapamätať` – the key takeaways and API calls.

The app lists the week's code exercises and questions automatically (by their `week` field) – do not paste code
listings into the week file; short snippets (≤ 6 lines) are fine.

## `codes/<topicId>/`

Code exercises for the study mode, where the student **types the code from memory** and the app compares it with
the reference.

- `index.json` – a JSON array of entries, in learning order.
- one `.py` file per entry – the reference solution.
- one `.md` file per `core` entry – the plain-language walkthrough (see below).

Entry:

```json
{
  "id": "w05-kfold-manual",
  "title": "K-fold krížová validácia ručne",
  "week": 5,
  "file": "w05-kfold-manual.py",
  "source": "moodle/w05/tasks/ex_01_showcase.py",
  "task": "Zadanie po slovensky: čo presne má študent napísať (dáta, model, parametre, čo vypísať). Musí stačiť na napísanie kódu naspamäť bez pohľadu na riešenie.",
  "explanation": "Markdown: vysvetlenie riešenia po krokoch – prečo je tam ktorý riadok, na čo si dať pozor.",
  "expectedOutput": "voliteľné: čo kód vypíše (skrátene)",
  "tags": ["KFold", "cross-validation"],
  "core": true
}
```

- `id` is unique across all topics, starts with the week (`w05-…`), kebab-case; `file` = `<id>.py`.
- `source` – where it comes from (`moodle/…`, `teams/…`, `archive/…`, `lecture/…`).
- `core` (optional, `true`) – marks a **typical exercise code**: one that was written in class (Moodle week /
  Teams `cv_NN`) and may appear on the test. The app lists these under "Kódy z cvičení" (the default list); the
  rest (lecture codes, homework, helper parts, variations) is only under "Všetky". Keep the set small – one entry
  per type of exercise.

### Walkthrough of a core exercise: `<id>.md`

Every `core` entry needs a plain-language walkthrough next to its `.py` file (the build fails without it). It is
shown as "Jednoducho vysvetlené" right under the solution and must let a beginner understand the **whole** code:

- `**O čo ide:**` – one or two sentences: what the code does and why, without jargon (explain every term used).
- `### Krok za krokom` – a numbered list following the code top to bottom. Quote the line (or its important
  part) in backticks **exactly as in the `.py`** and say in simple words what it does and why it is there.
  Cover every line that is not a plain import or print.
- `### Ako si to zapamätať` – 2–4 bullets: the skeleton of the code and the mnemonic.
- Short sentences, concrete numbers from the real output, no new facts beyond the course materials. Caveats and
  finer points stay in `explanation` (shown below as "Podrobnosti a na čo si dať pozor").
- Same Markdown rules as the theory. Do not put fenced code blocks or tables inside list items.

Reference `.py` rules:

- It is the **solution of the exercise as done in class**: keep the libraries, API calls, variable names and
  parameter values of the original. `_task` files must be completed into working solutions.
- It must **run** (verify with `D:\SKOLA\ISI\.venv\Scripts\python.exe`, set `MPLBACKEND=Agg` for plots; run from
  the folder of the original so relative data paths work, or adapt the path only for the test run).
- Compact enough to memorise: **10–40 lines**. Drop decoration (long plotting code, repeated prints, GUI code);
  split a long exercise into several entries (`…-part1`, `…-part2`) instead of exceeding 40 lines.
- Comments are optional and short (the checker ignores comments and blank lines). English or Slovak without
  diacritics.
- Mark the **key lines** – the 3–8 lines that carry the idea (the model, the split, `fit`, the loop condition, the
  queue pop, …) – with a trailing marker comment `#!`:

  ```python
  kf = KFold(n_splits=5, shuffle=True, random_state=1)  #!
  ```

  The build strips the marker. The fill-in mode blanks exactly these lines.
- 4-space indentation, no tabs, no trailing whitespace, ends with a newline.

## `questions/<topicId>.json` (and `questions/quizlet.json`)

A JSON array of questions in the style of the real test. Three forms: **multiple choice** (`options`: several
options, one or more correct, a single wrong tick means zero points), **dropdown** (`gaps`: the options are in the
gaps of the code, see below) and **typed** (`answers`: a number or letters, see below). A question has exactly one
of `options`, `gaps`, `answers`.

```json
{
  "id": "t4-q01",
  "topicId": "t4-validacia-ladenie",
  "week": 5,
  "type": "theory",
  "source": "moodle",
  "text": "Ktoré tvrdenia o K-fold krížovej validácii sú pravdivé?",
  "code": "voliteľný úryvok kódu v Pythone (\\n ako oddeľovač riadkov)",
  "options": [
    { "text": "Každá vzorka je práve raz vo validačnej časti.", "correct": true },
    { "text": "Model sa trénuje iba raz.", "correct": false }
  ],
  "explanation": "Prečo sú správne tie správne a prečo sú nesprávne tie nesprávne."
}
```

- `id` unique across all files: `<topic number>-qNN` (`t4-q01`), Quizlet ones `qz-NN`.
- `type`: `theory` (concepts, properties, definitions) or `practical` (reading code, output of code, the missing
  line, the right API call, tracing an algorithm on a small example).
- `source`: `moodle` | `lecture` | `teams` | `archive` | `quizlet` | `generated` | `zapocet` – where the tested
  fact comes from. `zapocet` ("Zo zápočtu") marks the word problems modelled on the task types students reported
  from the real credit test (see below).
- `week`: 1–10, or `null` when it is not tied to one week.
- `kind` (optional): the task type of the real test – `strom` (BFS / DFS order on a tree or a graph), `graf`,
  `hlavolam`, `algoritmus`, `pseudokod`, `sudoku`, `damy`, `kod`, `dataset`, `vystup`, `metriky` (labels in
  `KIND_LABELS` of `js/ui.js`; the kinds whose `code` is a picture or a table are listed in `PLAIN_KINDS`). A test takes at most two
  tasks of one kind and the practice can filter by it. Give it to every practical question.
- `practiceOnly` (optional, `true`): the question is offered in "Otázky" but never gets into a test.
- `options`: 4–6 items, at least one correct **and** at least one wrong. Do not use "všetky uvedené" / "žiadna
  z uvedených". Vary the number of correct options (1, 2, 3…) so it cannot be guessed. Plausible distractors only.
- `text`, option `text` and `explanation` may contain `inline code` in backticks and `**bold**` (outside of the
  backticks); nothing else is formatted. Explanations of dropdown questions mark the gaps as `**[1]**`, `**[2]**`.
- **Ask about the subject, not about the course.** The text and the options never refer to the lecture, the
  exercise, a week, a notebook or a file ("podľa prednášky", "na cvičení", "z cvičenia", "uvádza prednáška") and
  never ask which values the exercise happened to use – the real test does not ask such things. Say what the
  question is about instead ("Čo platí o lineárnej regresii?", not "… z príkladu s pizzou?"); where the fact comes
  from belongs to `source` and to the `explanation`. Anecdotes of a lecture and tooling trivia are not asked.
- **No duplicates.** Before adding a question check that the bank does not ask the same thing already – also in
  other words and also in `quizlet.json`. The build stops when two questions have the same text, code and correct
  answers and warns when the text and the code are the same; only Quizlet variants of one card (the same question
  with other options) are kept, because either of them may be on the test.
- `code` only for `practical` questions; ≤ 25 lines.
- `explanation` is required – it is shown in the review and is where the learning happens.
- Optional `"disputed": true` + a sentence in `explanation` when a Quizlet answer contradicts the lectures.
- Every fact must be backed by the course materials (for the search/CSP topics: the exercise materials, the
  lectures of J. Gazda from 2026 and 2020, and standard AIMA definitions). No trick questions on trivia.

### Word problems from the credit test (`"source": "zapocet"`)

Practical questions that copy the task types of the real test as the students reported them. The content has no
images: the picture is written as text in `code` and the app draws it (`parseFigure` in `js/logic.js`, drawn by
`js/ui.js`) – a tree with `/ | \` between rows of one-letter nodes (`*` after a node = goal), a list of edges
(`S -> A : 2` or `A – B`, heuristics `h(S) = 7`, caption lines ending with `:`), a Sudoku grid (`s1 s2 …` /
`r1 . . 2`), the two boards of Loyd's puzzle, an N-queens board (`stĺpec:` / `riadok 0 . Q`) and a table (a header
and rows of numbers). Keep to these layouts – `node tools\check-data.js` fails when a picture is not recognised;
text below the picture (a legend, `queens = …`, lines with gaps) stays as text. In part 2 (t6–t8):

- a small tree → the BFS / DFS visiting order (children left to right);
- a graph with edge costs and a straight-line heuristic → `f(n) = g(n) + h(n)`, the expansion order, the path
  found by A* / Greedy / UCS and its cost;
- a long code → which algorithm it is, **8 options** (the only source allowed more than 6 options); rename the
  function so that its name does not give the answer away;
- a pseudocode described in words with numbered gaps `[1]`, `[2]`… → one question per gap;
- a Sudoku grid (`.` = empty, `Y` = the marked cell) → the cell chosen without a heuristic (`find_empty`) and
  with MRV, the domain of `Y`, the effect of forward checking.

- a 4 × 4 Sudoku with two marked cells `X` and `Y` → their domains, the value LCV tries first, how an assignment
  changes the other domains, the value rejected by forward checking. LCV is asked as the **principle** (the value
  that removes the fewest options from the empty neighbours) and the text says so; the explanation notes that
  `sort_values_lcv` of the exercise counts the other way round;
- Loyd's puzzle: the start state with `g(n) = 0` → `f(n)` of its successors (`h` = misplaced tiles without the
  blank, or Manhattan distance);
- N queens → the number of conflicts of a state and of its best neighbour;
- a graph with cycles (edges listed as text) → the BFS / DFS visiting order with neighbours in alphabetical order
  and visited nodes skipped (`"kind": "strom"`);
- code and pseudocode with dropdowns (below): UCS, backtracking, hill climbing, simulated annealing, the genetic
  algorithm and the methods of the exercises. Do **not** add multi-gap pseudocode of BFS, DFS, Greedy and A* – those
  four are covered by the one-gap questions `t6-q214`–`t6-q247`.

In part 1 (t1–t5):

- code of an exercise with dropdowns (`"kind": "kod"`) – the class, the method (`fit` / `fit_transform` /
  `transform` / `predict` / `fit_predict`), an argument, an attribute;
- preprocessing of a small dataset (`drop`, `dropna`, `fillna`, `LabelEncoder`, one-hot columns, a split) → the
  number of rows and columns at the end, typed as `rows, columns` (`"kind": "dataset"`);
- a short code → its output, typed (`"kind": "vystup"`);
- a table of four models with TP, FN, FP, TN on the same test set → the model with the highest accuracy, the
  accuracy of one model, the highest precision / recall / F1 (`"kind": "metriky"`); also models tested on sets of
  different sizes and a model on unbalanced classes;
- a chain of NumPy operations (`@`, `.T`, `hstack`, `vstack`, `reshape(…, -1)`, slices, `sum(axis=…)`) → the shape
  of the last array, and a dataset described in words (rows, columns, number of categories) with a short pandas
  pipeline (`index_col`, `dropna`, `get_dummies`, `drop_duplicates`, `groupby`) → its shape (`"kind": "dataset"`);
- pseudocode in words with dropdowns: perceptron, KNN, K-means, k-fold cross-validation (`"kind": "pseudokod"`).

Added from a practice test in part 2: a tree with goal nodes → the expansion order of BFS / DFS / iterative
deepening up to the goal and the content of the queue / stack after an expansion (the goal test is done when a
node is taken from the frontier); a table of nodes with `g(n)` and `h(n)` → the node taken by A* / Greedy / UCS;
a tree with an inadmissible heuristic; the general genetic algorithm with fitness-proportional selection.
Keep the bank small: one or two tasks per type and picture, no third copy of the same task on other numbers.

Every number, order, domain and output must be computed by running code, never worked out by hand; a dropdown
question is run with the right options and then with every wrong option in turn – a wrong option has to fail or
change the result, otherwise the gap is ambiguous (two options that both work, such as `fit` and `fit_transform`
where the return value is thrown away, must not be offered together). Avoid graphs where a tie decides the
expansion order. The 9 × 9 Sudoku grids are the `easy` / `medium` / `hard` boards of the exercise.

### Dropdown questions (`gaps`)

On the real test nothing is typed into code: every gap is a dropdown. The gaps are marked `{{1}}`, `{{2}}`, … in
`code` (real code or pseudocode in words) and described in `gaps`, in the same order:

```json
{
  "id": "t2-q203",
  "topicId": "t2-klasifikacia",
  "week": 3,
  "type": "practical",
  "source": "zapocet",
  "kind": "kod",
  "text": "Škálovač sa smie učiť len z trénovacej množiny. Doplň medzery.",
  "code": "scaler = StandardScaler()\nX_train = scaler.{{1}}(X_train)\nX_test = scaler.{{2}}(X_test)\nmodel = svm.{{3}}(kernel='linear')",
  "choices": ["fit_transform", "transform", "fit", "predict", "fit_predict", "inverse_transform"],
  "gaps": [
    { "answer": "fit_transform" },
    { "answer": "transform" },
    { "options": ["SVR", "SVC", "LinearSVC", "NuSVC"], "answer": "SVR" }
  ],
  "explanation": "**[1]** … **[2]** … **[3]** …"
}
```

- A gap has its own `options` (2–8 different one-line strings) or uses the question's `choices`; `answer` is the
  text of the right option (an array when several options are equally right – avoid that).
- One to four gaps per question; mix one-gap and multi-gap questions. A marker may stand inside a string
  (`'{{2}}'`) or in the middle of a line.
- With "Všetko alebo nič" every gap must be right; with partial scoring the question gives the share of its right
  gaps.

### Fill-in questions (*dopisovacie*)

Instead of `options` a question may have `answers` – the student types the answer. On the real test only numbers
and letters are typed (a path cost, `f(n)`, a visiting order, `rows, columns`, the output of a code):

```json
{
  "id": "t4-q36",
  "topicId": "t4-validacia-ladenie",
  "week": 6,
  "type": "practical",
  "source": "quizlet",
  "text": "Doplň vytvorenie stratifikovanej krížovej validácie s 5 časťami (premenná `skf`). Napíš celý riadok.",
  "code": "____\nfor train, test in skf.split(X_train, y_train):\n    pipe_svc.fit(X_train[train], y_train[train])",
  "answers": ["skf = StratifiedKFold(n_splits=5)", "skf = StratifiedKFold(5)"],
  "explanation": "..."
}
```

- `answers`: one or more accepted one-line answers (the first one is shown as "Správna odpoveď"). Never both
  `options` and `answers`.
- The comparison ignores diacritics, the quote style, a trailing `.` `;` `,`, repeated spaces and the spaces
  around brackets, commas and operators (`KFold( n_splits = 5 )` = `KFold(n_splits=5)`); the spaces between
  words count (`import numpy as np`). Practical answers are **case-sensitive** (Python names), theory answers not;
  `"ignoreCase": true | false` overrides it (e.g. the name of a heuristic asked in a practical question).
- The typed **Quizlet code cards** (a whole line or an argument of code, `"source": "quizlet"`) carry
  `"practiceOnly": true`: code is not typed on the real test, so they stay for practice only and each of them has a
  dropdown twin (`t2-q101`–`t5-q101`, also `"source": "quizlet"`, one twin may cover several cards of the same
  code). Do not add new typed code lines.
- New typed questions are the `zapocet` word problems above: list the reasonable ways to write the answer
  (`6, 3`, `(6, 3)`, `6 x 3`; `[2 5]`, `2 5`, `2, 5`).
- Mark the gap in `code` with `____` (exactly one per question); the text must say exactly what to type (a whole
  line, one argument, the variable name to use, the order of arguments). A card with two missing lines is split
  into two questions, each showing the other line.
- List the reasonable equivalent forms (`KMeans(n_clusters=4)` and `KMeans(4)`, `0.25` and `.25`).
- Answers must match the cards and the reference codes.
- Fill-in questions are always all or nothing, also with partial scoring of the test.

## `speed.json`

The "Speed mód" – a playful digest for a student who only wants the exam facts (exercises, code snippets,
libraries). Facts come from the codes, theory and questions above; nothing new beyond the course materials.

```json
{
  "levels": [
    {
      "id": "s4", "topicId": "t4-validacia-ladenie", "icon": "🔬",
      "title": "Validácia a ladenie: K-fold, GridSearch, Pipeline",
      "tagline": "one playful sentence",
      "flow": [{ "icon": "🧱", "text": "`Pipeline([...])`" }],
      "hook": "mnemonic",
      "traps": ["typical exam trap"],
      "cards": [
        { "id": "s4-01", "icon": "🍰", "q": "question", "a": "answer", "code": "optional snippet", "codeId": "w05-kfold-split" }
      ]
    }
  ],
  "libraries": [
    { "module": "sklearn.model_selection", "icon": "✂️", "nick": "Deliareň", "import": "from sklearn.model_selection import ...",
      "items": [{ "name": "KFold", "what": "k foldov na krížovú validáciu" }] }
  ]
}
```

- One level per topic, in topic order. `flow` = 2–7 steps of the exercise as a picture recipe (icon + short text);
  `hook` = one mnemonic; `traps` = typical exam traps.
- Cards: ids unique, short question `q` and answer `a` (inline code in backticks allowed); `code` ≤ 8 lines, copied
  from the reference `.py` (same names and values); `codeId` must be an existing code exercise id.
- Libraries: one shelf per module with the import line as used in the exercise codes. Item `name`s are unique and
  their `what` texts should differ – the 60-second quiz uses other modules / descriptions as wrong options.
