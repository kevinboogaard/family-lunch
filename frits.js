/**
 * Frits de Friet: een pratend frietje linksonder in de app.
 * Hij reageert op wat je aanklikt, maakt af en toe een opmerking als je een tijdje niks doet,
 * en valt in slaap met "Stil, Frits" (dat onthoudt hij op dit apparaat).
 *
 * Hij leest alleen wat de app al weet (het mandje, of bestellen dicht is) en verandert niets aan de app.
 */
(function () {
    'use strict';

    const STIL_SLEUTEL = 'familyFritsStil';
    const GROET_SLEUTEL = 'familyFritsGroet';
    const PAUZE_MS = 4000;              // minstens zo lang tussen twee opmerkingen bij klikken
    const IDLE_EERST_MS = 45000;        // na zoveel stilte de eerste opmerking
    const IDLE_DAARNA_MS = [70000, 120000];
    const BALLON_MS = 7000;             // zo lang blijft een opmerking staan
    const DEADLINE = { uur: 10, minuut: 30 };

    // ---------- Wat Frits zegt ----------
    const PRODUCTEN = [
        [/frikandel/i, ['Een frikandel! Niemand weet precies wat erin zit, en dat is juist de charme.', 'Frikandel? Speciaal, hoop ik. Met extra uitjes.', 'Frikandel gekozen. Je bent een man of vrouw van principes.', 'Ah, de frikandel. De koning van de vrijdag.']],
        [/kroket/i, ['Kroket! Pas op: binnenin is hij heter dan de zon.', 'Een kroket op vrijdag. Klassieker dan dit wordt het niet.', 'Kroket gespot. Mosterd erbij is geen optie, het is een plicht.']],
        [/bitterbal/i, ['Bitterballen! Kleine kroketjes met grote ambities.', 'Bitterbal: rond, goudbruin, perfect. Net als ik, maar dan rond.']],
        [/kaas ?souffl/i, ['Kaassoufflé! Die kaas komt eruit, wees er klaar voor.', 'Kaassoufflé: de vegetariër onder de snacks. Een beetje.']],
        [/bami|nasi/i, ['Een bamischijf? Durf. Respect.', 'Nasi of bami in een jasje. Wereldkeuken uit de frituur.']],
        [/frites|friet|patat/i, ['Ah, familie van me! Wees lief voor ze.', 'Friet bestellen terwijl ik toekijk… ongemakkelijk, maar ik snap het.', 'Goede keuze. Ik ken ze persoonlijk, het zijn toppers.', 'Friet! Mijn neven en nichten zijn er dol op om opgegeten te worden. Echt waar.']],
        [/mayo/i, ['Mayo: het enige juiste antwoord.', 'Met mayo. Zoals het hoort.']],
        [/curry|ketchup/i, ['Curry of ketchup? Ik vertel het niet aan de mayo.']],
        [/burger/i, ['Een burger! Ga je lekker internationaal vandaag?', 'Burger gekozen. Vergeet de servetjes niet.']],
        [/salade|rauwkost/i, ['Een salade? In een cafetaria? Respect. Of zorgen, ik weet het nog niet.', 'Salade! Ik zeg niks. Ik ben maar een friet.']],
        [/cola|fanta|sprite|water|ice ?tea|drank|bier|blik|fles/i, ['Goed zo, drinken is belangrijk. Vooral cola.', 'Iets te drinken erbij, slim. Frituur maakt dorstig.']],
        [/ijs|shake|sundae|mcflur/i, ['IJs toe! Jij weet hoe je moet leven.', 'Een milkshake. Dessert is ook een maaltijd.']],
        [/broodje/i, ['Een broodje. Netjes. Bijna gezond.', 'Broodje gekozen! Lekker, en je hebt een excuus om "lunch" te zeggen.']],
        [/kip|chicken|nugget|wings/i, ['Kip! Tok tok. Sorry, dat moest even.', 'Kipnuggets: de snack die nooit teleurstelt.']],
        [/family deal|gezinszak|menu/i, ['Een flinke bestelling! Ga je delen of doe je alsof?', 'Een menu, lekker overzichtelijk. Alles in één keer.']],
        [/vega|groente/i, ['Vega! De groenten zijn je dankbaar.']]
    ];
    const PRODUCT_ALGEMEEN = ['Goede keuze!', 'Hmm, die ken ik nog niet zo goed. Klinkt lekker.', 'Ik zeg niks. Ik ben een friet, ik oordeel niet.', 'Interessant… heel interessant.', 'Mooi! Die zie ik niet vaak voorbijkomen.'];

    const ZINNEN = {
        categorie: {
            frites: ['Frites! Daar woont mijn familie.', 'Welkom in mijn buurt.'],
            snacks: ['Snacks! Het hart van de vrijdag.', 'De snackafdeling. Hier gebeurt het.'],
            burgers: ['Burgers. Fancy.'],
            salades: ['Salades?! Weet de rest van het team hiervan?'],
            dranken: ['Iets om het weg te spoelen. Verstandig.'],
            sauzen: ['Sauzen! Mijn beste vrienden.', 'Mayo, curry, joppie… zoveel keuze, zo weinig tijd.'],
            ijs: ['Toetje! Jij denkt vooruit.'],
            broodjes: ['Broodjes. Voor als je doet alsof je gezond eet.'],
            menu: ["Menu's: voor als je niet wilt kiezen. Ik snap je."],
            actie: ['Acties! Wie houdt er niet van korting?'],
            anders: ['Even rondkijken? Neem je tijd.', 'Ooh, die categorie.']
        },
        mandjeLeeg: ['Je mandje is zo leeg als mijn agenda.', 'Leeg mandje… zal ik iets voorstellen? Friet. Ik stel friet voor.', 'Nog niks gekozen? Spannend.'],
        mandjeVol: n => n > 10
            ? [`${n} dingen?! Ga je de hele afdeling voeden?`, `${n} stuks. Respect. Of zorgen.`]
            : [`${n} ${n === 1 ? 'ding' : 'dingen'} in je mandje. Prima!`, 'Even checken of alles klopt? Slim.', 'Ziet er goed uit! Vergeet je naam niet.'],
        weghalen: ['Toch maar niet? Verstandig. Of laf.', 'Weg ermee! Geen spijt hebben, hè.', 'Hmm, ik zag dat. Ik zeg niks.'],
        meer: ['Nog eentje erbij? Ik hou van jouw stijl.', 'Meer! Altijd meer!'],
        bestellen: ['Spannend! Ik duim met mijn frietvingers.', 'Daar gaat ie! Op naar de frituur.', 'Bestelling de deur uit. Mooi werk.'],
        spelletjes: ['Spelletjes? Moet jij niet werken? 👀', 'Ik zag dat. Ik zeg het tegen niemand… misschien.', 'Even pauze? Ik dek je.', 'Ah, tijd voor wat serieuze ontspanning.'],
        frietSpel: ['Ren, frietje, ren! Dat ben ik ongeveer, maar dan zonder meeuwen.', 'Pas op voor de meeuwen. Ik spreek uit ervaring.'],
        snackSpel: ['Snackstapelaar! Stapelen zit mij in het bloed. Of in het vet.', 'Pas op voor aangebrande rijen. Daar heb ik nachtmerries van.'],
        stats: ['Stats voor nerds… ik voel me ineens heel gezien.', 'Cijfers! Wie heeft de meeste frikandellen op? Ik weet het al.'],
        afrekenen: ['Betalen: het minst leuke deel van eten.', 'Netjes afrekenen, zo hoort het.'],
        betaald: ['Eerlijk zeggen hè, ik kijk mee!', 'Top! Dan krijg je straks een vinkje.'],
        mijn: ['Even checken wat je ook alweer besteld had? Gebeurt de besten.'],
        vorige: ['Gewoontedier! Ik ook, ik ben altijd een friet.', 'Hetzelfde als vorige keer? Waarom ook niet, het was toen ook lekker.'],
        weetNiet: ['Twijfel? Ik help je. Spoiler: het antwoord is friet.', 'Laat het lot maar beslissen. Of mij.'],
        naam: n => [`Aangenaam, ${n}! Ik ben Frits.`, `${n}… mooie naam. Bijna zo mooi als Frits.`],
        zoekLeeg: ['Zoek je iets? Ik ben hier, hoor.'],
        deadlineWeg: ['Wegklikken lost het probleem niet op, hè. ⏰'],
        zelf: ['Au!', 'Niet porren, ik ben net uit het vet.', 'Hihi, dat kietelt.', 'Ik ben Frits. Frits de Friet. Aangenaam!', 'Wist je dat friet uit België komt? Zeg niet tegen de Belgen dat ik dat zei.', 'Ik ben 100% aardappel. En een beetje vet. Oké, best veel vet.', 'Als je me nog één keer aantikt, word ik een kroket.', 'Ik heb geen armen. Nou ja, wel. Ze zijn gewoon ook friet.'],
        klik: ['Klik klik klik. Jij houdt van knoppen.', 'Ooh, wat doet deze?', 'Ik hou je in de gaten. Vriendelijk, hoor.', 'Druk, druk, druk.'],
        idle: ['Ben je in slaap gevallen? Ik kan ook snurken: zzz…', 'Ik verveel me. Klik eens wat aan.', 'Weet je wat lekker is? Bestellen. Weet je wat nog lekkerder is? Eten.', 'Psst… de kroketten fluisteren je naam.', 'Ik sta hier al de hele dag. Mijn benen zijn letterlijk aardappel.', 'Als je niks doet, word ik koud. En koude friet is verdrietig.', 'Hallo? Is daar iemand?', 'Even een momentje stilte voor alle frietjes die ons zijn voorgegaan. 🙏', 'Ik oefen mijn dansje. Niet kijken.'],
        terug: ['Oh, je bent er weer! Ik dacht al.', 'Welkom terug! Ik heb niks gedaan, echt niet.'],
        groet: ['Hoi! Ik ben Frits de Friet. Ik kijk een beetje mee. 🍟', 'Daar ben je! Zin in frietdag?', 'Goedendag! Frits hier, je persoonlijke snackadviseur.'],
        slapen: ['Oké, ik hou mijn frietgat. Tik op me als je me mist. 😴'],
        wakker: ['Ik ben er weer! Heb je me gemist? 🍟', 'Goeiemorgen! Was ik lang weg?']
    };

    // Opmerkingen die passen bij het moment (bij niks doen)
    function zinVoorNu() {
        const nu = new Date();
        const dag = nu.getDay();
        const aantal = mandjeAantal();
        const deadline = new Date(nu); deadline.setHours(DEADLINE.uur, DEADLINE.minuut, 0, 0);
        const minutenTot = (deadline - nu) / 60000;
        const dicht = typeof bestellenGesloten !== 'undefined' && bestellenGesloten;
        const opties = [];
        if (dag === 5 && minutenTot > 0 && minutenTot <= 30 && !dicht) {
            // Net als de countdown: hele minuten naar beneden
            const min = Math.max(1, Math.floor(minutenTot));
            const tijd = `${min} ${min === 1 ? 'minuut' : 'minuten'}`;
            return aantal
                ? `Nog ${tijd} en je mandje is nog niet verstuurd! Op die knop drukken! 🚀`
                : `Nog ${tijd} tot de deadline. Gaan we nog iets bestellen of hoe zit het?`;
        }
        if (aantal && !dicht) opties.push('Je mandje staat nog te wachten… het voelt zich een beetje vergeten.', `${aantal} ${aantal === 1 ? 'ding' : 'dingen'} in je mandje en nog niet besteld. Twijfel je?`);
        if (dag === 0 || dag === 6) opties.push('Het is weekend! Wat doe jij hier? 😄', 'Weekend en toch aan de friet denken. Dat noem ik toewijding.');
        else if (dag === 5 && minutenTot <= 0) opties.push('Nog even en het is lunchtijd. Ik ruik het al.', 'Na de lunch even een dutje? Ik zeg niks.');
        else if (dag !== 5) {
            const dagen = (5 - dag + 7) % 7;
            opties.push(`Nog ${dagen} ${dagen === 1 ? 'nachtje' : 'nachtjes'} slapen tot frietdag! 🎉`, 'Is het al vrijdag? Nee? Jammer.');
        }
        return Math.random() < 0.55 && opties.length ? pak(opties) : pak(ZINNEN.idle);
    }

    // ---------- Hulpjes ----------
    let laatsteZin = '';
    function pak(lijst) {
        const keuze = lijst.filter(z => z !== laatsteZin);
        return (keuze.length ? keuze : lijst)[Math.floor(Math.random() * (keuze.length || lijst.length))];
    }
    function mandjeAantal() {
        try { return typeof cart !== 'undefined' ? cart.reduce((s, i) => s + (Number(i.qty) || 0), 0) : 0; } catch (e) { return 0; }
    }
    const lees = s => { try { return localStorage.getItem(s); } catch (e) { return null; } };
    const schrijf = (s, w) => { try { if (w === null) localStorage.removeItem(s); else localStorage.setItem(s, w); } catch (e) { /* dan alleen voor nu */ } };
    const vandaag = () => new Date().toISOString().slice(0, 10);
    const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Uiterlijk ----------
    const CSS = `
        .frits { position: fixed; left: 18px; bottom: 18px; z-index: 1100; display: flex; align-items: flex-end; gap: 8px; pointer-events: none; }
        .frits > * { pointer-events: auto; }
        .frits-pop { width: 64px; height: 96px; padding: 0; border: 0; background: none; cursor: pointer; filter: drop-shadow(0 8px 14px rgba(0,0,0,0.45)); flex: none; }
        .frits-pop svg { width: 100%; height: 100%; overflow: visible; display: block; }
        .frits-lijf { transform-origin: 50% 100%; animation: fritsWiebel 2.4s ease-in-out infinite; }
        .frits.praat .frits-lijf { animation: fritsPraat 0.5s ease-in-out 3; }
        .frits.praat .frits-arm-r { animation: fritsZwaai 0.35s ease-in-out 6 alternate; }
        .frits-arm-r { transform-origin: 54px 62px; }
        .frits.praat .frits-mond { animation: fritsMond 0.18s steps(2) 12; }
        .frits-mond { transform-origin: 40px 60px; }
        .frits .frits-ogen-dicht, .frits .frits-zzz { display: none; }
        .frits.slaapt .frits-ogen-open { display: none; }
        .frits.slaapt .frits-ogen-dicht, .frits.slaapt .frits-zzz { display: inline; }
        .frits.slaapt .frits-lijf { animation: fritsAdem 3s ease-in-out infinite; }
        .frits.slaapt .frits-pop { width: 44px; height: 66px; opacity: 0.85; }
        .frits-zzz { font: 700 14px 'Fredoka', sans-serif; fill: #c3b8de; animation: fritsZzz 2.5s ease-in-out infinite; }
        @keyframes fritsWiebel { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
        @keyframes fritsPraat { 0%, 100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-6px) rotate(-4deg); } }
        @keyframes fritsZwaai { from { transform: rotate(0deg); } to { transform: rotate(-35deg); } }
        @keyframes fritsMond { to { transform: scaleY(0.3); } }
        @keyframes fritsAdem { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(0.96); } }
        @keyframes fritsZzz { 0% { opacity: 0; transform: translate(0, 6px); } 40% { opacity: 1; } 100% { opacity: 0; transform: translate(6px, -10px); } }

        .frits-ballon { position: relative; max-width: min(280px, calc(100vw - 110px)); margin-bottom: 52px; padding: 12px 34px 12px 14px; border-radius: 18px 18px 18px 4px;
                        background: #fff8ef; color: #2a1d12; font: 500 14px/1.45 'Inter', system-ui, sans-serif; box-shadow: 0 14px 34px -12px rgba(0,0,0,0.7);
                        transform-origin: 0 100%; animation: fritsBallon 0.25s cubic-bezier(.3,1.6,.5,1); }
        .frits-ballon::before { content: ''; position: absolute; left: -7px; bottom: 10px; border: 8px solid transparent; border-right-color: #fff8ef; border-left: 0; }
        .frits-ballon p { margin: 0; }
        .frits-ballon .frits-sluit { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border: 0; border-radius: 50%; background: transparent; color: #8a7563;
                                     font-size: 13px; cursor: pointer; line-height: 24px; padding: 0; }
        .frits-ballon .frits-sluit:hover { background: rgba(0,0,0,0.07); }
        .frits-ballon .frits-stil { margin-top: 8px; border: 0; border-radius: 999px; padding: 4px 10px; background: rgba(42,29,18,0.08); color: #5c4636;
                                    font: 600 12px 'Inter', system-ui, sans-serif; cursor: pointer; }
        .frits-ballon .frits-stil:hover { background: rgba(42,29,18,0.15); }
        .frits-ballon[hidden] { display: none; }
        @keyframes fritsBallon { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }

        /* Op de telefoon: boven de mandjeknop. Staat er een venster of het mandje open, dan linksboven, kleiner. */
        @media (max-width: 900px) {
            .frits { left: 10px; bottom: 84px; }
            .frits-pop { width: 52px; height: 78px; }
            .frits-ballon { margin-bottom: 40px; font-size: 13px; }
        }
        .frits.boven { top: 10px; bottom: auto; align-items: flex-start; }
        .frits.boven .frits-pop { width: 40px; height: 60px; }
        .frits.boven .frits-ballon { margin: 8px 0 0; border-radius: 4px 18px 18px 18px; }
        .frits.boven .frits-ballon::before { top: 10px; bottom: auto; }
        @media (prefers-reduced-motion: reduce) {
            .frits-lijf, .frits.praat .frits-lijf, .frits.praat .frits-arm-r, .frits.praat .frits-mond, .frits-zzz, .frits-ballon { animation: none !important; }
        }`;

    const SVG = `
        <svg viewBox="0 0 80 120" aria-hidden="true">
            <g class="frits-lijf">
                <path d="M30 104 l-4 10 h-7" stroke="#7a3f22" stroke-width="4" fill="none" stroke-linecap="round"/>
                <path d="M50 104 l4 10 h7" stroke="#7a3f22" stroke-width="4" fill="none" stroke-linecap="round"/>
                <ellipse cx="18" cy="114" rx="7" ry="4" fill="#ff3d81"/><ellipse cx="62" cy="114" rx="7" ry="4" fill="#ff3d81"/>
                <path d="M26 62 q-12 8 -14 20" stroke="#f0b42a" stroke-width="5" fill="none" stroke-linecap="round"/>
                <g class="frits-arm-r"><path d="M54 62 q12 -6 16 -18" stroke="#f0b42a" stroke-width="5" fill="none" stroke-linecap="round"/></g>
                <rect x="24" y="8" width="32" height="100" rx="11" fill="#ffd84a" stroke="#e5a01a" stroke-width="2.5"/>
                <rect x="47" y="14" width="5" height="86" rx="2.5" fill="#f0b42a" opacity="0.7"/>
                <rect x="28" y="14" width="4" height="40" rx="2" fill="#fff3b0" opacity="0.8"/>
                <g class="frits-ogen-open">
                    <circle cx="33" cy="44" r="6" fill="#fff"/><circle cx="47" cy="44" r="6" fill="#fff"/>
                    <circle cx="34.5" cy="45" r="3" fill="#2a1d12"/><circle cx="48.5" cy="45" r="3" fill="#2a1d12"/>
                    <circle cx="35.5" cy="43.8" r="1" fill="#fff"/><circle cx="49.5" cy="43.8" r="1" fill="#fff"/>
                </g>
                <g class="frits-ogen-dicht" stroke="#2a1d12" stroke-width="2.2" fill="none" stroke-linecap="round">
                    <path d="M28 45 q5 4 10 0"/><path d="M42 45 q5 4 10 0"/>
                </g>
                <path d="M28 34 l9 2 M52 34 l-9 2" stroke="#8a5a14" stroke-width="2.5" stroke-linecap="round"/>
                <ellipse cx="29" cy="54" rx="3.5" ry="2.2" fill="#ff8a8a" opacity="0.6"/><ellipse cx="51" cy="54" rx="3.5" ry="2.2" fill="#ff8a8a" opacity="0.6"/>
                <path class="frits-mond" d="M33 56 q7 8 14 0 z" fill="#7a2a12"/>
                <path d="M24 16 q16 -10 32 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.9"/>
            </g>
            <text class="frits-zzz" x="58" y="10">z</text>
        </svg>`;

    // ---------- Opbouw ----------
    let el, ballon, tekstEl, verbergTimer = null, laatstGezegd = 0, stil = lees(STIL_SLEUTEL) === '1';
    let laatsteActie = Date.now(), volgendeIdle = Date.now() + IDLE_EERST_MS, klikjesOpFrits = 0;

    function bouw() {
        const stijl = document.createElement('style');
        stijl.textContent = CSS;
        document.head.appendChild(stijl);

        el = document.createElement('div');
        el.className = 'frits' + (stil ? ' slaapt' : '');
        el.id = 'frits';
        el.innerHTML = `
            <button class="frits-pop" type="button" aria-label="Frits de Friet">${SVG}</button>
            <div class="frits-ballon" role="status" aria-live="polite" hidden>
                <p></p>
                <button class="frits-stil" type="button">🤫 Stil, Frits</button>
                <button class="frits-sluit" type="button" aria-label="Opmerking sluiten">✕</button>
            </div>`;
        document.body.appendChild(el);
        ballon = el.querySelector('.frits-ballon');
        tekstEl = ballon.querySelector('p');

        el.querySelector('.frits-pop').addEventListener('click', klikOpFrits);
        ballon.querySelector('.frits-sluit').addEventListener('click', verberg);
        ballon.querySelector('.frits-stil').addEventListener('click', gaSlapen);
    }

    function zeg(tekst, { voorrang = false, duur = BALLON_MS } = {}) {
        if (!tekst || stil) return false;
        const nu = Date.now();
        if (!voorrang && nu - laatstGezegd < PAUZE_MS) return false;
        laatstGezegd = nu;
        laatsteZin = tekst;
        tekstEl.textContent = tekst;
        ballon.hidden = false;
        // De animatie opnieuw starten
        ballon.style.animation = 'none'; void ballon.offsetWidth; ballon.style.animation = '';
        el.classList.remove('praat'); void el.offsetWidth; el.classList.add('praat');
        clearTimeout(verbergTimer);
        verbergTimer = setTimeout(verberg, duur + Math.min(4000, tekst.length * 40));
        return true;
    }
    function verberg() {
        ballon.hidden = true;
        el.classList.remove('praat');
    }
    function gaSlapen() {
        zeg(pak(ZINNEN.slapen), { voorrang: true, duur: 2500 });
        setTimeout(() => { verberg(); stil = true; el.classList.add('slaapt'); schrijf(STIL_SLEUTEL, '1'); }, 2600);
    }
    function klikOpFrits() {
        if (stil) {
            stil = false;
            el.classList.remove('slaapt');
            schrijf(STIL_SLEUTEL, null);
            zeg(pak(ZINNEN.wakker), { voorrang: true });
            return;
        }
        klikjesOpFrits++;
        zeg(klikjesOpFrits === 7 ? 'Zeven keer! Ga je zo door, dan ga ik slapen. (Of klik op "Stil, Frits".)' : pak(ZINNEN.zelf), { voorrang: true });
    }

    // ---------- Reageren op klikken ----------
    function productZin(naam) {
        const gevonden = PRODUCTEN.find(([patroon]) => patroon.test(naam));
        return pak(gevonden ? gevonden[1] : PRODUCT_ALGEMEEN);
    }
    function categorieZin(tekst) {
        const t = tekst.toLowerCase();
        const sleutel = ['frites', 'snacks', 'burgers', 'salades', 'dranken', 'sauzen', 'ijs', 'broodjes', 'menu', 'actie'].find(k => t.includes(k)) || 'anders';
        return pak(ZINNEN.categorie[sleutel]);
    }
    function mandjeZin() {
        const n = mandjeAantal();
        return pak(n ? ZINNEN.mandjeVol(n) : ZINNEN.mandjeLeeg);
    }

    // [selector, wat Frits zegt (null = niks), voorrang]
    const REGELS = [
        ['.frits', () => null],
        ['.product-card', k => productZin(k.dataset.naam || k.textContent), true],
        ['.cat-btn', k => categorieZin(k.textContent)],
        ['#mobielMandjeBalk, [onclick^="toggleMandje(true"]', () => mandjeZin(), true],
        ['[onclick^="removeItem"]', () => pak(ZINNEN.weghalen)],
        ['[onclick^="wijzigAantal"]', k => /-1|−|–/.test(k.getAttribute('onclick') + k.textContent) ? pak(ZINNEN.weghalen) : pak(ZINNEN.meer)],
        ['.checkout-btn', () => mandjeAantal() ? pak(ZINNEN.bestellen) : 'Bestellen met een leeg mandje? Ambitieus. 😅', true],
        ['#spelKnop', () => pak(ZINNEN.spelletjes), true],
        ['.spel-menu button', () => pak(ZINNEN.frietSpel), true],
        ['a[href="snackstapelaar.html"]', () => pak(ZINNEN.snackSpel), true],
        ['a[href="stats.html"]', () => pak(ZINNEN.stats), true],
        ['#betaalKnop, #mijnAfrekenen, [onclick^="openBetaalModal"]', () => pak(ZINNEN.afrekenen)],
        ['.knop-betaald', () => pak(ZINNEN.betaald), true],
        ['#mijnKnop', () => pak(ZINNEN.mijn)],
        ['#vorigeKnop', () => pak(ZINNEN.vorige), true],
        ['#weetNietKnop', () => pak(ZINNEN.weetNiet), true],
        ['[onclick^="sluitDeadlineBalk"]', () => pak(ZINNEN.deadlineWeg), true],
        ['input, textarea, select, label', () => null],
        ['button, a, [role="button"]', () => Math.random() < 0.12 ? pak(ZINNEN.klik) : null]
    ];
    function bijKlik(e) {
        if (stil || !(e.target instanceof Element)) return;
        for (const [selector, zin, voorrang] of REGELS) {
            const doel = e.target.closest(selector);
            if (!doel) continue;
            const tekst = zin(doel);
            // Niet bij elke klik iets zeggen, anders wordt hij irritant
            if (tekst && (voorrang || Math.random() < 0.7)) zeg(tekst, { voorrang: voorrang && Date.now() - laatstGezegd > 1500 });
            return;
        }
    }

    // Zoeken en je naam invullen
    let zoekTimer = null;
    function bijInvoer(e) {
        if (stil || !(e.target instanceof Element)) return;
        if (e.target.id === 'zoekInput') {
            clearTimeout(zoekTimer);
            zoekTimer = setTimeout(() => {
                const woord = e.target.value.trim();
                if (woord.length < 3) return;
                const gevonden = PRODUCTEN.find(([patroon]) => patroon.test(woord));
                zeg(gevonden ? `Zoeken naar "${woord}"? ${pak(gevonden[1])}` : `"${woord}"… even kijken of ze dat hebben. 🔍`);
            }, 1300);
        }
    }
    function bijWijziging(e) {
        if (stil || !(e.target instanceof Element)) return;
        if (e.target.id === 'naamInput') {
            const naam = e.target.value.trim().split(/\s+/)[0];
            if (naam && naam.length >= 2 && Math.random() < 0.6) zeg(pak(ZINNEN.naam(naam)));
        }
    }

    // ---------- Niks doen ----------
    function bijActiviteit() {
        const weg = Date.now() - laatsteActie;
        laatsteActie = Date.now();
        volgendeIdle = laatsteActie + IDLE_EERST_MS;
        if (weg > 3 * 60000 && !stil && Math.random() < 0.5) setTimeout(() => zeg(pak(ZINNEN.terug)), 600);
    }
    function controleerIdle() {
        if (stil || document.hidden || Date.now() < volgendeIdle) return;
        zeg(zinVoorNu());
        volgendeIdle = Date.now() + IDLE_DAARNA_MS[0] + Math.random() * (IDLE_DAARNA_MS[1] - IDLE_DAARNA_MS[0]);
    }

    // Staat er een venster of (op de telefoon) het mandje open? Dan naar linksboven, zodat hij geen knoppen bedekt.
    function controleerPlek() {
        const smal = innerWidth <= 900;
        const modal = [...document.querySelectorAll('.modal')].some(m => getComputedStyle(m).display !== 'none');
        const mandje = document.body.classList.contains('mandje-open');
        el.classList.toggle('boven', smal && (modal || mandje));
    }

    // ---------- Start ----------
    function start() {
        bouw();
        document.addEventListener('click', bijKlik, true);
        document.addEventListener('input', bijInvoer, true);
        document.addEventListener('change', bijWijziging, true);
        ['pointerdown', 'keydown', 'touchstart'].forEach(t => document.addEventListener(t, bijActiviteit, { passive: true, capture: true }));
        document.addEventListener('scroll', bijActiviteit, { passive: true });
        setInterval(controleerIdle, 5000);
        setInterval(controleerPlek, 400);
        controleerPlek();
        // Eén keer per dag een begroeting
        if (!stil && lees(GROET_SLEUTEL) !== vandaag()) {
            schrijf(GROET_SLEUTEL, vandaag());
            setTimeout(() => zeg(pak(ZINNEN.groet), { voorrang: true }), 2500);
        }
        if (rustig()) el.classList.add('rustig');
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
