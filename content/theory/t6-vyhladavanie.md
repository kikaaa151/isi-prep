# Vyhľadávanie: DFS, BFS, UCS, Greedy, A* a heuristiky

Zdroje: prednášky J. Gazdu z roku 2026 „Vyhľadávanie bez informácie“ (týždne 7–8) a „Vyhľadávanie s informáciou“ (týždeň 9), prednášky z roku 2020 (vyhľadávanie s informáciou), cvičenia 7 a 8 (Loydova osmička, anglicky 8-puzzle), pseudokódy z Moodlu a kniha Russell & Norvig: *Artificial Intelligence: A Modern Approach* (AIMA, kap. 2–3). Príklady s Pacmanom a tabuľky uzlov pochádzajú z kurzu CS188 (UC Berkeley), z ktorého prednášky vychádzajú.

> Odporúčanie cvičiaceho: vizualizácia [PathFinding.js](https://qiao.github.io/PathFinding.js/visual/) – nakresli prekážku medzi štart a cieľ a sleduj, ktoré políčka algoritmus expanduje a akú cestu nájde. Porovnaj Breadth-First-Search (BFS), Dijkstra (= UCS), Best-First-Search (= Greedy) a `A*`; voľba *Bi-directional* zapne obojsmerné hľadanie. DFS tam nie je – skús si ho v GUI z cvičenia.

## Ťahák: algoritmy v skratke

Každý algoritmus na pár riadkov – čo robí, z čoho vyberá ďalší uzol, čo zaručuje a ako ho spoznáš v kóde. Podrobnosti sú v ďalších sekciách.

### Ťahák: BFS (do šírky)

- **Čo robí:** prehľadáva po úrovniach – najprv všetko v hĺbke 1, potom 2, 3, …
- **Hranica:** rad FIFO (`deque`); berie sa **najstarší** stav cez `popleft()`, nové idú na koniec (`append`).
- **Heuristika:** žiadna (slepé hľadanie).
- **Zaručuje:** úplné; najkratšie riešenie na **počet krokov** (optimálne len pri rovnakých cenách krokov).
- **Slabina:** pamäť `O(b^d)` – drží celú úroveň.
- **V kóde spoznáš podľa:** `deque` + `popleft()`. Na strome: `D L M N P R` (po riadkoch).

### Ťahák: DFS (do hĺbky)

- **Čo robí:** ide jednou vetvou čo najhlbšie, vracia sa až v slepej uličke.
- **Hranica:** zásobník LIFO (`list`); berie sa **naposledy pridaný** stav cez `pop()`.
- **Heuristika:** žiadna.
- **Zaručuje:** nič o dĺžke – vráti prvé riešenie, na ktoré narazí (**nie je optimálne**). Úplné len v konečnom priestore s `visited`.
- **Výhoda:** pamäť `O(b·m)` – oveľa menej ako BFS.
- **V kóde spoznáš podľa:** `stack.pop()` a `limit` (počet **expandovaných** stavov, nie hĺbka). Na strome: `D L N M P R` (vetvu po vetve).

### Ťahák: UCS (Uniform-Cost Search)

- **Čo robí:** expanduje uzol s najmenšou **cenou cesty od štartu** `g(n)`.
- **Hranica:** prioritný rad (`heapq`) podľa `g(n)`.
- **Heuristika:** žiadna – UCS je `A*` s `h(n) = 0`. O polohe cieľa nič nevie, šíri sa rovnomerne do všetkých smerov.
- **Zaručuje:** úplné a **optimálne aj pri rôznych cenách hrán** (ceny musia byť kladné).
- **Slabina:** expanduje veľa uzlov. Pri rovnakých cenách krokov sa správa ako BFS.
- **V kóde spoznáš podľa:** `heappush(open_list, (tentative_g, …))` – v priorite je iba `g`.

### Ťahák: Greedy best-first

- **Čo robí:** expanduje uzol, ktorý **vyzerá najbližšie k cieľu**.
- **Hranica:** prioritný rad podľa `h(n)`; expandované stavy idú do `closed_list`.
- **Heuristika:** iba `h(n)` – odhad ceny z n do cieľa (vzdušná vzdialenosť, Manhattan). Cenu už prejdenej cesty `g(n)` **ignoruje**.
- **Zaručuje:** nič – **nie je optimálne** ani s prípustnou heuristikou. Býva však rýchle.
- **Typická chyba:** nechá sa zviesť uzlom s malým `h`, ku ktorému vedie drahá hrana.
- **V kóde spoznáš podľa:** `heappush(open_list, (heuristic(neighbor), …))` a žiadny slovník `g`.

### Ťahák: A*

- **Čo robí:** expanduje uzol s najmenším `f(n) = g(n) + h(n)` – cena prejdenej cesty + odhad zvyšku.
- **Hranica:** prioritný rad podľa `f(n)`; slovník `g` drží najlacnejšiu známu cestu do každého stavu.
- **Heuristika:** `h(n)` sa **pripočíta** ku `g(n)`. Musí byť **prípustná** (`h(n) ≤ h*(n)`, nenadhodnocuje) – pri graph search **konzistentná**.
- **Zaručuje:** úplné a **optimálne** (pri prípustnej, resp. konzistentnej heuristike).
- **Slabina:** pamäť – drží všetky vygenerované uzly.
- **V kóde spoznáš podľa:** `tentative_g + heuristic(neighbor)` a podmienky `tentative_g < g.get(neighbor, float("inf"))`.

### Ťahák: ako funguje heuristika

- **Čo to je:** `h(n)` je **odhad** ceny najlacnejšej cesty zo stavu n do cieľa. V cieli je `h = 0`. Nie je to skutočná cena – tú (`h*`) nepoznáme.
- **Ako sa počíta `f`:** `g(n)` = **súčet cien hrán** od štartu po n; k tomu sa pripočíta `h` **iba posledného uzla**. Heuristiky uzlov po ceste sa nesčítavajú. Príklad: cesta S → A → C s hranami 2 a 3, `h(C) = 2` → `f(C) = (2 + 3) + 2 = 7`.
- **Kto čo používa:** UCS iba `g`, Greedy iba `h`, `A*` súčet `g + h`. BFS a DFS nič.
- **Prípustná** = nikdy nenadhodnotí (`h ≤ h*`). Vzdušná vzdialenosť je prípustná: cesta nemôže byť kratšia než priama čiara.
- **Osmička, h1 – misplaced tiles:** počet dlaždíc, ktoré nie sú na svojom mieste (medzera sa neráta).
- **Osmička, h2 – Manhattan:** pre každú dlaždicu `|Δriadok| + |Δstĺpec|` od jej cieľového políčka, všetko sčítať. Dlaždica 1 v pravom dolnom rohu namiesto ľavého horného prispeje do h1 hodnotou 1, do h2 hodnotou 2 + 2 = 4. Platí `h2 ≥ h1`, preto `A*` s Manhattanom expanduje menej uzlov.

## Úvod prednášky: AI a kde sa prehľadávanie používa

Úvodné slajdy prednášky 2026 (podobne aj 2020). Pointa: prehľadávanie stavového priestoru je jadro rozhodovania, od šachu po roboty a sieťové protokoly.

### Krátka história v míľnikoch

| Rok | Míľnik | Prečo je dôležitý |
|---|---|---|
| 1981 | *Fifth Generation*, **Prolog** | programátor špecifikuje **podmienky, nie algoritmus** – deklaratívne riešenie |
| 1982 | expertný systém **R1 / XCON** | AI navrhuje konfiguráciu počítačov podľa požiadaviek zákazníka |
| 1986 | **spätné šírenie chyby** (backpropagation) | neurónové siete sa dajú trénovať; dnes validácia dát, risk manažment |
| 1995 | **inteligentní agenti** | opozícia voči čistej optimalizácii: plánovanie a rozhodovanie v neistote |
| 1997 | **Deep Blue porazí Kasparova** | 200 miliónov pozícií za sekundu, **min-max s alfa-beta orezávaním** |
| 2001 | mnohorozmerné databázy | dátová infraštruktúra, na ktorej neskôr stojí strojové učenie |

- **Deep Blue nebol prielom v učení, ale v prehľadávaní** – tá istá schéma zásobníka a expanzie, len s obrovským výpočtovým výkonom. (Prednáška 2020: v roku 1996 Kasparov ešte vyhral, v máji 1997 prvýkrát prehral zápas.)
- Súvisiaci problém: obchodný cestujúci (TSP), interaktívne na [travellingsalesman.cz](https://travellingsalesman.cz/).

### AI dnes: od hier k nasadeným systémom

- **Hry ako meradlo**: **AlphaGo** (Google DeepMind, 2015 – vyhľadávanie v strome + hlboké neurónové siete, trénované na partiách šampiónov aj počítačových ťahoch) a **AlphaStar** (StarCraft II); poker a kartové hry s neúplnou informáciou. Z hier prišli **MCTS** (Monte Carlo Tree Search), *self-play* a učenie hodnotovej funkcie.
- **Fyzický svet**: výrobné linky, autonómne roboty, logistika skladov; plánovanie trajektórie autonómnych vozidiel a dronov je doslova vyhľadávanie v stavovom priestore.
- **Siete**: smerovacie protokoly **OSPF a IS-IS počítajú cesty Dijkstrovým algoritmom – a to je presne UCS**; riadenie zdrojov v 5G/6G.

### Fyzická AI a Moravcov paradox

- **Fyzická AI** = agent, ktorý vníma a koná v **reálnom svete**, nie v datasete: nielen predpovedá, ale **plánuje postupnosť akcií** a nesie dôsledky každej z nich.
  - Prečo práve teraz: lacné senzory a výpočet priamo na zariadení, zrelé modely vnímania, simulácia na tréning, jazykové modely ako rozhranie na zadanie úlohy.
  - Čím sa líši od generatívnej AI: chyba nestojí jeden token, ale nehodu; latencia musí byť extrémne nízka; dáta sa nedajú stiahnuť z webu; svet sa medzitým mení.
- **Šesť dôvodov, prečo je robot v kuchyni ťažší než model, ktorý napíše esej:**
  1. **Moravcov paradox** – čo je pre človeka triviálne (chytiť pohár, prejsť izbou), je pre stroj ťažké; šach bol vyriešený skôr.
  2. **Dáta sa nedajú stiahnuť** – milióny hodín manipulácie na webe nie sú, treba ich vyrobiť robotom v reálnom čase a za reálne peniaze.
  3. **Svet je čiastočne pozorovateľný** – senzor šumí, aktuátor nevykoná presne to, čo sme povedali; stav treba **odhadovať**, nie čítať.
  4. **Dlhý horizont** – „uprac kuchyňu“ sú tisíce krokov a spätná väzba príde až na konci; úlohu treba rozložiť – to je **plánovanie**.
  5. **Bezpečnosť a reálny čas** – sto pokusov s rizikom úrazu sa spraviť nedá; plán musí byť hotový v milisekundách a zdôvodniteľný.
  6. **Priepasť simulácia – realita** – trenie, osvetlenie a opotrebenie v simulátore chýbajú.
- Spoločný menovateľ: všetky vyžadujú **naplánovať postupnosť akcií**, nie len rozpoznať obrázok. Fyzická AI bude skladba **vnímania** (učí sa z dát), **plánovania** (táto prednáška) a **riadenia**. „Model vám povie, čo na obrázku je. Čo s tým urobiť, rozhodne plánovač.“ Začína sa od najjednoduchšieho prípadu – úplne pozorovateľné a známe prostredie.

### Kde algoritmy z predmetu reálne bežia

| Algoritmus | Použitie (slajdy 2026) |
|---|---|
| BFS, Dijkstra, UCS | globálne plánovanie trasy robota v **mriežke obsadenosti**; **OSPF a IS-IS** (Dijkstra = UCS) |
| BFS | **formálna verifikácia** – *model checking* hľadá **najkratší protipríklad** k vlastnosti systému (kratší je pre inžiniera použiteľnejší) |
| `A*` a heuristiky | navigačné moduly robotov, herné aj priemyselné plánovače, navigácie |
| iteratívne hĺbenie, **IDA\*** | plánovanie s prísnym **limitom pamäte** priamo na palube; klasické plánovače (**PDDL**) a riešiče **Rubikovej kocky** (IDA* je priamy potomok iteratívneho hĺbenia) |
| CSP a propagácia | rozvrhovanie úloh: ktorý robot, kedy a kde, bez kolízií |
| lokálne prehľadávanie | dolaďovanie trajektórie, koordinácia roja |
| MCTS, *tree of thought* | AlphaGo aj „tree of thought“ nad jazykovými modelmi – tá istá kostra **zásobník – expanzia**, len prioritu uzla predpovedá naučený model |

- Demo z laboratória katedry: plánovanie trasy na makete mesta (križovatky = stavy, úseky ciest = hrany) a mobilný manipulátor „nájdi, uchop, odlož“ – stavom nie je len poloha podvozka, ale aj **čo robot drží a ktoré objekty už sú v krabici**. Obe úlohy sú prehľadávanie v stavovom priestore; líšia sa len tým, čo nazveme stavom a aké akcie z neho vedú.

## Agenty

**Agent** vníma prostredie (senzory → vnemy) a koná v ňom (akcie).

- Prednáška: agent je entita, ktorá vníma prostredie **senzormi** a pôsobí naň **akčnými členmi**; definícia je zámerne široká.
  - Človek: oči, uši, nos, hmat → ruky, nohy, ústa.
  - Robot: kamera, infračervený a dosahový detektor → kolesá, končatiny, chápadlo.
  - Softvérový agent: klávesnica, obsah súborov, pakety zo siete → obrazovka, zápis, pakety do siete.
- Hranica agent / prostredie je **vec návrhu, nie fyziky** – kreslí sa tam, kde končí to, čo vieme meniť. Agenta nedefinuje jeho vnútorná zložitosť, ale rozhranie (čo vníma a čím pôsobí).

| Agent | Ako sa rozhoduje |
|---|---|
| **Reflexný agent** | Iba podľa **aktuálneho vnemu / aktuálneho stavu** (pravidlá „podmienka → akcia“). Neuvažuje o budúcich dôsledkoch akcií, nič neplánuje, nepamätá si históriu. Negarantuje úplnosť ani optimálnosť. |
| Reflexný agent s modelom | Udržiava si vnútorný stav (model sveta), ale stále reaguje pravidlami. |
| **Plánujúci (cieľový) agent** | Má **cieľ** a **model** toho, ako akcie menia svet. Pred konaním si „v hlave“ skúša postupnosti akcií a ich dôsledky – to je **vyhľadávanie**. |
| Agent založený na úžitku | Okrem cieľa porovnáva, *ako dobré* sú jednotlivé stavy (funkcia úžitku). |
| Učiaci sa agent | Zlepšuje svoje správanie zo skúseností. |

**Racionálny agent** volí akciu, ktorá **maximalizuje očakávaný úžitok** (očakávanú hodnotu miery výkonu) vzhľadom na to, čo doteraz vnímal a čo vie. Racionálny neznamená vševedúci ani neomylný a nie je to to isté ako „učiaci sa“ alebo „logicky uvažujúci“.

- **Agentová funkcia** (agent function) = matematický popis: zobrazenie z **postupnosti vnemov** na akciu (dá sa predstaviť ako tabuľka). **Agentový program** = jej konečná implementácia, ktorá beží na konkrétnom stroji.
- V deterministickom prostredí agent maximalizuje úžitok priamo, v stochastickom **očakávaný** úžitok (strednú hodnotu).
- Racionalita **nie je vlastnosť samotného agenta**. Podľa prednášky závisí od štyroch vecí: **miera úžitku** (kritérium úspechu – zadávame ju my), **vstavaná znalosť prostredia** (mapa, prechodový model), **množina dostupných akcií** a **doterajšia postupnosť vnemov**. Stačí zmeniť mieru úžitku alebo senzory a ten istý program prestane byť racionálny. (Prednášajúci v roku 2026 povedal, že na tento rozpis sa pýtať nebude.)
- **Môže byť reflexný agent racionálny?** Áno – ale iba ak aktuálny vnem obsahuje dosť informácie na optimálnu akciu. Vo vysávačovom svete áno, v Pacmanovi nie (reflexný agent sa zasekne medzi dvoma políčkami).
- Cieľový agent rozlišuje iba cieľ / necieľ → stačí na nájdenie riešenia (zodpovedá mu **BFS, DFS, IDS**). Úžitkový agent priraďuje stavom číslo a vie povedať, ktoré riešenie je lepšie (**UCS, `A*`, greedy**). Učiaci sa agent sa učí online interakciou s prostredím (**Q-learning, SARSA**).
- Na prednáške 2026 (podľa poznámok spolužiačky) sa preberal **reflexný, cieľový a úžitkový** agent; cieľový aj úžitkový agent na rozdiel od reflexného **plánujú** – podľa cieľa zvolia akciu a vykonajú ju akčnými členmi.
- Príklady (AIMA): jednoduchý reflexný – **termostat** (zapne kúrenie, keď teplota klesne pod hranicu), funguje dobre len v plne pozorovateľnom prostredí; reflexný s modelom – robotický vysávač, ktorý si pamätá, ktoré miestnosti už vysal (zvládne aj čiastočne pozorovateľné prostredie); cieľový – navigácia, ktorá hľadá cestu do cieľa; úžitkový – navigácia, ktorá vyvažuje čas, mýto a premávku a rozhoduje sa aj pri neistote podľa očakávaného úžitku. Každá ďalšia úroveň je flexibilnejšia, ale zložitejšia a výpočtovo náročnejšia.
- **Učiaci sa agent** nie je samostatný spôsob rozhodovania, ale **nadstavba** nad ktorýmkoľvek typom. Má štyri časti: **výkonný prvok** (performance element – samotný agent, ktorý koná), **kritika** (critic – hodnotí, ako dobre agent koná), **učiaci prvok** (learning element – podľa kritiky zlepšuje výkonný prvok) a **generátor problémov** (problem generator – navrhuje nové, prieskumné akcie). Príklad: agent v posilňovanom učení.
- **Racionalita je vlastnosť, nie šiesty typ agenta** – racionálny môže byť agent ktoréhokoľvek typu, ak v danom prostredí maximalizuje očakávaný výkon. Typy hovoria, ako je agent postavený; racionalita, či koná správne. Súvisiace pojmy (AIMA):
  - **vševedúci agent** (omniscient) pozná skutočné dôsledky akcií vrátane budúcnosti – ideál, ktorý neexistuje. Racionálny agent koná najlepšie podľa toho, čo vie: ak prejde cez voľnú cestu a zasiahne ho padajúci predmet, aj tak konal racionálne;
  - **dokonalá racionalita** (vždy optimálna akcia) býva nedosiahnuteľná, lebo výpočet by trval príliš dlho; **ohraničená racionalita** (bounded rationality, Herbert Simon) = konať „dosť dobre“ v rámci obmedzeného času a výpočtového výkonu; Russell k tomu pridáva **ohraničenú optimalitu** (bounded optimality) – najlepší program, aký sa dá na danom stroji zostrojiť;
  - **autonómny** agent sa učí z vlastnej skúsenosti a vie opraviť chybné alebo neúplné znalosti; neautonómny sa spolieha len na znalosti od návrhára. Racionálny agent by mal byť čo najviac autonómny.

**Vysávačový svet** (vacuum world): dve miesta A, B, každé čisté alebo špinavé; akcie vľavo, vpravo, vysávaj → **8 stavov** (2 polohy × 4 konfigurácie špiny). Agent „stále sa presúvaj a vysávaj“ je racionálny, kým nie je penalizácia za pohyb; s penalizáciou už nie.

**PEAS** – špecifikácia úlohy (príklad autonómne taxi):

| Zložka | Autonómne taxi |
|---|---|
| **P**erformance (miera úžitku) | bezpečnosť, rýchlosť, dodržanie predpisov, pohodlie, zisk |
| **E**nvironment (prostredie) | cesta, ostatná doprava, chodci, zákazníci, počasie |
| **A**ctuators (akčné členy) | volant, plyn, brzda, smerovky, displej |
| **S**ensors (senzory) | kamery, radar, lidar, GPS, tachometer, akcelerometre |

### Prostredie: sedem dimenzií

| Dimenzia | Otázka |
|---|---|
| plne / čiastočne **pozorovateľné** | dávajú senzory úplný stav prostredia? Pri čiastočnej pozorovateľnosti si agent musí niesť znalosť z minulosti a integrovať ju do aktuálnej situácie (poker) |
| **jeden / viac agentov** | a ak viac – spolupracujú, alebo súperia (min-max)? |
| **deterministické / stochastické** | je ďalší stav úplne určený stavom a akciou? |
| **epizodické / sekvenčné** | je každé rozhodnutie samostatné (kontrola výrobku, klasifikácia – každá vzorka nezávisle), alebo ovplyvní ďalšie (ťah v šachu)? |
| **statické / dynamické** | mení sa prostredie, kým agent rozmýšľa? **Semi-dynamické**: prostredie nie, ale miera úžitku áno (šachové hodiny) |
| **diskrétne / spojité** | konečná množina stavov a akcií, alebo spojité veličiny? |
| **známe / neznáme** | pozná agent zákony prostredia (prechodový model)? Nie je to to isté ako pozorovateľnosť. V neznámom prostredí sa agent musí dôsledky akcií naučiť – algoritmy posilňovaného učenia (reinforcement learning, aj RL s ľudskou spätnou väzbou) |

- Na prednáške 2026 zaznel aj **Markovov rozhodovací proces** (MDP): pri rozhodovaní záleží **len na aktuálnom stave**, nie na tom, ako sa doň agent dostal (Markovova vlastnosť). MDP a posilňované učenie sú podľa slajdov až neskoršie témy.

| Úloha | Pozorovateľnosť | Determinizmus | Diskrétnosť | Agenti |
|---|---|---|---|---|
| krížovka | úplná | deterministické | diskrétne | jeden |
| šach s hodinami | úplná | deterministické | diskrétne | viac |
| poker | čiastočná | stochastické | diskrétne | viac |
| Pacman | úplná | deterministické | diskrétne | viac |
| autonómne taxi | čiastočná | stochastické | spojité | viac |
| diagnostika pacienta | čiastočná | stochastické | spojité | jeden |

Najťažší prípad (čiastočne pozorovateľné, stochastické, sekvenčné, dynamické, spojité, neznáme) je autonómna jazda. Algoritmy tejto témy predpokladajú opak: úplne pozorovateľné, deterministické, statické, diskrétne a známe prostredie – preto je riešením pevná postupnosť akcií.

## Formulácia problému

Vyhľadávací problém je určený piatimi vecami:

1. **Počiatočný stav** (initial state).
2. **Akcie** použiteľné v danom stave.
3. **Prechodový model** (funkcia nasledovníkov): stav + akcia → nový stav.
4. **Test cieľa** (goal test): je stav cieľový?
5. **Cena cesty** (path cost): súčet cien krokov `c(n, a, n')`.

Stavy a akcie spolu tvoria **stavový priestor** (graf: uzly = stavy, hrany = akcie). Prednáška 2026 ho uvádza ako **šiestu zložku** (S = množina všetkých stavov, zadaná implicitne). **Riešenie** je postupnosť akcií z počiatočného stavu do cieľového; **optimálne riešenie** má najnižšiu cenu cesty. Heuristika do formulácie problému nepatrí – je to dodatočná znalosť pre informované algoritmy.

### Abstrakcia: svet vs. stavový priestor

- **Svet (world state)** obsahuje všetky detaily prostredia (farba auta, počasie, rádio).
- **Stavový priestor (state space)** obsahuje len atribúty **nevyhnutné pre dané hľadanie**. Menší priestor = rýchlejšie riešenie, ale riziko, že sme zahodili niečo podstatné.
- Príklad Rumunsko: cieľ „byť zajtra v Bukurešti“, stavy = mestá, akcie = prejazdy; palivo ani počasie do stavu nepatria.
  - Dva kroky abstrakcie: **formulácia cieľa** vyberie z mnohých zložiek úžitku (opáliť sa, nočný život, stihnúť let, minúť čo najmenej) jedinú podmienku; **formulácia problému** zvolí úroveň abstrakcie (stavy, akcie). Oboje robí **návrhár, nie algoritmus** – ten už len rieši, čo dostal.
- Abstrakcia v praxi – **autonómne vozidlo** (slajd 2026): surový obraz z kamery → sémantická segmentácia (Cityscapes) → mriežka voľných a obsadených buniek. Zahodí sa textúra, farba, tiene, tváre – na otázku „kade prejsť“ stačí trieda objektu a jeho geometria.
  - Kedy zlyhá: igelitka aj kameň sú „prekážka“; brzdové svetlá, gesto policajta či smer pohľadu chodca sa v triedach stratia, hoci rozhodujú.
  - Pravidlo: **do stavu patrí len to, čo mení rozhodnutie**. Čokoľvek navyše znásobuje priestor, čokoľvek chýbajúce ho robí nesprávnym.

Pacman – to isté bludisko, tri úlohy (prednáška 2026: 36 políčok, 30 guľôčok, 2 duchovia s 12 možnými pozíciami):

| Úloha | Čo tvorí stav | Počet stavov |
|---|---|---|
| smerovanie na políčko (pathing) | poloha Pacmana | 36 |
| zjedz všetky guľôčky | poloha + bitový vektor potravy (cieľ: všetky bity false) | 36 · 2^30 |
| plná hra s duchmi | poloha + potrava + polohy duchov | 36 · 2^30 · 12^2 |

Každá premenná navyše počet stavov **násobí**, nie sčítava. V staršej verzii (2020) je v bludisku 120 políčok → 120, 120 · 2^30, 120 · 2^30 · 12^2.


### 8-puzzle (Loydova osmička) z cvičenia

| Prvok | 8-puzzle |
|---|---|
| Stav | rozloženie dlaždíc 1–8 a prázdneho políčka (`0`) na doske 3×3 – `board` |
| Počiatočný stav | doska, ktorú si naklikáš v GUI |
| Akcie | posun dlaždice susediacej s medzerou do medzery – `get_possible_moves()` vráti 2 (roh), 3 (hrana) alebo 4 (stred) dlaždice |
| Prechodový model | `move_tile(tile)` – vráti **nový** stav |
| Test cieľa | `is_goal()` – doska `1 2 3 / 4 5 6 / 7 8 _` |
| Cena kroku | 1 za každý ťah → cena cesty = počet ťahov |

Fakty (overené prehľadaním celého priestoru kódom z cvičenia): všetkých rozložení dosky je **9! = 362 880** (na prvé políčko 9 možností, na druhé 8 …) – toto číslo uvádza prednáška ako počet stavov a podľa nej sa na to pýta. Z jedného štartu je však dosiahnuteľných iba 9!/2 = **181 440** (druhá polovica rozložení je neriešiteľná), priemerný faktor vetvenia ≈ 2,67, najťažšie stavy potrebujú **31** ťahov, priemer je asi 22.

### Stavový priestor vs. vyhľadávací strom

- **Stavový priestor (graf)** – každý stav je v ňom raz.
- **Vyhľadávací strom** – vzniká počas hľadania; koreň = počiatočný stav, uzol = *cesta* do nejakého stavu. Ten istý stav sa v strome môže objaviť veľakrát (v osmičke stačí ťah tam a späť).

> Na teste (povedané na prednáške 2026 ako častá otázka): **v grafe stavov je každý stav práve raz**, v strome hľadania môže byť mnohokrát. **Uzol stromu nie je vrchol grafu** – uzol je celá cesta z koreňa (postupnosť stav, akcia, nový stav), vrchol je jeden stav. Uzlov, ktoré končia v cieli G, môže byť veľa, vrchol G je v grafe jediný.
- **Uzol** (node) je dátová štruktúra: **stav**, odkaz na **rodiča**, **akcia**, ktorá doň viedla, **cena cesty** `g` a **hĺbka** (prednáška 2020, AIMA). Po rodičoch sa na konci poskladá riešenie – v cvičení `PuzzleState` s `parent` a `moved_tile`.
- **Hranica** (frontier, fringe, open list) – vygenerované, ale ešte neexpandované uzly. **Expandovať** uzol = vygenerovať jeho nasledovníkov.
- Označenie: **b** = faktor vetvenia, **d** = hĺbka najplytšieho riešenia, **m** = maximálna hĺbka stromu (môže byť ∞), **`C*`** = cena optimálneho riešenia, **ε** = najmenšia cena kroku.

## Všeobecná schéma a tree search vs. graph search

Všetky algoritmy z tejto témy sú ten istý cyklus – líšia sa **iba tým, ktorý uzol vyberú z hranice**:

```python
frontier = [start]
while frontier:
    node = frontier.vyber()        # <- tu je celý rozdiel medzi algoritmami
    if node.is_goal():
        return node
    frontier.pridaj(nasledovnici(node))
```

| Vlastnosť | Tree search (vyhľadávanie v strome) | Graph search (vyhľadávanie v grafe) |
|---|---|---|
| Pamätá si navštívené stavy? | nie | áno – množina `visited` / `closed_list` |
| Opakované stavy | expanduje ich znova → pri cykloch sa môže **zacykliť** | každý stav expanduje najviac raz |
| Pamäť | menšia (iba hranica) | väčšia (hranica + navštívené) |
| V kóde z cvičenia | – | `visited` (BFS, DFS), `closed_list` (Greedy, `A*`) |

Dôsledky pre vlastnosti (často sa na to pýtajú):

- **DFS + tree search**: **nie je úplné ani optimálne** – môže donekonečna chodiť v cykle alebo po nekonečnej vetve.
- **DFS + graph search**: v *konečnom* priestore úplné (každý stav raz), stále neoptimálne.
- **BFS + tree search**: úplné a (pri rovnakých cenách krokov) optimálne – nájde najplytšie riešenie, opakované stavy ho len spomaľujú. V starších testoch: „nájde optimálne riešenie v konečných stavových priestoroch“.
- **`A*` + tree search**: optimálne, ak je heuristika **prípustná**. **`A*` + graph search**: optimálne, ak je heuristika **konzistentná**.

GRAPH-SEARCH z prednášky (jediná zmena oproti TREE-SEARCH je množina `explored`):

```text
function GRAPH-SEARCH(problem):
    frontier ← {uzol s počiatočným stavom};  explored ← ∅
    loop:
        if frontier je prázdny: return zlyhanie
        node ← vyber uzol z frontier         (podľa stratégie)
        if node.state je cieľ: return riešenie
        pridaj node.state do explored
        expanduj node; potomka pridaj do frontier,
            iba ak jeho stav nie je v explored ani vo frontier
```

- **Dva zdroje redundancie**: cykly (návrat do už navštíveného stavu) a viacero rôznych ciest do toho istého stavu. V mriežke s hĺbkou 20 je rádovo 10^9 ciest, ale len niekoľko stoviek stavov – vyhľadávací strom je o šesť rádov väčší než graf stavov.
- „Graf stavov má úloha, strom hľadania má beh algoritmu.“ V konečnom priestore sa takmer vždy použije GRAPH-SEARCH; TREE-SEARCH tam, kde sa stavy nedajú evidovať.
- Prednáška 2026 (Vyhľadávanie s informáciou): **cyklus v grafe stavov sa v strome prejaví ako nekonečná vetva**, nie ako cyklus. Ak je graf stavov konečný a zabránime opakovanému rozvíjaniu stavov, bude konečný aj strom hľadania. Strom hľadania sa volá aj strom vyhľadávania alebo vyhľadávací strom.
- Čo GRAPH-SEARCH zmení: **úplnosť** v konečnom priestore (aj pre DFS); **počet expanzií** je zhora ohraničený počtom stavov `|S|`, nie počtom ciest; **optimalita** pri UCS zostáva, pri `A*` s iba prípustnou heuristikou sa môže stratiť (pozri konzistentnosť).
- Terminológia: „tree search“ a „graph search“ sú názvy **postupov**, „tree“ a „graph“ sú dátové **štruktúry**. AIMA 4. vydanie nahrádza dvojicu pseudokódov TREE-SEARCH / GRAPH-SEARCH jedným algoritmom s tabuľkou `reached`; verziu s ňou volá *graph search*, verziu bez nej *tree-like search*.

## Ako sa algoritmy hodnotia

| Kritérium | Otázka |
|---|---|
| **Úplnosť** (completeness) | Nájde riešenie vždy, keď nejaké existuje? |
| **Optimálnosť** (optimality) | Je nájdené riešenie to s najnižšou cenou cesty? |
| **Časová zložitosť** | Koľko uzlov vygeneruje / expanduje? |
| **Pamäťová zložitosť** | Koľko uzlov musí držať naraz v pamäti? |

V cvičení tomu zodpovedajú čísla z GUI: `expanded` (čas), `discovered` (pamäť pri graph search) a `Path length` (kvalita riešenia).

Vsuvka z prednášky 2026 – **výpočtová zložitosť** opisuje **rast, nie absolútny čas**:

| Trieda | Zápis | Príklad |
|---|---|---|
| logaritmická | `O(log n)` | binárne vyhľadávanie v utriedenom poli |
| lineárna | `O(n)` | prechod poľom |
| linearitmická | `O(n · log n)` | merge sort, heap sort |
| polynomiálna | `O(n²)`, `O(n³)` | bubble sort, násobenie matíc |
| exponenciálna | `O(b^d)`, `O(2^n)` | prehľadávanie stromu do hĺbky d |

Reálny čas pri jednej operácii za mikrosekundu:

| Funkcia | n = 20 | n = 40 | n = 60 | n = 100 | n = 1000 |
|---|---|---|---|---|---|
| `n` | 20 µs | 40 µs | 60 µs | 100 µs | 1 ms |
| `n · log n` | 86 µs | 0,2 ms | 0,35 ms | 0,7 ms | 10 ms |
| `n²` | 0,4 ms | 1,6 ms | 3,6 ms | 10 ms | 1 s |
| `n³` | 8 ms | 64 ms | 0,22 s | 1 s | 17 min |
| `2^n` | 1 s | 12,7 dňa | 36 500 rokov | – | – |
| `n!` | 77 000 rokov | – | – | – | – |

Preto je exponenciálna zložitosť `b^d` problém: stavový priestor sa zmenšuje abstrakciou a hľadajú sa algoritmy, ktoré expandujú čo najmenej uzlov.

## Neinformované (slepé) vyhľadávanie

Neinformované algoritmy poznajú iba formuláciu problému – **nepoužívajú heuristiku**, nevedia, ktorý stav je „bližšie“ k cieľu. Patria sem BFS, DFS, UCS, depth-limited, iterative deepening a obojsmerné vyhľadávanie.

### BFS – prehľadávanie do šírky

- Expanduje **najplytší** uzol; hranica je **FIFO front** (`deque`, `popleft()`).
- Prehľadáva **po úrovniach**: najprv všetky uzly v hĺbke 0, potom 1, 2, … – ďalšiu úroveň začne až po expandovaní celej predchádzajúcej.
- **Úplné** (pri konečnom b). **Optimálne iba pri rovnakých cenách krokov** (nájde riešenie s najmenším *počtom* krokov); pri rôznych cenách hrán optimálne nie je.
- Čas `O(b^d)`, pamäť `O(b^d)` – **pamäť je hlavný problém** (drží celú úroveň).
- Niekde sa uvádza `O(b^(d+1))`: to platí, keď sa cieľ testuje až **pri výbere** uzla z frontu. BFS vtedy stihne vygenerovať aj celú úroveň d + 1, kým cieľ v hĺbke d vyberie. Pri teste už pri vygenerovaní je to `O(b^d)`.

### DFS – prehľadávanie do hĺbky

- Expanduje **najhlbší** uzol; hranica je **LIFO zásobník** (`list`, `pop()`) alebo rekurzia.
- **Nie je optimálne** – vráti prvé riešenie, na ktoré narazí (v osmičke bežne desaťtisíce ťahov).
- **Úplnosť**: tree search nie (zacyklí sa v grafe s cyklami, stratí sa v nekonečnej vetve); graph search v konečnom priestore áno.
- Čas `O(b^m)`, pamäť **`O(b·m)`** – lineárna, **výrazne menej ako BFS**. To je jeho hlavná výhoda.
- Rekurzívna verzia používa zásobník volaní, iteratívna explicitný zásobník – robia to isté. Rekurzia však v Pythone pri veľkej hĺbke spadne na limite rekurzie, preto sa na cvičeniach oplatí iteratívna verzia.

**Kedy BFS a kedy DFS** (slajd 2026): BFS, keď záleží na **počte krokov** alebo je riešenie **plytké** (smerovanie a broadcast – najmenej preskokov, vzdialenosť v sociálnej sieti, web crawler). DFS, keď **stačí ľubovoľné riešenie**, strom je hlboký a pamäť vzácna (prechod adresárového stromu, grafy závislostí, backtracking pri CSP – Sudoku, N dám, farbenie grafu). Obe sa líšia jediným riadkom: či sa z hranice berie prvý, alebo posledný vložený uzol.

### Depth-limited search (DFS s limitom hĺbky)

- DFS, ktoré neexpanduje uzly hlbšie než limit `l` → nezablúdi v nekonečnej vetve.
- Ak je `l < d`, riešenie nenájde (neúplné); ak `l > d`, nemusí byť optimálne. Čas `O(b^l)`, pamäť `O(b·l)`.
- **Dva druhy zlyhania**: „riešenie neexistuje“ (failure) vs. „limit dosiahnutý“ (**cutoff**). Cutoff znamená: skús väčší limit – presne to robí iteratívne prehlbovanie.
- Limit `l` ráta **počet akcií**, nie ich cenu (orezávanie podľa ceny je až pri `A*`).

> Pozor: parameter `limit=50_000` v `dfs` z cvičenia **nie je limit hĺbky**, ale limit počtu **expandovaných** stavov – poistka, aby DFS neprehľadávalo celý priestor.

### Iterative deepening (iteratívne prehlbovanie, IDS)

- Opakovane spúšťa depth-limited search s limitom 0, 1, 2, 3, … – **iteratívne zvyšuje hĺbku** vyhľadávacieho stromu, až kým nenájde cieľ.
- Spája výhody oboch: **pamäť ako DFS** `O(b·d)` a **úplnosť a optimálnosť ako BFS** (pri rovnakých cenách krokov).
- Čas `O(b^d)` – horné úrovne sa generujú opakovane, ale väčšina uzlov je aj tak v poslednej úrovni, takže to veľa nestojí.
- Réžia oproti BFS podľa prednášky: b = 2 → **+84 %**, b = 3 → +48 %, b = 10 → **+11 %**, b = 100 → +1 %. Čím väčší faktor vetvenia, tým lacnejšie je opakovanie.
- Pri b = 10, d = 5 vygeneruje BFS **111 110** uzlov a IDS **123 456** (slajd pri IDS započítal aj koreň; AIMA ráta obe bez koreňa: 123 450 oproti 111 110) – o 11 % viac času za pamäť menšiu o štyri rády. IDS sa volí, keď je priestor veľký a hĺbka riešenia neznáma.
- Heuristiku **nepoužíva** a BFS s DFS „nestrieda“ – je to stále DFS, len s rastúcim limitom.

### UCS – Uniform-Cost Search (vyhľadávanie s rovnomernou cenou)

- Expanduje uzol s **najnižšou kumulatívnou cenou cesty od štartu `g(n)`** – bez ohľadu na jeho hĺbku. Hranica je **prioritný front podľa `g(n)`** (`heapq`).
- Uzly teda expanduje **v poradí rastúcej ceny**. Je to Dijkstrov algoritmus – smerovacie protokoly OSPF a IS-IS počítajú najkratšie cesty práve ním.
- **Úplné a optimálne** aj pri **rôznych cenách hrán** (ak je každá cena ≥ ε > 0). Čas aj pamäť `O(b^(1 + ⌊C*/ε⌋))`.
- Test cieľa sa robí **pri výbere** uzla z frontu, nie pri jeho vygenerovaní (lacnejšia cesta sa ešte môže objaviť).
- „Uniform“ neznamená, že kroky majú rovnakú cenu. Ak ju **majú**, UCS sa správa ako BFS.
- Je **slepé** (bez heuristiky): UCS = `A*` s `h(n) = 0`.
- Ceny krokov musia byť **kladné**. So zápornými cenami UCS nefunguje; tie rieši napr. Bellman-Fordov algoritmus, ktorý v predmete nie je.
- **Kontúry**: UCS sa rozširuje ako kruhová vlna od štartu – najprv všetky uzly s `g ≤ 2`, potom `g ≤ 5`, `g ≤ 8` … – **rovnako do všetkých smerov**, aj od cieľa. O polohe cieľa nič nevie; to rieši až heuristika (Greedy, `A*`).
- Exponent `1 + ⌊C*/ε⌋` môže byť oveľa väčší než d (slajd 2026): ceny všetky 1 → `d + 1` (ako BFS); ceny 1 a 10, cieľ za 10 → exponent **11**, hoci d = 1; ceny 0,1 a 10 → exponent **101**. Pri mnohých lacných hranách teda UCS expanduje **viac** uzlov než BFS či DFS. Úzkym miestom je pamäť – prioritný front drží celú kontúru s cenou blízkou `C*`.
- **Dôkaz optimality sporom**: nech by UCS vrátil neoptimálny cieľ B, `g(B) > C*`. Na hranici je vždy nejaký uzol n na optimálnej ceste ku G a platí `g(n) ≤ C* < g(B)`. Uzol n (a postupne každý ďalší na optimálnej ceste, až po G) sa teda vyberie **skôr** než B – spor. Platí iba pri kladných cenách.

### Obojsmerné vyhľadávanie (bidirectional search)

- Spustí **dve hľadania naraz**: dopredu od počiatočného stavu a dozadu od cieľového; končí, keď sa hranice **stretnú**.
- Prečo: `b^(d/2) + b^(d/2)` je oveľa menej než `b^d` → býva **výrazne rýchlejšie** než jednosmerné hľadanie, najmä keď je stavový priestor obrovský / riešenie **hlboko**.
- Podmienky podľa prednášky: (1) **cieľový stav**, nie len cieľový test – spätné hľadanie potrebuje koreň; (2) **funkcia predchodcov** (inverzia prechodového modelu – nie vždy ju máme); (3) **jednoznačne porovnateľné stavy** (pri spojitých stavoch sa dva smery „netrafia“); (4) **test stretnutia** po každom vygenerovaní uzla.
- Príklad: b = 10, d = 6 → BFS expanduje **1 111 110** uzlov, obojsmerné hľadanie (dva stromy do hĺbky 3) **2 220**.
- Pamäť `O(b^(d/2))` – aspoň jednu hranicu treba držať celú, aby sa dal zistiť prienik. Úspora pamäte teda **nie je** jeho typická vlastnosť (DFS či IDS majú lineárnu).
- Najkratšiu cestu **negarantuje vždy** – iba ak sú obe hľadania BFS a ceny krokov rovnaké (a správne sa ošetrí stretnutie).

## Informované (heuristické) vyhľadávanie

**Heuristika `h(n)`** = odhad ceny najlacnejšej cesty zo stavu `n` do cieľa. `h(cieľ) = 0`. Informované algoritmy ju používajú na výber uzla z hranice; z algoritmov tejto témy sú to iba **Greedy** a **`A*`**.

| Funkcia | Význam |
|---|---|
| `g(n)` | skutočná cena cesty **zo štartu do n** (to, čo sme už „zaplatili“) |
| `h(n)` | **odhad** ceny z n do cieľa |
| `h*(n)` | skutočná cena optimálnej cesty z n do cieľa (nepoznáme ju) |
| `f(n) = g(n) + h(n)` | odhad ceny celej cesty zo štartu do cieľa vedúcej cez n |

- Intuícia z prednášky: detská hra „teplo – zima“. Hľadač bez nápovedy prehľadá celú izbu (slepé hľadanie), s nápovedou „teplo/zima“ ide rovno k predmetu – nápoveda je heuristika.
- Prednáška 2026: **zámena `g` a `h` je najčastejšia chyba pri implementácii**. Heuristika je **špecifická pre problém** (vzdušná vzdialenosť pre mapy, Manhattan pre mriežky, zle položené dlaždice pre 8-puzzle) – univerzálna heuristika neexistuje.
- Dobrá heuristika je **informatívna** (blízko `h*`, ušetrí expanzie) a **lacná** (spravidla sa dá vypočítať v konštantnom čase zo stavu). Tieto požiadavky si odporujú: ak výpočet heuristiky trvá dlhšie, než koľko ušetrí expanzií, nemá zmysel.
- Vzdušná vzdialenosť v Rumunsku: cesta po ceste nemôže byť kratšia než vzdušná čiara, takže nikdy nepreceňuje; stačia súradnice miest. Arad: `h = 366 km`, skutočná najkratšia cesta 418 km.
- Pacman: euklidovská aj Manhattan ignorujú steny, takže ani jedna nepreceňuje – sú to presné riešenia jednoduchšieho problému „bludisko bez stien“ (recept *relaxácia*, pozri nižšie).

**Palacinky** (motivačný príklad prednášky 2026): stav = poradie palaciniek (permutácia veľkostí), akcia = obrátenie vrchných `k` palaciniek, cieľ = od najväčšej po najmenšiu, **cena akcie = počet prehodených palaciniek**. Ceny nie sú jednotkové (2, 3, 4), preto BFS nenájde optimum – hľadáme najmenej prehodených palaciniek, nie najmenej ťahov (úloha pre **úžitkového** agenta). Ku každej hrane existuje opačná (to isté obrátenie ju vráti) → veľa cyklov → nekonečný strom hľadania. Stavov je `n!`: pre n = 4 je ich 24, pre n = 10 už 3 628 800.

- Vsuvka: triedenie prefixovým obrátením (*prefix reversal*) je otvorený problém. Gates a Papadimitriou (1979) dokázali, že v najhoršom prípade stačí najviac `(5n + 5) / 3` obrátení a treba aspoň `17n / 16`; hornú hranicu zlepšili v roku 2009 na `18n / 11`, presná hodnota nie je známa. Je to jediný recenzovaný matematický článok Billa Gatesa; variant s pripálenou stranou sa používa v bioinformatike (prestavby genómu).

### Greedy best-first search (pažravé / hladové vyhľadávanie)

- Expanduje uzol, ktorý **vyzerá najbližšie k cieľu**: priorita = **`h(n)`**.
- **Ignoruje `g(n)`** – skutočné ceny zo štartu do aktuálneho stavu sa zanedbávajú.
- V každom kroku robí **lokálne najlepšie** rozhodnutie → väčšinou je **rýchle** (rýchlejšie než UCS, expanduje málo uzlov), ale **nie je optimálne** – ani s prípustnou, ani s konzistentnou heuristikou.
- Úplnosť: tree search nie (môže sa zacykliť), graph search v konečnom priestore áno. Najhorší prípad času aj pamäte `O(b^m)`. Prednášajúci (video 2026): pri teste cieľa až pri výbere je to presnejšie `O(b^(m+1))`, ale **na skúške stačí napísať `O(b^m)`**.
- Z algoritmov BFS / DFS / UCS / Greedy / `A*` je „greedy“ iba tento – `A*` ani UCS pažravé nie sú.
- Príklady heuristík z prednášky: Rumunsko – **vzdušná vzdialenosť** mesta do Bukurešti; palacinky – **najväčšia palacinka, ktorá nie je na správnom mieste**; Pacman – Manhattan. Pacman nechodí šikmo, preto je Manhattan (súčet rozdielov x a y) lepšia voľba než euklidovská vzdialenosť: obe sú prípustné, ale Manhattan je väčšia, a teda informovanejšia.
- Klasický príklad (AIMA, demo z prednášky 2020): greedy z Aradu do Bukurešti ide **Arad → Sibiu → Fagaras → Bukurešť (450 km)**, lebo Fagaras „vyzerá“ bližšie. Optimálna cesta vedie cez **Rimnicu Vilcea a Pitesti (418 km)** – tú nájde `A*`.
  - Priebeh podľa vzdušnej vzdialenosti `h` (prednáška 2026): vo fronte je Arad (366) → po jeho expanzii Sibiu (253), Timisoara (329), Zerind (374) → Sibiu ponúkne Fagaras (176), Rimnicu Vilcea (193), Arad (366), Oradea (380) → Fagaras vedie do Bukurešti (h = 0). Expandované sú **len tri uzly**, Rimnicu Vilcea sa nikdy neotvorí.
  - Greedy: 140 + 99 + 211 = 450 km; optimum: 140 + 80 + 97 + 101 = 418 km – o jedno mesto viac, ale o 32 km kratšie (greedy je asi 7–8 % nad optimom; slajd uvádza 7 %). Príčina: greedy ignoruje už prejdenú cenu; Fagaras má menšie `h`, ale cesta cezeň je dlhšia.
  - Za čo sme to vymenili: greedy expandoval tri uzly tam, kde UCS otvorí desiatky – v úlohách, kde stačí rýchla „dosť dobrá“ odpoveď, je to prijateľné (rovnaká výmena ako pri *weighted A\**).
- Pamäť: greedy drží v zásobníku **všetky vygenerované uzly**; čas v najhoršom prípade celý strom, dobrá heuristika ho dramaticky zníži.
- Pri zle zvolenej heuristike sa greedy môže zvrhnúť až na „**zle expandované DFS**“ – ide hlboko nesprávnou vetvou. Degenerovaný prípad zo slajdu 2026: ak heuristika vracia **nulu všade okrem okolia cieľa**, greedy nemá čím rozlišovať a zvrhne sa na zle usporiadané DFS so všetkými jeho neduhmi.

### A* search

- Expanduje uzol s najnižšou hodnotou kriteriálnej funkcie **`f(n) = g(n) + h(n)`**. Spája UCS (`g`) a Greedy (`h`).
- **Optimálne**, ak je `h` **prípustná** (tree search), resp. **konzistentná** (graph search). **Úplné** (pri cenách krokov ≥ ε > 0).
- Heuristika, ktorá **nadhodnocuje**, optimálnosť kazí – `A*` môže dobrú cestu „odpísať“.
- Čas: v najhoršom prípade exponenciálny, závisí od kvality `h`. **Pamäť je hlavný problém** – drží všetky vygenerované uzly.
- Špeciálne prípady: `h(n) = 0` → **UCS**; vynechané `g(n)` → **Greedy**; pri rovnakých cenách krokov a `h = 0` sa správa ako **BFS**.
- Použitie (prednáška): hry (Starcraft), smerovacie protokoly, pohyb robota, spracovanie reči, navigácie. Prednáška 2026 dopĺňa: `A*` je z roku **1968 (Hart, Nilsson, Raphael)** a dodnes beží v produkčných systémoch – hľadanie trás jednotiek v RTS hrách (StarCraft, API BWAPI), navigácie a logistika, **strojový preklad** (dekódovanie ako prehľadávanie), **bioinformatika** (zarovnávanie sekvencií).
- **Prečo testovať cieľ až pri výbere** (slajd 2026): keby sa cieľ ohlásil hneď, ako sa objaví v zásobníku, mohla by sa vrátiť suboptimálna cesta. Až keď má cieľ najnižšie `f` zo všetkých, je isté, že žiadna nedokončená cesta nemôže byť lacnejšia. Rovnaké pravidlo platí pri UCS; pri BFS s jednotkovými cenami sa naopak oplatí testovať pri generovaní.
  > Na teste (video prednášky 2026): „toto sa častokrát pýtame“ – **nestačí, že sa G objaví v zásobníku, musíte to celé dopočítať.** Príklad z tabule: hrany S→A 2, S→B 2, A→G 2, B→G 3; `h(A) = 2`, `h(B) = 1`. Po S je vo fronte `B(3)`, `A(4)`; po B pribudne `G` cez B s `f = 5`. Kto by teraz ohlásil riešenie S → B → G (cena 5), urobil chybu – `A(4)` má menšie `f`. Po expanzii A pribudne `G` cez A s `f = 4`, ten sa vyberie a riešenie je **S → A → G s cenou 4**.
- A* na Rumunsku (video 2026): nepokračuje cez Fagaras ako greedy, ale nájde optimum cez Rimnicu Vilcea a Pitesti (418 km). Fagaras pritom expanduje navyše, lebo `f(Fagaras) = 239 + 176 = 415 < 418`. UCS nájde tú istú cestu, ale expanduje oveľa viac uzlov.
- Príklad zo slajdov (ten istý graf ako v otázke zo skúšky): `f(S) = 0 + 6`, po S je vo fronte `a(6)`, po `a` sú `b(8)`, `d(6)`, `e(10)` → `d` ide prvé, hoci je po drahšej hrane; `d` pridá `G` s `f = 6`, ale algoritmus končí až keď `G` vyberie. Cesta S → a → d → G s cenou 6; `b` a `e` sa neexpandujú.
- Konvencia z domácej úlohy prednášky: susedov expanduj v **abecednom poradí** a pri rovnakom `f` uprednostni uzol s **menším `h`** – inak sa riešenia nedajú porovnať.

**Dôkaz optimality `A*`** (tree search, prípustná `h`). Nech G je optimálny cieľ, B suboptimálny cieľ a B je už vo fronte. Vo fronte je aj nejaký predchodca `n` cieľa G. Potom:

1. `f(n) ≤ f(G)`, lebo `h` je prípustná (`f(n) = g(n) + h(n)` nenadhodnocuje cenu cesty cez `n` do G a `h(G) = 0`),
2. `f(G) < f(B)`, lebo B je suboptimálny (`g(G) < g(B)`, `h = 0` v oboch cieľoch),
3. teda `f(n) ≤ f(G) < f(B)` → `n` sa expanduje pred B; to platí pre všetkých predchodcov G,
4. G sa vyberie z frontu skôr než B.

**UCS vs. `A*`**: UCS expanduje všetky uzly s `g(n) ≤ C*` (rovnomerne „do všetkých smerov“), `A*` iba uzly s `f(n) = g(n) + h(n) ≤ C*` – s prípustnou heuristikou teda expanduje **menej** uzlov a smeruje k cieľu.

- Tvar prehľadanej oblasti (slajd 2026): pri UCS sú kontúry **kruhy okolo štartu**, pri `A*` **elipsa natiahnutá k cieľu**. AIMA (obr. 3.25) kreslí kontúry `f = 380, 400, 420` na mape Rumunska so štartom v Arade: uzly vnútri kontúry majú `f` menšie alebo rovné jej hodnote a `A*` expanduje kontúry postupne od najnižšej. Čím presnejšia heuristika, tým užšia kontúra pozdĺž optimálnej cesty.
- „**Heuristika nemení, čo hľadáme. Mení tvar oblasti, ktorú treba prehľadať.**“ A* je UCS, ktorému sme v prioritizovanom zásobníku vymenili kľúč z `g(n)` na `g(n) + h(n)`.

### Pamäťovo obmedzené a približné varianty `A*` (prednáška 2026)

Úzkym miestom `A*` nie je čas, ale **pamäť** – drží všetky vygenerované uzly. Prvé tri varianty riešia pamäť, štvrtý čas; všetky menia len to, čo sa drží v zásobníku a podľa čoho sa usporadúva.

> Prednášajúci (video 2026): **RBFS a SMA\* netreba**, vysvetlil len **IDA\*** a **weighted `A*`** – oba sú „veľmi dôležité“ v robotike. Pseudokód IDA\* odporučil pozrieť si samostatne.

| Variant | Myšlienka | Vlastnosti |
|---|---|---|
| **IDA\*** (iterative deepening `A*`) | iteratívne hĺbenie, ale limitom nie je hĺbka, ale **`f`** | pamäť ako DFS; optimálne pri prípustnej `h` |
| **RBFS** (recursive best-first search) | rekurzia, pamätá si `f` najlepšej alternatívy a pri jej prekročení sa vráti | **lineárna pamäť**, optimálny, ale opakuje prácu |
| **SMA\*** (simplified memory-bounded `A*`) | využije všetku dostupnú pamäť; keď sa minie, zahodí list s **najvyšším `f`** a jeho hodnotu si zapamätá v rodičovi | správa sa ako `A*`, kým pamäť stačí |
| **Weighted `A*`** | heuristika zámerne **nadhodnotená** faktorom `w`: `f = g + w · h` | riešenie najviac `w`-krát drahšie: `C ≤ w · C*`; rádovo rýchlejšie |

**IDA\***:

```text
function IDA*(problem, h):
    prah ← h(s₀)
    loop:
        zásobník ← {uzol s počiatočným stavom, g = 0}       ① reštart
        ďalší_prah ← ∞
        while zásobník nie je prázdny:
            node ← vyber posledný vložený uzol               (DFS)
            f ← node.g + h(node)
            if f > prah: ďalší_prah ← min(ďalší_prah, f)     ② orež, zapamätaj si f
            else if GOAL-TEST(node): return cesta k node
            else: vlož nasledovníkov s g = node.g + c(node, a, ·)
        if ďalší_prah = ∞: return zlyhanie
        prah ← ďalší_prah                                    ③ nový prah = najmenšie orezané f
```

- Prvý prah je `h(štart)` – pri prípustnej `h` je to dolná hranica ceny riešenia, nižšie začať nemá zmysel. Orezané uzly sa neexpandujú, zapamätá sa len najmenšie z ich `f` a to je ďalší prah.
- Príklad zo slajdov: prah 5 → 6 → 7; v tretej iterácii prejde testom cieľ s `g = 7`. Keďže prah rástol po najmenších možných krokoch, lacnejšie riešenie existovať nemôže. Posledná iterácia expanduje presne tie uzly ako `A*`, predošlé iterácie sú réžia navyše.
- V priestoroch s cyklami treba navyše kontrolovať, či stav už nie je na aktuálnej ceste.

**Weighted `A*`**: zložka `h` v súčte prevládne nad `g`, takže sa uprednostnia uzly, ktoré vyzerajú bližšie k cieľu. Je to **ohraničene suboptimálne** hľadanie (`C ≤ w · C*`), nie slepý odhad. Pri `w = 1` je to obyčajný `A*`, s rastúcim `w` sa správanie blíži ku greedy. Anytime plánovače (napr. **ARA\***) nastavia `w` vysoko a postupne ho znižujú. Príklad z prednášky: robot v bludisku rýchlo nájde nejakú cestu a vydá sa po nej; počas jazdy `w` postupne znižuje až na 1, takže sa riešenie blíži k optimu.

### Heuristické algoritmy všeobecne

Heuristický algoritmus obetuje záruku optimálnosti za rýchlosť: nájde (dosť dobré) riešenie **rýchlejšie než presné / analytické metódy** typu UCS, ale **nie nutne optimálne**. Ich pamäťová náročnosť nie je „vždy väčšia“ než pri BFS alebo DFS.

> Na teste: kartička o heuristických algoritmoch má podľa novšej sady „ISI – oprava“ správnu len možnosť „rýchlejšie v porovnaní s analytickými riešeniami“. Staršia sada označovala aj „kompletné, no nie optimálne“ – to však všeobecne neplatí: greedy v strome sa môže zacykliť, hill climbing uviazne v lokálnom optime a `A*` s prípustnou heuristikou optimálny je.

> Na teste: BFS, DFS, UCS, Greedy a `A*` hľadajú **cestu** v grafe (riešením je postupnosť akcií). Hill climbing, simulované žíhanie a genetické algoritmy sú **lokálne vyhľadávanie** – hodia sa na identifikačné problémy (zaujíma nás len cieľový stav), nie na hľadanie cesty (téma 8).

## Heuristiky

### Prípustná (admissible) heuristika

`h(n) ≤ h*(n)` pre každý stav n – **nikdy nenadhodnocuje** skutočnú cenu do cieľa (je „optimistická“).

- Nemusí byť presná; presný odhad `h = h*` je len krajný prípad. Aj `h(n) = 0` je prípustná.
- Pre cieľový stav musí platiť `h(cieľ) = 0` – inak by `A*` mohol cieľ odsunúť za lacnejšie vyzerajúce uzly a nikdy ho neexpandovať.
- Prípustná heuristika v najhoršom prípade vyberie zo zásobníka viac listov, než treba, ale **nikdy nezahodí optimálnu vetvu**. Pri GRAPH-SEARCH však samotná prípustnosť nestačí (pozri konzistentnú heuristiku nižšie).
- Zaručuje optimálnosť `A*` pri **vyhľadávaní v strome**.
- Prípustnosť je definovaná cez `h ≤ h*` – nie tým, že heuristika „vyberie najkratšiu cestu“, ani tým, že „berie do úvahy ceny od štartu“. Konzistencia nie je jej definíciou, ale silnejšou vlastnosťou (pozri nižšie).
- Prednáška: **pesimistická** heuristika (`h > h*`, nadhodnocuje) môže nechať dobrý plán vo fronte a vybrať horší; **optimistická** (prípustná) nikdy nepresahuje skutočné náklady. Neprípustné heuristiky sa v praxi tiež používajú – sú rýchlejšie, ale strácajú záruku optimálnosti.

### Konzistentná (monotónna) heuristika

`h(n) ≤ c(n, n') + h(n')` pre každého nasledovníka n' stavu n (trojuholníková nerovnosť), a `h(cieľ) = 0`. Slovami: heuristika stavu je najviac heuristika potomka plus cena kroku k nemu.

- **Konzistentná ⇒ prípustná** (naopak to neplatí). Pre konzistentnú heuristiku teda platí aj `h(n) ≤ h*(n)`.
- Hodnota `f(n)` pozdĺž každej cesty **neklesá** (je neklesajúca) – nie „klesá“.
- Zaručuje optimálnosť `A*` pri **vyhľadávaní v grafe**: keď `A*` stav expanduje, už k nemu našiel najlacnejšiu cestu.
- Krátke dôkazy (prednáška ich uvádza ako typickú otázku):
  - *f neklesá*: pre potomka n' platí `f(n') = g(n) + c(n, n') + h(n') ≥ g(n) + h(n) = f(n)` – stačí dosadiť konzistenciu.
  - *konzistentná ⇒ prípustná*: na optimálnej ceste n → n1 → … → G opakovane použi konzistenciu: `h(n) ≤ c(n, n1) + h(n1) ≤ … ≤ súčet cien + h(G) = h*(n)`, lebo `h(G) = 0`.
- Heuristiky odvodené z **relaxovaného problému** bývajú konzistentné: misplaced tiles aj Manhattan pri osmičke, vzdušná vzdialenosť v Rumunsku. Aj `h = 0` je konzistentná – preto je UCS optimálny aj pri graph search.
> Na teste (video prednášky 2026): GRAPH-SEARCH a konzistentnosť (trojuholníková nerovnosť) nechal prednášajúci **na samoštúdium** – „považujem to za to, že to viete“ – a povedal, že sa na **konzistentnosť heuristiky môže pýtať**.
- Prečo prípustnosť pri GRAPH-SEARCH nestačí (prednáška 2026): prípustnosť hovorí o vzťahu `h` **k cieľu**, o vzťahu `h` medzi uzlom a jeho **priamym nasledovníkom** nehovorí nič. Pri nekonzistentnej `h` sa stav môže uzavrieť s horším `g` a lacnejšia cesta k nemu sa neskôr zahodí. Dve opravy:
  - **A – vyžadovať konzistentnú heuristiku**: pri prvej expanzii je `g` už optimálne a closed set nič nepokazí. Používa sa v praxi, lebo heuristiky z relaxácie sú takmer vždy konzistentné.
  - **B – povoliť znovuotvorenie uzla**: ak sa nájde lacnejšia cesta k už uzavretému stavu, vráti sa do zásobníka. Funguje vždy, ale stojí prácu navyše.
- Intuícia konzistentnosti: odhad nesmie pozdĺž jedného kroku **klesnúť viac, než ten krok stál**. Rozdiel sa v praxi prejaví zriedka, ale keď áno, je to ťažko hľadateľná chyba.

### Heuristiky pre 8-puzzle (`core/state.py`)

| Heuristika | `count_misplaced_tiles()` – h1 | `manhattan_distance()` – h2 |
|---|---|---|
| Čo počíta | počet dlaždíc, ktoré nie sú na svojom mieste | súčet vzdialeností (riadky + stĺpce) každej dlaždice od jej cieľového políčka |
| Medzera (`0`) | **nepočíta sa** | **nepočíta sa** |
| Prečo je prípustná | každú zle uloženú dlaždicu treba pohnúť aspoň raz | jeden ťah posunie jednu dlaždicu o jedno políčko |
| Prípustná / konzistentná | áno / áno | áno / áno |

- Cieľové políčko dlaždice `val`: riadok `(val - 1) // size`, stĺpec `(val - 1) % size`.
- Príklad zo slajdov prednášky (AIMA): štart `7 2 4 / 5 _ 6 / 8 3 1`, cieľ `_ 1 2 / 3 4 5 / 6 7 8` (medzera **vľavo hore** – iný cieľ než v cvičení). **h1 = 8** (mimo miesta je všetkých 8 dlaždíc), **h2 = 3 + 1 + 2 + 2 + 2 + 3 + 3 + 2 = 18** (dlaždice 1 až 8). Optimálne riešenie má 26 ťahov – obe hodnoty sú menšie, heuristiky nenadhodnocujú.
- **Dominancia**: `h2(n) ≥ h1(n)` pre každý stav → Manhattan je **informovanejšia** a `A*` s ňou expanduje menej uzlov (stav na 14 ťahov: 77 expandovaných s h2 oproti 302 s h1; BFS 5 961).
- `max(h1, h2)` je prípustná. **Nie sú prípustné**: `h1 + h2`, `2 · h2`, ani verzie, ktoré započítajú aj medzeru – na doske `1 2 3 / 4 5 _ / 7 8 6` (1 ťah od cieľa) dajú 2.
- Prípustné heuristiky vznikajú z **relaxovaného problému** (uvoľnené pravidlá): h1 = dlaždicu možno preložiť kamkoľvek, h2 = dlaždica sa smie posunúť aj na obsadené políčko.
  - Pôvodné pravidlo: dlaždica sa môže pohnúť z A do B, ak A **susedí** s B (horizontálne alebo vertikálne) **a** B je prázdne.
  - Relaxácia 1: z A do B, ak A susedí s B → **Manhattan**. Relaxácia 2: z A do B vždy → **misplaced tiles**.
  - Optimálna cena relaxovaného problému je prípustná heuristika pôvodného (relaxovaný problém má viac hrán – je to „supergraf“).
- Dominancia má cenu: heuristika bližšie k `h*` expanduje menej stavov, ale jej výpočet býva drahší.

Počet expandovaných uzlov na osmičke podľa dĺžky optimálneho riešenia (prednáška, CS188):

| Riešenie | UCS | `A*` + misplaced tiles | `A*` + Manhattan |
|---|---|---|---|
| 4 kroky | 112 | 13 | 12 |
| 8 krokov | 6 300 | 39 | 25 |
| 12 krokov | 3,6 · 10^6 | 227 | 73 |

- Prednáška 2026 k osmičke: akcia = posun dlaždice do prázdneho poľa (ekvivalentne pohyb medzery), cena 1, **vetviaci faktor priemerne asi 3** (2 v rohu, 4 v strede; presne ≈ 2,67, pozri formuláciu osmičky vyššie). Bez heuristiky je 8-puzzle na hranici riešiteľnosti a 15-puzzle mimo nej; s dobrou heuristikou sú obe triviálne.
- Pri 12 krokoch: 3 600 000 uzlov verzus 227 – zrýchlenie o **štyri rády**, ktoré nepochádza z optimalizácie kódu, ale z úvahy o relaxovanom probléme; rozdiel rastie s hĺbkou riešenia.
- Misplaced tiles odstraňuje **dve** obmedzenia (susednosť aj to, že cieľové pole musí byť prázdne), Manhattan len **jedno** (prázdnosť). Čím menej obmedzení odstránime, tým silnejšia heuristika, ale tým ťažšie sa relaxovaný problém rieši – musí zostať rýchlo riešiteľný.
- Pri návrhu vždy volíme **najvyššiu prípustnú heuristiku, ktorú vieme lacno vypočítať** – vyššia prípustná heuristika nikdy nezvýši počet expanzií (môže však byť drahšia na výpočet). Ďalšie zdroje heuristík: **vzorové databázy** (*pattern databases*) a kombinovanie viacerých odhadov (`max`).

**Efektívny vetviaci faktor `b*`** – miera kvality heuristiky: ak `A*` expanduje `N` uzlov a riešenie je v hĺbke `d`, `b*` je vetviaci faktor rovnomerného stromu hĺbky `d` s `N + 1` uzlami (`N + 1 = 1 + b* + (b*)² + … + (b*)^d`). Čím bližšie k 1, tým lepšia heuristika. Čísla zo slajdu (AIMA, obr. 3.29, priemer zo 100 náhodných osmičiek):

| Metóda | uzly pri d = 12 | `b*` | uzly pri d = 14 | `b*` |
|---|---|---|---|---|
| iteratívne hĺbenie | 3 644 035 | 2,78 | – | – |
| `A*` + misplaced tiles (h1) | 227 | 1,48 | 539 | 1,44 |
| `A*` + Manhattan (h2) | 73 | 1,26 | 113 | 1,23 |

Pamätaj si trend (h2 < h1 < bez heuristiky), nie presné `b*`: prepočet z definície dáva pre h1 pri d = 12 hodnotu 1,42 a pre iteratívne hĺbenie 3,42 – slajd sa tu od vzorca líši.

## Porovnanie algoritmov

> Na teste (prednáška 2026): pri BFS, UCS, DFS, depth-limited, iteratívnom prehlbovaní a obojsmernom hľadaní treba vedieť výhody a nevýhody – **úplnosť, optimálnosť, časovú a pamäťovú zložitosť**. Prednášajúci to zdôraznil: **DFS nie je optimálne** ani podmienečne.

| Algoritmus | Hranica (dátová štruktúra) | Úplný? | Optimálny? | Čas | Pamäť |
|---|---|---|---|---|---|
| **BFS** | FIFO front (`deque`) | áno (konečné b) | áno, ak sú ceny krokov rovnaké | `O(b^d)` | `O(b^d)` |
| **DFS** | LIFO zásobník (`list`) | nie (tree search); áno v konečnom priestore s `visited` | nie | `O(b^m)` | `O(b·m)` |
| **Depth-limited** | zásobník + limit hĺbky l | nie, ak l < d | nie | `O(b^l)` | `O(b·l)` |
| **Iterative deepening** | zásobník, limit 0, 1, 2, … | áno | áno, ak sú ceny krokov rovnaké | `O(b^d)` | `O(b·d)` |
| **UCS** | prioritný front podľa `g(n)` | áno (ceny ≥ ε > 0) | áno | `O(b^(1+⌊C*/ε⌋))` | `O(b^(1+⌊C*/ε⌋))` |
| **Bidirectional** | dve hranice (od štartu a od cieľa) | áno (s BFS) | áno (BFS z oboch strán, rovnaké ceny) | `O(b^(d/2))` | `O(b^(d/2))` |
| **Greedy** | prioritný front podľa `h(n)` | nie (tree search); áno v konečnom priestore s closed listom | nie | `O(b^m)` | `O(b^m)` |
| **`A*`** | prioritný front podľa `f(n) = g(n) + h(n)` | áno | áno, ak je h prípustná (strom) / konzistentná (graf) | exponenciálny, závisí od h | exponenciálna – všetky uzly v pamäti |

## Mini-trace na malom grafe

Orientovaný graf, štart **S**, cieľ **G**. Nasledovníci sa generujú v uvedenom poradí:

| Uzol | Nasledovníci (cena hrany) | h(n) |
|---|---|---|
| S | A (1), B (4), D (2) | 5 |
| A | B (2), C (5) | 4 |
| B | C (1), G (6) | 2 |
| C | G (3) | 3 |
| D | G (9) | 6 |
| G | – | 0 |

Heuristika je prípustná aj konzistentná (`h*`: S 7, A 6, B 4, C 3, D 9). Všetky algoritmy testujú cieľ **pri výbere** uzla z hranice; BFS a DFS označujú uzol za navštívený už **pri vložení** do hranice (ako v kóde z cvičenia).

| Algoritmus | Poradie expanzie | Nájdená cesta | Cena |
|---|---|---|---|
| BFS | S, A, B, D, C, G | S → B → G | 10 |
| DFS (zásobník, `pop()` z konca) | S, D, G | S → D → G | 11 |
| UCS | S, A, D, B, C, G | S → A → B → C → G | **7** |
| Greedy | S, B, G | S → B → G | 10 |
| `A*` | S, A, B, C, G | S → A → B → C → G | **7** |

- **BFS** nájde cestu s najmenším počtom hrán (2), nie najlacnejšiu. G objaví cez B, lebo B expanduje skôr než D.
- **DFS** vyberá z konca zásobníka → po S ide posledný vložený D, potom G.
- **Greedy** sa dá zlákať nízkym `h(B) = 2` a priamou hranou do G – cenu hrán (4 + 6) nevidí.
- **UCS** nájde optimum, ale expanduje aj D (g = 2). **`A*`** uzol D (f = 2 + 6 = 8 > 7) **vôbec neexpanduje**.

`A*` krok po kroku (open list ako `uzol(g, f)`):

| Krok | Expandujem | Čo sa stane | Open list po kroku |
|---|---|---|---|
| 1 | S (g 0, f 5) | A: g 1, f 5 · B: g 4, f 6 · D: g 2, f 8 | A(1, 5), B(4, 6), D(2, 8) |
| 2 | A (f 5) | B cez A: 1 + 2 = 3 < 4 → **zlepšenie**, f 5 · C: g 6, f 9 | B(3, 5), D(2, 8), C(6, 9) |
| 3 | B (f 5) | C cez B: 3 + 1 = 4 < 6 → zlepšenie, f 7 · G: g 9, f 9 | C(4, 7), D(2, 8), G(9, 9) |
| 4 | C (f 7) | G cez C: 4 + 3 = 7 < 9 → zlepšenie, f 7 | G(7, 7), D(2, 8) |
| 5 | G (f 7) | cieľ → koniec | – |

V kroku 3 bol G už v open liste s g = 9. Keby sa cieľ testoval pri vygenerovaní, `A*` by vrátil cestu za 9 – preto sa testuje až pri výbere.

### Mini-trace na osmičke

Štart `1 2 3 / 4 _ 6 / 7 5 8` (riešenie: ťahy 5, 8). `get_possible_moves()` vráti `[2, 5, 4, 6]` (hore, dole, vľavo, vpravo od medzery). Manhattan štartu je 2.

| Ťah | Nový stav | h (Manhattan) | g | f = g + h |
|---|---|---|---|---|
| 2 | `1 _ 3 / 4 2 6 / 7 5 8` | 3 | 1 | 4 |
| **5** | `1 2 3 / 4 5 6 / 7 _ 8` | **1** | 1 | **2** |
| 4 | `1 2 3 / _ 4 6 / 7 5 8` | 3 | 1 | 4 |
| 6 | `1 2 3 / 4 6 _ / 7 5 8` | 3 | 1 | 4 |

`A*` aj Greedy expandujú stav po ťahu 5; z neho ťah 8 dá cieľ (g 2, h 0, f 2), ktorý sa vyberie ako ďalší. Výsledok: cesta `[5, 8]`, `discovered = 7`, `expanded = 3`. BFS na tom istom stave: `discovered = 16`, `expanded = 9`.

### Príklady zo starších skúšok

**Prípustná, ale nekonzistentná heuristika.** Hrany: S→A (1), S→B (1), A→C (1), B→C (2), C→G (3). Heuristika: h(S) = 2, h(A) = 4, h(B) = 1, h(C) = 1, h(G) = 0.

- Optimum je S → A → C → G s cenou **5** (S → B → C → G stojí 6).
- `h` je **prípustná** (h*(A) = 4, h*(B) = 5, h*(C) = 3, h*(S) = 5), ale **nie konzistentná**: h(A) = 4 > c(A, C) + h(C) = 1 + 1 = 2.
- `A*` **graph search**: expanduje S, potom B (f = 1 + 1 = 2), potom C cez B (g = 3, f = 4) a C zaradí do `explored`. Až potom príde A (f = 5); lacnejšiu cestu do C (g = 2) už zahodí, lebo C je preskúmaný. Vráti **S → B → C → G (6)** – neoptimálne.
- `A*` **tree search** s tou istou `h` by C expandoval znova a vrátil optimum 5. Preto: graph search potrebuje konzistentnú heuristiku.

**Trace UCS / Greedy / `A*`** (graf z CS188). Hrany: S→a (1), a→b (1), b→c (1), a→d (3), a→e (8), e→d (1), d→G (2). Heuristika: S 6, a 5, b 6, c 7, d 2, e 1, G 0.

| Algoritmus | Poradie expanzie | Cesta | Cena |
|---|---|---|---|
| UCS | S, a, b, c, d, G | S → a → d → G | 6 |
| Greedy (graph search) | S, a, **e**, d, G | S → a → d → G | 6 |
| `A*` | S, a, d, G | S → a → d → G | 6 |

- Greedy po `a` vyberie `e`, lebo má najnižšie h = 1, hoci hrana a→e stojí 8. UCS ani `A*` uzol `e` vôbec neexpandujú. Cestu cez e (cena 12) Greedy nevráti len preto, že d už bolo vo fronte z `a` – optimum tu našiel náhodou.
- `A*`: po expanzii `a` sú vo fronte b (f = 2 + 6 = 8), d (f = 4 + 2 = 6), e (f = 9 + 1 = 10) → vyberie d, potom G (f = 6).
- UCS expanduje aj slepú vetvu b, c (g = 2, 3 < 4), lebo nevidí heuristiku.

## Kód z cvičenia: čo vedieť napísať

`PuzzleState` (`core/state.py`):

| Člen | Čo robí |
|---|---|
| `board`, `size`, `parent`, `moved_tile` | doska (kópia `[row[:] for row in board]`), jej rozmer, odkaz na predchodcu, dlaždica posunutá posledným ťahom |
| `get_possible_moves()` | zoznam **čísel dlaždíc**, ktoré môžu ísť do medzery (poradie: hore, dole, vľavo, vpravo) |
| `move_tile(tile)` | **nový** `PuzzleState` s `parent=self`, `moved_tile=tile`; pôvodný stav nemení |
| `is_goal()` | porovná sploštenú dosku s `[1, 2, …, 8, 0]` |
| `reconstruct_path()` | ide po `parent` až ku koreňu, zbiera `moved_tile`, na konci zoznam **otočí** |
| `__eq__`, `__hash__` | dva stavy s rovnakou doskou sú rovnaké a majú rovnaký hash → dajú sa dať do `set` / `dict` |

Všetky funkcie v `core/algorithms.py` vracajú trojicu **`(goal_state, discovered, expanded)`**, resp. `(None, discovered, expanded)`:

- `discovered` – počet **rôznych** stavov pridaných do hranice / `visited` (štart sa počíta → začína na 1),
- `expanded` – počet stavov **vybratých** z hranice (začína na 0).

Kostra BFS a DFS je rovnaká, líši sa **jediným riadkom**:

```python
current_state = frontier.popleft()   # BFS: zo začiatku frontu (FIFO)
current_state = stack.pop()          # DFS: z konca zásobníka (LIFO)
```

DFS má navyše na začiatku cyklu poistku `if expanded >= limit: return None, discovered, expanded`.

Greedy a `A*` idú podľa pseudokódov (open list = prioritný front, closed list = množina) a v Pythone používajú `heapq`:

```python
heapq.heappush(open_list, (priorita, state_id, stav))
_, _id, current = heapq.heappop(open_list)   # najnižšia priorita
```

| Algoritmus | Priorita vkladaného suseda |
|---|---|
| UCS | `tentative_g` |
| Greedy | `heuristic(neighbor)` |
| `A*` | `tentative_g + heuristic(neighbor)` |

- `state_id` je počítadlo na **rozhodovanie zhôd**: pri rovnakej priorite by Python porovnával stavy a `PuzzleState` nemá `<` → `TypeError`.
- `A*` si drží slovník `g` (cena najlepšej známej cesty do stavu). Sused sa vloží, len ak `tentative_g < g(neighbor)`; `tentative_g = g[current] + 1`, lebo ťah stojí 1.
- „Update priority“ z pseudokódu sa v `heapq` rieši vložením nového záznamu; starý sa po vybratí preskočí (`if current in closed_list: continue`).
- Rodiča (`parent(neighbor) ← current`) nastavuje už `move_tile`.

Čo ukázalo cvičenie (stav `8 1 3 / 4 _ 2 / 7 6 5`, optimum 14 ťahov):

| Algoritmus | Dĺžka cesty | Discovered | Expanded |
|---|---|---|---|
| BFS | 14 | 9 021 | 5 961 |
| DFS (limit 50 000) | nenájde – narazí na limit | 82 489 | 50 000 |
| Greedy (Manhattan) | 36 | 312 | 179 |
| `A*` (Manhattan) | 14 | 128 | 77 |

## Typické chytáky

- BFS je optimálne **len pri rovnakých cenách krokov**; pri rôznych cenách je optimálne UCS.
- DFS má **menšiu pamäť** než BFS, ale nie je optimálne a v strome ani úplné.
- „Uniform“ v UCS = expanduje rovnomerne podľa ceny, **nie** „všetky kroky stoja rovnako“.
- Greedy **nie je optimálny ani s konzistentnou heuristikou**; optimálnosť dáva až `g(n)` v `A*`.
- Nadhodnocujúca heuristika `A*` neprospieva – ruší záruku optimálnosti.
- Konzistentná ⇒ prípustná; s konzistentnou heuristikou `f` pozdĺž cesty **neklesá**.
- Iterative deepening nepoužíva heuristiku a neexpanduje „prioritne najplytší uzol“ – to robí BFS.
- Obojsmerné vyhľadávanie potrebuje **známy cieľový stav**; neslúži na úsporu pamäte a najkratšiu cestu nedáva automaticky.
- Reflexný agent neplánuje a nezohľadňuje budúce dôsledky; racionálny agent maximalizuje **očakávaný úžitok**.
- Racionalita nie je vlastnosť agenta samotného – závisí od miery úžitku, vstavanej znalosti, dostupných akcií a postupnosti vnemov.
- „Známe prostredie“ (poznáme prechodový model) ≠ „plne pozorovateľné“ (senzory vidia celý stav).
- Prípustná, ale nekonzistentná heuristika: `A*` v strome je optimálne, `A*` v grafe (s `explored`) už nemusí byť.

## Rýchle zhrnutie

- Problém = počiatočný stav, akcie, prechodový model, test cieľa, cena cesty; riešenie = postupnosť akcií.
- Algoritmy sa líšia iba výberom uzla z hranice: BFS FIFO, DFS LIFO, UCS `g(n)`, Greedy `h(n)`, `A*` `f(n) = g(n) + h(n)`.
- BFS: po úrovniach, úplné, optimálne pri rovnakých cenách, pamäť `O(b^d)`.
- DFS: do hĺbky, pamäť `O(b·m)`, neoptimálne; v strome sa môže zacykliť → neúplné.
- UCS: najnižšia kumulatívna cena od štartu, optimálne aj pri rôznych cenách, slepé; = `A*` s h = 0.
- Iterative deepening: DFS s limitom 0, 1, 2, … – pamäť DFS, úplnosť a optimálnosť BFS.
- Bidirectional: od štartu aj od cieľa naraz, `2·b^(d/2)` namiesto `b^d`; treba poznať cieľ.
- Greedy: iba `h(n)`, ignoruje `g(n)`, rýchly, neoptimálny.
- `A*`: optimálny s prípustnou heuristikou (strom) / konzistentnou (graf); pamäťovo náročný.
- Prípustná: `h(n) ≤ h*(n)`. Konzistentná: `h(n) ≤ c(n, n') + h(n')`. Konzistentná ⇒ prípustná.
- 8-puzzle: misplaced tiles aj Manhattan sú prípustné, medzera sa nepočíta, Manhattan ≥ misplaced (dominuje).
- Tree search si navštívené stavy nepamätá, graph search áno (`visited` / `closed_list`).
- Kód: `popleft()` ↔ `pop()` mení BFS na DFS; návrat `(goal_state, discovered, expanded)`; `heapq` so záznamom `(priorita, state_id, stav)`.
- Reflexný agent = len aktuálny vnem; racionálny agent = maximalizuje očakávaný úžitok. Deep Blue (1997) = prehľadávanie (min-max, alfa-beta), nie učenie; OSPF = Dijkstra = UCS; Moravcov paradox: pre človeka ľahké je pre stroj ťažké.
- Prostredie má 7 dimenzií, úlohu špecifikuje PEAS; stavový priestor obsahuje len to, čo úloha potrebuje (Pacman 36 → 36 · 2^30 stavov); UCS expanduje `g ≤ C*`, `A*` len `f ≤ C*`.
