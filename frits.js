/**
 * Frits de Friet: een pratend frietje linksonder in de app.
 * Hij reageert op wat je aanklikt, maakt af en toe een opmerking als je een tijdje niks doet,
 * en gaat weg met "Stil, Frits" of de knop 🍟 bovenin, die hem ook weer aanzet (dat onthoudt hij op dit apparaat).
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
    // Per snack: de eerste die past, wint (dus specifiek bovenaan)
    const PRODUCTEN = [
        [/frikandel speciaal|speciaal/i, ['Frikandel speciaal: mayo, curry, uitjes. Een kunstwerk.', 'Speciaal! Jij laat niks aan het toeval over.', 'Met uitjes? Dan wel even een kauwgompje erna, hè.']],
        [/frikandel/i, ['Een frikandel! Niemand weet precies wat erin zit, en dat is juist de charme.', 'Frikandel? Speciaal, hoop ik. Met extra uitjes.', 'Frikandel gekozen. Je bent een man of vrouw van principes.', 'Ah, de frikandel. De koning van de vrijdag.', 'Frikandel: lang, bruin en betrouwbaar. Zoals een goede collega.', 'Wist je dat een frikandel stiekem een heel lange gehaktbal wil zijn?']],
        [/kroket/i, ['Kroket! Pas op: binnenin is hij heter dan de zon.', 'Een kroket op vrijdag. Klassieker dan dit wordt het niet.', 'Kroket gespot. Mosterd erbij is geen optie, het is een plicht.', 'Kroket! Eerst even laten afkoelen. Echt. Ik meen het.', 'Kroket op brood of los? Allebei goed. Ik oordeel niet.']],
        [/bitterbal/i, ['Bitterballen! Kleine kroketjes met grote ambities.', 'Bitterbal: rond, goudbruin, perfect. Net als ik, maar dan rond.', 'Bitterballen om 12 uur? Het is net borrel, maar dan op het werk.']],
        [/kaas ?souffl/i, ['Kaassoufflé! Die kaas komt eruit, wees er klaar voor.', 'Kaassoufflé: de vegetariër onder de snacks. Een beetje.', 'Kaassoufflé. Een snack met een geheim: gesmolten kaas.']],
        [/bami|nasi/i, ['Een bamischijf? Durf. Respect.', 'Nasi of bami in een jasje. Wereldkeuken uit de frituur.']],
        [/kapsalon/i, ['Kapsalon! Friet, vlees, kaas, sla. Een complete maaltijd in een bakje. Jij gaat ervoor.', 'Een kapsalon? Middagdutje gegarandeerd.']],
        [/shoarma|döner|doner|gyros|kebab/i, ['Shoarma! Knoflooksaus erbij? Dan even afstand houden in de vergadering.', 'Shoarma op vrijdag. Prima plan.']],
        [/loempia|smulrol|mexicano|pikanto|berehap|bereklauw|vlammetjes/i, ['Ooh, die is voor de echte snackkenners.', 'Gedurfd! Die bestellen niet veel mensen.', 'Pittig? Zet alvast een glas water klaar.']],
        [/gehaktbal|bal gehakt/i, ['Een gehaktbal! Zoals oma hem maakte. Bijna.']],
        [/hotdog|hot dog|worst/i, ['Een worstje! Simpel maar doeltreffend.']],
        [/frites|friet|patat/i, ['Ah, familie van me! Wees lief voor ze.', 'Friet bestellen terwijl ik toekijk… ongemakkelijk, maar ik snap het.', 'Goede keuze. Ik ken ze persoonlijk, het zijn toppers.', 'Friet! Mijn neven en nichten worden graag opgegeten. Echt waar.', 'Friet. Patat. Frites. Hoe noem jij het? Ik zeg gewoon: familie.', 'Groot of klein? Groot. Het antwoord is altijd groot.']],
        [/joppie/i, ['Joppiesaus! Niemand weet wat erin zit, iedereen vindt het lekker.']],
        [/sat[eé]|pinda/i, ['Satésaus! Over de friet? Patatje pinda. Zeer goed.']],
        [/mayo/i, ['Mayo: het enige juiste antwoord.', 'Met mayo. Zoals het hoort.', 'Mayo! Ik zou het zelf ook nemen, als ik niet zelf de friet was.']],
        [/curry|ketchup/i, ['Curry of ketchup? Ik vertel het niet aan de mayo.', 'Ketchup op friet. De Belgen kijken even weg.']],
        [/knoflook|samurai|andalouse|cocktail|sambal/i, ['Ooh, een speciaal sausje. Fijnproever!']],
        [/burger/i, ['Een burger! Ga je lekker internationaal vandaag?', 'Burger gekozen. Vergeet de servetjes niet.', 'Burger! Met twee handen eten, zo hoort het.']],
        [/salade|rauwkost/i, ['Een salade? In een cafetaria? Respect. Of zorgen, ik weet het nog niet.', 'Salade! Ik zeg niks. Ik ben maar een friet.', 'Een salade. Wil je er stiekem friet bij? Ik zeg het tegen niemand.']],
        [/vis|kibbeling|lekkerbek|zalm|tonijn|gamba/i, ['Vis! Gezond, en toch gefrituurd. Het beste van twee werelden.', 'Kibbeling of lekkerbek? Ik ruik de zee al.']],
        [/koffie|thee|cappuccino/i, ['Koffie! Voor na de friet, tegen de middagdip.']],
        [/cola|fanta|sprite|water|ice ?tea|drank|bier|blik|fles|chocomel|fristi|sap/i, ['Goed zo, drinken is belangrijk. Vooral cola.', 'Iets te drinken erbij, slim. Frituur maakt dorstig.', 'Een drankje! Proost. 🥤']],
        [/ijs|shake|sundae|mcflur|softijs/i, ['IJs toe! Jij weet hoe je moet leven.', 'Een milkshake. Dessert is ook een maaltijd.', 'IJs in december? Stoer.']],
        [/broodje/i, ['Een broodje. Netjes. Bijna gezond.', 'Broodje gekozen! Lekker, en je hebt een excuus om "lunch" te zeggen.']],
        [/kip|chicken|nugget|wings|tender/i, ['Kip! Tok tok. Sorry, dat moest even.', 'Kipnuggets: de snack die nooit teleurstelt.', 'Kip uit de frituur. Krokant van buiten, zacht van binnen. Net als ik.']],
        [/family deal|gezinszak|bittergarnituur/i, ['Een flinke bestelling! Ga je delen of doe je alsof?', 'Dat is genoeg voor de hele afdeling. Ga je delen? Ga je delen?!']],
        [/menu|schotel/i, ['Een menu, lekker overzichtelijk. Alles in één keer.', 'Een schotel! Met een vork eten op vrijdag, chic hoor.']],
        [/vega|groente/i, ['Vega! De groenten zijn je dankbaar.', 'Vegetarisch. Mooi! Ik ben trouwens ook vega. Ik ben een aardappel.']]
    ];
    const PRODUCT_ALGEMEEN = ['Goede keuze!', 'Hmm, die ken ik nog niet zo goed. Klinkt lekker.', 'Ik zeg niks. Ik ben een friet, ik oordeel niet.', 'Interessant… heel interessant.', 'Mooi! Die zie ik niet vaak voorbijkomen.', 'Oeh, avontuurlijk.', 'Die heb ik nog nooit van dichtbij gezien. Wauw.', 'Lekker! Denk ik. Ik heb geen tong.'];

    const ZINNEN = {
        categorie: {
            frites: ['Frites! Daar woont mijn familie.', 'Welkom in mijn buurt.', 'Ah, de friet-afdeling. Zeg mijn familie gedag!'],
            snacks: ['Snacks! Het hart van de vrijdag.', 'De snackafdeling. Hier gebeurt het.', 'Snacks! Hier liggen alle legendes.'],
            burgers: ['Burgers. Fancy.', 'Burgers! Even Amerikaans doen.'],
            salades: ['Salades?! Weet de rest van het team hiervan?', 'De salade-hoek. Het is hier altijd zo rustig.'],
            dranken: ['Iets om het weg te spoelen. Verstandig.', 'Dranken! Vergeet niet: frituur maakt dorstig.'],
            sauzen: ['Sauzen! Mijn beste vrienden.', 'Mayo, curry, joppie… zoveel keuze, zo weinig tijd.', 'Sauzen. Hier word ik altijd een beetje emotioneel.'],
            ijs: ['Toetje! Jij denkt vooruit.', 'IJs en shakes. Jij plant je middag goed.'],
            broodjes: ['Broodjes. Voor als je doet alsof je gezond eet.', 'Broodjes! Er zit brood omheen, dus het is lunch.'],
            menu: ["Menu's: voor als je niet wilt kiezen. Ik snap je.", "Menu's! Alles in één keer, lekker efficiënt."],
            actie: ['Acties! Wie houdt er niet van korting?', 'Aanbiedingen! Kijk, dat is slim bestellen.'],
            anders: ['Even rondkijken? Neem je tijd.', 'Ooh, die categorie.', 'Daar kom ik zelden. Wat ligt er allemaal?']
        },
        mandjeLeeg: ['Je mandje is zo leeg als mijn agenda.', 'Leeg mandje… zal ik iets voorstellen? Friet. Ik stel friet voor.', 'Nog niks gekozen? Spannend.', 'Een leeg mandje. Er klinkt zelfs een echo.'],
        mandjeVol: (n, bedrag) => bedrag >= 25
            ? [`€ ${bedrag.toFixed(2).replace('.', ',')}?! Dat is een feestmaal. Trakteer je?`, 'Dat wordt een flinke Tikkie. Ik zeg niks.']
            : n > 10
                ? [`${n} dingen?! Ga je de hele afdeling voeden?`, `${n} stuks. Respect. Of zorgen.`]
                : [`${n} ${n === 1 ? 'ding' : 'dingen'} in je mandje. Prima!`, 'Even checken of alles klopt? Slim.', 'Ziet er goed uit! Vergeet je naam niet.', 'Mooi bonnetje! Ik zou het zo bestellen.'],
        weghalen: ['Toch maar niet? Verstandig. Of laf.', 'Weg ermee! Geen spijt hebben, hè.', 'Hmm, ik zag dat. Ik zeg niks.', 'Bye bye! Het was kort maar fijn.'],
        meer: ['Nog eentje erbij? Ik hou van jouw stijl.', 'Meer! Altijd meer!', 'Dubbel! Een goede snack moet je niet alleen laten.'],
        opties: ['Keuzes, keuzes… Neem gewoon alles. Grapje. Of niet.', 'Zonder zout? Met extra saus? Jij bent de baas.', 'Even goed kiezen. Ik wacht wel.'],
        toegevoegd: ['In je mandje! 🛒', 'Toegevoegd! Goed bezig.', 'Hup, erin. Volgende!'],
        sluiten: ['Toch niet? Geen probleem.', 'Venster dicht. Ik vond het wel gezellig.', 'Klik, weg. Zo snel kan het gaan.'],
        kopieren: ['Gekopieerd! Plakken, betalen, klaar.', 'Netjes gekopieerd. Nu nog betalen, hè. 😉'],
        nietBetaald: ['Toch nog niet betaald? Eerlijk, dat waardeer ik.', 'Oké, terug naar open. Ik hou je in de gaten. 👀'],
        annuleren: ['Annuleren?! Wat is er gebeurd? Was het iets wat ik zei?', 'Zonde! Maar oké, jij weet het beste.'],
        aanpassen: ['Aanpassen! Toch nog iets lekkerders gevonden?', 'Even bijsturen. Slim.'],
        bestellen: ['Spannend! Ik duim met mijn frietvingers.', 'Daar gaat ie! Op naar de frituur.', 'Bestelling de deur uit. Mooi werk.', 'Verstuurd! Nu alleen nog wachten. Het moeilijkste deel.'],
        spelletjes: ['Spelletjes? Moet jij niet werken? 👀', 'Ik zag dat. Ik zeg het tegen niemand… misschien.', 'Even pauze? Ik dek je.', 'Ah, tijd voor wat serieuze ontspanning.', 'Spelletje? Als je baas langsloopt, klik je gewoon op mij.', 'Ik speel ook graag. Maar ik heb geen duimen.'],
        frietSpel: ['Ren, frietje, ren! Dat ben ik ongeveer, maar dan zonder meeuwen.', 'Pas op voor de meeuwen. Ik spreek uit ervaring.', 'Dat frietje in het spel is mijn neef. Zorg goed voor hem!'],
        snackSpel: ['Snackstapelaar! Stapelen zit mij in het bloed. Of in het vet.', 'Pas op voor aangebrande rijen. Daar heb ik nachtmerries van.', 'Succes! Mikken op de top 10, hè.'],
        sneeuwAan: ['Sneeuw! Ik krijg het koud aan mijn puntje.', 'Witte friet… nee wacht, dat is sneeuw.', 'Laat maar liggen, ik bouw straks een sneeuwfriet.', 'Brrr. Gelukkig kom ik net uit de frituur.'],
        sneeuwUit: ['Hè, net nu ik een sneeuwballetje had.', 'De dooi is ingezet. Jammer.', 'Weg sneeuw. Mijn voeten zijn je dankbaar.'],
        stats: ['Stats voor nerds… ik voel me ineens heel gezien.', 'Cijfers! Wie heeft de meeste frikandellen op? Ik weet het al.', 'Grafieken! Ik sta er vast in. Als friet.'],
        afrekenen: ['Betalen: het minst leuke deel van eten.', 'Netjes afrekenen, zo hoort het.', 'Afrekenen! Hoe sneller betaald, hoe blijer de beheerder.'],
        betaald: ['Eerlijk zeggen hè, ik kijk mee!', 'Top! Dan krijg je straks een vinkje.', 'Betaald! Jij bent een held. Een held met friet.'],
        mijn: ['Even checken wat je ook alweer besteld had? Gebeurt de besten.', 'Je bestelling bekijken. Het watertanden mag beginnen.'],
        vorige: ['Gewoontedier! Ik ook, ik ben altijd een friet.', 'Hetzelfde als vorige keer? Waarom ook niet, het was toen ook lekker.', 'Never change a winning snack.'],
        weetNiet: ['Twijfel? Ik help je. Spoiler: het antwoord is friet.', 'Laat het lot maar beslissen. Of mij.', 'Keuzestress? Begrijpelijk, het is ook allemaal zo lekker.'],
        rad: ['Draaien maar! Ik hoop op friet.', 'Het rad beslist. Geen weg terug!'],
        countdown: ['Ja, de klok tikt. Tik, tik, tik. ⏰', 'Nerveus naar de klok kijken helpt niet. Bestellen wel!', 'Ik heb die klok niet gemaakt, hoor. Ik ben maar de boodschapper.'],
        naam: n => [`Aangenaam, ${n}! Ik ben Frits.`, `${n}… mooie naam. Bijna zo mooi als Frits.`, `Hoi ${n}! Ik onthoud je. Nou ja, tot je de pagina ververst.`],
        email: ['Een mailtje bij je betaling. Handig!'],
        zoekLeeg: ['Zoek je iets? Ik ben hier, hoor.'],
        scrollen: ['Je scrolt alsof je iets kwijt bent. Zoeken kan ook, hè. 🔍', 'Wauw, dat is veel scrollen. Weet je wat je zoekt?', 'Scrollen, scrollen… ik word er duizelig van.'],
        deadlineWeg: ['Wegklikken lost het probleem niet op, hè. ⏰', 'Weg met die balk! De tijd loopt wel door, hoor.'],
        zelf: ['Au!', 'Niet porren, ik ben net uit het vet.', 'Hihi, dat kietelt.', 'Ik ben Frits. Frits de Friet. Aangenaam!', 'Wist je dat friet uit België komt? Zeg niet tegen de Belgen dat ik dat zei.', 'Ik ben 100% aardappel. En een beetje vet. Oké, best veel vet.', 'Als je me nog één keer aantikt, word ik een kroket.', 'Ik heb geen armen. Nou ja, wel. Ze zijn gewoon ook friet.', 'Mijn lievelingsfilm? Fries Club. Hij is erg spannend.', 'Ik droom ervan om ooit een patatje oorlog te zijn.', 'Mijn grootste angst? Een meeuw. Mijn tweede grootste angst? Ketchup op mijn hoofd.', 'Ik ben dubbel gebakken. Daarom ben ik zo knapperig.', 'Ken je mijn broer Frans? Frans Friet. Hij woont in Parijs.'],
        klik: ['Klik klik klik. Jij houdt van knoppen.', 'Ooh, wat doet deze?', 'Ik hou je in de gaten. Vriendelijk, hoor.', 'Druk, druk, druk.', 'Wat een klikwerk. Ben je hier vaker?'],
        idle: ['Ben je in slaap gevallen? Ik kan ook snurken: zzz…', 'Ik verveel me. Klik eens wat aan.', 'Weet je wat lekker is? Bestellen. Weet je wat nog lekkerder is? Eten.', 'Psst… de kroketten fluisteren je naam.', 'Ik sta hier al de hele dag. Mijn benen zijn letterlijk aardappel.', 'Als je niks doet, word ik koud. En koude friet is verdrietig.', 'Hallo? Is daar iemand?', 'Even een momentje stilte voor alle frietjes die ons zijn voorgegaan. 🙏', 'Ik oefen mijn dansje. Niet kijken.', 'Weetje: Nederlanders eten zo\'n 30 kilo friet per persoon per jaar. Ik tel ze niet, het is te eng.', 'Raadsel: wat is geel, lang en wacht op jou? Juist. Ik.', 'Ik heb net een mop bedacht. Waarom ging de friet naar de dokter? Hij voelde zich een beetje bakkerig.', 'Ik tel de tegels. Er zijn er 288. Oh nee, dat zijn de producten.', 'Is het hier altijd zo stil? Ik ga zingen. 🎵 Frietjes, frietjes, overaaal…', 'Ik denk erover om een carrière als kroket te beginnen. Wat vind jij?', 'Zit je in een vergadering? Knik maar, dan weet ik genoeg.', 'Kijk eens naar die mooie countdown bovenaan. Die heb ik niet gemaakt, maar ik ben er trots op.', 'Als je mij nodig hebt: ik sta hier. Altijd. Ik kan niet weg.'],
        terug: ['Oh, je bent er weer! Ik dacht al.', 'Welkom terug! Ik heb niks gedaan, echt niet.', 'Daar ben je weer! Ik heb je gemist. Een beetje.', 'Ha, terug van koffie? Of van een vergadering? Ik vraag niks.'],
        groet: ['Hoi! Ik ben Frits de Friet. Ik kijk een beetje mee. 🍟', 'Daar ben je! Zin in frietdag?', 'Goedendag! Frits hier, je persoonlijke snackadviseur.'],
        groetOchtend: ['Goedemorgen! Al ontbeten? Nee? Dan kun je straks extra friet. ☀️', 'Morgen! Vroeg hoor. De frituur is nog aan het opwarmen.'],
        groetMiddag: ['Goedemiddag! Lekker geluncht? Of ben je nog aan het kiezen?'],
        groetAvond: ['Goedenavond! Nog even aan de friet denken voor het slapengaan?', 'Avondje bestellen? Morgen is het misschien vrijdag. Of niet.'],
        groetNacht: ['Wat doe jij hier midden in de nacht?! Ga slapen. 🌙', 'Nachtbraker! Ik zeg het tegen niemand.'],
        slapen: ['Oké, ik ga even weg. Met de 🍟-knop bovenin haal je me terug. 👋', 'Welterusten! Mis je me? De 🍟-knop bovenin maakt me wakker. 😴'],
        wakker: ['Ik ben er weer! Heb je me gemist? 🍟', 'Goeiemorgen! Was ik lang weg?', 'Huh, wat? Is het al vrijdag?']
    };

    // Opmerkingen die passen bij het moment (bij niks doen)
    function zinVoorNu() {
        const nu = new Date();
        const dag = nu.getDay(), uur = nu.getHours();
        const aantal = mandjeAantal();
        const deadline = new Date(nu); deadline.setHours(DEADLINE.uur, DEADLINE.minuut, 0, 0);
        const minutenTot = (deadline - nu) / 60000;
        const dicht = typeof bestellenGesloten !== 'undefined' && bestellenGesloten;
        if (dag === 5 && minutenTot > 0 && minutenTot <= 30 && !dicht) {
            // Net als de countdown: hele minuten naar beneden
            const min = Math.max(1, Math.floor(minutenTot));
            const tijd = `${min} ${min === 1 ? 'minuut' : 'minuten'}`;
            return aantal
                ? `Nog ${tijd} en je mandje is nog niet verstuurd! Op die knop drukken! 🚀`
                : `Nog ${tijd} tot de deadline. Gaan we nog iets bestellen of hoe zit het?`;
        }
        const opties = [];
        if (aantal && !dicht) opties.push('Je mandje staat nog te wachten… het voelt zich een beetje vergeten.', `${aantal} ${aantal === 1 ? 'ding' : 'dingen'} in je mandje en nog niet besteld. Twijfel je?`, 'Je bonnetje is klaar. Nu alleen nog die grote knop. 🚀');
        if (dag === 0 || dag === 6) opties.push('Het is weekend! Wat doe jij hier? 😄', 'Weekend en toch aan de friet denken. Dat noem ik toewijding.', 'In het weekend bestelt niemand. Maar kijken mag altijd.');
        else if (dag === 5 && minutenTot <= 0 && uur < 12) opties.push('Nog even en het is lunchtijd. Ik ruik het al.', 'De bestelling is de deur uit. Nu alleen nog wachten. Tik, tak.', 'Om 12 uur eten! Zet alvast een tafel klaar.');
        else if (dag === 5 && uur >= 12 && uur < 14) opties.push('Smakelijk eten! Of ben je al klaar? Dan even uitbuiken.', 'Hoe was de friet? Eerlijk zeggen, ik kan het hebben.');
        else if (dag === 5 && uur >= 14) opties.push('Na de lunch even een dutje? Ik zeg niks.', 'Frietdag zit erop. Nog maar zeven nachtjes. 😢', 'Vrijdagmiddag! Bijna weekend. Hou vol.');
        else if (dag === 5) opties.push('Het is vrijdag! Frietdag! Heb je al besteld?', 'Vrijdag! Mijn favoriete dag. Raad eens waarom.');
        else {
            const dagen = (5 - dag + 7) % 7;
            opties.push(`Nog ${dagen} ${dagen === 1 ? 'nachtje' : 'nachtjes'} slapen tot frietdag! 🎉`, 'Is het al vrijdag? Nee? Jammer.', 'Alvast een beetje vooruit kijken naar vrijdag? Slim.');
            if (dag === 1) opties.push('Maandag… de langste dag van de week. Gelukkig komt er een vrijdag.');
            if (dag === 4) opties.push('Donderdag! Morgen is het zover. Ik kan bijna niet slapen.', 'Vandaag is het menu bijgewerkt. Even kijken wat er nieuw is? ✨');
        }
        if (uur < 9) opties.push('Zo vroeg al hier? Jij bent echt een liefhebber.');
        if (uur >= 18 || uur < 6) opties.push('Het is al laat. Droom je straks van frikandellen?');
        return Math.random() < 0.55 && opties.length ? pak(opties) : pak(ZINNEN.idle);
    }
    function groetVoorNu() {
        const uur = new Date().getHours();
        if (uur < 6) return pak(ZINNEN.groetNacht);
        if (Math.random() < 0.4) return pak(ZINNEN.groet);
        if (uur < 12) return pak(ZINNEN.groetOchtend);
        if (uur < 18) return pak(ZINNEN.groetMiddag);
        return pak(ZINNEN.groetAvond);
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
        .frits.uit { display: none; }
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
        el.className = 'frits' + (stil ? ' uit' : '');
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
        ballon.querySelector('.frits-stil').addEventListener('click', zetUit);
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
    // Aan en uit: "Stil, Frits" en de knop 🍟 bovenin (id fritsKnop in index.html)
    function zetUit() {
        if (stil) return;
        zeg(pak(ZINNEN.slapen), { voorrang: true, duur: 2500 });
        stil = true;
        schrijf(STIL_SLEUTEL, '1');
        werkKnopBij();
        // Eerst even de oogjes dicht, dan weg
        el.classList.add('slaapt');
        setTimeout(() => { if (stil) { verberg(); el.classList.add('uit'); } el.classList.remove('slaapt'); }, 2600);
    }
    function zetAan() {
        if (!stil) return;
        stil = false;
        schrijf(STIL_SLEUTEL, null);
        el.classList.remove('uit', 'slaapt');
        werkKnopBij();
        laatsteActie = Date.now();
        volgendeIdle = laatsteActie + IDLE_EERST_MS;
        zeg(pak(ZINNEN.wakker), { voorrang: true });
    }
    function werkKnopBij() {
        const knop = document.getElementById('fritsKnop');
        if (!knop) return;
        knop.setAttribute('aria-pressed', String(!stil));
        knop.classList.toggle('frits-knop-uit', stil);
        knop.title = stil ? 'Frits aanzetten' : 'Frits uitzetten';
    }
    window.Frits = { wissel: () => (stil ? zetAan() : zetUit()), aan: () => !stil };

    function klikOpFrits() {
        klikjesOpFrits++;
        zeg(klikjesOpFrits === 7 ? 'Zeven keer! Wil je even rust? Klik op "Stil, Frits" of de 🍟-knop bovenin.' : pak(ZINNEN.zelf), { voorrang: true });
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
        let bedrag = 0;
        try { bedrag = cart.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0); } catch (e) { /* geen mandje */ }
        return pak(n ? ZINNEN.mandjeVol(n, bedrag) : ZINNEN.mandjeLeeg);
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
        ['#sneeuwKnop', () => pak(window.Sneeuw && Sneeuw.aan() ? ZINNEN.sneeuwUit : ZINNEN.sneeuwAan), true],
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
        ['#modalConfirm, [onclick^="kiesVoegToe"]', () => pak(ZINNEN.toegevoegd)],
        ['[onclick^="kopieerBetaal"]', () => pak(ZINNEN.kopieren), true],
        ['#betaalStatus .knop-tekst', () => pak(ZINNEN.nietBetaald), true],
        ['.mijn-acties .gevaar', () => pak(ZINNEN.annuleren), true],
        ['.mijn-acties .knop-klein', () => pak(ZINNEN.aanpassen), true],
        ['[onclick^="startRad"], [onclick^="draaiRad"]', () => pak(ZINNEN.rad), true],
        ['#besteltimer', () => pak(ZINNEN.countdown), true],
        ['.modal-sluit, .btn-cancel, [onclick^="sluit"]', () => Math.random() < 0.4 ? pak(ZINNEN.sluiten) : null],
        ['.modal-content label', () => Math.random() < 0.2 ? pak(ZINNEN.opties) : null],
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
        if (e.target.id === 'emailInput' && e.target.value.includes('@') && Math.random() < 0.5) zeg(pak(ZINNEN.email));
    }

    // Heel veel scrollen in korte tijd? Dan zegt hij er iets van (hooguit eens per twee minuten)
    let scrollTotaal = 0, scrollStart = 0, vorigeScrollY = scrollY, scrollGezegd = 0;
    function bijScrollen() {
        const nu = Date.now();
        if (nu - scrollStart > 20000) { scrollStart = nu; scrollTotaal = 0; }
        scrollTotaal += Math.abs(scrollY - vorigeScrollY);
        vorigeScrollY = scrollY;
        // Alleen als hij het ook echt zegt (niet tijdens de pauze na een andere opmerking) telt de wachttijd
        if (!stil && scrollTotaal > 5000 && nu - scrollGezegd > 120000 && zeg(pak(ZINNEN.scrollen))) {
            scrollGezegd = nu; scrollTotaal = 0;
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
        document.addEventListener('scroll', bijScrollen, { passive: true });
        setInterval(controleerIdle, 5000);
        setInterval(controleerPlek, 400);
        werkKnopBij();
        controleerPlek();
        // Eén keer per dag een begroeting
        if (!stil && lees(GROET_SLEUTEL) !== vandaag()) {
            schrijf(GROET_SLEUTEL, vandaag());
            setTimeout(() => zeg(groetVoorNu(), { voorrang: true }), 2500);
        }
        if (rustig()) el.classList.add('rustig');
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
