export function HelpContent() {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-stone-800">
      <section>
        <h3 className="title-font text-lg font-bold">🎯 Cíl hry</h3>
        <p>
          Každý den postavíte své království v obchodě a pak sledujete automatickou bitvu proti skrytému soupeři. Vyhrajte <b>10 bitev</b> dřív, než
          vám dojde prestiž (začínáte se 100, každá porážka stojí 10 + 2 × den). Poté můžete pokračovat v <b>Nekonečném režimu</b> až ke 100 výhrám
          a titulu <i>Legendární Císař</i>.
        </p>
      </section>
      <section>
        <h3 className="title-font text-lg font-bold">🏗️ Stavění</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Kartu z obchodu <b>přetáhněte</b> na pole mapy, nebo na ni <b>klepněte</b> a pak klepněte na pole.</li>
          <li>Zelené kroužky ukazují, kam lze kartu umístit. Postavené budovy můžete přetahovat mezi poli.</li>
          <li>Klepnutím na budovu otevřete <b>Inspektor</b>: statistiky, bonusy, volbu pruhu (Horní / Střed / Dolní) a prodej za 60 %.</li>
          <li>
            <b>Podpůrné budovy</b> (Kovárna, Alchymistická věž, Svatyně ozvěny…) posilují <b>sousední</b> budovy spojené cestou. Zelené paprsky ukazují
            aktivní synergie.
          </li>
          <li>
            <b>Speciální pole</b> (Ohnivý kráter, Pramen ozvěny, Jedovatá bažina, Svatá studna, Zlatá žíla) a terén (les, kopec, řeka) dávají další
            bonusy.
          </li>
        </ul>
      </section>
      <section>
        <h3 className="title-font text-lg font-bold">★ Fúze a pečetění</h3>
        <p>
          Položte stejnou budovu na existující: ★ → ★★ → ★★★ (2× a 3,5× statistiky + nová evoluce). V okamžiku fúze se všechny <b>poziční bonusy</b>
          (zelené) <b>zapečetí</b> jako trvalé (zlaté). Budovu pak můžete přesunout jinam a získat nové poziční bonusy navíc!
        </p>
        <p className="mt-1">Předměty (lektvary, svitky, runy) přidávají trvalé efekty. Královská pečeť zapečetí bonusy okamžitě.</p>
      </section>
      <section>
        <h3 className="title-font text-lg font-bold">💰 Ekonomika</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Denní příjem: 6 + 2 × věk + ekonomické budovy a bonusy národa. Nevyužité zlato se přenáší.</li>
          <li>
            <b>Koupit XP</b> (4 zl.) posouvá věky I → IV: lepší karty a nová stavební pole.
          </li>
          <li>
            <b>Přehodit</b> (1 zl.) obnoví nabídku. Obchod preferuje karty, které ladí s vašimi budovami (+35 % za každou shodu).
          </li>
        </ul>
      </section>
      <section>
        <h3 className="title-font text-lg font-bold">⚔️ Bitva</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Budovy vysílají vlny vojáků po svých pruzích. Zničte nepřátelskou radnici.</li>
          <li>Protiútoky (1,4× poškození): Kopiníci › Jízda › Lučištníci › Kopiníci. Obléhací stroje dávají 2,5× poškození budovám.</li>
          <li>🔥 Hoření pálí i okolí · ☠️ Jed se po smrti přenáší · 🩸 Krvácení je dvojnásobné při pohybu · ⚡ 5 Šoků = řetězový blesk s omráčením.</li>
          <li>
            <b>Multicast</b> opakuje útoky. Šance nad 100 % zaručuje extra útoky – a každý spouští efekty znovu!
          </li>
        </ul>
      </section>
      <section>
        <h3 className="title-font text-lg font-bold">🧠 Obtížnost národů</h3>
        <p>
          Národy se liší obtížností (⚔ snadná · ⚔⚔ střední · ⚔⚔⚔ těžká). Těžší národy mají slabiny, ale jejich strop je mnohem vyšší – odmění
          promyšlené rozmístění, šetření zlatem a skládání řetězových synergií.
        </p>
      </section>
    </div>
  );
}
