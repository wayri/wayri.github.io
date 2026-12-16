const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('robots.txt allows search and AI crawlers and references sitemap + llms indexes', () => {
    const robots = read('robots.txt');
    for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Google-Extended', 'PerplexityBot', 'Applebot-Extended']) {
        assert.match(robots, new RegExp(`User-agent:\\s*${bot}\\r?\\nAllow:\\s*/`));
    }
    assert.match(robots, /Sitemap:\s*https:\/\/wayri\.github\.io\/sitemap\.xml/);
    assert.match(robots, /https:\/\/wayri\.github\.io\/llms\.txt/);
    assert.match(robots, /https:\/\/wayri\.github\.io\/llms-full\.txt/);
});

test('llms.txt and llms-full.txt exist, stay out of Jekyll exclude, and document current products accurately', () => {
    const config = read('_config.yml');
    assert.doesNotMatch(config, /^\s*-\s*llms(?:-full)?\.txt\b/m);
    const llms = read('llms.txt');
    const llmsFull = read('llms-full.txt');
    for (const url of [
        'https://wayri.github.io/kicad-online/',
        'https://wayri.github.io/kicad-webview/',
        'https://wayri.github.io/kicad-viewer/',
        'https://wayri.github.io/wayricad/',
        'https://github.com/wayri/KiCad-Online',
        'https://github.com/wayri/kicad-webview',
        '@wayrisignals/kicad-webview'
    ]) {
        assert.ok(llms.includes(url), `llms.txt missing ${url}`);
        assert.ok(llmsFull.includes(url), `llms-full.txt missing ${url}`);
    }
    assert.match(llms, /read-only/i);
    assert.match(llmsFull, /SAML SSO/);
    assert.match(llmsFull, /MPL-2\.0/);
});

test('shared layouts expose jekyll-seo-tag and alternate llms.txt discovery link', () => {
    for (const layout of ['_layouts/product.html', '_layouts/lab.html', '_layouts/webview-docs.html', '_layouts/default.html']) {
        const html = read(layout);
        assert.match(html, /\{%\s*seo\s*%\}/, `${layout} missing {% seo %}`);
        assert.match(html, /rel="alternate"\s+type="text\/plain"\s+title="LLM Summary"\s+href="\{\{\s*'\/llms\.txt'\s*\|\s*relative_url\s*\}\}"/, `${layout} missing llms.txt link`);
    }
    assert.match(read('_layouts/webview-docs.html'), /"@type":\s*"BreadcrumbList"/);
});

test('every KiCad WebView documentation page has KiCad in title, a descriptive summary, and no duplicate markdown H1', () => {
    const docsDir = path.join(root, 'kicad-webview-docs');
    const files = fs.readdirSync(docsDir).filter(f => f.endsWith('.md'));
    assert.ok(files.length >= 20);
    const seenDescriptions = new Set();
    for (const file of files) {
        const raw = fs.readFileSync(path.join(docsDir, file), 'utf8');
        const parts = raw.split(/^---\r?$/m);
        assert.ok(parts.length >= 3, `${file} missing YAML front matter`);
        const fm = parts[1];
        const body = parts.slice(2).join('---');
        const titleMatch = fm.match(/^title:\s*(.+)$/m);
        assert.ok(titleMatch && /KiCad/i.test(titleMatch[1]), `${file} title should mention KiCad for search clarity`);
        const descMatch = fm.match(/^description:\s*(.+)$/m);
        assert.ok(descMatch, `${file} missing description`);
        const desc = descMatch[1].trim().replace(/^"|"$/g, '');
        assert.ok(desc.length >= 65 && desc.length <= 185, `${file} description length ${desc.length} outside 65..185`);
        assert.ok(!seenDescriptions.has(desc), `${file} has duplicate meta description`);
        seenDescriptions.add(desc);
        // Ignore fenced code blocks when checking for stray # H1 headings in markdown body
        const strippedBody = body.replace(/```[\s\S]*?```/g, '');
        assert.doesNotMatch(strippedBody, /^#\s+\S/m, `${file} has duplicate markdown # H1 heading (layout already renders <h1>)`);
    }
});

test('KiCad Online, KiCad WebView, and KiCad Viewer pages have complete SEO front matter, valid JSON-LD, and accessible FAQs', () => {
    const specs = [
        { file: 'kicad-online.html', permalink: '/kicad-online/', appName: 'KiCad Online', repo: 'https://github.com/wayri/KiCad-Online' },
        { file: 'kicad-webview.html', permalink: '/kicad-webview/', appName: 'KiCad WebView', repo: 'https://github.com/wayri/kicad-webview' },
        { file: 'kicad-viewer.html', permalink: '/kicad-viewer/', appName: null, repo: null }
    ];

    for (const spec of specs) {
        const content = read(spec.file);
        assert.match(content, new RegExp(`permalink:\\s*${spec.permalink.replace(/\//g, '\\/')}`));
        const descMatch = content.match(/^description:\s*"([^"\r\n]+)"/m);
        assert.ok(descMatch, `${spec.file} missing quoted description`);
        assert.ok(descMatch[1].length >= 90 && descMatch[1].length <= 180, `${spec.file} description length ${descMatch[1].length} outside 90..180`);

        const imgMatch = content.match(/^image:\s*(\/\S+)/m);
        assert.ok(imgMatch, `${spec.file} missing Open Graph image`);
        assert.ok(fs.existsSync(path.join(root, imgMatch[1].slice(1))), `${spec.file} image ${imgMatch[1]} missing on disk`);

        assert.equal((content.match(/<h1\b/g) || []).length, 1, `${spec.file} must have exactly one <h1>`);
        assert.ok((content.match(/<details\b/g) || []).length >= 3, `${spec.file} should expose no-JS <details> FAQ items`);
        assert.doesNotMatch(content, /inverter|3PD\+?IB|HBD2109/i, `${spec.file} contains forbidden archival identifier`);

        const ldMatch = content.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
        assert.ok(ldMatch, `${spec.file} missing JSON-LD`);
        const schema = JSON.parse(ldMatch[1]);
        assert.ok(Array.isArray(schema['@graph']), `${spec.file} JSON-LD must use @graph`);

        const faq = schema['@graph'].find(node => node['@type'] === 'FAQPage');
        assert.ok(faq && faq.mainEntity.length >= 3, `${spec.file} JSON-LD missing FAQPage`);

        if (spec.appName) {
            const app = schema['@graph'].find(node => node['@type'] === 'SoftwareApplication');
            const src = schema['@graph'].find(node => node['@type'] === 'SoftwareSourceCode');
            assert.ok(app, `${spec.file} missing SoftwareApplication`);
            assert.equal(app.name, spec.appName);
            assert.equal(app.url, `https://wayri.github.io${spec.permalink}`);
            assert.ok(!('aggregateRating' in app), `${spec.file} must not fabricate aggregateRating`);
            if (spec.file === 'kicad-webview.html') {
                assert.equal(app.softwareVersion, '{{ site.data.webview_release.npm }}');
                assert.equal(app.downloadUrl, 'https://www.npmjs.com/package/@wayrisignals/kicad-webview/v/{{ site.data.webview_release.npm }}');
            } else {
                assert.ok(!('softwareVersion' in app), `${spec.file} must not hardcode softwareVersion in JSON-LD`);
            }
            assert.ok(src, `${spec.file} missing SoftwareSourceCode`);
            assert.equal(src.codeRepository, spec.repo);
        }
    }

    const indexContent = read('index.html');
    const indexSchema = JSON.parse(indexContent.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
    assert.ok(indexSchema['@graph'].some(n => n['@type'] === 'WebSite'));
    assert.ok(indexSchema['@graph'].some(n => n['@type'] === 'Person' && n.name === 'Yawar Badri'));
    assert.ok(indexSchema['@graph'].some(n => n['@type'] === 'ItemList'));
});

test('WebView discovery uses the release data and omits archived SDK pages from sitemap discovery', () => {
    for (const file of ['llms.txt', 'llms-full.txt']) {
        const text = read(file);
        assert.ok(text.startsWith('---'));
        assert.ok(text.includes('@wayrisignals/kicad-webview@{{ site.data.webview_release.npm }}'));
        assert.ok(text.includes('https://registry.npmjs.org/@wayrisignals%2fkicad-webview/latest'));
    }
    assert.match(read('_config.yml'), /path: "assets\/lib\/kicad-webview"\s+values:\s+sitemap: false/);
    assert.ok(read('kicad-webview-docs/performance.md').includes('webview-jumperless-benchmarks.html'));
    assert.ok(!read('kicad-webview.html').includes('webview-jumperless-benchmarks.html'));
});
