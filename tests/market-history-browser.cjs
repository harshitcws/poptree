const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const output = path.resolve(__dirname, '../output/market-history');
const metro = process.env.MARKET_METRO_URL || 'http://127.0.0.1:8083';
const periods = { '15 Days':'15d', '1 Month':'1m', '6 Months':'6m', '1 Year':'1y', '5 Years':'5y' };
const demoFixtures = JSON.parse(execFileSync(process.env.POPWOOD_TEST_PHP || path.resolve(__dirname, '../output/market-history/php/php.exe'), [path.join(__dirname, 'market-history-demo-fixtures.php')], {encoding:'utf8'}));
// Deliberately isolated test data. This module is not imported by the application.
function fixture(period, mode) {
  if (mode === 'demo') return demoFixtures[period];
  const length = mode === 'empty' ? 0 : mode === 'single' ? 1 : period === '6m' ? 184 : period === '1y' ? 53 : period === '5y' ? 61 : 15;
  const step = period === '5y' ? 30 : period === '1y' ? 7 : 1;
  return { success:true, data:{period, series:{market:'Poplar Market',wood_type:'Poplar',currency:'INR',unit:'Qtl'},
    start_at:'2021-09-01T00:00:00Z', end_at:'2026-09-24T12:00:00Z', resolution:period==='5y'?'month':period==='1y'?'week':'day',
    points:Array.from({length},(_,i)=>({id:String(i), recorded_at:new Date(Date.UTC(2026,8,24,9) - (length-1-i)*step*86400000).toISOString(), price:1250+(i%7)*17.25})),
  }};
}
async function run() {
  fs.mkdirSync(output,{recursive:true});
  const server=http.createServer((req,res)=>{
    if (req.url !== '/') {
      http.get(`${metro}${req.url}`, upstream => { res.writeHead(upstream.statusCode, upstream.headers); upstream.pipe(res); })
        .on('error', () => res.writeHead(502).end());
      return;
    }
    res.writeHead(200,{'Content-Type':'text/html'}).end(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body,#root{height:100%;margin:0}body{overflow:hidden}#root{display:flex;flex-direction:column}</style></head><body><div id="root"></div><script src="${metro}/tests/market-history-preview.bundle?platform=web&dev=true&hot=false"></script></body></html>`);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch({channel:'chrome',headless:true});
    const context=await browser.newContext();
    let mode='content'; const requests=[]; const errors=[];
    await context.route('https://ridhisidhiwood.com/**', async route=>{
      const url=new URL(route.request().url());
      if (url.pathname.endsWith('/rates/history') || url.searchParams.get('rest_route')?.endsWith('/rates/history')) {
        const period=url.searchParams.get('period');requests.push(period);
        await route.fulfill({status:mode==='error'?503:200,contentType:'application/json',body:JSON.stringify(fixture(period,mode))});
      } else await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:{
        primary_rate:{market:'Poplar Market',wood_type:'Poplar',currency:'INR',unit:'Qtl',price:mode==='demo'?'1420.125':'1350',updated_label:'Test publication'},
      }})});
    });
    const page=await context.newPage(); page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    page.on('requestfailed',r=>console.error('Request failed:',r.url(),r.failure()?.errorText));
    const url=`http://127.0.0.1:${server.address().port}`;
    await page.goto(url,{waitUntil:'load',timeout:180000});
    const chart=page.getByTestId('market-history-section');
    await chart.locator('svg path').first().waitFor({timeout:180000});
    await page.screenshot({path:path.join(output,'preview-initial.png'),fullPage:true});
    assert.equal(requests[0],'15d');
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:1000});
      await page.getByRole('radio',{name:'15 Days',exact:true}).click();
      await chart.scrollIntoViewIfNeeded(); await page.waitForTimeout(350);
      const geometry=await chart.evaluate(el=>{
        const frame=el.getBoundingClientRect();
        const out=[...el.querySelectorAll('svg text')].filter(t=>t.textContent).map(t=>t.getBoundingClientRect()).filter(r=>r.left<frame.left-1||r.right>frame.right+1);
        return {width:frame.width,x:frame.x,right:frame.right,overflow:out.length,invalid:[...el.querySelectorAll('svg path')].some(p=>/NaN|Infinity/.test(p.getAttribute('d')||''))};
      });
      assert(geometry.x>=0 && geometry.right<=width+1,`Frame overflow at ${width}`);
      assert.equal(geometry.overflow,0,`Axis labels clipped at ${width}`); assert.equal(geometry.invalid,false);
      await page.screenshot({path:path.join(output,`chart-${width}.png`),fullPage:true});
    }
    await page.setViewportSize({width:390,height:1000});
    for (const [label,id] of Object.entries(periods)) {
      await page.getByRole('radio',{name:label,exact:true}).click();
      await page.waitForFunction(()=>!document.body.innerText.includes('Loading market history...'));
      assert.equal(requests.at(-1),id); assert.equal(await page.getByRole('radio',{name:label,exact:true}).getAttribute('aria-checked'),'true');
      if (id==='6m'||id==='5y') await page.screenshot({path:path.join(output,`chart-${id}.png`),fullPage:true});
    }
    const before=await page.getByTestId('market-rate-tooltip').innerText();
    await page.getByRole('button',{name:'Previous rate',exact:true}).click();
    assert.notEqual(await page.getByTestId('market-rate-tooltip').innerText(),before);
    assert.match(await page.getByTestId('market-rate-tooltip').innerText(), /UTC/);
    await page.getByRole('button',{name:'Next rate',exact:true}).click();assert.equal(await page.getByTestId('market-rate-tooltip').innerText(),before);
    for (const nextMode of ['single','empty','error']) {
      mode=nextMode;await page.reload({waitUntil:'load'});
      const expected=mode==='empty'?'No published rates for this period.':mode==='error'?'Could not load market history':'1 observation';
      await page.getByText(expected,{exact:false}).first().waitFor({timeout:30000});
      await page.setViewportSize({width:390,height:1000});
      await page.screenshot({path:path.join(output,`chart-${mode}.png`),fullPage:true});
    }
    mode='content';await page.getByRole('button',{name:'Retry market history'}).click();await chart.locator('svg path').first().waitFor();
    mode='demo';await page.reload({waitUntil:'load'});
    await page.getByText('Demo history | Daily close',{exact:true}).waitFor();
    for (const [label,id] of Object.entries(periods)) {
      await page.getByRole('radio',{name:label,exact:true}).click();
      await page.getByTestId('market-rate-tooltip').waitFor();
      assert.match(await page.getByTestId('market-rate-tooltip').innerText(), /1,420.125/);
      assert.equal(requests.at(-1),id);
    }
    await page.getByRole('radio',{name:'6 Months',exact:true}).click();
    await page.getByText('185 observations',{exact:true}).waitFor();
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:1000});await page.waitForTimeout(250);
      await page.screenshot({path:path.join(output,`chart-demo-${width}.png`),fullPage:true});
    }
    await page.getByRole('button',{name:'Previous rate',exact:true}).click();
    assert.match(await page.getByTestId('market-rate-tooltip').innerText(), /Simulated/);
    mode='content';await page.reload({waitUntil:'load'});await page.getByTestId('market-rate-tooltip').waitFor();
    assert.equal(await page.getByText('Demo history',{exact:false}).count(),0);
    assert.deepEqual(errors,[]);console.log('Passed browser checks: 320/390/768/1440 widths, all periods, exact tooltip navigation, single/empty/error/retry states, real PHP demo data and demo-off reset.');
  } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
