const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function publishedCalculatorFiles() {
    const uiSource = fs.readFileSync(path.join(root, 'assets/js/tools_ui.js'), 'utf8');
    const files = [...uiSource.matchAll(/"file":\s*"([^"]+)"/g)].map(m => m[1]);
    return files.filter(file => !file.endsWith('-reference.html'));
}

test('All 26 published calculators use side-by-side input/output cockpits and folded details', () => {
    const calculators = publishedCalculatorFiles();
    assert.equal(calculators.length, 26);

    for (const file of calculators) {
        const html = fs.readFileSync(path.join(root, 'assets/tools_html', file), 'utf8');

        assert.ok(html.includes('calc-shell'), `${file} must use .calc-shell`);
        assert.match(
            html,
            /\b(calc-workbench|battery-workbench|smps-workbench|smith-workspace|pvl-cockpit)\b/,
            `${file} must place inputs and outputs in a side-by-side workbench grid`
        );
        assert.ok(
            html.includes('<details class="calc-details"') || html.includes('<details class="calc-advanced"'),
            `${file} must fold advanced options or equations/limits in native <details>`
        );
        assert.doesNotMatch(
            html,
            /<details\b[^>]*\bopen\b/i,
            `${file} <details> drawers must be collapsed by default`
        );
        assert.ok(!html.includes('min-h-[600px]'), `${file} must not force 600px min-height vertical scroll`);
        assert.ok(
            !html.includes(".classList.toggle('hidden')"),
            `${file} must use native keyboard-accessible <details> rather than JS-only click toggles`
        );
    }
});

test('Tools workspace CSS scopes compact viewport height, sticky output pane and mobile responsiveness', () => {
    const css = fs.readFileSync(path.join(root, 'assets/css/tools-workspace.css'), 'utf8');
    assert.match(css, /main:has\(#tools-workspace\)/);
    assert.match(css, /#tools-workspace \.calc-workbench\s*\{[\s\S]*?grid-template-columns:/);
    assert.match(css, /#tools-workspace \.calc-outputs\s*\{[\s\S]*?position:\s*sticky/);
    assert.match(css, /@container\s*\(max-width:\s*680px\)/);
    assert.match(css, /min-height:\s*44px/);
    const kpiLabelBlock = css.match(/#tools-workspace \.calc-kpi-label\s*\{[\s\S]*?\}/)?.[0] || '';
    assert.doesNotMatch(kpiLabelBlock, /text-transform:\s*uppercase/i, 'KPI labels must preserve SI unit case (e.g. mW vs MW)');
});
