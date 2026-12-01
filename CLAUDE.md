# ISI príprava – project context for Claude

Study app for the credit test (zápočtový test) of the TUKE FEI course **ISI – Inteligentné systémy v informatike**
(machine learning with scikit-learn + search, CSP and local search). The user is a student preparing for that test.

## The test the app simulates

100 points, 15 questions, 40 minutes, more than 50 points to pass. Sequential – no going back. What the students
who sat it reported (November 2026):

- About 70–80 % of the questions are practical ("3 theoretical, everything else code"), most of them from the
  second part of the semester (search, CSP, local search).
- **Nothing is typed into code** – code and pseudocode have dropdowns in the gaps (one question had 4 gaps with
  8 options each: `fit` / `fit_transform` / `fit_predict`…; pseudocode of BFS and of backtracking with steps such as
  "x ← hodnota", "vráť neúspech"). Typed answers are only numbers or letters that were computed.
- Task types: the BFS / DFS visiting order of a tree; a graph with edge costs and a straight-line heuristic →
  `f(n)`, the path cost, the node A* / Greedy / UCS expands next; a long code → which of 8 algorithms it is;
  a Sudoku (4 × 4, marked cells X and Y) → domains, the value tried first (LCV), how a choice changes the other
  domains, the next cell without and with a heuristic; Loyd's puzzle → `f(n)` of the successors with `g(n) = 1` and
  `h` = misplaced tiles; preprocessing of a dataset (`fillna`, `dropna`, `LabelEncoder`, dropped column) → rows and
  columns at the end; a long code with scalers, transforms and predicts → its output; four models with their
  TP / TN / FP / FN → the one with the highest accuracy; many questions on how an algorithm walks through a graph.
- Multiple choice with **one or more** correct options. Scoring as described in the most detailed report: a
  missing correct tick only lowers the points, one wrong tick = 0 for the question (an earlier, shorter report
  said "tick all of them or 0" – the app offers both, partial is the default). About 3 questions came from Quizlet.

The goal: understand how every algorithm works and be able to complete and trace the exercise codes.

## Working with the user

- Reply in **Slovak**. UI text and all learner-facing content are Slovak with diacritics; code, comments,
  identifiers and docs (README, this file) are English.
- When the user asks to "learn", "explain" or "quiz me", teach from `content\` (theory, codes, questions) – it is
  the curated summary of the course. When they ask to change the app or the content, follow the rules below.

## Run and validate

Requirements: Python 3 with `markdown` (build); Node.js only for the tests. Optional for running the reference
codes: `numpy pandas scikit-learn matplotlib`.

```powershell
# one-time: the scripts expect a venv in the PARENT folder (..\.venv); plain `python` is the fallback
python -m venv ..\.venv
..\.venv\Scripts\python -m pip install markdown numpy pandas scikit-learn matplotlib

.\start.ps1                                   # build js\data.js, serve http://127.0.0.1:5173/, open browser
..\.venv\Scripts\python tools\build.py        # validate content + rebuild js\data.js
..\.venv\Scripts\python tools\build.py --check
node tools\test-logic.js                      # tests of js\logic.js (72 tests)
node tools\check-data.js                      # checks the built data.js against the logic
```

After any change: `build.py` must report 0 errors (1 known warning: Quizlet card `qz-13` has all options
correct – intentional), `node tools\test-logic.js` and `node tools\check-data.js` must pass, `node --check` on
changed JS files. For UI changes, load the app in a browser and click through the affected section.

## Architecture (details in README.md)

- Pure static app: `index.html` + `css\*.css` + `js\*.js`, vanilla ES2020, classic `<script>` tags. **No framework,
  bundler, ES modules, CDN or network requests** – it must keep working from `file://`.
- `js\logic.js` – pure logic (scoring of the three question forms, test composition with the shares of practical
  questions and of the semester parts, point split, the dropdown version of a code exercise, code diff for the
  optional from-memory mode, practice scheduling), loadable by the browser and by Node. Put new pure logic here
  and test it in `tools\test-logic.js`.
- The test (`composeTest`, `TEST_DEFAULTS`): 15 questions, 40 minutes, practical share 0.7 and part 2 share 0.65
  rounded up or down by chance, at most 2 tasks of a `kind` and 3 Quizlet questions (the shares win over these
  limits), `practiceOnly` questions never. The two parts of the semester (`part` in `topics.json`: 1 = t1–t5,
  2 = t6–t8) are also shown as separate groups in every list.
- Kódy: *Čítať*, *Doplniť* (dropdowns in the key lines – this decides "mastered") and the optional *Naspamäť*.
- `js\store.js` – progress in `localStorage` under one versioned key `isi-prep:v1`. Changing its shape needs a
  migration, otherwise users lose progress.
- `js\app.js` (hash router, shell), `js\ui.js` (helpers), `js\views\*.js` (one file per section).
- `js\data.js` is **generated** by `tools\build.py` from `content\` – never edit it by hand.
- PWA for phones: `manifest.webmanifest`, `sw.js` (offline cache), `icons\`; deployed to GitHub Pages by
  `.github\workflows\pages.yml`. A new CSS/JS file must be added to `SHELL` in `sw.js` (and `CACHE` bumped).

## Content (`content\`)

The binding format is [content/README.md](content/README.md) – read it before touching content. In short:
`topics.json` (8 fixed topics t1–t8), `theory\<topicId>.md`, `weeks\w01..w10.md`, `codes\<topicId>\index.json` +
reference `.py` (key lines marked with a trailing `#!`), `questions\<topicId>.json` and `questions\quizlet.json`,
`speed.json` (Speed mód: levels of flip cards, library shelves for the 60-second import quiz).
Code entries with `"core": true` are the typical exercise codes (the default "Kódy z cvičení" list, 44 of 81); each
needs a beginner-level walkthrough `codes\<topicId>\<id>.md` ("Jednoducho vysvetlené") – the build fails without it.
Paths like `D:\SKOLA\ISI\...` in that file are from the original machine – adapt them to the local checkout.

Rules that matter:
- Facts must come from the course materials (source priority: this year's Moodle weeks → Teams archive → lectures
  → last year's archive and Quizlet). Search/CSP/local search have no slides on Moodle; their lecture sources are
  J. Gazda's 2026 lecture "Vyhľadávanie bez informácie" (weeks 7–8) and his 2020 lectures (informed search,
  CSP 1, CSP 2) from the user's OneDrive archive (`OneDrive\Skola\ISI\Zapocet\Gofile subory`), completed by
  standard Russell & Norvig (AIMA) definitions. The audit of that archive (`POROVNANIE.md`) and the source inventory (`ZDROJE.md`) are local, git-ignored notes.
- Reference codes must actually run; practical questions state real outputs – verify by running code.
- Practical questions (197) are of two kinds. **Quizlet code cards** (`"source": "quizlet"`, t2–t5): the 23 typed
  ones (`"answers"`, the missing line or argument) are `"practiceOnly": true` – code is never typed on the real
  test – and 14 **dropdown** twins (`"gaps"`, `t2-q101`–`t5-q101`) cover the same cards. **Word problems modelled
  on the real credit test** (`"source": "zapocet"`, shown as "Zo zápočtu", 160 questions in all topics): the first
  group in t6–t8 (tree BFS/DFS order, `f(n)` on a weighted graph, "which algorithm is this code" with 8 options,
  one-gap pseudocode of BFS / DFS / Greedy / A*, 9 × 9 Sudoku with a marked cell `Y`) and more added on top of them –
  t1–t5: code with dropdowns, rows and columns of a dataset after preprocessing, the output of a code, four models
  compared by TP / TN / FP / FN; t6–t8: 4 × 4 Sudoku with `X` and `Y` (domains, LCV, forward checking), Loyd's puzzle
  `f(n)`, N-queens conflicts, BFS / DFS order on a graph with cycles, dropdown pseudocode (UCS, backtracking, hill
  climbing, annealing, genetic algorithm), dropdown code of the exercises. A third group copies the task types of a practice test that students say is
  almost identical to the real one (t1-q209+, t2-q208+, t3-q212+, t4-q215+, t5-q209, t6-q260+, t8-q212+): the shape
  after a chain of NumPy operations, a table of `g(n)` / `h(n)` → the node A* / Greedy / UCS takes, the content of
  the queue / stack, iterative deepening, an inadmissible heuristic, the shape of a dataset described in words
  (`get_dummies`, `drop_duplicates`, `groupby`, `index_col`), F1 and unbalanced classes, pseudocode with dropdowns
  of the perceptron, KNN, K-means, cross-validation and the general genetic algorithm, roulette selection.
  Repeated tasks were removed to keep the bank small (a third graph and Sudoku board, one-gap DFS pseudocode).
  Format and rules in `content\README.md`. Do not add other generated practical questions unless asked.
- Every answer key of a practical question is **computed by code**: a dropdown question is run with the right
  options and with every wrong option in turn (a wrong one must fail or change the result).
- **Ask about the subject, not about the course**: a question never refers to the lecture, the exercise, a week or
  a file ("podľa prednášky", "na cvičení", "v notebooku") and never asks which values the exercise happened to
  use – such questions cannot be on the test. The source belongs to `source` and to the explanation. Lecture
  anecdotes (Deep Blue, Moravec's paradox, tools such as Jupyter) are not asked at all.
- **No duplicates**: a question must not ask what another one already asks (the build stops on the same text,
  code and correct answers). Only the Quizlet variants of one card are kept. Extend the existing `zapocet`
  questions instead of redoing them – no multi-gap pseudocode of BFS, DFS, Greedy and A*.
- Every practical question has a `kind` (task type). Question ids are unique across all files; 4–6 options with at
  least one correct and one wrong (Quizlet cards are exempt and kept faithful to the cards; contradicting ones
  carry `"disputed": true`; `zapocet` questions may have up to 8 options; a gap has 2–8 options).
- Typed questions (`"answers"`): the text says exactly what to type and `answers` lists the equivalent forms;
  practical answers are case-sensitive. The app's Test start screen offers partial scoring (the default, as
  reported from the real test: a missing correct tick lowers the share, a wrong tick = 0, a dropdown question = the
  share of its right gaps) or the stricter all-or-nothing.

## Course materials (`materials\`, git-ignored)

The local folder `materials\` (in `.gitignore`, never push it – the repository is public) holds text extracted from the course (Moodle weeks 1–10
codes and notebooks, lecture slides `isi_01..04`, A*/Greedy pseudocode, DFS/BFS sheet, Teams archive, last
year's codes, `quizlet-flashcards.json`). If it is missing and the task needs the sources:
- Moodle course: https://moodle.kpi.fei.tuke.sk/course/view.php?id=120 (TUKE SSO login; the user must log in
  themselves – never type their credentials). The lecture PDFs are password-protected; ask the user for the
  password, do not try to bypass it.
- Teams: `General.zip` of the ISI team (codes of exercises 1–9, some `_sol` solutions, books).
- Quizlet: https://quizlet.com/990572431/isi-flash-cards/ (81 exam flashcards = `qz-01`–`qz-81`; the three repeated
  cards `qz-33`, `qz-57`, `qz-58` were removed as duplicates of `qz-19`, `qz-25`, `qz-27`), plus
  https://quizlet.com/1127209113/isi-skuska-2024/ (subset of the 81) and
  https://quizlet.com/1086474347/isi-zapocet-202526/ (56 cards for weeks 2–5: code fill-ins, theory fill-ins and multiple choice; all 55 non-empty cards are
  questions with `"source": "quizlet"` in t2–t5, the code fill-ins are fill-in questions, the theory fill-ins are converted to multiple choice).
  https://quizlet.com/1129875213/isi-oprava/ (76 cards) repeats the 81 with a few variants: new ones are `qz-82`–`qz-87`;
  where its key differs from the 81-card set (13 cards), the `qz-NN` question follows this set and the explanation says so.
- Algorithm visualisation recommended by the teacher: https://qiao.github.io/PathFinding.js/visual/

Do not publish course materials or copy textbook PDFs into the project.

## Known caveats (tell the user when relevant)

- Solutions of weeks 7, 9, 10 and of all `_task` exercises are **not official** – they were completed along the
  comments in the student versions and the pseudocodes. Least certain: `_fc` (forward checking, Sudoku).
- The LCV in the teachers' Sudoku code counts neighbours that can *not* take the value (opposite of the
  textbook) – kept as in class, flagged in the content. The 4 × 4 Sudoku questions ask LCV as the textbook
  principle and say what the exercise code would do instead; which of the two the real test expects is unknown.
- The three Boston-dataset codes (`fetch_openml(name="boston")`) fail with pandas 3.x + scikit-learn 1.9
  (workaround `parser="liac-arff"` in the explanation of `w03-boston-features`).
- Test points (weights practical : theory = 4 : 3) are an estimate; the real split of the 100 points is unknown.
  The shares 70 % practical and 65 % from part 2 come from what students remembered, not from the teachers.
