// Source-only visual preview, not a Jekyll build or SEO-plugin qualification.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const read = file => fs.readFileSync(path.join(root,file),'utf8');

function releasePreview() {
    const release = JSON.parse(read('_data/software_releases.json')).wayricad;
    const template = read('_includes/software-release.html');
    let section = template.match(/<section class="software-release-update"[\s\S]*?<\/section>/)[0];
    section = section.replace("{% unless include.product == 'webview' %}", '').replace('{% endunless %}', '');
    section = section.replace(/{% if release.android %}[\s\S]*?{% endif %}/g, '');
    section = section.replace(/{% for change in release.changes %}([\s\S]*?){% endfor %}/,
        (_, item) => release.changes.map(change => item.replace('{{ change }}', escape(change))).join(''));
    section = section.replace(/{{ release.released_on \| date: '%d %b %Y' }}/g,
        new Date(release.released_on+'T12:00:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}));
    section = section.replace(/{{ release\.(\w+) }}/g, (_, key) => escape(release[key]));
    section = section.replace(/{{ release_version }}/g, escape(release.version))
        .replace(/{{ release_url }}/g, `https://github.com/${release.repo}/releases/tag/v${release.version}`)
        .replace(/{{ include.product }}/g, 'wayricad');
    return template.match(/<link\b[^>]+>/)[0] + section;
}

function preview() {
    const data = JSON.parse(read('_data/wayricad.json'));
    const source = read('wayricad.html');
    const frontmatter = source.split('---')[1];
    let body = source.slice(source.indexOf('---',3)+3);
    body = body.replace('{{ site.data.software_releases.wayricad.version }}',JSON.parse(read('_data/software_releases.json')).wayricad.version);
    const tools = data.groups.map(group => {
        const cards = group.tools.map(tool => {
            const review = tool.maintenance_review;
            const search = [group.title, tool.name, tool.description, review?.native, review?.adds].filter(Boolean).join(' ');
            const details = review ? '<br><strong>Native KiCad workflow.</strong> ' +
                escape(review.native) + ' <a href="' + escape(review.reference) + '">KiCad reference</a><br><strong>What this plugin adds.</strong> ' +
                escape(review.adds) : '';
            return `<div class="wayricad-tool" data-search="${escape(search)}"><dt><a href="https://github.com/wayri/WayriCAD/blob/develop/${tool.guide}"><img width="30" height="30" alt="" loading="lazy" src="${pathToFileURL(path.join(root,'assets/images/projects/wayricad-icons',tool.guide.split('/')[0]+'.png')).href}">${escape(tool.name)}</a></dt><dd><details><summary>${review?'Under consideration':'Details'}</summary>${escape(tool.description)}${details}</details></dd></div>`;
        }).join('');
        return `<section class="wayricad-tool-group" aria-labelledby="group-${group.id}"><h3 id="group-${group.id}">${escape(group.title)}</h3><dl>${cards}</dl></section>`;
    }).join('');
    const groupStart = body.indexOf('{% for group in site.data.wayricad.groups %}');
    const groupEnd = body.indexOf('{% endfor %}',body.indexOf('{% endfor %}',groupStart)+1)+12;
    if(groupStart<0 || groupEnd<12) throw new Error('Directory template changed; use Jekyll for preview.');
    body = body.slice(0,groupStart)+tools+body.slice(groupEnd);
    body = body.replace(/{% for question in site.data.wayricad.questions %}[\s\S]*?{% endfor %}/,
        data.questions.map(q=>`<details class="wayricad-question"><summary>${escape(q.title)}</summary><p>${escape(q.answer)}</p></details>`).join(''));
    const mediaData = JSON.parse(read('_data/product_capability_media.json'));
    const projectLinks = read('_includes/software-project-links.html')
        .replace('{{ site.data.product_capability_media.step3_cad.url }}', escape(mediaData.step3_cad.url));
    body = body.replace("{% include software-project-links.html %}", projectLinks);
    body = body.replace("{% include software-release.html product='wayricad' %}", releasePreview());
    // The static preview uses the first real product image from the shared gallery.
    const media = mediaData.wayricad;
    const slide = media.slides[0];
    const image = pathToFileURL(path.join(root, slide.image.replace(/^\//, ''))).href;
    body = body.replace("{% include product-capability-gallery.html product='wayricad' %}",
        `<figure><a href="${image}"><img src="${image}" alt="${escape(slide.alt)}" width="${slide.width}" height="${slide.height}"></a><figcaption>${escape(slide.description)}</figcaption></figure>`);
    let layout = read('_layouts/product.html').replace('{% include site-header.html %}',read('_includes/site-header.html'));
    // The real production tags are generated by jekyll-seo-tag, not this helper.
    const title = frontmatter.match(/^title: "(.*)"/m)[1];
    const description = frontmatter.match(/^description: "(.*)"/m)[1];
    layout = layout.replace('{% seo %}',`<title>${escape(title)} [source preview]</title><meta name="description" content="${escape(description)}">`);
    let html = layout.replace('{{ content }}',body);
    html = html.replace(/{% if [\s\S]*?{% endif %}/g,'');
    html = html.replace(/\?v={{ site.time \| date: '%s' }}/g,'');
    html = html.replace(/{{ '([^']+)' \| relative_url }}/g,(_,url)=>url.startsWith('/assets/') ? pathToFileURL(path.join(root,url.slice(1))).href : 'https://wayri.github.io'+url);
    if(/{[{%]/.test(html)) throw new Error('Unrendered Liquid in source preview; use a real Jekyll build.');
    return html;
}

if (require.main === module) {
    const destination = process.argv[2];
    if (!destination) throw new Error('Usage: node tools/preview-wayricad.cjs <scratch-preview.html>');
    fs.writeFileSync(destination,preview());
    console.log(pathToFileURL(path.resolve(destination)).href);
}
module.exports = {preview};
