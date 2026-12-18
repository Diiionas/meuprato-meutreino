import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

await mkdir('qa-mobile-result', { recursive: true });
const report = [];
for (const [engine, browserType, mobile] of [['chromium',chromium,false],['webkit',webkit,true]]) {
  const browser = await browserType.launch({headless:true});
  try {
    for (const size of [{width:320,height:640},{width:390,height:844},{width:412,height:915}]) {
      const context = await browser.newContext({viewport:size, isMobile:mobile, hasTouch:true, deviceScaleFactor:1, reducedMotion:'reduce'});
      try {
        // Toda requisição externa é bloqueada; nenhuma conta ou serviço remoto é acessado.
        await context.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto('http://127.0.0.1:4175/qa-mobile.html');
        const nav = page.locator('#navBottom');
        const settings = page.locator('#mtAjustes');
        await nav.waitFor({state:'visible'});
        const header = page.locator('header.mt-native-top');
        const brand = header.locator('.brand');
        await brand.waitFor({state:'visible'});
        const topRect = await header.boundingBox();
        assert.ok(topRect && topRect.height <= 88,engine+' '+size.width+' cabeçalho muito alto: '+JSON.stringify(topRect));
        const width = async () => page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth}));
        for (const id of ['inicio','treino','exercicios','progresso']) {
          await nav.locator('a[href="#'+id+'"]').click();
          await page.locator('#v-'+id).waitFor({state:'visible'});
          assert.equal(await nav.locator('a[aria-current="page"]').count(),1,engine+' '+id+' aba ativa');
          const w=await width();
          assert.ok(w.page <= w.viewport+1,engine+' '+size.width+' '+id+' overflow: '+JSON.stringify(w));
          const rect = await nav.boundingBox();
          assert.ok(rect && rect.y >= 0 && rect.y+rect.height<=size.height+1,engine+' barra inferior fora da tela');
          if(size.width===390) await page.screenshot({path:'qa-mobile-result/'+engine+'-390-'+id+'.png'});
        }
        await nav.locator('a[href="#inicio"]').click();
        await page.locator('#v-inicio').waitFor({state:'visible'});
        await page.getByRole('button',{name:'Configurações',exact:true}).click();
        await settings.waitFor({state:'visible'});
        assert.equal(await settings.evaluate(el=>el.open),true);
        const r = await settings.boundingBox();
        assert.ok(r && r.x>=-1 && r.y>=-1 && r.x+r.width<=size.width+1 && r.y+r.height<=size.height+1,engine+' janela fora da tela');
        if(size.width===390) await page.screenshot({path:'qa-mobile-result/'+engine+'-390-configuracoes.png'});
        await settings.getByRole('button',{name:'Aparência',exact:true}).click();
        await page.locator('#v-perfil').waitFor({state:'visible'});
        await page.waitForFunction(()=>document.activeElement?.getAttribute('data-act')==='tema');
        assert.equal(await settings.evaluate(el=>el.open),false);
        await nav.locator('a[href="#inicio"]').click();
        await page.getByRole('button',{name:'Configurações',exact:true}).click();
        await settings.getByRole('button',{name:'Privacidade e dados',exact:true}).click();
        await page.waitForFunction(()=>document.activeElement?.getAttribute('data-act')==='exportar-dados');
        assert.deepEqual(errors,[],engine+' erros JS');
        report.push({engine,size,result:'pass'});
        console.log('PASS',engine,size.width+'x'+size.height);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
console.log(JSON.stringify(report,null,2));
