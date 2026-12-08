import { SLOT_INFO } from '../data/items';
import type { SlotType } from '../types/game';
import { Art } from './ui';

function Row({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Art k={icon} size={34} className="shrink-0" />
      <div>
        <div className="font-bold text-stone-900">{title}</div>
        <div className="text-sm text-stone-700">{children}</div>
      </div>
    </div>
  );
}

function screenInfo(): string {
  const nav = navigator as Navigator & { standalone?: boolean };
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const sa = `${parseInt(cs.paddingTop)}/${parseInt(cs.paddingBottom)}`;
  probe.remove();
  return `obrazovka ${screen.width}×${screen.height} · okno ${window.innerWidth}×${window.innerHeight} · vv ${Math.round(window.visualViewport?.height ?? 0)} · okraje ${sa} · plocha ${nav.standalone ? 'ano' : 'ne'}`;
}

export function HelpContent() {
  return (
    <div className="space-y-3">
      <Row icon="trophy" title="Cíl">
        Vyhrajte <b>10 bitev</b> dřív, než přijdete o všech 10 srdcí. Každý den nakupujete a stavíte pevnost, pak ji pošlete do boje proti jinému hráči, který je ve stejném dni jako vy – před bojem i během něj vidíte celou jeho sestavu. Prohra stojí 1 srdce (dny 1–3), 2 srdce (dny 4–7), později 3. Po 10 vítězstvích můžete pokračovat v nekonečném tažení – každý pátý soupeř je šampion (nejsilnější hráč dne).
      </Row>
      <Row icon="villager" title="Osada a suroviny">
        Ekonomika stojí na <b>osadnících</b>. Před každým bojem určíte, kolik jich těží <b>jídlo, dřevo, kámen a zlato</b> – suroviny přibudou po boji. Další osadníky najmete za jídlo. Hospodářské stavby (statek, mlýn, dřevorubecký tábor, kamenolom, důl, domy, radnice) zvyšují těžbu nebo přidávají osadníky, a fungují i z batohu.
      </Row>
      <Row icon="gold" title="Tržiště a ceny">
        Na trhu je 7 nabídek. Vojáci se platí hlavně jídlem, stavby a opevnění dřevem a kamenem, děla, lodě a jízda i zlatem. Chybějící suroviny se doplatí zlatem (1 zl. za 2 suroviny) – za zlato jde koupit vše, jen dráž. Tlačítkem <b>Trh</b> v osadě můžete 10 surovin prodat za 3 zl. nebo koupit za 5 zl. <b>Přehození</b> nabídky stojí 1 zl., zámkem si nabídku podržíte na další den. Metropole posílá denně 3 zl. + úroveň.
      </Row>
      <Row icon="xp" title="Úroveň a věky">
        Každý den získáte +2 zkušenosti; tlačítkem <b>Úroveň</b> dokoupíte zbytek zlatem (1 zl. za zkušenost). Úroveň stojí víc zkušeností, čím je vyšší (jako v originále). Každá úroveň dá víc životů pevnosti (zhruba +30 až +50 %), +1 zl. denně a vzácnější zboží (šance se zvyšují do 7. úrovně). <b>Truhlu</b> dostanete za sloučení tří stejných předmětů. Liché úrovně přinášejí i <b>zásilku z metropole</b>. Úrovně <b>nejsou omezené</b>.
      </Row>
      <Row icon="chest" title="Batoh">
        Koupené předměty jdou do batohu (nebo rovnou na hradby). Batoh je <b>neomezený</b> – když se zaplní, přibude další řada. V batohu předměty nebojují, ale můžete je kdykoli přesouvat. Předměty se zlatem či zkušenostmi „za den“ fungují i z batohu.
      </Row>
      <Row icon="slot_BASTION" title="Pevnost a sousedství">
        Pevnost je věž o 4 patrech po 3 místech (celkem 12). Předmět můžete dát na jakékoli odemčené místo. Mnoho předmětů posiluje <b>sousedy</b> (vlevo, vpravo, nad a pod) – rozmístění rozhoduje. Některá místa jsou zvláštní:
        <ul className="mt-1 space-y-0.5">
          {(Object.keys(SLOT_INFO) as SlotType[])
            .filter((s) => s !== 'NORMAL')
            .map((s) => (
              <li key={s} className="flex items-center gap-1">
                <Art k={`slot_${s}`} size={16} /> <b>{SLOT_INFO[s].name}</b> – {SLOT_INFO[s].desc}
              </li>
            ))}
        </ul>
      </Row>
      <Row icon="crown" title="Vzácnost a veteráni">
        Předměty jsou <b>bronzové, stříbrné, zlaté a diamantové</b>. Vzácnější stojí víc a na trhu se objevují až s vyšší úrovní. Nejsou ale mnohonásobně silnější – jejich výhodou je <b>lepší škálování hvězdami</b> (diamant ★★★ až 5,5× oproti bronzu 3,5×), silnější synergie a bonusy. <b>Veteráni</b> a předměty sady <b>Odkaz předků</b> (značka ▲) po každé bitvě v pevnosti trvale rostou – víc životů, štítu, léčení či poškození. Čím dřív je postavíte, tím víc vyrostou.
      </Row>
      <Row icon="grow" title="Slučování">
        Tři stejné předměty ★ se samy sloučí na ★★. <b>★★★ se sloučením získat nedá</b> – jen vzácným <b>Korunním elixírem</b> (občas na trhu od 6. úrovně, od Panovníka nebo Hvězdopravkyně) nebo výsadou Mistr slučování (jako v Oaken Tower). Stačí koupit další kus v obchodě – nabídka se značkou <b>1/3, 2/3</b> ukazuje, kolik kusů už máte, <b>★★!</b> znamená, že nákupem hned sloučíte. Hvězda nezvětší jen čísla: na <b>★★ a ★★★ předmět získá nové schopnosti</b> (kritický zásah, opakovaný výstřel, hoření, štít na začátku boje, protiútok…) – v detailu předmětu je vidíte pod hodnotami.
      </Row>
      <Row icon="clock" title="Boj">
        Boj probíhá sám. Každý předmět má odpočet a po jeho naplnění vystřelí: poškodí, dá štít, léčí, zapálí, otráví, zrychlí nebo spustí sousedy. <b>Štít</b> pohlcuje poškození, <b>jed</b> jím proniká, <b>hoření</b> každou sekundu zraňuje a slábne. <b>Protiútok</b> udeří silou podle vašeho aktuálního štítu – obranné pevnosti tak umí i útočit. Po 30 s přichází vyčerpání zásob, které zraňuje obě strany stále víc.
      </Row>
      <Row icon="flag:britain" title="Národy">
        Každý z 15 národů má <b>vlastní sadu 8 předmětů</b>. Před výpravou vyberete <b>alespoň 8 národů</b> – v obchodě a truhlách se pak objevují jen jejich předměty (hospodářské stavby jsou společné). Ve hře jsou navíc <b>vždy neutrální sady</b> (Velitelství, Zásobování a lazaret, Taktika, Zbrojnice, Odkaz předků) – jejich předměty posilují sousedy jakéhokoli typu: zrychlují časovače, dávají opakovaný výstřel (multicast), kritické zásahy, léčení či štíty. Jeden z národů je <b>vůdčí</b> (korunka): jeho bonusy platí pro vaši pevnost. Kombinujte národy, jejichž předměty spolu ladí.
      </Row>
      <Row icon="flag" title="Jednota národa a synergie">
        Máte-li v pevnosti <b>3, 5 nebo 7 předmětů stejného národa</b>, všechny zesílí o 10, 20 nebo 30 %. Neutrální sady se nepočítají. Mnoho národních předmětů má navíc <b>Bratrství</b> (+poškození za každý další předmět svého národa) nebo zrychluje sousedy stejného národa. S ostatními národy je propojují <b>typy jednotek</b> – např. předměty, které sílí za každou pěchotu, jízdu či opevnění v pevnosti, ať je odkudkoli. Vlaječka v rohu ikony ukazuje, ke kterému národu předmět patří.
      </Row>
      <Row icon="luck" title="Štěstí">
        <b>Štěstí</b> (ukazatel 🍀 u tržiště, max. 35 %) je šance, že nová nabídka bude <b>šťastná</b>: buď kopie předmětů, které už máte (snadné slučování), nebo zboží o stupeň vzácnější, předměty národa či typu jednotek, který ve vaší pevnosti převládá, jediný vzácný předmět, samé lektvary, nebo <b>výprodej</b> (tři předměty zdarma). Štěstí dávají Podkova, Věštkyně, Šťastný tolar, Navigátor, výsada Čtyřlístek, Lektvar štěstí (zaručená šťastná přehození), některé události, zásilky a Portugalsko. Předměty se štěstím fungují i z batohu.
      </Row>
      <Row icon="vial_red" title="Lektvary a esence">
        Od 2. dne se na trhu občas objeví <b>lektvar</b> za pár zlatých. Koupený lektvar je v batohu – <b>přetáhněte ho na předmět</b> a ten se trvale vylepší: víc poškození, kritických zásahů, štítu, léčení nebo rychlejší časovač. <b>Pečeť spojenectví</b> přidá předmětu váš vůdčí národ (počítá se do jednoty a Bratrství), <b>Korunní elixír</b> povýší předmět ★★ rovnou na ★★★. Lektvar štěstí a Oblačná lahvička se použijí tlačítkem <b>Použít</b>. <b>Domácí pálenka</b> přidá 2 náhodná vylepšení, <b>Zrcadlové kapky</b> (tlačítko Zkopírovat u nabídky) promění dvě další nabídky na kopie vybraného předmětu. Vylepšení zůstanou i po sloučení. Výsada <b>Mistr slučování</b> od 7. dne jednou spojí dva předměty ★★ na ★★★.
      </Row>
      <Row icon="villager" title="Návštěvníci">
        Ve 3., 4., 6., 8., 9. a 11. den (jako v Oaken Tower) přijde do pevnosti <b>návštěvník</b>. 3. den vždy <b>Farář</b>, 8. den <b>Polní kaplan</b> a 11. den <b>Biskup</b> (velké posílení životů), v ostatní dny náhodný host – kovář, kartářka, herold, inženýr, cestovatel… Každý nabídne <b>dvě možnosti</b> a vy si vyberete jednu: třeba povýšit jeden předmět, nebo nabrousit všechny zbraně; +15 % štěstí, nebo rychlejší časovače. Vylepšení od návštěvníků jsou trvalá a platí pro předměty, které právě stojí v pevnosti. Někteří dávají <b>trvalé denní bonusy</b> (zkušenosti, zlato nebo přehození zdarma, která se sčítají), Lékárnice zase <b>kupeckou směnku</b> – vyměníte ji za libovolné zboží na trhu tlačítkem <b>Za směnku</b>. U <b>Královského dvora</b> si za 12 zlatých vyberete jedno ze dvou trvalých <b>požehnání</b> (štěstí, ostří, ozvěna, hradby, královská přízeň se směnkou každý 2. den, kupecké pokladnice).
      </Row>
      <Row icon="tricorn" title="Hodnosti">
        Dokončením výpravy (10 vítězství) odemknete vyšší <b>hodnost</b> – od Rekruta po Generála. Každá přidá postih (méně životů pevnosti, méně srdcí, nižší příjem) a postihy se sčítají.
      </Row>
      <Row icon="scroll" title="Denní výzva a úspěchy">
        Každý den čeká <b>denní výzva</b>: pevně daný národ, výběr národů a zvláštní pravidlo – soupeři i obchod jsou pro všechny stejní. Za výkony napříč výpravami získáváte <b>úspěchy</b>.
      </Row>
      <p className="pt-2 text-center text-[9px] text-stone-500">{screenInfo()}</p>
    </div>
  );
}
