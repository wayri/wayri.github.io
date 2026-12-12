(() => {
    'use strict';
    const byId = id => document.getElementById('lm358-' + id);
    const form = byId('form');
    const sdk = byId('sdk');
    const status = byId('status');
    const initialPage = document.documentElement.cloneNode(true);
    const fields = Object.fromEntries([...form.elements].map(field => [field.name, field]));
    const modes = {
        noninverting: { name: 'Non-inverting amplifier', formula: 'Vout = Vin × (1 + RF / RG)' },
        inverting: { name: 'Biased inverting amplifier', formula: 'Vout = Vref + (Vref − Vin) × RF / RIN' },
        follower: { name: 'Voltage follower', formula: 'Vout = Vin' }
    };
    const project = 'LM358';
    const filename = project + '.kicad_sch';
    const fmt = n => Number(n.toPrecision(5)).toString();
    const quote = value => JSON.stringify(String(value));
    const font = '(effects (font (size 1.27 1.27)))';
    const stroke = '(stroke (width 0) (type default))';
    function calculate(state) {
        const ratio = state.feedback / state.resistance;
        const gain = state.mode === 'follower' ? 1 : state.mode === 'inverting' ? -ratio : 1 + ratio;
        const inverting = state.mode === 'inverting';
        const output = inverting ? state.reference + gain * (state.input - state.reference) : gain * state.input;
        const commonMode = inverting ? state.reference : state.input;
        const warnings = [];
        if (commonMode > state.supply - 1.5) warnings.push('Input common-mode range exceeded.');
        if (output < 0 || output > state.supply - 2) warnings.push('Ideal output is outside the illustrative swing range.');
        return { gain, output, warning: warnings.join(' ') || 'Inside the illustrative headroom limits.' };
    }

    function makeSchematic(state, result) {
        let index = 0;
        const uuid = () => quote('9a033c08-93f0-47ca-883f-' + (++index).toString(16).padStart(12, '0'));
        const root = uuid();
        const line = (...points) => '(polyline (pts ' + points.map(([x, y]) => '(xy ' + x + ' ' + y + ')').join(' ') + ') ' + stroke + ' (fill (type none)))';
        const pin = (type, x, y, angle, length, name, number) =>
            '(pin ' + type + ' line (at ' + [x, y, angle].join(' ') + ') (length ' + length + ') (name ' + quote(name) + ' ' + font + ') (number ' + quote(number) + ' ' + font + '))';
        const ampPins = [
            pin('input', -8, 3, 0, 4, '−', 2), pin('input', -8, -3, 0, 4, '+', 3),
            pin('output', 8, 0, 180, 4, 'OUT', 1), pin('power_in', -1, 8, 270, 4.5, 'V+', 8),
            pin('power_in', -1, -8, 90, 4.5, 'V−', 4)
        ].join(' ');
        const library = '(lib_symbols (symbol "Lab:LM358_Channel" (pin_numbers (hide yes)) (pin_names (hide yes)) (in_bom yes) (on_board yes)' +
            '(symbol "LM358_Channel_0_1" ' + line([-4, 5.6], [-4, -5.6], [4, 0], [-4, 5.6]) + line([-3.25, 3], [-1.75, 3]) +
            line([-3.25, -3], [-1.75, -3]) + line([-2.5, -3.75], [-2.5, -2.25]) + ') (symbol "LM358_Channel_1_1" ' + ampPins + '))' +
            '(symbol "Lab:R" (pin_numbers (hide yes)) (pin_names (hide yes)) (in_bom yes) (on_board yes)' +
            '(symbol "R_0_1" (rectangle (start -3 1) (end 3 -1) ' + stroke + ' (fill (type none)))) (symbol "R_1_1" ' +
            pin('passive', -5, 0, 0, 2, '', 1) + pin('passive', 5, 0, 180, 2, '', 2) + ')))';
        const symbol = (id, ref, value, x, y, refY, valueY) =>
            '(symbol (lib_id ' + quote('Lab:' + id) + ') (at ' + x + ' ' + y + ' 0) (unit 1) (in_bom yes) (on_board yes) (dnp no) (uuid ' + uuid() + ')' +
            '(property "Reference" ' + quote(ref) + ' (at ' + x + ' ' + refY + ' 0) ' + font + ')' +
            '(property "Value" ' + quote(value) + ' (at ' + x + ' ' + valueY + ' 0) ' + font + ')' +
            '(instances (project "LM358" (path ' + quote('/' + JSON.parse(root)) + ' (reference ' + quote(ref) + ') (unit 1)))))';
        const wire = (x1, y1, x2, y2) => '(wire (pts (xy ' + [x1, y1].join(' ') + ') (xy ' + [x2, y2].join(' ') + ')) ' + stroke + '(uuid ' + uuid() + '))';
        const label = (value, x, y) => '(label ' + quote(value) + ' (at ' + x + ' ' + y + ' 0) (effects (font (size 1.27 1.27)) (justify left bottom)) (uuid ' + uuid() + '))';
        const junction = (x, y) => '(junction (at ' + x + ' ' + y + ') (diameter 0) (color 0 0 0 0) (uuid ' + uuid() + '))';
        const note = (value, x, y) => '(text ' + quote(value) + ' (at ' + x + ' ' + y + ' 0) (effects (font (size 1.27 1.27)) (justify left)) (uuid ' + uuid() + '))';

        const inverting = state.mode === 'inverting';
        const follower = state.mode === 'follower';
        const parts = [
            symbol('LM358_Channel', 'U1', 'LM358', 135, 101, 93.5, 111),
            wire(143, 101, 149, 101), wire(149, 101, 158, 101), junction(149, 101), label('VOUT', 158, 101),
            wire(134, 93, 134, 90), label('VCC', 134, 90), wire(134, 109, 134, 115), label('GND', 134, 115),
            wire(100, 104, 127, 104), label(inverting ? 'VREF' : 'VIN', 100, 104),
            wire(119, 98, 127, 98), wire(119, 98, 119, 86), wire(149, 86, 149, 101)
        ];
        if (follower) parts.push(wire(119, 86, 149, 86));
        else parts.push(
            symbol('R', 'R2', fmt(state.feedback) + 'k', 140, 86, 82, 84),
            wire(119, 86, 135, 86), wire(145, 86, 149, 86),
            symbol('R', 'R1', fmt(state.resistance) + 'k', 109, 98, 94, 96),
            wire(100, 98, 104, 98), label(inverting ? 'VIN' : 'GND', 100, 98),
            wire(114, 98, 119, 98), junction(119, 98)
        );
        parts.push(
            note('VCC ' + fmt(state.supply) + ' V  |  VIN ' + fmt(state.input) + ' V' +
                (inverting ? '  |  VREF ' + fmt(state.reference) + ' V' : ''), 100, 119),
            note('Ideal VOUT ' + fmt(result.output) + ' V  |  Gain ' + fmt(result.gain) + ' V/V', 100, 122)
        );
        return '(kicad_sch (version 20250114) (generator "eeschema") (uuid ' + root + ') (paper "A4")' +
            '(title_block (title ' + quote(modes[state.mode].name) + '))' + library + '\n' + parts.join('\n') + '\n)';
    }

    function readState() {
        const state = { mode: fields.mode.value };
        for (const field of Object.values(fields)) {
            if (field.type === 'number') state[field.name] = field.valueAsNumber;
        }
        return state;
    }

    const initial = JSON.parse(byId('state').textContent);
    for (const [key, value] of Object.entries(initial)) {
        if (Object.hasOwn(fields, key) && (key === 'mode' ? Object.hasOwn(modes, value) : Number.isFinite(value))) {
            fields[key].value = String(value);
        }
    }

    const viewer = window.KiCadWebView && new KiCadWebView.Viewer(byId('viewer'), {
        theme: matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
        inspectOnSelect: true
    });
    let latest;
    let shownMode;
    let pending;
    let rendering = false;
    async function paint() {
        rendering = true;
        try {
            while (pending) {
                const current = pending;
                pending = null;
                const camera = current.state.mode === shownMode ? viewer.getCamera() : null;
                if (!await viewer.loadFiles([{path: filename, source: current.source}], {view: 'schematic'})) {
                    throw new Error('The schematic did not load.');
                }
                if (camera) viewer.setCamera(camera);
                else viewer.fit();
                shownMode = current.state.mode;
                status.textContent = 'KiCad WebView · ' + modes[shownMode].name;
            }
        } catch (error) {
            status.textContent = 'Schematic preview unavailable. ' + error.message;
        } finally {
            rendering = false;
        }
    }

    function refresh() {
        const mode = fields.mode.value;
        for (const label of form.querySelectorAll('[data-resistor], [data-reference]')) {
            const visible = label.hasAttribute('data-reference') ? mode === 'inverting' : mode !== 'follower';
            label.hidden = !visible;
            label.querySelector('input').disabled = !visible;
        }
        byId('resistor-label').textContent = mode === 'inverting' ? 'IN' : 'G';
        if (!form.checkValidity()) {
            latest = pending = null;
            byId('gain').textContent = byId('output').textContent = '—';
            byId('limit').textContent = 'Enter values within the indicated input ranges.';
            byId('source').disabled = true;
            byId('share').disabled = true;
            return;
        }
        const state = readState();
        const result = calculate(state);
        byId('gain').textContent = fmt(result.gain) + ' V/V';
        byId('output').textContent = fmt(result.output) + ' V';
        byId('formula').textContent = modes[mode].formula;
        byId('limit').textContent = result.warning;
        latest = {state, source: makeSchematic(state, result)};
        byId('source').disabled = false;
        byId('share').disabled = !sdk.src;
        if (!viewer) {
            status.textContent = 'The calculator is ready. KiCad WebView could not load.';
            return;
        }
        pending = latest;
        if (!rendering) {
            rendering = true;
            requestAnimationFrame(paint);
        }
    }

    function download(name, contents, type) {
        const url = URL.createObjectURL(new Blob([contents], {type}));
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = name;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    async function share() {
        if (!latest || !sdk.src) return;
        const snapshot = latest;
        const button = byId('share');
        button.disabled = true;
        try {
            const files = ['kicad-webview.min.js', 'LICENSE', 'THIRD-PARTY-NOTICES.md', 'THREE-LICENSE', 'FZSTD-LICENSE', 'SPIKE-ENGINE-NOTICE.md'];
            const contents = await Promise.all(files.map(async name => {
                const response = await fetch(new URL(name, sdk.src));
                if (!response.ok) throw new Error(name + ' is unavailable.');
                return response.text();
            }));
            const [script, ...notices] = contents;
            const html = initialPage.cloneNode(true);
            const offlineSdk = html.querySelector('#lm358-sdk');
            offlineSdk.removeAttribute('src');
            // Encode the bundle so embedded HTML or literal script terminators stay inert.
            const bytes = new TextEncoder().encode(script);
            let binary = '';
            for (let offset = 0; offset < bytes.length; offset += 32768) {
                binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
            }
            offlineSdk.textContent = 'document.currentScript.after(Object.assign(document.createElement("script"),{textContent:new TextDecoder().decode(Uint8Array.from(atob("' +
                btoa(binary) + '"),c=>c.charCodeAt(0)))}));';
            html.querySelector('#lm358-state').textContent = JSON.stringify(snapshot.state);
            html.querySelector('#lm358-share').hidden = true;
            const csp = document.createElement('meta');
            csp.httpEquiv = 'Content-Security-Policy';
            csp.content = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'";
            html.querySelector('meta[charset]').after(csp);
            const credits = document.createElement('details');
            const heading = document.createElement('summary');
            heading.textContent = 'KiCad WebView license and notices';
            const text = document.createElement('pre');
            text.style.whiteSpace = 'pre-wrap';
            text.textContent = notices.join('\n\n');
            credits.append(heading, text);
            html.querySelector('footer').append(credits);
            download('LM358-' + snapshot.state.mode + '.html', '<!doctype html>\n' + html.outerHTML, 'text/html;charset=utf-8');
        } catch (error) {
            status.textContent = 'HTML export failed. ' + error.message;
        } finally {
            button.disabled = !latest;
        }
    }

    byId('source').addEventListener('click', () => {
        if (latest) download(filename, latest.source, 'text/plain;charset=utf-8');
    });
    byId('share').addEventListener('click', share);
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', refresh);
    refresh();
})();
