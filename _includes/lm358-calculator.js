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
        follower: { name: 'Voltage follower', formula: 'Vout = Vin' },
        summer: { name: 'Biased weighted summer', formula: 'Vout = Vref − RF[(VA − Vref)/RA + (VB − Vref)/RB]' },
        lowpass: { name: 'Active low-pass filter', formula: '|Av| = (RF / RIN) / √(1 + (f / fc)²)' },
        difference: { name: 'Difference amplifier', formula: 'Vout = (RF / RIN) × (VB − VA), matched ratios' },
        cascade: { name: 'Two-stage amplifier', formula: 'Av = (1 + RF1 / RG1) × (1 + RF2 / RG2)' }
    };
    const circuits = circuitModels();
    const originalNotes = byId('notes').querySelector('p').cloneNode(true);
    const saved = new Map();
    let active;
    const filename = mode => (circuits[mode]?.chip.toUpperCase() || (circuits[mode] ? 'RC' : 'LM358')) + '-' + mode;
    const groups = new Map();
    for (const [key, model] of Object.entries(circuits)) {
        if (!groups.has(model.group)) {
            const group = document.createElement('optgroup');
            group.label = model.group;
            fields.mode.append(group);
            groups.set(model.group, group);
        }
        groups.get(model.group).append(new Option(model.name, key));
        modes[key] = model;
    }

    function configure(mode) {
        const spec = circuits[mode];
        byId('amp').hidden = !!spec;
        for (const input of byId('amp').querySelectorAll('input')) input.disabled = !!spec;
        const box = byId('extra');
        box.hidden = !spec;
        box.replaceChildren();
        active = mode;
        const notes = byId('notes');
        notes.querySelector('p').replaceWith(originalNotes.cloneNode(true));
        if (!spec) return;
        const info = notes.querySelector('p');
        info.textContent = spec.assumptions + ' ';
        if (spec.chip) {
            const link = document.createElement('a');
            link.href = 'https://www.ti.com/lit/ds/symlink/' + spec.chip + '.pdf';
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = 'TI ' + spec.chip.toUpperCase() + ' datasheet';
            info.append(link);
        }
        const values = saved.get(mode) || {};
        for (const [name, config] of Object.entries(spec.fields)) {
            const label = document.createElement('label');
            const input = document.createElement(config.options ? 'select' : 'input');
            input.name = name;
            if (config.options) {
                for (const [key, title] of Object.entries(config.options)) input.append(new Option(title, key));
            } else {
                Object.assign(input, {type:'number', step:'any', min:config.min, max:config.max, required:true});
                input.title = config.min + ' – ' + config.max;
            }
            input.value = values[name] ?? config.value;
            label.append(config.label, input);
            box.append(label);
        }
    }
    const fmt = n => Number(n.toPrecision(5)).toString();
    const quote = value => JSON.stringify(String(value));
    const font = '(effects (font (size 1.27 1.27)))';
    const stroke = '(stroke (width 0) (type default))';
    function calculate(state) {
        const ratio = state.feedback / state.resistance;
        let gain = 1 + ratio;
        let output = gain * state.input;
        let commonMode = state.input;
        let minimum = output;
        let maximum = output;
        let detail = '';
        const filter = state.mode === 'lowpass';
        switch (state.mode) {
        case 'follower':
            gain = 1;
            output = state.input;
            break;
        case 'inverting':
        case 'summer':
            gain = -ratio;
            commonMode = state.reference;
            output = state.reference + gain * (state.input - state.reference);
            if (state.mode === 'summer') {
                const gainB = -state.feedback / state.inputResistanceB;
                output += gainB * (state.inputB - state.reference);
                detail = 'Input B gain ' + fmt(gainB) + ' V/V';
            }
            break;
        case 'lowpass': {
            const cutoff = 1 / (2 * Math.PI * state.feedback * 1000 * state.capacitance * 1e-9);
            const normalized = state.frequency / cutoff;
            gain = ratio / Math.hypot(1, normalized);
            commonMode = state.reference;
            output = gain * state.input;
            minimum = state.reference - output;
            maximum = state.reference + output;
            detail = 'Cutoff ' + fmt(cutoff) + ' Hz · phase +' + fmt(180 - Math.atan(normalized) * 180 / Math.PI) + '° (output relative to input)';
            break;
        }
        case 'difference':
            gain = ratio;
            output = gain * (state.inputB - state.input);
            commonMode = state.inputB * ratio / (1 + ratio);
            break;
        case 'cascade': {
            const intermediate = output;
            const gain2 = 1 + state.feedback2 / state.resistance2;
            gain *= gain2;
            output = gain * state.input;
            commonMode = Math.max(state.input, intermediate);
            detail = 'Stage 1 output ' + fmt(intermediate) + ' V · stage 2 gain ' + fmt(gain2) + ' V/V';
            break;
        }
        }
        if (!filter) minimum = maximum = output;
        const warnings = [];
        if (commonMode > state.supply - 1.5) warnings.push('Input common-mode range exceeded.');
        if (minimum < 0 || maximum > state.supply - 2) warnings.push('Ideal output is outside the illustrative swing range.');
        return { gain, output, detail, filter, warning: warnings.join(' ') || 'Inside the illustrative headroom limits.' };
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
            pin('passive', -5, 0, 0, 2, '', 1) + pin('passive', 5, 0, 180, 2, '', 2) + '))' +
            '(symbol "Lab:C" (pin_numbers (hide yes)) (pin_names (hide yes)) (in_bom yes) (on_board yes)' +
            '(symbol "C_0_1" ' + line([-1, -2], [-1, 2]) + line([1, -2], [1, 2]) + ') (symbol "C_1_1" ' +
            pin('passive', -5, 0, 0, 4, '', 1) + pin('passive', 5, 0, 180, 4, '', 2) + ')))';
        const symbol = (id, ref, value, x, y, refY, valueY) =>
            '(symbol (lib_id ' + quote('Lab:' + id) + ') (at ' + x + ' ' + y + ' 0) (unit 1) (in_bom yes) (on_board yes) (dnp no) (uuid ' + uuid() + ')' +
            '(property "Reference" ' + quote(ref) + ' (at ' + x + ' ' + refY + ' 0) ' + font + ')' +
            '(property "Value" ' + quote(value) + ' (at ' + x + ' ' + valueY + ' 0) ' + font + ')' +
            '(instances (project ' + quote(filename(state.mode)) + ' (path ' + quote('/' + JSON.parse(root)) + ' (reference ' + quote(ref) + ') (unit 1)))))';
        const wire = (x1, y1, x2, y2) => '(wire (pts (xy ' + [x1, y1].join(' ') + ') (xy ' + [x2, y2].join(' ') + ')) ' + stroke + '(uuid ' + uuid() + '))';
        const label = (value, x, y) => '(label ' + quote(value) + ' (at ' + x + ' ' + y + ' 0) (effects (font (size 1.27 1.27)) (justify left bottom)) (uuid ' + uuid() + '))';
        const junction = (x, y) => '(junction (at ' + x + ' ' + y + ') (diameter 0) (color 0 0 0 0) (uuid ' + uuid() + '))';
        const note = (value, x, y) => '(text ' + quote(value) + ' (at ' + x + ' ' + y + ' 0) (effects (font (size 1.27 1.27)) (justify left)) (uuid ' + uuid() + '))';

        if (circuits[state.mode]) return circuitSheet(circuits[state.mode], result,
            {uuid,root,line,pin,library,symbol,wire,label,note,junction,quote,stroke});
        const {mode} = state;
        const biased = ['inverting', 'summer', 'lowpass'].includes(mode);
        const secondStage = mode === 'cascade';
        const parts = [];
        function stage({x, ref, input, output, feedback, resistance, feedbackRef, gainRef}) {
            const horizontal = (x1, y1, x2, y2) => wire(x + x1, y1, x + x2, y2);
            const tag = (name, offset, y) => label(name, x + offset, y);
            parts.push(
                symbol('LM358_Channel', ref, 'LM358', x + 135, 101, 92, 111),
                horizontal(143, 101, 149, 101), horizontal(149, 101, 158, 101), junction(x + 149, 101), tag(output, 158, 101),
                horizontal(134, 93, 134, 90), tag('VCC', 134, 90), horizontal(134, 109, 134, 115), tag('GND', 134, 115),
                horizontal(119, 98, 127, 98), horizontal(119, 98, 119, 86), horizontal(149, 86, 149, 101)
            );
            if (mode === 'difference') parts.push(
                horizontal(100, 104, 104, 104), tag('VB', 100, 104),
                symbol('R', 'R3', fmt(resistance) + 'k', 109, 104, 106, 108),
                horizontal(114, 104, 127, 104), junction(119, 104), horizontal(119, 104, 119, 117),
                horizontal(119, 117, 125, 117), symbol('R', 'R4', fmt(feedback) + 'k', 130, 117, 120, 122),
                horizontal(135, 117, 146, 117), tag('GND', 146, 117)
            );
            else parts.push(horizontal(100, 104, 127, 104), tag(input, 100, 104));
            if (mode === 'follower') parts.push(horizontal(119, 86, 149, 86));
            else parts.push(
                symbol('R', feedbackRef, fmt(feedback) + 'k', x + 140, 86, 82, 84),
                horizontal(119, 86, 135, 86), horizontal(145, 86, 149, 86),
                symbol('R', gainRef, fmt(resistance) + 'k', x + 109, 98, 94, 96),
                horizontal(100, 98, 104, 98),
                tag(mode === 'lowpass' ? 'VIN_AC' : ['summer', 'difference'].includes(mode) ? 'VA' : biased ? 'VIN' : 'GND', 100, 98),
                horizontal(114, 98, 119, 98), junction(x + 119, 98)
            );
        }
        stage({x: 0, ref: 'U1', input: biased ? 'VREF' : 'VIN', output: secondStage ? 'MID' : 'VOUT',
            feedback: state.feedback, resistance: state.resistance, feedbackRef: 'R2', gainRef: 'R1'});
        if (secondStage) stage({x: 75, ref: 'U2', input: 'MID', output: 'VOUT',
            feedback: state.feedback2, resistance: state.resistance2, feedbackRef: 'R4', gainRef: 'R3'});
        if (mode === 'summer') parts.push(
            symbol('R', 'R3', fmt(state.inputResistanceB) + 'k', 109, 77, 73, 75),
            label('VB', 100, 77), wire(100, 77, 104, 77), wire(114, 77, 119, 77),
            wire(119, 77, 119, 86), junction(119, 86)
        );
        if (mode === 'lowpass') parts.push(
            symbol('C', 'C1', fmt(state.capacitance) + 'n', 140, 75, 71, 73),
            wire(119, 86, 119, 75), wire(119, 75, 135, 75), junction(119, 86),
            wire(145, 75, 149, 75), wire(149, 75, 149, 86), junction(149, 86)
        );
        const inputName = result.filter ? 'VIN peak ' : ['summer', 'difference'].includes(mode) ? 'VA ' : 'VIN ';
        parts.push(
            note('VCC ' + fmt(state.supply) + ' V  |  ' + inputName + fmt(state.input) + ' V' +
                (biased ? '  |  VREF ' + fmt(state.reference) + ' V' : '') +
                (['summer', 'difference'].includes(mode) ? '  |  VB ' + fmt(state.inputB) + ' V' : ''), 100, 126),
            note((result.filter ? 'VOUT peak ' : 'Ideal VOUT ') + fmt(result.output) + ' V  |  Gain ' + fmt(result.gain) + ' V/V', 100, 129)
        );
        if (result.detail) parts.push(note(result.detail, 100, 132));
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
    if (Object.hasOwn(circuits, initial.mode)) saved.set(initial.mode, initial);
    const requestedMode = new URLSearchParams(location.search).get('circuit');
    if (sdk.src && Object.hasOwn(modes, requestedMode)) initial.mode = requestedMode;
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
                if (!await viewer.loadFiles([{path: filename(current.state.mode) + '.kicad_sch', source: current.source}], {view: 'schematic'})) {
                    throw new Error('The schematic did not load.');
                }
                if (!latest) continue;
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

    function invalidate(message) {
        latest = pending = null;
        byId('gain').textContent = byId('output').textContent = '—';
        byId('formula').textContent = byId('detail').textContent = '';
        byId('limit').textContent = message;
        byId('source').disabled = byId('share').disabled = true;
        status.textContent = 'Preview paused · last valid drawing';
    }

    function refresh() {
        const mode = fields.mode.value;
        if (active !== mode) configure(mode);
        const spec = circuits[mode];
        if (!spec) {
            for (const label of form.querySelectorAll('[data-resistor], [data-modes]')) {
                const visible = label.dataset.modes ? label.dataset.modes.split(' ').includes(mode) : mode !== 'follower';
                label.hidden = !visible;
                label.querySelector('input').disabled = !visible;
            }
            byId('resistor-label').textContent = mode === 'summer' ? 'A' : ['inverting', 'lowpass', 'difference'].includes(mode) ? 'IN' : 'G';
            byId('input-label').textContent = mode === 'lowpass' ? 'Input peak (V)' : ['summer', 'difference'].includes(mode) ? 'Input A (V)' : 'Input (V)';
            byId('output-title').textContent = mode === 'lowpass' ? 'Ideal output peak' : 'Ideal output';
            byId('gain-title').textContent = mode === 'lowpass' ? 'Gain magnitude' : mode === 'summer' ? 'Input A gain' : 'Signal gain';
        } else {
            const auto = form.elements.tune?.value === 'auto';
            for (const name of ['resistor','upper','inductance']) {
                if (form.elements[name]) form.elements[name].readOnly = auto;
            }
            if (form.elements.target) form.elements.target.disabled = !auto;
            if (form.elements.ripple) form.elements.ripple.disabled = !auto;
            if (mode === 'current') form.elements.ma.disabled = !auto;
        }
        if (!form.checkValidity()) return invalidate('Check the highlighted values and input ranges.');
        const state = spec ? {mode} : readState();
        if (spec) {
            for (const name of Object.keys(spec.fields)) {
                const input = byId('extra').querySelector('[name="' + name + '"]');
                state[name] = input.type === 'number' ? input.valueAsNumber : input.value;
            }
        }
        const result = spec ? spec.solve(state) : calculate(state);
        if (result.error) return invalidate(result.error);
        if (spec) {
            for (const [key,value] of Object.entries(result.tuned || {})) {
                form.elements[key].value = value;
                state[key] = value;
            }
            saved.set(mode,state);
            ['gain-title','gain','output-title','output'].forEach((id,i) => byId(id).textContent = result.metrics[i]);
        } else {
            byId('gain').textContent = fmt(result.gain) + ' V/V';
            byId('output').textContent = fmt(result.output) + ' V';
        }
        byId('formula').textContent = result.formula || modes[mode].formula;
        byId('detail').textContent = result.detail || '';
        byId('detail').hidden = !result.detail;
        byId('limit').textContent = result.warning || '';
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
            download(filename(snapshot.state.mode) + '.html', '<!doctype html>\n' + html.outerHTML, 'text/html;charset=utf-8');
        } catch (error) {
            status.textContent = 'HTML export failed. ' + error.message;
        } finally {
            button.disabled = !latest;
        }
    }

    byId('source').addEventListener('click', () => {
        if (latest) download(filename(latest.state.mode) + '.kicad_sch', latest.source, 'text/plain;charset=utf-8');
    });
    byId('share').addEventListener('click', share);
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', refresh);
    // Our two same-origin demo frames adapt to the active controls, including open notes.
    const frame = window.frameElement;
    if (frame?.hasAttribute('data-circuit-workbench') && window.ResizeObserver) {
        let height = 0;
        const observer = new ResizeObserver(() => {
            const next = Math.ceil(document.body.getBoundingClientRect().height) + 4;
            if (next !== height) {
                height = next;
                frame.style.height = next + 'px';
            }
        });
        observer.observe(document.body);
    }
    refresh();
})();
