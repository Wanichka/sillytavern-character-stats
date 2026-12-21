// Optional dependency-free Chromium integration check. Uses an isolated profile.
// Run with CHROME_PATH if Chrome is installed elsewhere. Writes screenshots to .test-artifacts.
import http from 'node:http';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, '.test-artifacts');
await mkdir(out, { recursive: true });
const diskFiles = new Map();
let rejectUploads = false;
const userMeters = '<arousal>0/100 (отсутствует)</arousal><fatigue>14/100 (бодрая после учёбы и дороги)</fatigue><pain>0/100 (ничего не болит)</pain>';
const npcMeters = '<char_arousal>Arousalㅤ=ㅤЛоㅤТрафальгар:ㅤ42%/100%ㅤ(ощутимоеㅤвозбуждениеㅤотㅤеёㅤсловㅤиㅤблизостиㅤвㅤводе,ㅤприглушённоеㅤсамоконтролем)</char_arousal><char_fatigue>Fatigueㅤ=ㅤЛоㅤТрафальгар:ㅤ18%/100%ㅤ(освежилсяㅤподㅤдушем)</char_fatigue><char_pain>Painㅤ=ㅤЛоㅤТрафальгар:ㅤ0%/100%ㅤ(болиㅤнет)</char_pain>';
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><style>
:root {--SmartThemeBlurTintColor:#211f17;--SmartThemeBodyColor:#e6dfce;--SmartThemeQuoteColor:#dfb57b;--mainFontFamily:Georgia,serif;--SmartThemeBlurStrength:10;}body{margin:0;background:radial-gradient(ellipse at top left,#3b4834,#141711);min-height:100vh;color:#e6dfce}button{cursor:pointer} [hidden]{display:none!important}
</style><link rel="stylesheet" href="/scripts/extensions/third-party/sillytavern-character-stats/style.css"></head><body>
<script>
window.handlers={};window.emit=(type)=>{for(const cb of handlers[type]||[])cb()};
window.ctx={chatId:'chat-one',name1:'Алиса',characters:[{avatar:'law.png',name:'Law'}],characterId:0,chat:[{mes:\`<user_stats><basic_info>Алиса's appearance: 19 лет; 172 см; рыжие волосы</basic_info><outfit>Чёрная водолазка; тёмно-зелёный кардиган; клетчатая юбка; ботинки на шнуровке; подвеска-полумесяц.</outfit><inventory>Сумка, телефон, ключи от квартиры, свитер.</inventory><cycle>Day: 8/28, фолликулярная фаза; Pregnancy: No; Risk: None</cycle>${userMeters}</user_stats><general_stats><location>Нью-Йорк · Манхэттен\nДом Скандинавии, внутренний сад</location><date>Четверг, 05.11.26</date><time>15:05</time><weather>Ясный осенний день ☀</weather><char_around>Characters around: Камилла (Ло в метро)</char_around></general_stats><char_stats><char_info>Ло: adult ; Камилла: adult</char_info><char_outfit>Outfit = Ло: Тёмная рубашка и джинсы ; Камилла: Джинсовая рубашка</char_outfit><char_notes>State = Ло: В метро по пути на съёмку ; Камилла: Во внутреннем саду</char_notes><char_mood>Mood = Ло: собранный ; Камилла: сосредоточенная</char_mood>${npcMeters}</char_stats>\`}]};
window.SillyTavern={getContext:()=>window.ctx};
window.ctx.getRequestHeaders=()=>({'Content-Type':'application/json','X-CSRF-Token':'test-token'});
if(!sessionStorage.getItem('cs-test-boot')){localStorage.clear();sessionStorage.setItem('cs-test-boot','1')}localStorage.setItem('ct_profiles_v1',JSON.stringify({p:{name:'Modern AU',aliases:{'Ло':['Law','Ло Трафальгар']},displayNames:{'Ло':'Ло Трафальгар'},avatars:{},uploads:{},characters:['Ло']}}));localStorage.setItem('ct_cardmap_v2',JSON.stringify({'card:law.png':'p'}));
</script><script type="module">
const base='/scripts/extensions/third-party/sillytavern-character-stats/';
window.testModules=Promise.all([import(base+'storage.js'),import(base+'file-storage.js'),import('/scripts/utils.js')]).then(([api,files,utils])=>({api,store:files.createFileSettingsStore({fetch:(...args)=>window.fetch(...args),getRequestHeaders:()=>ctx.getRequestHeaders(),hash:utils.getStringHash,legacy:api.createSettingsStore(window)})}));
window.readPrefs=async()=>{const {api,store}=await testModules;return store.load(api.chatKey(ctx))};
window.writePrefs=async data=>{const {api,store}=await testModules;return store.save(api.chatKey(ctx),data)};
window.readPortrait=async name=>{const person=(await readPrefs()).people[name];if(person.image)return person.image;const blob=await fetch('/user/files/'+person.imageFile).then(r=>r.blob());return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})};
</script><script type="module" src="/scripts/extensions/third-party/sillytavern-character-stats/index.js"></script></body></html>`;
const server = http.createServer(async (req, res) => {
    try {
        const pathname = new URL(req.url, 'http://localhost').pathname;
        if (pathname === '/api/files/upload') {
            assert.equal(req.headers['x-csrf-token'], 'test-token');
            if (rejectUploads) { res.writeHead(503); res.end(); return; }
            const chunks = []; for await (const chunk of req) chunks.push(chunk);
            const { name, data } = JSON.parse(Buffer.concat(chunks).toString());
            assert.match(name, /^wani-character-stats-(chat|avatar)-[a-z0-9]+-[a-z0-9]+\.(json|webp|png|jpeg|gif)$/);
            diskFiles.set(name, Buffer.from(data, 'base64'));
            res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ path: `/user/files/${name}` })); return;
        }
        if (pathname.startsWith('/user/files/')) {
            const data = diskFiles.get(path.basename(pathname));
            if (!data) { res.writeHead(404); res.end(); return; }
            res.setHeader('Content-Type', pathname.endsWith('.json') ? 'application/json' : `image/${path.extname(pathname).slice(1)}`);
            res.end(data); return;
        }
        if (pathname === '/scripts/utils.js') {
            res.setHeader('Content-Type', 'text/javascript');
            res.end('export function getStringHash(value,seed=0){let hash=seed;for(const ch of value)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;return hash}'); return;
        }
        if (pathname === '/') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html); return; }
        if (pathname === '/script.js') {
            res.setHeader('Content-Type', 'text/javascript');
            res.end(`export const event_types=Object.fromEntries(['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_EDITED','MESSAGE_UPDATED','MESSAGE_SWIPED','MESSAGE_DELETED','GENERATION_ENDED'].map(x=>[x,x]));export const eventSource={on:(name,cb)=>(window.handlers[name]||=[]).push(cb)};`); return;
        }
        let file;
        if (pathname === '/host.js' || pathname === '/host.css') file = path.join(out, pathname.slice(1));
        else if (pathname === '/scripts/extensions/third-party/sillytavern-character-stats/assets/filigree.svg') file = path.join(root,'assets','filigree.svg');
        else if (/^\/scripts\/extensions\/third-party\/sillytavern-character-stats\/assets\/icons\/[a-z-]+\.svg$/.test(pathname)) file = path.join(root,'assets','icons',path.basename(pathname));
        else if (pathname.startsWith('/scripts/extensions/third-party/sillytavern-character-stats/')) file = path.join(root, path.basename(pathname));
        else { res.writeHead(404); res.end(); return; }
        res.setHeader('Content-Type', file.endsWith('.css') ? 'text/css' : file.endsWith('.svg') ? 'image/svg+xml' : 'text/javascript'); res.end(await readFile(file));
    } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`;
const profile = await import('node:fs/promises').then(fs => fs.mkdtemp(path.join(out, 'chrome-')));
const chrome = process.env.CHROME_PATH || (os.platform() === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'chromium');
const child = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
let connection, browserSocket;
try {
    const browserURL = await new Promise((resolve, reject) => {
        let buffer = '';
        const timeout = setTimeout(() => reject(new Error('Chrome startup timed out')), 15000);
        child.once('error', reject);
        child.stderr.on('data', chunk => { buffer += chunk; const match = buffer.match(/DevTools listening on (ws:\/\/[^\s]+)/); if (match) { clearTimeout(timeout); resolve(match[1]); } });
    });
    async function connect(socketURL) {
        const socket = new WebSocket(socketURL); await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
        let id = 0; const pending = new Map(); const errors = [];
        socket.onmessage = event => { const value = JSON.parse(event.data); if (value.id) { const item = pending.get(value.id); if (!item) return; clearTimeout(item.timeout); pending.delete(value.id); value.error ? item.reject(value.error) : item.resolve(value.result); } else if (value.method === 'Runtime.exceptionThrown') errors.push(value.params.exceptionDetails); };
        return { socket, errors, send(method, params = {}) { return new Promise((resolve, reject) => { const key = ++id; const timeout = setTimeout(() => { pending.delete(key); reject(new Error(`CDP timeout: ${method}`)); }, 15000); pending.set(key, { resolve, reject, timeout }); socket.send(JSON.stringify({ id: key, method, params })); }); } };
    }
    browserSocket = await connect(browserURL);
    const target = await browserSocket.send('Target.createTarget', { url: 'about:blank' });
    const targets = await fetch(browserURL.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.+/, '/json/list')).then(response => response.json());
    connection = await connect(targets.find(item => item.id === target.targetId).webSocketDebuggerUrl);
    const send = connection.send;
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1050, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url });
    const evaluate = async expression => {
        const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, replMode: true });
        if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    };
    const waitFor = async expression => {
        for (let i = 0; i < 50; i++) { if (await evaluate(expression)) return; await new Promise(resolve => setTimeout(resolve, 100)); }
        throw new Error(`Timed out: ${expression}`);
    };
    await waitFor(`!!document.querySelector('#cs-launcher')`);
    await evaluate(`document.querySelector('#cs-launcher').click()`);
    await waitFor(`document.querySelector('.cs-time .cs-value')?.textContent==='15:05'`);
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.cs-user .cs-card')].map(node=>node.classList[1])`), ['cs-appearance','cs-time','cs-date','cs-location','cs-weather','cs-cycle','cs-meters','cs-outfit','cs-inventory','cs-notes']);
    assert.ok(await evaluate(`document.querySelector('.cs-items-page').hidden && !document.querySelector('.cs-status-page').hidden`));
    assert.equal(await evaluate(`document.querySelector('.cs-meter-comment').offsetHeight`), 0);
    await evaluate(`document.querySelector('.cs-meter-toggle').click()`);
    assert.ok(await evaluate(`document.querySelector('.cs-meter-comment').offsetHeight > 0`));
    assert.ok(await evaluate(`document.querySelector('.cs-meter-value').textContent === '0%'`));
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.cs-meter-track')].map(node=>node.getAttribute('aria-valuenow'))`), ['0','14','0']);
    assert.equal(await evaluate(`document.querySelector('.cs-meter-pain .cs-meter-comment').textContent`), 'ничего не болит');
    assert.equal(await evaluate(`new Set([...document.querySelectorAll('.cs-meter-track > div')].map(node=>getComputedStyle(node).backgroundColor)).size`), 3);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-meters').length`), 1);
    const checkWeather = async () => {
        assert.equal(await evaluate(`document.querySelector('.cs-weather h3').textContent`), 'Погода');
        assert.equal(await evaluate(`document.querySelector('.cs-weather h3 .cs-icon').dataset.icon`), 'sun');
        assert.ok(await evaluate(`document.querySelector('.cs-weather h3').offsetHeight > 10`));
        assert.equal(await evaluate(`document.querySelector('.cs-weather .cs-value').textContent`), 'Ясный осенний день ☀');
    };
    await checkWeather();
    // Georgia uses different widths for 0 and 1, even with tabular-nums.
    assert.ok(await evaluate(`(() => {
        const time = document.querySelector('.cs-time .cs-value');
        const date = document.querySelector('.cs-date');
        const original = time.textContent;
        try {
            const offsets = ['11:12', '00:00', '09:45', '18:38', '23:59'].map(value => {
                time.textContent = value;
                return date.getBoundingClientRect().left;
            });
            return new Set(offsets).size === 1;
        } finally {
            time.textContent = original;
        }
    })()`), 'The date divider stays fixed as the clock changes');
    // Only the Items tab overflows. A classic scrollbar must not shrink the portrait or reflow the header.
    const [statusView, itemsView, restoredView] = await evaluate(`(() => {
        const panel = document.querySelector('#cs-panel');
        const body = panel.querySelector('.cs-body');
        const outfit = panel.querySelector('.cs-outfit .cs-value');
        const originalStyle = panel.style.cssText;
        const originalText = outfit.textContent;
        const measure = () => ({
            overflow: body.scrollHeight > body.clientHeight,
            boxes: ['.cs-portrait', '.cs-person-heading', '.cs-time', '.cs-profile-tabs'].map(selector => {
                const { x, y, width, height } = panel.querySelector(selector).getBoundingClientRect();
                return [x, y, width, height];
            }),
        });
        try {
            Object.assign(panel.style, { width: '584px', height: '1000px', maxHeight: 'none', top: '8px' });
            outfit.textContent = originalText.repeat(60);
            const status = measure();
            panel.querySelector('.cs-profile-tab:last-child').click();
            const items = measure();
            panel.querySelector('.cs-profile-tab:first-child').click();
            return [status, items, measure()];
        } finally {
            outfit.textContent = originalText;
            panel.style.cssText = originalStyle;
        }
    })()`);
    assert.equal(statusView.overflow, false);
    assert.equal(itemsView.overflow, true);
    assert.deepEqual(itemsView.boxes, statusView.boxes);
    assert.deepEqual(restoredView, statusView);
    // Outfit folds with native keyboard controls; its preference is saved per person/chat.
    await evaluate(`document.querySelector('.cs-profile-tab:last-child').click()`);
    assert.ok(await evaluate(`document.querySelector('.cs-status-page').hidden && ['time','date','weather','location','inventory'].every(k=>document.querySelector('.cs-'+k).offsetHeight>0)`));
    assert.equal(await evaluate(`document.querySelector('.cs-outfit').open`), true);
    const expandedHeight = await evaluate(`document.querySelector('.cs-outfit').getBoundingClientRect().height`);
    await evaluate(`document.querySelector('.cs-outfit-summary').click()`);
    await waitFor(`(await readPrefs()).people['@user']?.outfitCollapsed===true`);
    assert.ok(await evaluate(`document.querySelector('.cs-outfit').getBoundingClientRect().height<${expandedHeight}`));
    await evaluate(`document.querySelector('.cs-outfit-summary').focus()`);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor(`(await readPrefs()).people['@user']?.outfitCollapsed===false`);
    await evaluate(`document.querySelector('.cs-outfit-summary').click()`);
    await waitFor(`(await readPrefs()).people['@user']?.outfitCollapsed===true`);
    await evaluate(`document.querySelector('.cs-profile-tab:first-child').click()`);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-choice').length`), 2); // user + Camilla
    assert.equal(await evaluate(`!!document.querySelector('.cs-layout .cs-state')`), false);
    assert.equal(await evaluate(`!!document.querySelector('.cs-ornament')||!!document.querySelector('.cs-scene-label')`), false);
    assert.ok(await evaluate(`['.cs-title', '.cs-card h3'].every(s => getComputedStyle(document.querySelector(s)).fontWeight === '700')`));
    assert.equal(await evaluate(`document.querySelectorAll('.cs-name-divider').length`), 1);
    assert.ok(await evaluate(`document.querySelector('.cs-cycle').getBoundingClientRect().width>=document.querySelector('.cs-upper').getBoundingClientRect().width-1`));
    assert.ok(await evaluate(`!!document.querySelector('.cs-notes').closest('.cs-layout')`));
    assert.ok(await evaluate(`document.querySelector('.cs-user .cs-portrait-image').clientHeight/document.querySelector('.cs-user .cs-portrait-image').clientWidth>1.49`));
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.cs-cycle')).background`), await evaluate(`getComputedStyle(document.querySelector('.cs-location')).background`));
    assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.cs-cycle-phase')).color`), await evaluate(`getComputedStyle(document.querySelector('.cs-cycle-top')).color`));
    assert.ok(await evaluate(`parseFloat(getComputedStyle(document.querySelector('.cs-time')).fontSize) > parseFloat(getComputedStyle(document.querySelector('.cs-date')).fontSize)`));
    assert.equal(await evaluate(`document.querySelector('.cs-cycle h3').textContent`), 'Цикл');
    const notApplicableCycle = 'Day:ㅤНеㅤприменимо,ㅤдетскийㅤвозрастㅤ(11ㅤлет);ㅤPregnancy:ㅤNo;ㅤRisk:ㅤNone';
    await evaluate(`window.cycleFixtureMessage=ctx.chat[0].mes;ctx.chat[0].mes=cycleFixtureMessage.replace(/<cycle>[^<]*<\\/cycle>/,'<cycle>'+${JSON.stringify(notApplicableCycle)}+'</cycle>');emit('MESSAGE_EDITED')`);
    await waitFor(`document.querySelector('.cs-cycle-top strong')?.textContent==='Не применимо'`);
    assert.equal(await evaluate(`document.querySelector('.cs-cycle-phase').textContent`), 'детский возраст (11 лет)');
    assert.equal(await evaluate(`!!document.querySelector('.cs-cycle-track')`), false);
    assert.deepEqual(await evaluate(`[...document.querySelector('.cs-cycle-bottom').children].map(node=>node.textContent)`), ['Беременность: Нет', 'Риск: Нет']);
    await evaluate(`ctx.chat[0].mes=cycleFixtureMessage;emit('MESSAGE_EDITED')`);
    await waitFor(`document.querySelector('.cs-cycle-track')?.getAttribute('aria-valuenow')==='29'`);
    // Headings and time retain their display face when the theme changes.
    await evaluate(`document.documentElement.style.setProperty('--mainFontFamily', 'Arial, sans-serif')`);
    assert.ok(await evaluate(`['.cs-title', '.cs-person-heading h2', '.cs-card h3', '.cs-time .cs-value', '.cs-meter-toggle']
        .every(s => getComputedStyle(document.querySelector(s)).fontFamily.startsWith('Georgia'))`));
    assert.ok(await evaluate(`['.cs-appearance .cs-value', '.cs-date .cs-value', '.cs-picker-trigger', '.cs-profile-tab', '.cs-meter-hint']
        .every(s => getComputedStyle(document.querySelector(s)).fontFamily.startsWith('Arial'))`));
    await evaluate(`document.documentElement.style.removeProperty('--mainFontFamily')`);
    assert.ok(await evaluate(`getComputedStyle(document.querySelector('.cs-appearance .cs-value')).fontFamily.startsWith('Georgia')`));
    assert.equal(await evaluate(`!!document.querySelector('.cs-portrait-actions')`), false);
    assert.equal(await evaluate(`document.querySelector('.cs-title-wrap .cs-icon').dataset.icon===document.querySelector('.cs-cycle h3 .cs-icon').dataset.icon`), false);
    assert.equal(await evaluate(`!!document.querySelector('.cs-switcher')`), false);
    await evaluate(`document.querySelector('.cs-picker-trigger').click()`);
    assert.equal(await evaluate(`document.querySelector('.cs-picker-trigger').getAttribute('aria-expanded')`), 'true');
    assert.equal(await evaluate(`document.querySelector('.cs-picker-menu').matches(':popover-open')`), true);
    await evaluate(`document.querySelector('.cs-picker-trigger').click()`);
    assert.equal(await evaluate(`document.querySelector('.cs-picker-trigger').getAttribute('aria-expanded')`), 'false');
    assert.equal(await evaluate(`document.querySelector('.cs-birthday-edit').textContent`),'Указать');
    assert.ok(await evaluate(`document.querySelector('.cs-appearance .cs-value').textContent.includes('19 лет')`));
    // Block values are rendered as text, never as executable HTML.
    await evaluate(`ctx.chat[0].mes+='<user_stats><inventory>&lt;img src=x onerror=alert(1)&gt;</inventory></user_stats>';emit('MESSAGE_EDITED')`);
    await waitFor(`document.querySelector('.cs-inventory .cs-value')?.textContent.includes('onerror')`);
    assert.equal(await evaluate(`document.querySelector('.cs-outfit').open`), false, 'folding survives message rerenders');
    assert.equal(await evaluate(`document.querySelectorAll('.cs-inventory img').length`), 0);
    await evaluate(`ctx.chat[0].mes=ctx.chat[0].mes.replace(/<user_stats><inventory>&lt;img[\\s\\S]*$/,'');emit('MESSAGE_EDITED')`);
    await waitFor(`!document.querySelector('.cs-inventory .cs-value')?.textContent.includes('onerror')`);
    await evaluate(`var meterFixtureScene=ctx.chat[0].mes;ctx.chat[0].mes+='<user_stats><arousal>Unknown &lt;img src=x onerror=alert(1)&gt;</arousal></user_stats>';emit('MESSAGE_EDITED')`);
    await waitFor(`document.querySelector('.cs-meter-arousal .cs-meter-comment')?.textContent.includes('onerror')`);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-meters img,.cs-meter-arousal [role=progressbar]').length`), 0);
    await evaluate(`ctx.chat[0].mes=meterFixtureScene;emit('MESSAGE_EDITED')`);
    await waitFor(`document.querySelector('.cs-meter-arousal [role=progressbar]')?.getAttribute('aria-valuenow')==='0'`);
    await evaluate(`document.querySelector('.cs-birthday-edit').click();document.querySelector('.cs-birthday-input').value='20 июня';document.querySelector('.cs-birthday-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));document.querySelector('.cs-notes-input').value='День рождения: 20 июня.\\nВзять камеру.';document.querySelector('.cs-notes-save').click()`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='20 июня'`);
    assert.ok(await evaluate(`document.querySelector('.cs-notes-input').value.includes('Взять камеру')`));
    const screenshot = async name => { const result = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(path.join(out, name), Buffer.from(result.data, 'base64')); };
    await screenshot('desktop.png');
    await evaluate(`document.querySelectorAll('.cs-filter button')[1].click(); [...document.querySelectorAll('.cs-choice')].find(b=>b.textContent.includes('Ло Трафальгар')).click()`);
    assert.equal(await evaluate(`document.querySelector('.cs-state .cs-value').textContent`), 'В метро по пути на съёмку');
    assert.equal(await evaluate(`!!document.querySelector('.cs-inventory')||!!document.querySelector('.cs-cycle')||!!document.querySelector('.cs-location')`), false);
    assert.equal(await evaluate(`document.querySelector('.cs-presence').textContent`), 'Вне сцены');
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.cs-npc .cs-card')].map(node=>node.classList[1])`), ['cs-time','cs-date','cs-state','cs-weather','cs-meters','cs-outfit','cs-appearance','cs-notes']);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-profile-tabs').length`), 0);
    await checkWeather();
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.cs-meter-track')].map(node=>node.getAttribute('aria-valuenow'))`), ['42','18','0']);
    assert.ok(await evaluate(`document.querySelector('.cs-meter-arousal .cs-meter-comment').textContent.includes('самоконтролем')`));
    assert.equal(await evaluate(`document.querySelector('.cs-outfit').open`), true, 'NPC outfit has an independent preference');
    await evaluate(`document.querySelector('.cs-outfit-summary').click()`);
    await waitFor(`(await readPrefs()).people['Ло']?.outfitCollapsed===true`);
    assert.ok((await evaluate(`document.querySelector('.cs-appearance .cs-value').textContent`)).includes('adult'));
    assert.equal(await evaluate(`document.querySelector('.cs-appearance h3').textContent`), 'Внешность');
    assert.ok(await evaluate(`document.querySelector('.cs-outfit').getBoundingClientRect().top >= document.querySelector('.cs-meters').getBoundingClientRect().bottom - 1`));
    assert.equal(await evaluate(`document.querySelector('.cs-weather').nextElementSibling.classList.contains('cs-meters')`),true);
    assert.equal(await evaluate(`document.querySelector('.cs-meters').nextElementSibling.classList.contains('cs-outfit')`),true);
    assert.equal(await evaluate(`document.querySelector('.cs-notes-input').value`),'');
    await evaluate(`document.querySelector('.cs-notes-input').value='Знаком с Алисой';document.querySelector('.cs-notes-save').click()`);
    await screenshot('npc.png');
    // Theme changes are live, including contrast on a light theme.
    await evaluate(`document.documentElement.style.setProperty('--SmartThemeBlurTintColor','#f4efe3');document.documentElement.style.setProperty('--SmartThemeBodyColor','#29251d');document.documentElement.style.setProperty('--SmartThemeQuoteColor','#80572a')`);
    await screenshot('light.png');
    assert.equal(await evaluate(`new Set([...document.querySelectorAll('.cs-meter-track > div')].map(node=>getComputedStyle(node).backgroundColor)).size`), 3);
    await evaluate(`document.documentElement.removeAttribute('style');document.querySelector('.cs-choice').click()`);
    // Meters can be hidden independently without changing the supplied story data.
    await evaluate(`document.querySelector('[aria-label="Настройки"]').click()`);
    await waitFor(`!!document.querySelector('.cs-settings')`);
    await evaluate(`var painCheck=[...document.querySelectorAll('.cs-checkbox')].find(label=>label.textContent==='Боль').querySelector('input');painCheck.checked=false;painCheck.dispatchEvent(new Event('change'));document.querySelector('[aria-label="Назад"]').click()`);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-meter').length`), 2);
    assert.equal(await evaluate(`!!document.querySelector('.cs-meter-pain')`), false);
    await evaluate(`document.querySelector('[aria-label="Настройки"]').click()`);
    await waitFor(`!!document.querySelector('.cs-settings')`);
    await evaluate(`var painCheck=[...document.querySelectorAll('.cs-checkbox')].find(label=>label.textContent==='Боль').querySelector('input');painCheck.checked=true;painCheck.dispatchEvent(new Event('change'));document.querySelector('[aria-label="Назад"]').click()`);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-meter').length`), 3);
    // Alias editor and local display names survive reopening settings.
    await evaluate(`document.querySelector('[aria-label="Настройки"]').click()`);
    await waitFor(`!!document.querySelector('.cs-settings')`);
    await evaluate(`var inputs=document.querySelectorAll('.cs-settings input[type=text]');inputs[0].value='Алиса ✦';document.querySelector('.cs-primary').click()`);
    await waitFor(`(await window.readPrefs()).people['@user'].displayName==='Алиса ✦'`);
    // Configure NPC aliases and custom display labels without touching Thoughts.
    await evaluate(`var selects=document.querySelectorAll('.cs-settings select');var who=selects[selects.length-1];who.value='Ло';who.dispatchEvent(new Event('change'))`);
    await evaluate(`var textInputs=document.querySelectorAll('.cs-settings input[type=text]');textInputs[0].value='Капитан';textInputs[1].value='Трафальгар, Captain';document.querySelector('.cs-primary').click()`);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('ct_profiles_v1')).p.displayNames['Ло']`), 'Ло Трафальгар');
    await waitFor(`(await window.readPrefs()).people['Ло']?.aliases.includes('Captain')`);
    // Exercise the actual portrait file picker and canvas upload path.
    const png = process.env.PROFILE_DEMO || path.join(out, 'portrait.png');
    if (!process.env.PROFILE_DEMO) await writeFile(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1cAAAAASUVORK5CYII=', 'base64'));
    await evaluate(`window.realClick=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file')window.testFileInput=this;else window.realClick.call(this)};document.querySelector('.cs-setting-actions button:nth-child(2)').click()`);
    async function chooseFile(file) {
        const document = await send('DOM.getDocument');
        const { nodeId } = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: 'input[type=file]' });
        assert.ok(nodeId);
        await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    }
    const rectangleFixture = path.join(out, 'rectangle-fixture.png');
    await writeFile(rectangleFixture,Buffer.from(await evaluate(`(()=>{const c=document.createElement('canvas');c.width=200;c.height=300;c.getContext('2d').fillRect(0,0,200,300);return c.toDataURL().split(',')[1]})()`),'base64'));
    await chooseFile(rectangleFixture);
    await waitFor(`document.querySelector('.cs-notice').textContent.includes('квадратная')`);
    assert.ok(await evaluate(`!(await window.readPrefs()).people['Ло'].image`));
    await evaluate(`document.querySelector('.cs-setting-actions button:nth-child(2)').click()`);
    await chooseFile(png);
    await waitFor(`(await window.readPrefs()).people['Ло'].imageFile?.endsWith('.webp')`);
    if (process.env.PROFILE_DEMO) await writeFile(path.join(out,'demo-avatar.dataurl'), await evaluate(`await window.readPortrait('Ло')`));
    // Backup download includes the uploaded image; importing restores edited labels.
    const downloads = path.join(out, `downloads-${Date.now()}`); await mkdir(downloads);
    await browserSocket.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await evaluate(`[...document.querySelectorAll('.cs-settings button')].find(b=>b.textContent==='Экспорт').click()`);
    let exported;
    for (let i = 0; i < 50; i++) {
        const files = await readdir(downloads); const match = files.find(file => file.endsWith('.json'));
        if (match) { exported = path.join(downloads, match); break; } await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(exported, 'Backup file downloaded');
    const savedBackup = JSON.parse(await readFile(exported, 'utf8'));
    assert.ok(savedBackup.settings.people['Ло'].image.startsWith('data:image/'));
    assert.equal(savedBackup.settings.people['@user'].displayName, 'Алиса ✦');
    assert.equal(savedBackup.settings.people['@user'].birthday, '20 июня');
    assert.ok(savedBackup.settings.people['@user'].notes.includes('Взять камеру'));
    assert.equal(savedBackup.settings.people['Ло'].notes,'Знаком с Алисой');
    assert.equal(savedBackup.settings.people['@user'].outfitCollapsed, true);
    assert.equal(savedBackup.settings.people['Ло'].outfitCollapsed, true);
    await evaluate(`document.querySelector('.cs-settings input[type=text]').value='Изменено';document.querySelector('.cs-primary').click();window.confirm=()=>true;[...document.querySelectorAll('.cs-settings button')].find(b=>b.textContent==='Импорт').click()`);
    await chooseFile(exported);
    await waitFor(`(await window.readPrefs()).people['Ло'].displayName==='Капитан'`);
    // Shared uploaded avatars are used directly, without a second live copy.
    await evaluate(`var shared=JSON.parse(localStorage.getItem('ct_profiles_v1'));shared.p.uploads['Ло']=await window.readPortrait('Ло');localStorage.setItem('ct_profiles_v1',JSON.stringify(shared));document.querySelectorAll('.cs-setting-actions button')[2].click()`);
    await waitFor(`!(await window.readPrefs()).people['Ло'].imageFile`);
    await evaluate(`document.querySelector('[aria-label="Назад"]').click()`);
    await evaluate(`[...document.querySelectorAll('.cs-choice')].find(b=>b.textContent.includes('Капитан')).click()`);
    await waitFor(`!!document.querySelector('.cs-portrait-image img')`);
    await waitFor(`document.querySelector('.cs-portrait-image').classList.contains('cs-has-image')`);
    assert.ok(await evaluate(`Math.abs(document.querySelector('.cs-portrait-image').clientHeight-document.querySelector('.cs-portrait-image').clientWidth)<2`), 'Square avatar has a square frame');
    assert.ok(await evaluate(`document.querySelector('.cs-portrait').clientHeight-document.querySelector('.cs-portrait-image').clientHeight<=16`), 'The portrait frame has no separate button strip or empty footer');
    assert.equal(await evaluate(`document.querySelector('.cs-portrait-image img').src===JSON.parse(localStorage.getItem('ct_profiles_v1')).p.uploads['Ло']`), true);
    await evaluate(`var tall=document.createElement('canvas');tall.width=10;tall.height=30;tall.getContext('2d').fillRect(0,0,10,30);var shared=JSON.parse(localStorage.getItem('ct_profiles_v1'));shared.p.uploads['Ло']=tall.toDataURL();localStorage.setItem('ct_profiles_v1',JSON.stringify(shared));document.querySelector('[aria-label="Обновить данные"]').click()`);
    await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalHeight===30`);
    assert.ok(await evaluate(`Math.abs(document.querySelector('.cs-portrait-image').clientHeight-document.querySelector('.cs-portrait-image').clientWidth)<2`), 'The review layout keeps a square frame regardless of source proportions');
    for (const height of [100,125,139,140,141,175,300]) {
        await evaluate(`var portrait=document.createElement('canvas');portrait.width=100;portrait.height=${height};portrait.getContext('2d').fillRect(0,0,100,${height});var shared=JSON.parse(localStorage.getItem('ct_profiles_v1'));shared.p.uploads['Ло']=portrait.toDataURL();localStorage.setItem('ct_profiles_v1',JSON.stringify(shared));document.querySelector('[aria-label="Обновить данные"]').click()`);
        await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalHeight===${height}`);
        assert.ok(await evaluate(`[...document.querySelectorAll('.cs-layout .cs-card')].every(node=>{const box=node.getBoundingClientRect(),outer=document.querySelector('.cs-layout').getBoundingClientRect();return box.left>=outer.left-1&&box.right<=outer.right+1})`), `Portrait ratio ${height}/100 does not push data outside the layout`);
        assert.ok(await evaluate(`document.querySelector('.cs-outfit').getBoundingClientRect().top-document.querySelector('.cs-meters').getBoundingClientRect().bottom<=12`), 'Outfit spacing stays compact for every portrait ratio');
        assert.ok(await evaluate(`document.querySelector('.cs-portrait-image img').getBoundingClientRect().height<=302`), 'The fixed square NPC frame stays bounded');
    }
    await evaluate(`document.querySelector('.cs-choice').click()`);
    await evaluate(`document.querySelector('.cs-portrait-edit').click()`);
    await chooseFile(rectangleFixture);
    await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalHeight===300`);
    assert.ok(await evaluate(`Math.abs(document.querySelector('.cs-portrait-image').clientWidth/document.querySelector('.cs-portrait-image').clientHeight-2/3)<.01`));
    assert.ok(await evaluate(`getComputedStyle(document.querySelector('.cs-portrait-image img')).objectFit==='cover'`));
    await screenshot('user-portrait.png');
    // Reproduce the long real-world user fields at the Roleplay Tools panel width.
    const longUser = `<user_stats><basic_info>Алиса's appearance: 19 лет (день рождения 20 июня); 172 см; 48 кг; стройная; B-cup; человек; длинные прямые рыжие волосы до бёдер, чёлка; большие округлые зелёные глаза; три маленьких родинки треугольником на тыльной стороне левой руки; летние веснушки на коленях; запах лилий.</basic_info><outfit>Причёска: Распущенные, уложенные для съёмки;\nВерх: Длинный объёмный вязаный свитер с узором из ёлок и снежинок;\nНиз: Тёмные облегающие брюки;\nНижнее бельё: Комплект белья;\nОбувь: Сапожки орехового цвета с мехом;\nАксессуары: Матовые серьги из чернёного серебра;</outfit><inventory>Алиса's inventory: сумочка, телефон, ключи от квартиры и повседневная одежда (в комнате подготовки).</inventory><cycle>Day: 8/28, фолликулярная фаза; Pregnancy: No; Risk: None</cycle>${userMeters}</user_stats><char_stats><char_info>Ло: 19 лет; 191 см; 78 кг; стройный; человек; короткие чёрные волосы; серые глаза; многочисленные татуировки на руках, плечах, груди и спине; небольшая бородка; золотые серьги-кольца.</char_info><char_outfit>Outfit = Ло: Тёмная рубашка поверх чёрной футболки, джинсы, кроссовки и рюкзак</char_outfit><char_notes>State = Ло: смотрит всю съёмку Алисы и ждёт её у двери комнаты подготовки с рюкзаком и сидром</char_notes><char_mood>Mood = Ло: спокойный, гордый за Алису, нетерпеливый</char_mood>${npcMeters}</char_stats><general_stats><location>Нью-Йорк, Манхэттен, Парк-авеню (Дом Скандинавии, галерея у входа в комнату подготовки)</location><date>Четверг, 05.11.26</date><time>16:50</time><weather>Ясный ранний ноябрьский вечер 🌆</weather></general_stats>`;
    await evaluate(`ctx.chat=[{mes:${JSON.stringify(longUser)}}];emit('MESSAGE_EDITED')`);
    await waitFor(`document.querySelector('.cs-outfit .cs-value')?.textContent.includes('Сапожки')`);
    try {
        const demo = await readFile(path.join(out,'fullbody-avatar.dataurl'),'utf8');
        await evaluate(`var localKey=(await testModules).api.chatKey(ctx);var saved=await readPrefs();saved.people['@user'].image=${JSON.stringify(demo.trim())};await writePrefs(saved);window.dispatchEvent(new StorageEvent('storage',{key:localKey}))`);
        await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalWidth>200`);
    } catch (error) { if(error.code!=='ENOENT')throw error; }
    await evaluate(`var inherited=document.createElement('style');inherited.id='heading-theme-fixture';inherited.textContent='#cs-panel h3{border-left:3px solid gold!important;box-shadow:inset 3px 0 gold!important}#cs-panel h3::before{content:"";display:block;width:3px;background:gold}';document.head.append(inherited)`);
    const rect = selector => evaluate(`document.querySelector('${selector}').getBoundingClientRect().toJSON()`);
    await evaluate(`document.querySelector('.cs-profile-tab:last-child').click()`);
    for(const width of [570,730,1000]) {
        await evaluate(`document.querySelector('#cs-panel').style.width='${width}px'`);
        const outer=await rect('.cs-upper'),outfit=await rect('.cs-outfit'),inventory=await rect('.cs-inventory');
        {assert.ok(outfit.width>=outer.width-1);assert.ok(inventory.width>=outer.width-1);assert.ok(outfit.top>=Math.max((await rect('.cs-portrait')).bottom,(await rect('.cs-appearance')).bottom)-1);}
        assert.ok(outfit.top >= (await rect('.cs-weather')).bottom);
        assert.ok(await evaluate(`[...document.querySelectorAll('.cs-card h3')].every(n=>getComputedStyle(n).borderLeftWidth==='0px'&&getComputedStyle(n).boxShadow==='none'&&getComputedStyle(n,'::before').content==='none')`));
    }
    await evaluate(`document.querySelector('.cs-profile-tab:first-child').click()`);
    await evaluate(`Object.assign(document.querySelector('#cs-panel').style,{width:'570px',top:'16px'})`);
    const userPanel=await rect('#cs-panel');
    const userShot=await send('Page.captureScreenshot',{format:'png',clip:{x:userPanel.x,y:userPanel.y,width:userPanel.width,height:userPanel.height,scale:1}});
    await writeFile(path.join(out,'user-narrow-fixed.png'),Buffer.from(userShot.data,'base64'));
    await evaluate(`[...document.querySelectorAll('.cs-choice')].find(b=>b.textContent.includes('Капитан')).click()`);
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.cs-details')).display`),'grid');
    assert.ok(await evaluate(`Math.abs(document.querySelector('.cs-portrait-image').clientHeight-document.querySelector('.cs-portrait-image').clientWidth)<2`));
    assert.ok((await rect('.cs-outfit')).width>=(await rect('.cs-upper')).width-1);
    const npcPanel=await rect('#cs-panel');const npcShot=await send('Page.captureScreenshot',{format:'png',clip:{x:npcPanel.x,y:npcPanel.y,width:npcPanel.width,height:npcPanel.height,scale:1}});await writeFile(path.join(out,'npc-narrow-unchanged.png'),Buffer.from(npcShot.data,'base64'));
    await evaluate(`document.querySelector('.cs-choice').click();document.querySelector('#heading-theme-fixture').remove();document.querySelector('#cs-panel').style.width='1000px'`);

    // Review screenshots use the real UI and the same theme/assets as the extension.
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1640, deviceScaleFactor: 1, mobile: false });
    await evaluate(`Object.assign(document.querySelector('#cs-panel').style,{width:'650px',height:'1500px',left:'24px',top:'24px'});document.querySelector('.cs-body').scrollTop=0`);
    const profilePanel=await rect('#cs-panel');
    const profileShot=await send('Page.captureScreenshot',{format:'png',clip:{x:profilePanel.x,y:profilePanel.y,width:profilePanel.width,height:profilePanel.height,scale:1}});
    await writeFile(path.join(out,'profile-user-meters.png'),Buffer.from(profileShot.data,'base64'));
    const metersArea=await evaluate(`(()=>{const first=document.querySelector('.cs-cycle').getBoundingClientRect(),last=document.querySelector('.cs-meters').getBoundingClientRect();return {x:first.x,y:first.y,width:first.width,height:last.bottom-first.y}})()`);
    const metersShot=await send('Page.captureScreenshot',{format:'png',clip:{...metersArea,scale:1}});
    await writeFile(path.join(out,'user-meters-detail.png'),Buffer.from(metersShot.data,'base64'));
    await evaluate(`[...document.querySelectorAll('.cs-choice')].find(b=>b.textContent.includes('Капитан')).click()`);
    const npcProfilePanel=await rect('#cs-panel');
    const npcProfileShot=await send('Page.captureScreenshot',{format:'png',clip:{x:npcProfilePanel.x,y:npcProfilePanel.y,width:npcProfilePanel.width,height:npcProfilePanel.height,scale:1}});
    await writeFile(path.join(out,'profile-npc-meters.png'),Buffer.from(npcProfileShot.data,'base64'));
    const npcMetersArea=await evaluate(`(()=>{const first=document.querySelector('.cs-state').getBoundingClientRect(),last=document.querySelector('.cs-notes').getBoundingClientRect();return {x:first.x,y:first.y,width:first.width,height:last.bottom-first.y}})()`);
    const npcMetersShot=await send('Page.captureScreenshot',{format:'png',clip:{...npcMetersArea,scale:1}});
    await writeFile(path.join(out,'npc-meters-detail.png'),Buffer.from(npcMetersShot.data,'base64'));
    await evaluate(`document.querySelector('.cs-choice').click();Object.assign(document.querySelector('#cs-panel').style,{width:'1000px',height:'auto',top:'16px'})`);
    await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1050, deviceScaleFactor: 1, mobile: false });

    // Changing a swipe removes old scene fields and updates the selected outfit.
    await evaluate(`ctx.chat[0].mes='<user_stats><outfit>Новое платье</outfit></user_stats>';emit('MESSAGE_SWIPED')`);
    await waitFor(`document.querySelector('.cs-outfit .cs-value')?.textContent==='Новое платье'`);
    assert.equal(await evaluate(`!!document.querySelector('.cs-time')`), false);
    assert.equal(await evaluate(`!!document.querySelector('.cs-meters')`), false, 'swiped-away stats do not survive as fabricated zeroes');
    await evaluate(`ctx.chat=[];emit('MESSAGE_DELETED')`);
    await waitFor(`document.querySelector('.cs-outfit .cs-value')?.textContent==='Нет данных'`);
    await evaluate(`ctx.chatId='chat-two';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-person-heading h2')?.textContent==='Алиса'`);
    assert.equal(await evaluate(`document.querySelectorAll('.cs-choice').length`), 1);
    assert.equal(await evaluate(`document.querySelector('.cs-notes-input').value`),'');
    assert.equal(await evaluate(`document.querySelector('.cs-birthday-edit').textContent`),'Указать');
    assert.equal(await evaluate(`document.querySelector('.cs-outfit').open`), true, 'new chats start with outfit expanded');
    await evaluate(`ctx.chatId='chat-one';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='20 июня'`);
    assert.equal(await evaluate(`document.querySelector('.cs-outfit').open`), false, 'returning to a chat restores its folded outfit');
    assert.ok(await evaluate(`document.querySelector('.cs-notes-input').value.includes('Взять камеру')`));
    await evaluate(`ctx.chatId='chat-two';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='Указать'`);
    await evaluate(`ctx.chat[0]={mes:'<user_stats><outfit>Кардиган и клетчатая юбка</outfit><inventory>Сумка, телефон, ключи</inventory><cycle>Day: 8/28, текущая фаза; Pregnancy: No; Risk: None</cycle>${userMeters}</user_stats><general_stats><location>Внутренний сад</location><date>Чт, 05.11.26</date><time>15:05</time><weather>Ясно ☀</weather></general_stats>'};emit('MESSAGE_RECEIVED')`);
    await waitFor(`document.querySelector('.cs-time .cs-value')?.textContent==='15:05'`);
    // Mobile remains reachable without page-level horizontal scrolling.
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await screenshot('mobile.png');
    assert.equal(await evaluate(`document.querySelector('.cs-body').scrollWidth<=document.querySelector('.cs-body').clientWidth+1`), true);
    assert.equal(await evaluate(`document.querySelector('.cs-picker-trigger').getBoundingClientRect().right<=document.querySelector('.cs-controls').getBoundingClientRect().left`), true);
    // Real optional host integration, when its fixtures were fetched locally.
    try {
        await readFile(path.join(out, 'host.js'));
        await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1050, deviceScaleFactor: 1, mobile: false });
        await evaluate(`var css=document.createElement('link');css.rel='stylesheet';css.href='/host.css';document.head.append(css);var host=document.createElement('script');host.type='module';host.src='/host.js';document.body.append(host)`);
        await waitFor(`!!window.WaniRoleplayTools`);
        await evaluate(`window.WaniRoleplayTools.open('character-stats')`);
        await waitFor(`document.querySelector('#cs-panel')?.dataset.rptDocked==='true'`);
        await screenshot('docked.png');
        assert.equal(await evaluate(`document.querySelector('#cs-panel').getBoundingClientRect().width>100`), true);
        assert.equal(await evaluate(`document.querySelector('.cs-body').scrollWidth<=document.querySelector('.cs-body').clientWidth+1`), true);
    } catch (error) { if (error.code !== 'ENOENT') throw error; console.log('Host fixtures not present; host integration skipped.'); }
    // Disk saves work even when localStorage has no free space.
    await evaluate(`localStorage.setItem('other-extension-sentinel','keep');window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(String(key).startsWith('wani_character_stats_v1::'))throw new DOMException('Simulated full localStorage','QuotaExceededError');return originalSetItem.call(this,key,value)}`);
    await evaluate(`document.querySelector('.cs-birthday-edit').click();document.querySelector('.cs-birthday-input').value='07.11.2001';document.querySelector('.cs-birthday-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='07.11.2001'`);
    await evaluate(`document.querySelector('.cs-notes-input').value='Запись на диске';document.querySelector('.cs-notes-input').dispatchEvent(new Event('input'));document.querySelector('.cs-notes-save').click()`);
    await waitFor(`document.querySelector('.cs-notes-status')?.textContent==='Сохранено'`);
    await evaluate(`document.querySelector('.cs-portrait-edit').click()`); await chooseFile(rectangleFixture);
    await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalHeight===300`);
    const savedDisk = await evaluate(`await readPrefs()`);
    assert.equal(savedDisk.people['@user'].birthday, '07.11.2001');
    assert.equal(savedDisk.people['@user'].notes, 'Запись на диске');
    assert.ok(savedDisk.people['@user'].imageFile.endsWith('.webp'));
    assert.equal(savedDisk.people['@user'].image, '');
    assert.equal(await evaluate(`localStorage.getItem('other-extension-sentinel')`), 'keep');
    assert.ok(await evaluate(`!Object.keys(localStorage).some(k=>k.startsWith('wani_character_stats_v1::'))`));
    // Reload creates new store instances and reads files instead of browser data.
    await send('Page.reload'); await waitFor(`!!document.querySelector('#cs-launcher')`);
    await evaluate(`document.querySelector('#cs-launcher').click();ctx.chatId='chat-two';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='07.11.2001'`);
    assert.equal(await evaluate(`document.querySelector('.cs-notes-input').value`), 'Запись на диске');
    await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalHeight===300`);
    // Server failures never show Saved; retry uses the same in-memory text.
    await evaluate(`ctx.chatId='chat-one';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='20 июня'`);
    assert.equal(await evaluate(`document.querySelector('.cs-outfit').open`), false, 'folded outfit survives a full page reload');
    await evaluate(`ctx.chatId='chat-two';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-birthday-edit')?.textContent==='07.11.2001'`);
    rejectUploads = true;
    await evaluate(`document.querySelector('.cs-notes-input').value='Повтор после ошибки';document.querySelector('.cs-notes-input').dispatchEvent(new Event('input'));document.querySelector('.cs-notes-save').click()`);
    await waitFor(`document.querySelector('.cs-notice').textContent.includes('Не удалось подтвердить')`);
    assert.notEqual(await evaluate(`document.querySelector('.cs-notes-status').textContent`), 'Сохранено');
    assert.equal((await evaluate(`await readPrefs()`)).people['@user'].notes, 'Запись на диске');
    rejectUploads = false;
    await evaluate(`document.querySelector('.cs-notes-save').click()`);
    await waitFor(`document.querySelector('.cs-notes-status').textContent==='Сохранено'&&document.querySelector('.cs-notice').hidden`);
    // Both legacy stores migrate; unrelated extensions and failed migrations survive intact.
    await evaluate(`window.storageApi=(await testModules).api;window.oldLocalKey=storageApi.chatKey({...ctx,chatId:'legacy-local'});window.oldDbKey=storageApi.chatKey({...ctx,chatId:'legacy-idb'});var old=await readPrefs();old.people['@user'].image=await readPortrait('@user');old.people['@user'].imageFile='';old.people['@user'].notes='Legacy local';localStorage.setItem(oldLocalKey,JSON.stringify(old));await new Promise((resolve,reject)=>{var request=indexedDB.open(storageApi.PREFIX,1);request.onsuccess=()=>{var db=request.result;var tx=db.transaction('chats','readwrite');old.people['@user'].notes='Legacy IDB';tx.objectStore('chats').put(old,oldDbKey);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)}});document.querySelector('[aria-label="Настройки"]').click()`);
    await waitFor(`!!document.querySelector('.cs-settings')`);
    rejectUploads = true;
    await evaluate(`[...document.querySelectorAll('.cs-settings button')].find(b=>b.textContent==='Перенести остальные чаты из браузера').click()`);
    await waitFor(`document.querySelector('.cs-notice').textContent.includes('Не удалось подтвердить')`);
    assert.ok(await evaluate(`!!localStorage.getItem(oldLocalKey)`));
    rejectUploads = false;
    await evaluate(`[...document.querySelectorAll('.cs-settings button')].find(b=>b.textContent==='Перенести остальные чаты из браузера').click()`);
    await waitFor(`document.querySelector('.cs-notice').textContent.includes('Перенесено профилей: 2')`);
    assert.equal(await evaluate(`localStorage.getItem(oldLocalKey)`), null);
    assert.equal(await evaluate(`localStorage.getItem('other-extension-sentinel')`), 'keep');
    assert.equal(await evaluate(`(await storageApi.createSettingsStore(window).load(oldDbKey)).people['@user']`), undefined);
    await evaluate(`ctx.chatId='legacy-local';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-notes-input')?.value==='Legacy local'`);
    await waitFor(`document.querySelector('.cs-portrait-image img')?.naturalHeight===300`);
    await evaluate(`ctx.chatId='legacy-idb';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-notes-input')?.value==='Legacy IDB'`);
    // Current-chat migration also runs automatically on opening it.
    await evaluate(`var autoKey=storageApi.chatKey({...ctx,chatId:'legacy-auto'});var auto=storageApi.defaults();auto.people['@user']={birthday:'20 июня',notes:'Automatic migration'};localStorage.setItem(autoKey,JSON.stringify(auto));ctx.chatId='legacy-auto';emit('CHAT_CHANGED')`);
    await waitFor(`document.querySelector('.cs-notes-input')?.value==='Automatic migration'`);
    assert.equal(await evaluate(`localStorage.getItem(autoKey)`), null);
    assert.equal(await evaluate(`document.querySelector('.cs-birthday-edit').textContent`), '20 июня');
    console.log('File storage passed: separate portraits, quota independence, reload, failed-save retry, automatic and bulk migration from localStorage/IndexedDB, verified cleanup, untouched other extensions.');

    assert.deepEqual(connection.errors, []);
    console.log('Browser checks passed: user/NPC fields, aliases, themes, swipe/delete rollback, chat isolation, mobile and optional Roleplay Tools docking.');
} finally {
    if (browserSocket) { try { await browserSocket.send('Browser.close'); } catch {} browserSocket.socket.close(); }
    connection?.socket.close(); child.kill(); child.stderr?.destroy(); child.unref();
    server.closeAllConnections?.(); server.close();
}
