# Shoda mechanik s Oaken Tower

Cíl: hra funguje ve všem stejně jako Oaken Tower. Jinak je jen:
- vzhled a grafika (vlastní kresby, historické téma),
- ekonomika (osadníci, suroviny),
- národy místo rodin předmětů (family → národ, kind → typ jednotky).

Předměty mají vlastní názvy a ikony, ale mohou mít stejné efekty.
Popisy z Oaken Tower se nekopírují doslova.

Zdroje (stažené ve scratchpadu): oaken.tools `game-data.js` (předměty, lektvary, události, perky, požehnání), oakentower.wiki.gg (Obchod, Šťastné obchody, Úroveň, Spojení), novinky ze Steamu.

## Hotovo
- [x] Obchod: 7 nabídek, zamykání (freeze), přehazování, šance na vzácnost podle úrovně
- [x] Štěstí a šťastné obchody (kopie, vzácnější zboží, národ, typ, jeden předmět, lektvary, výprodej)
- [x] Lektvary: poškození, krit., štít, léčení, časovač, esence národa, šťastná přehození, přehození zdarma, Korunní elixír (★★ → ★★★), směnka (Value Potion), Zrcadlové kapky (Royal Drops), Domácí pálenka (Home-Brew)
- [x] Návštěvníci se 2 možnostmi (dilema), 3 s výsadou Hostinec (GATHERING)
- [x] Požehnání (King Midas)
- [x] Výsady: MERGE, TREASURE, TURTLE, CHOSEN, STOCK, LUCKY…
- [x] Věž 2 × 3 (6 pozic), celá otevřená od začátku
- [x] Neomezený batoh; předměty „na začátku dne“ fungují z batohu
- [x] Neomezené úrovně; životy rostou s úrovní
- [x] Předměty, které trvale rostou (permanently gain)

## Hlavní priorita (přání hráče)
**Každý předmět musí fungovat jinak.** V Oaken Tower má každý z ~220 předmětů vlastní schopnost
(„když se spustí jiný meč, spusť i tento“, „na začátku boje trvale získej…“, „při spuštění získej bonusové poškození“…).
U nás se opakují předměty se stejným efektem (jen jiná čísla). Projít všech ~180 předmětů a každému dát
jedinečnou mechaniku podle vzoru Oaken Tower (typ jednotky = kind, národ = family).

## Rozložení obrazovky
Hráč chce i rozložení obrazovky jako v Oaken Tower (vzhled/kresby zůstávají vlastní).
Čeká na screenshot / popis od hráče (obrázky ze Steamu jsou z vývojového prostředí blokované).

## Rozpracováno / zbývá
1. [x] Bojové stavy: krvácení (bleed), šok (shock), upíří léčení (lifesteal), náboje (charges), min. časovač 1 s
2. [x] Lektvary navíc: krvácení, šok, Fantomový nápoj (+1 opakování), Časové tonikum (−0,5 s), zlato, zkušenosti, max. životy, příjem, úroveň, štěstí, Morph, Mirror Elixir (kopie předmětu), Potion of Appearance, Ink, Gold Plating, slabé/silné varianty
3. [x] (přání hráče: sloučení jen ★→★★, ★★★ jen vzácným Korunním elixírem) 4 stupně předmětů (obyčejný, ★, ★★, ★★★) a Hvězdný lektvar (obyčejný → ★)
4. [x] (157 předmětů má jedinečnou schopnost – src/data/hooks.ts) Efekty stupňů podle předmětů Oaken Tower (When another X triggers, Start of Combat, On Trigger, permanently gain…)
5. [x] (+Travičská dílna, Hláska, Hromosvod, Ošetřovna, Kasárna) Typy pozic (slot buffs) podle Oaken Tower: Artillery, Vitality, Multicast, Burn, Poison, Heal, Shield, Damage, Crit, Night, Hex, Shock, Midas
6. [x] (dny 3,4,6,8,9,11; Farář, Kaplan, Biskup) Zbylé události a návštěvníci podle dnů (Priest d3, Blacksmith d4, … Cleric d8, Celestia d9 – přání se splní za 2 dny)
7. [x] (11 nových výsad: Spálená země, Travič, Bouřlivák, Úder kopím, Síla, Růst, Midas, Hazard, Vzácný nález, Občerstvení, Specialista) Zbylé výsady (perky) a požehnání
8. [x] (5 prokletých – Temný hrabě, 4 kované – Mistr kovář) Prokleté předměty, kované předměty (forged), speciální předměty
9. [x] (konec 100. den, Podezřelý kupec 18. den, odložené efekty) Nekonečný režim (endless) podle Oaken Tower
10. [x] Limit 10 spuštění za sekundu – ZÁMĚRNĚ NE (přání hráče): počet útoků vždy odpovídá číslům, animace se jen zředí; bez stropu; opakování se jen získává pomaleji (Přízračný nápoj vzácný, od 5. úrovně, dražší)

## Audit podle screenshotů originálu (prosinec) – co ještě chybí
Postup: rozdíly hledám sám ze screenshotů, wiki a dat originálu, hráč je nemusí hlásit.
1. [x] Věž 2 × 3 (6 pozic) jako v originále; jednota národa 2/4/6; základní životy sníženy (boje 12–20 s)
2. [x] Obchod: zmrazení celého obchodu jedním tlačítkem (kostka ledu), ne zámky u každého předmětu
3. [x] (štítky; tlačítka zůstávají větší kvůli dotyku) Obchod: malá tlačítka vpravo dole (přehodit s cenou, zmrazit, úroveň); nad předmětem štítky sady (národ, typ)
4. [ ] Inventář: zvláštní „Pouch“ (měšec) na lektvary nad inventářem; tlačítko Typy (seřadit)  – inventář volná plocha HOTOVO
5. [x] Panel vlevo dole: zlato, příjem, úroveň, XP lišta s tlačítkem šipky, štěstí, „Truhla: Legendární“
6. [x] (den, výhry, srdce; rychlost je v boji) Horní lišta: den (slunce), výhry x/10, prohry x/10, rychlost ×2
7. [x] Levý sloupec: výsada + ikony zvolených návštěv u dnů 3/4/6/8/9/11 (ikona vybrané možnosti)
8. [x] (slovníček pojmů) Detail předmětu: jméno, vzácnost, časovač, poškození s ikonami, text, štítky dole, vedle slovníček pojmů (Poison, Shock, Crit…)
9. [ ] Předměty ve věži: čísla nasbíraných hodnot nad předmětem, hvězdy pod předmětem, šipky mezi sousedy, kteří se ovlivňují
10. [ ] Boj: dvě věže proti sobě přes krajinu, uprostřed VÍTĚZSTVÍ/PORÁŽKA, Pokračovat, Záznam; dole součty poškození podle typu
11. [ ] Návštěvník: dvě karty možností s obrázkem a postava vpravo přes obchod
12. [ ] Konec výpravy: změna hodnocení, odznak hodnosti, tlačítka Nekonečný režim / Boj s bossem / Menu; kopírovat/vložit kód sestavy
13. [ ] Start: volba sad (národů) a mřížka výsad s postupem odemykání; Hodnocená/Volná hra
14. [ ] Historie zápasů
15. [ ] Ceny: přehození 3 zl., po 15 přehozeních +2 zl. – NE (vlastní ekonomika)

## Připomínky hráče (8. 12.) – pořadí práce
A. Rychlé úpravy obchodu
 - [x] A1 pryč tlačítko „+4 zkušenosti“ (v originále není), zůstane jen Úroveň
 - [x] A2 pryč tlačítka „i“ všude
 - [x] A3 pryč sloupec s názvy pater (Věž/Ochoz/Hradby/Přízemí) vlevo u věže
 - [x] A4 statistiky věže (životy, síla, bonusy) pod věž
 - [x] A5 tržiště se nesmí posouvat (vše se vejde), osada větší
 - [x] A6 bez truhly za úroveň – truhla jen za sloučení (jako v originále)
 - [x] A7 otevření truhly bez automatického detailu předmětu (detail jen po klepnutí)
 - [x] A8 žádné zvláštní pozice ve věži od začátku (jen když si je hráč vybere)
 - [x] A9 (zlaté šipky mezi pozicemi, zelené/modré zvýraznění, vysvětlivka v detailu) vysvětlit, kdo z čeho těží podle umístění (sousedé, řada, sloupec) – šipky/zvýraznění
 - [x] A10 potvrzení „Do boje?“ bez otravných varování (prázdné pozice v 1. kole)
 - [x] A11 tlačítko „Do menu“ (bez ukončení výpravy)
 - [ ] A12 nic není nakřivo ani kostrbaté (zarovnání, cedule bez natočení)
B. Boj
 - [x] B1 postavy v boji = předměty, které hráč vlastní (stejné ikony)
 - [x] B2 pryč sestava soupeře vlevo dole
 - [x] B3 přehledné životy, štít a stavy (hoření, jed…) – hezčí lišty
 - [x] B4 statistiky po boji přehledně jako v originále (poškození podle zdroje a typu)
C. [x] Návštěvníci podle dnů přesně jako v originále: dny 3, 4, 6, 8, 9, 11, 18; 3/8/11/18 pevný návštěvník (Farář, Kaplan, Biskup, Podezřelý kupec); 4/6/9 výběr ze 2 návštěvníků (s výsadou Hostinec ze 3), každý chodí jen ve „svůj“ den
D. Efekty předmětů: každý předmět jiný, efekty podle originálu (rodiny → národy), ne „kopie s lepšími čísly“
E. Celkový vzhled blíž screenshotům (bohatší kresba)

## Úrovně, životy, příjem (podle originálu)
- [x] XP na další úroveň 4 × úroveň + 48 (v naší měně ÷ 5), každý den +2 XP, zbytek za zlato 1:1
- [x] Příjem 40 + 5 × úroveň (÷ 5 → 8 + úroveň); osada přidává navíc
- [x] Šance na vzácnost přesně jako v originále, od 7. úrovně beze změny
- [x] Životy: +30 až +50 % za úroveň do 15 000, pak +850 klesající na +450; měřítko HP_SCALE 0,3 a dočasně zmírněný exponent HP_CURVE_EXP 0,65 – po převzetí čísel předmětů z originálu (bod D) dát exponent 1

## Zásada od hráče
Nedělat víc, než hráč chtěl. Žádné vlastní přídavky navíc (např. přehled počtu předmětů národů pod věží – odstraněn).

## Vyvážení (simulace, 10 archetypů AI, dny 3/6/10/14)
Po zrušení slučování na ★★★: výhry archetypů většinou 28–78 %; Kupecká liga je slabá 6. den (13 %), což je u ekonomické strategie čekané.
