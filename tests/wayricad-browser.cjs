// Explicit browser QA: NODE_PATH must expose an existing Playwright installation.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {preview} = require('../tools/preview-wayricad.cjs');
const expectedTools = require('../_data/wayricad.json').groups.flatMap(group=>group.tools).length;

(async () => {
    const output = process.argv[2];
    if (!output) throw new Error('Provide a task-owned output directory with adequate disk reserve.');
    fs.mkdirSync(output,{recursive:true});
    const html = path.join(output,'index.html');
    fs.writeFileSync(html,preview());
    const browser = await chromium.launch({channel:'chrome',headless:true});
    const checks = [];
    try {
        for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:1920,height:1080}]) {
            const page = await browser.newPage({viewport});
            const errors = [];
            page.on('pageerror',error=>errors.push(error.message));
            await page.goto(pathToFileURL(html).href,{waitUntil:'networkidle',timeout:30000});
            assert.equal(await page.locator('.wayricad-tool:visible').count(),expectedTools);
            for (const image of await page.locator('main img').all()) {
                // Decode even the inactive board side, study panels and folded examples.
                await image.evaluate(img=>{ img.loading='eager'; });
                await image.evaluate(img=>img.decode());
            }
            await page.evaluate(()=>scrollTo(0,0));
            const geometry = await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
                images:[...document.querySelectorAll('main img')].map(img=>({src:img.getAttribute('src'),loaded:img.naturalWidth>0})),
                screenshotTop:document.querySelector('main figure').getBoundingClientRect().top}));
            assert.ok(geometry.scroll<=geometry.width,JSON.stringify(geometry));
            assert.ok(geometry.images.every(img=>img.loaded),JSON.stringify(geometry.images));
            assert.ok(geometry.screenshotTop<viewport.height,'Actual application image should begin in first viewport.');
            const board = await page.locator('.wc-top').boundingBox();
            const photo = await page.locator('.wc-top img').boundingBox();
            assert.ok(photo.x + photo.width*.18 >= board.x && photo.x + photo.width*.71 <= board.x+board.width);
            assert.ok(photo.y + photo.height*.25 >= board.y && photo.y + photo.height*.75 <= board.y+board.height);
            await page.screenshot({path:path.join(output,`wayricad-${viewport.width}.png`)});
            await page.locator('#wc-sides button').last().click();
            assert.match(await page.locator('#wc-reading').innerText(), /U37/);
            assert.equal(await page.locator('.wc-bottom').isVisible(), true);
            await page.locator('.wc-play').click();
            await page.waitForFunction(()=>document.querySelector('#wc-tour video').readyState >= 2);
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#wc-tour').isVisible(),false);
            for (const button of await page.locator('.wc-show .wc-switches button').all()) {
                await button.click();
                assert.equal(await page.locator('[data-study]:visible').count(),1);
                assert.equal(await page.locator('[data-study]:visible').getAttribute('data-study'),await button.textContent());
            }
            for (const category of require('../_data/wayricad.json').groups) {
                await page.locator('[data-category="'+category.id+'"]').click();
                assert.equal(await page.locator('.wayricad-tool:visible').count(),category.tools.length);
            }
            await page.locator('[data-category=""]').click();
            assert.equal(await page.locator('.wc-tip img').count(),0);
            await page.locator('#plugin-search').fill('scroll');
            const pi = page.locator('.wayricad-tool').filter({hasText:'Adjust a single sink'});
            await pi.locator('summary').press('Enter');
            await pi.locator('img[src$=".gif"]').waitFor();
            await pi.locator('.wc-tip img').evaluate(img=>img.decode());
            assert.ok((await pi.locator('a[data-motion]').getAttribute('href')).endsWith('.gif'));
            await pi.screenshot({path:path.join(output,`current-${viewport.width}.png`)});
            await pi.locator('.wc-tip button').click();
            await pi.locator('img[src$=".webp"]').waitFor();
            assert.ok((await pi.locator('a[data-motion]').getAttribute('href')).endsWith('.webp'));
            await pi.locator('summary').click();
            await pi.locator('.wc-tip img').waitFor({state:'detached'});
            await page.emulateMedia({reducedMotion:'reduce'});
            await pi.locator('summary').click();
            await pi.locator('img[src$=".webp"]').waitFor();
            await pi.locator('.wc-tip button').click();
            await pi.locator('img[src$=".gif"]').waitFor();
            await pi.locator('summary').click();
            await page.locator('#plugin-search').fill('');
            await page.emulateMedia({reducedMotion:'no-preference'});
            if (viewport.width===1440) {
                for (const row of await page.locator('.wayricad-tool').all()) {
                    await row.locator('summary').click();
                    const image=row.locator('.wc-tip img');
                    await image.evaluate(img=>img.decode());
                    assert.ok(await image.evaluate(img=>img.naturalWidth>0 && img.width<=img.closest('dd').clientWidth));
                    if (await row.locator('[data-motion]').count()) {
                        await row.locator('.wc-tip button').click();
                        await row.locator('img[src$=".webp"]').evaluate(img=>img.decode());
                    }
                    await row.locator('summary').click();
                }
            }
            await page.locator('#plugin-search').fill('impedance');
            assert.ok(await page.locator('.wayricad-tool:visible').count()>0);
            await page.locator('#plugin-search').fill('no-tool-matches-this');
            assert.equal(await page.locator('#plugin-empty').isVisible(),true);
            await page.locator('#plugin-search').fill('');
            await page.locator('.wayricad-question summary').first().click();
            assert.equal(await page.locator('.wayricad-question').first().getAttribute('open'),'');
            await page.locator('#copy-pcm').click();
            await page.waitForFunction(()=>document.getElementById('copy-status').textContent.length>0);
            await page.locator('a[href="#automation"]').first().click();
            await page.waitForSelector('#automation[open] p');
            assert.deepEqual(errors,[]);
            checks.push({viewport,...geometry,status:'passed'});
            await page.close();
        }
        const noJs = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
        await noJs.goto(pathToFileURL(html).href,{waitUntil:'networkidle'});
        assert.equal(await noJs.locator('.wayricad-tool:visible').count(),expectedTools);
        await noJs.locator('.wayricad-tool summary').first().click();
        assert.ok(await noJs.locator('.wc-tip a[href$=".webp"]').first().isVisible());
        assert.ok(await noJs.locator('.wc-tip a[href$=".gif"]').first().isVisible());
        checks.push({javascript:false,status:'complete_directory_visible'});
        await noJs.close();
    } finally { await browser.close(); }
    fs.writeFileSync(path.join(output,'checks.json'),JSON.stringify({scope:'source-only preview; not Jekyll/SEO-plugin or deployment validation',checks},null,2));
    console.log(JSON.stringify(checks.map(row=>({viewport:row.viewport,javascript:row.javascript,status:row.status}))));
})().catch(error=>{console.error(error);process.exitCode=1;});
