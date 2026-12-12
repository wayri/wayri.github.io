const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
for (const version of ['0.1.0-beta.1', '0.1.0-beta.2']) {
    test(`${version} payload preserves the published manifest checksums`, () => {
        const prefix = `assets/lib/kicad-webview/releases/${version}/`;
        const manifest = JSON.parse(read(prefix + 'RELEASE.json'));
        assert.equal(manifest.version, version);
        for (const item of manifest.files) {
            const bytes = read(prefix + item.path);
            assert.equal(bytes.length, item.bytes, item.path);
            assert.equal(sha(bytes), item.sha256, item.path);
        }
    });
}
test('Beta2 distribution identity, MPL and matching source remain explicit', () => {
    assert.equal(sha(read('assets/lib/kicad-webview/downloads/kicad-webview-0.1.0-beta.2.zip')), 'de31ccbe99814c541d4758bd0c36f171c8ad19b0df143be37e9165360e139629');
    assert.match(read('assets/lib/kicad-webview/releases/0.1.0-beta.2/LICENSE').toString(), /^Mozilla Public License Version 2\.0/);
    assert.match(read('assets/lib/kicad-webview/releases/0.1.0-beta.2/README.md').toString(), /86b375e5f5c3f2f04df6d6c44119c25b0b2b14ee/);
});
const hardware = 'assets/demos/public-hardware/';
const examples = ['olimex-p4-project.json', 'marble-project.json'];
test('Public project drawings are pinned and local boards and models match provenance', () => {
    const evidence = JSON.parse(read(hardware + 'MODEL-PROVENANCE.json')).examples;
    const page = read('kicad-webview.html').toString();
    const pinned = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([a-f0-9]{40})\//;
    for (const [index, file] of examples.entries()) {
        assert.ok(page.includes('data-public-example="/' + hardware + file + '"'));
        const {entry, files} = JSON.parse(read(hardware + file));
        const source = evidence.find(item => item.id === ['olimex','marble'][index]);
        const revision = source.sourceBoard.url.match(pinned)[1];
        assert.equal(new Set(files.map(item => item.path)).size, files.length);
        assert.equal(entry, path.basename(source.sourceBoard.url));
        const sheets = files.filter(item => item.path.endsWith('.kicad_sch'));
        assert.equal(sheets.length, [1,25][index]);
        for (const sheet of sheets) {
            assert.match(sheet.url, pinned);
            assert.equal(decodeURIComponent(sheet.url), new URL(sheet.path, source.sourceBoard.url).href);
            assert.ok(sheet.url.includes('/' + revision + '/'));
        }
        assert.equal(source.assets.length, [28,10][index]);
        assert.equal(files.length, 1 + sheets.length + source.assets.length);
        for (const asset of [source.derivedBoard, ...source.assets]) {
            const name = asset === source.derivedBoard ? entry : 'models/' + path.basename(asset.path);
            assert.ok(files.some(item => item.path === name && item.url === '/' + asset.path), name);
            assert.equal(sha(read(asset.path)), asset.sha256, asset.path);
        }
    }
    assert.deepEqual(JSON.parse(read(hardware+'marble-selected-sheets.json')), JSON.parse(read(hardware+examples[1])));
});

test('Public viewers open on demand, toggle closed, and never keep two frames active', () => {
    let click, pagehide, created = 0;
    const cards = examples.map(file => {
        const host = {hidden:true, appendChild(frame) { this.firstElementChild = frame; },
            replaceChildren() { this.firstElementChild = null; }};
        const button = {textContent:'Open viewer', dataset:{publicExample:'/'+hardware+file,exampleTitle:file},
            closest:() => card, setAttribute(key,value) { this[key] = value; }};
        const card = {host,button,querySelector:selector => selector === '[data-example-host]' ? host : button};
        return card;
    });
    const panel = {querySelectorAll:() => cards, contains:target => cards.some(c => c.button === target),
        addEventListener(type,fn) { assert.equal(type,'click'); click = fn; }};
    const document = {querySelector:id => id === '#public-examples' && panel, documentElement:{dataset:{theme:'dark'}},
        createElement(tag) { assert.equal(tag,'iframe'); created++; return {}; }};
    const window = {addEventListener(type,fn) { assert.equal(type,'pagehide'); pagehide = fn; }};
    const origin = 'https://wayri.github.io';
    vm.runInNewContext(read('assets/js/webview-public-examples.js').toString(), {document,window,URL,location:{origin}});
    const activate = card => click({target:{closest:() => card.button}});
    function check(active) {
        for (const card of cards) {
            const {host,button} = card;
            assert.equal(host.hidden,card !== active);
            assert.equal(button['aria-expanded'],String(card === active));
            if (card !== active) { assert.ok(!host.firstElementChild); assert.equal(button.textContent,'Open viewer'); continue; }
            const url = new URL(host.firstElementChild.src);
            assert.equal(url.origin + url.pathname,origin + '/assets/demos/embed.html');
            assert.equal(url.searchParams.get('src'),button.dataset.publicExample);
            assert.equal(url.searchParams.get('theme'),document.documentElement.dataset.theme || 'light');
            assert.equal(url.searchParams.get('inspectOnSelect'),'true');
        }
    }
    assert.equal(created,0);
    activate(cards[0]); check(cards[0]);
    activate(cards[0]); check(null);
    assert.equal(created,1);
    activate(cards[0]);
    delete document.documentElement.dataset.theme;
    activate(cards[1]); check(cards[1]);
    pagehide(); check(null);
});

test('Hosted IRCA and portable OLIMEX examples use the same face controls and executable module', () => {
    const markdown = read('kicad-webview-docs/model-interaction.md').toString().replace(/\r\n/g, '\n');
    const portable = markdown.match(/```html\n([\s\S]*?)\n```/)[1];
    const hosted = read('assets/demos/model-interaction.html').toString();
    assert.match(portable,/viewer\.load\([\s\S]*olimex-p4-project\.json/);
    assert.match(hosted,/project\.load\(viewer, options\)/);
    for (const source of [portable,hosted]) {
        let example = source;
        for (const ext of ['html','js']) {
            const file = 'webview-face-controls.' + ext;
            const tag = '{% include ' + file + ' %}';
            assert.equal(source.split(tag).length,2);
            example = example.replace(tag, () => read('_includes/'+file).toString());
        }
        const code = example.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
        assert.doesNotMatch(code,/setDemoInteraction|modelsready/);
        for (const [,id] of code.matchAll(/querySelector\('#([\w-]+)'\)/g)) assert.ok(example.includes('id="'+id+'"'),id);
        const parse = require('node:child_process').spawnSync(process.execPath,['--input-type=module','--check'],{input:code});
        assert.equal(parse.status,0,parse.stderr.toString());
    }
});
