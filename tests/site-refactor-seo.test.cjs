const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('about, tools, projects, and blog pages have valid SEO front matter and JSON-LD', () => {
    const about = read('about.html');
    assert.match(about, /^description:\s*"[^"\r\n]{60,200}"/m);
    const aboutLd = JSON.parse(about.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
    assert.equal(aboutLd['@type'], 'Person');
    assert.equal(aboutLd.name, 'Yawar Badri');

    const tools = read('tools.html');
    const toolsLd = JSON.parse(tools.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
    assert.equal(toolsLd['@type'], 'SoftwareApplication');

    const projects = read('projects.html');
    const projectsLd = JSON.parse(projects.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
    assert.equal(projectsLd['@type'], 'CollectionPage');
    assert.ok(projectsLd.mainEntity.itemListElement.length >= 7);

    const blog = read('blog.html');
    assert.match(blog, /^description:\s*"[^"\r\n]{60,200}"/m);
});

test('KiCad Online and KiCad WebView are both consistently MPL-2.0 and non-commercial', () => {
    assert.ok(!fs.existsSync(path.join(root, 'commercial.html')), 'commercial.html should not exist');
    assert.ok(!fs.existsSync(path.join(root, 'COMMERCIAL-LICENSING.md')), 'COMMERCIAL-LICENSING.md should not exist');

    for (const file of ['kicad-online.html', '_includes/lab-home.html', '_includes/current-software-projects.html', 'llms.txt', 'llms-full.txt']) {
        const text = read(file);
        assert.match(text, /MPL-2\.0/);
        assert.doesNotMatch(text, /Source-Available 1\.0/i, `${file} still mentions Source-Available 1.0`);
        assert.doesNotMatch(text, /\/commercial\//, `${file} still links to /commercial/`);
    }
});

test('dedicated static hardware project pages exist with Product JSON-LD, viewer embeds, and clean IP boundaries', () => {
    const slugs = [
        'irca-thermal-camera',
        'portable-power-supply',
        'dacard-basic'
    ];
    assert.ok(!fs.existsSync(path.join(root, 'projects/precision-pcb-heater/index.html')), 'closed-source precision-pcb-heater should not have a standalone page');
    for (const slug of slugs) {
        const html = read(`projects/${slug}/index.html`);
        assert.match(html, new RegExp(`permalink:\\s*/projects/${slug}/`));
        assert.match(html, /^description:\s*"[^"\r\n]{60,200}"/m);
        const ld = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
        assert.equal(ld['@type'], 'Product');
        assert.equal(ld.url, `https://wayri.github.io/projects/${slug}/`);
        assert.ok(html.includes('irca-demo.html') || html.includes('/assets/demos/embed.html'), `${slug} missing live viewer embed`);
        assert.doesNotMatch(html, /radbro|\/commercial\//i);
    }

    const catalogue = read('_includes/project-catalogue.html');
    for (const slug of slugs) {
        assert.ok(catalogue.includes(`/projects/${slug}/`), `project-catalogue missing link to /projects/${slug}/`);
    }
    assert.ok(catalogue.includes('/projects/load-flow-analyzer/'), 'project-catalogue missing link to /projects/load-flow-analyzer/');
    assert.match(catalogue, /Career \/ Portfolio Reference Only/);

    const lfa = read('projects/load-flow-analyzer/index.html');
    assert.match(lfa, /permalink:\s*\/projects\/load-flow-analyzer\//);
    assert.match(lfa, /^description:\s*"[^"\r\n]{60,220}"/m);
    const lfaLd = JSON.parse(lfa.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
    assert.ok(Array.isArray(lfaLd['@graph']));
    assert.ok(lfaLd['@graph'].some(n => n['@type'] === 'SoftwareApplication' && n.name === 'Load Flow Analyzer'));
    assert.ok(lfaLd['@graph'].some(n => n['@type'] === 'SoftwareSourceCode' && n.codeRepository === 'https://github.com/wayri/Load-flow-analyzer'));
});

test('config excludes internal drafts and profile README contains 3 tracks, Scholar link, and no RADBRO or commercial links', () => {
    const config = read('_config.yml');
    for (const entry of ['_commercialization', 'sigLib_repo', 'docs/GITHUB_PROFILE_README.md', 'docs/REPO_HYGIENE_REVIEW.md']) {
        assert.ok(config.includes(entry), `_config.yml should exclude ${entry}`);
    }
    const profileReadme = read('docs/GITHUB_PROFILE_README.md');
    assert.match(profileReadme, /Multiphysics & Solvers/);
    assert.match(profileReadme, /KiCad & EDA Tooling/);
    assert.match(profileReadme, /Publications/);
    assert.match(profileReadme, /scholar\.google\.com\/citations\?user=s_0A8yEAAAAJ/);
    assert.match(profileReadme, /KiCad-Online.*MPL-2\.0/);
    assert.doesNotMatch(profileReadme, /radbro|\/commercial\//i);

    const header = read('_includes/site-header.html');
    assert.match(header, /rel="me noopener"/);
    assert.match(header, /scholar\.google\.com\/citations\?user=s_0A8yEAAAAJ/);
});
