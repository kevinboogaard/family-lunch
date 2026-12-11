/* Sneeuw voor de Family Vrijdag Bestel-App.
 * Vlokken vallen over de pagina en blijven onderaan het scherm liggen als een
 * groeiende sneeuwlaag. De laag wordt bewaard, dus na verversen ligt hij er nog.
 * Aan/uit met de ❄️ knop (#sneeuwKnop); de keuze wordt onthouden.
 */
(function () {
    'use strict';

    const AAN_SLEUTEL = 'familySneeuw';          // '1' = aan, '0' = uit, leeg = standaard
    const LAAG_SLEUTEL = 'familySneeuwLaag';     // bewaarde sneeuwlaag
    const LAAG_HOUDBAAR_MS = 6 * 60 * 60 * 1000; // na 6 uur is de oude laag gesmolten
    const KOLOM = 4;                             // breedte van een kolom in de sneeuwlaag (px)
    const PUNTEN_BEWAREN = 120;                  // zoveel punten van de laag worden bewaard

    function lees(sleutel) { try { return localStorage.getItem(sleutel); } catch (e) { return null; } }
    function schrijf(sleutel, waarde) {
        try { waarde === null ? localStorage.removeItem(sleutel) : localStorage.setItem(sleutel, waarde); } catch (e) { /* privémodus */ }
    }

    // Standaard: aan in december en januari, tenzij iemand minder beweging wil.
    function standaardAan() {
        const maand = new Date().getMonth();
        const rustig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        return !rustig && (maand === 11 || maand === 0);
    }
    const keuze = lees(AAN_SLEUTEL);
    let aan = keuze === null ? standaardAan() : keuze === '1';

    const canvas = document.createElement('canvas');
    canvas.className = 'sneeuw-doek';
    canvas.setAttribute('aria-hidden', 'true');
    const stijl = document.createElement('style');
    stijl.textContent = `
        .sneeuw-doek { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 790; pointer-events: none; }
        body.sneeuw-aan { padding-bottom: 56px; }
        #sneeuwKnop.sneeuw-knop-uit { opacity: 0.55; }
        #sneeuwKnop.sneeuw-knop-uit::after { content: ' uit'; font-size: 12px; color: var(--muted, #aaa); }
    `;
    document.head.appendChild(stijl);
    const ctx = canvas.getContext('2d');

    let breedte = 0, hoogte = 0, schaal = 1;
    let maxLaag = 48;          // hoogste stand van de sneeuwlaag (px)
    let laag = [];             // hoogte van de sneeuw per kolom
    let vlokken = [];
    let wind = 0, windDoel = 0, muisWind = 0;
    let vorigeMuisX = null, vorigeMuisTijd = 0;
    let bezig = false, vorigeTijd = 0, smelten = false;
    let laatstBewaard = 0;

    function aantalVlokken() { return Math.round(Math.min(160, Math.max(45, breedte / 9))); }

    function nieuweVlok(bovenaan) {
        const r = Math.random() < 0.15 ? 2.6 + Math.random() * 1.6 : 1 + Math.random() * 1.8;
        return {
            x: Math.random() * breedte,
            y: bovenaan ? -10 - Math.random() * 40 : Math.random() * hoogte,
            r,
            val: 28 + r * 16 + Math.random() * 18,    // px per seconde
            fase: Math.random() * Math.PI * 2,
            zwaai: 0.6 + Math.random() * 1.2,
            alfa: 0.55 + Math.random() * 0.45
        };
    }

    function maatZetten() {
        const oudeLaag = laag.slice();
        breedte = window.innerWidth;
        hoogte = window.innerHeight;
        schaal = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(breedte * schaal);
        canvas.height = Math.round(hoogte * schaal);
        ctx.setTransform(schaal, 0, 0, schaal, 0, 0);
        maxLaag = breedte < 720 ? 34 : 48;
        const kolommen = Math.ceil(breedte / KOLOM) + 1;
        laag = herbemonster(oudeLaag, kolommen).map(h => Math.min(h, maxLaag));
        const doel = aantalVlokken();
        while (vlokken.length < doel) vlokken.push(nieuweVlok(false));
        vlokken.length = doel;
    }

    function herbemonster(bron, aantal) {
        if (!bron.length) return new Array(aantal).fill(0);
        const uit = new Array(aantal);
        for (let i = 0; i < aantal; i++) {
            const p = (i / Math.max(1, aantal - 1)) * (bron.length - 1);
            const a = Math.floor(p), b = Math.min(bron.length - 1, a + 1);
            uit[i] = bron[a] + (bron[b] - bron[a]) * (p - a);
        }
        return uit;
    }

    // Een vlok landt: een bergje sneeuw rond de kolom erbij.
    function landen(x, r) {
        const midden = Math.round(x / KOLOM);
        const bij = r * r * 0.55;
        for (let d = -3; d <= 3; d++) {
            const i = midden + d;
            if (i < 0 || i >= laag.length) continue;
            const gewicht = Math.exp(-(d * d) / 4);
            laag[i] = Math.min(maxLaag, laag[i] + bij * gewicht);
        }
    }

    // Sneeuw glijdt af als een helling te steil wordt, dus geen spijkers.
    function uitzakken() {
        const steilst = 1.6;
        for (let ronde = 0; ronde < 2; ronde++) {
            for (let i = 0; i < laag.length - 1; i++) {
                const verschil = laag[i] - laag[i + 1];
                if (Math.abs(verschil) > steilst) {
                    const verplaats = (Math.abs(verschil) - steilst) / 2 * Math.sign(verschil);
                    laag[i] -= verplaats;
                    laag[i + 1] += verplaats;
                }
            }
        }
    }

    function hoogteOp(x) {
        const i = Math.max(0, Math.min(laag.length - 1, Math.round(x / KOLOM)));
        return laag[i];
    }

    function stap(dt, tijd) {
        // Venster (nog) zonder maat, bijv. verborgen tabblad: niets laten landen.
        if (hoogte < 120 || breedte < 120) return true;
        // Wind draait langzaam bij, muisbewegingen geven een zuchtje extra.
        if (Math.random() < dt * 0.15) windDoel = (Math.random() - 0.5) * 40;
        wind += (windDoel - wind) * Math.min(1, dt * 0.5);
        muisWind *= Math.pow(0.08, dt);

        for (const v of vlokken) {
            if (v.weg) continue;
            v.y += v.val * dt;
            v.x += (wind + muisWind * (v.r / 2.5) + Math.sin(tijd / 1000 * v.zwaai + v.fase) * 14) * dt;
            if (v.x < -10) v.x += breedte + 20;
            if (v.x > breedte + 10) v.x -= breedte + 20;
            const grond = hoogte - hoogteOp(v.x);
            if (v.y + v.r >= grond) {
                if (!smelten && v.x >= 0 && v.x <= breedte) landen(v.x, v.r);
                if (aan && !smelten) Object.assign(v, nieuweVlok(true));
                else v.weg = true;
            }
        }
        uitzakken();

        if (smelten) {
            let over = 0;
            for (let i = 0; i < laag.length; i++) {
                laag[i] = Math.max(0, laag[i] - dt * (18 + laag[i] * 0.8));
                over += laag[i];
            }
            return over > 0.5 || vlokken.some(v => !v.weg);
        }
        return true;
    }

    function tekenLaag() {
        if (!laag.some(h => h > 0.3)) return;
        const verloop = ctx.createLinearGradient(0, hoogte - maxLaag, 0, hoogte);
        verloop.addColorStop(0, '#ffffff');
        verloop.addColorStop(1, '#dbe7ff');
        ctx.beginPath();
        ctx.moveTo(0, hoogte);
        for (let i = 0; i < laag.length; i++) ctx.lineTo(i * KOLOM, hoogte - laag[i]);
        ctx.lineTo(breedte, hoogte);
        ctx.closePath();
        ctx.shadowColor = 'rgba(160, 190, 255, 0.55)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = verloop;
        ctx.fill();
        ctx.shadowBlur = 0;
        // Een randje licht bovenop de laag
        ctx.beginPath();
        for (let i = 0; i < laag.length; i++) {
            const y = hoogte - laag[i] + 1.5;
            i ? ctx.lineTo(i * KOLOM, y) : ctx.moveTo(0, y);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    function teken() {
        ctx.clearRect(0, 0, breedte, hoogte);
        ctx.fillStyle = '#ffffff';
        for (const v of vlokken) {
            if (v.weg) continue;
            ctx.globalAlpha = v.alfa;
            ctx.beginPath();
            ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        tekenLaag();
    }

    function lus(tijd) {
        if (!bezig) return;
        const dt = Math.min(0.05, (tijd - (vorigeTijd || tijd)) / 1000);
        vorigeTijd = tijd;
        const doorgaan = stap(dt, tijd);
        teken();
        if (tijd - laatstBewaard > 3000) { bewaarLaag(); laatstBewaard = tijd; }
        if (!doorgaan) { stop(); return; }
        requestAnimationFrame(lus);
    }

    function bewaarLaag() {
        if (!laag.length) return;
        const punten = herbemonster(laag, PUNTEN_BEWAREN).map(h => Math.round(h / maxLaag * 100));
        if (!punten.some(p => p > 0)) { schrijf(LAAG_SLEUTEL, null); return; }
        schrijf(LAAG_SLEUTEL, JSON.stringify({ t: Date.now(), p: punten }));
    }

    function laadLaag() {
        try {
            const data = JSON.parse(lees(LAAG_SLEUTEL) || 'null');
            if (!data || !Array.isArray(data.p) || Date.now() - data.t > LAAG_HOUDBAAR_MS) return;
            laag = herbemonster(data.p.map(p => Math.max(0, Math.min(100, +p || 0)) / 100 * maxLaag), laag.length);
        } catch (e) { /* kapotte data: gewoon opnieuw beginnen */ }
    }

    function start() {
        smelten = false;
        if (!canvas.isConnected) document.body.appendChild(canvas);
        document.body.classList.add('sneeuw-aan');
        maatZetten();
        for (const v of vlokken) if (v.weg) Object.assign(v, nieuweVlok(true));
        if (!bezig) { bezig = true; vorigeTijd = 0; requestAnimationFrame(lus); }
    }

    function stop() {
        bezig = false;
        canvas.remove();
        document.body.classList.remove('sneeuw-aan');
        laag = laag.map(() => 0);
        vlokken = [];
        schrijf(LAAG_SLEUTEL, null);
    }

    function werkKnopBij() {
        const knop = document.getElementById('sneeuwKnop');
        if (!knop) return;
        knop.classList.toggle('sneeuw-knop-uit', !aan);
        knop.setAttribute('aria-pressed', String(aan));
        knop.title = aan ? 'Sneeuw uitzetten' : 'Sneeuw aanzetten';
    }

    function zetAan() {
        aan = true;
        schrijf(AAN_SLEUTEL, '1');
        werkKnopBij();
        start();
    }

    function zetUit() {
        aan = false;
        schrijf(AAN_SLEUTEL, '0');
        werkKnopBij();
        if (bezig) smelten = true;   // laag smelt weg, vallende vlokken vallen nog uit beeld
        else stop();
    }

    window.addEventListener('resize', () => { if (bezig) maatZetten(); });
    window.addEventListener('pointermove', e => {
        const nu = performance.now();
        if (vorigeMuisX !== null && nu - vorigeMuisTijd < 100) {
            const snelheid = (e.clientX - vorigeMuisX) / Math.max(1, nu - vorigeMuisTijd) * 1000;
            muisWind = Math.max(-160, Math.min(160, muisWind * 0.7 + snelheid * 0.08));
        }
        vorigeMuisX = e.clientX;
        vorigeMuisTijd = nu;
    }, { passive: true });
    window.addEventListener('pagehide', bewaarLaag);
    document.addEventListener('visibilitychange', () => { if (document.hidden) bewaarLaag(); });

    window.Sneeuw = { wissel: () => (aan ? zetUit() : zetAan()), aan: () => aan };

    werkKnopBij();
    if (aan) {
        breedte = window.innerWidth;
        maxLaag = breedte < 720 ? 34 : 48;
        laag = new Array(Math.ceil(breedte / KOLOM) + 1).fill(0);
        laadLaag();
        start();
    }
})();
