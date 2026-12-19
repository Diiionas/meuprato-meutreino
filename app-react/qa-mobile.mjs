import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

await mkdir('qa-mobile-result', { recursive: true });
const report = [];
for (const [engine, browserType, mobile] of [['chromium',chromium,false],['webkit',webkit,true]]) {
  const browser = await browserType.launch({headless:true});
  try {
    for (const theme of ['light','dark']) for (const size of [{width:320,height:640},{width:390,height:844},{width:412,height:915}]) {
      const context = await browser.newContext({viewport:size, isMobile:mobile, hasTouch:true, deviceScaleFactor:1, reducedMotion:'reduce', colorScheme:theme});
      try {
        // Toda requisição externa é bloqueada; nenhuma conta ou serviço remoto é acessado.
        await context.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto('http://127.0.0.1:4175/qa-mobile.html');
        await page.evaluate(t=>{document.documentElement.dataset.theme=t;},theme);
        const colors = async (selector) => page.locator(selector).first().evaluate(el=>{
          const cs=getComputedStyle(el);
          return {fg:cs.color,bg:cs.backgroundColor};
        });
        const luminance = (str) => {
          const nums=str.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255);
          const [r,g,b]=nums.map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
          return .2126*r+.7152*g+.0722*b;
        };
        const contrast = async (selector) => {
          const c=await colors(selector), a=luminance(c.fg), b=luminance(c.bg);
          assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,engine+' '+theme+' contraste insuficiente '+selector+' '+JSON.stringify(c));
        };
        const checkScheme = async () => {
          const c=await colors('body');
          assert.ok(theme==='dark'?luminance(c.bg)<.12:luminance(c.bg)>.5,engine+' '+theme+' fundo não corresponde ao tema '+JSON.stringify(c));
          await contrast('body');
          await contrast('header.mt-native-top');
          await contrast('#navBottom');
        };
        const nav = page.locator('#navBottom');
        const settings = page.locator('#mtAjustes');
        await nav.waitFor({state:'visible'});
        const header = page.locator('header.mt-native-top');
        const brand = header.locator('.brand');
        await brand.waitFor({state:'visible'});
        await checkScheme();
        const topRect = await header.boundingBox();
        assert.ok(topRect && topRect.height <= 88,engine+' '+size.width+' cabeçalho muito alto: '+JSON.stringify(topRect));
        const width = async () => page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth}));
        for (const id of ['inicio','treino','exercicios','progresso']) {
          await nav.locator('a[href="#'+id+'"]').click();
          await page.locator('#v-'+id).waitFor({state:'visible'});
          assert.equal(await nav.locator('a[aria-current="page"]').count(),1,engine+' '+id+' aba ativa');
          if(id!=='inicio') await contrast('#v-'+id+' .card');
          if(id==='treino') {
            const title=page.locator('#v-treino .tc-big');
            assert.ok(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1),engine+' título de ficha não cabe');
          }
          if(id==='exercicios') {
            assert.equal(await page.title(),'Exercícios · MeuTreino');
            await page.evaluate(()=>{window.I18N.english=true;window.I18N.onChange.forEach(fn=>fn());});
            assert.equal(await page.title(),'Exercises · MeuTreino');
            assert.ok(page.url().endsWith('#exercicios'));
            await page.evaluate(()=>{window.I18N.english=false;window.I18N.onChange.forEach(fn=>fn());});
            assert.equal(await page.title(),'Exercícios · MeuTreino');
            await contrast('#exBusca');
            const list=page.locator('#v-exercicios .exlib');
            assert.equal(await list.locator('.sw-o').count(),7);
            const checks=await list.evaluate(el=>{
              const lr=el.getBoundingClientRect();
              return [...el.querySelectorAll('.sw-o')].map(row=>{
                const r=row.getBoundingClientRect();
                const title=row.querySelector('.sw-n b');
                const tr=title.getBoundingClientRect();
                const thumb=row.querySelector('.exth').getBoundingClientRect();
                const indicator=row.querySelector('.sw-q').getBoundingClientRect();
                return {height:r.height, inside:r.x>=lr.x-1 && r.right<=lr.right+1 && tr.right<=r.right+1, textFits:title.scrollWidth<=title.clientWidth+1, titleWidth:tr.width, ordered:thumb.right<=tr.left+1 && tr.right<=indicator.left+1};
              });
            });
            assert.ok(checks.every(x=>x.height>=44 && x.inside && x.textFits && x.ordered && x.titleWidth>=100),engine+' '+size.width+' catálogo: '+JSON.stringify(checks));
            const filters=page.locator('#v-exercicios .chipsf').first();
            assert.ok(await filters.evaluate(el=>el.scrollWidth>el.clientWidth),engine+' filtros não rolam horizontalmente');
            const more=page.locator('#v-exercicios .maisf');
            await more.locator('summary').click();
            assert.ok(await more.evaluate(el=>el.open));
            await more.locator('summary').click();
            const catalogRow=list.locator('.sw-o').nth(1);
            await catalogRow.focus();
            await catalogRow.press('Enter');
            const detail=page.locator('#qaCatalogDetail');
            await detail.waitFor({state:'visible'});
            assert.equal(await detail.locator('h3').textContent(),'Cable or band woodchop (rotation)');
            const dr=await detail.boundingBox();
            assert.ok(dr && dr.x>=-1 && dr.y>=-1 && dr.x+dr.width<=size.width+1 && dr.y+dr.height<=size.height+1,engine+' detalhe fora da tela');
            await contrast('#qaCatalogDetail');
            if(size.width===390) await page.screenshot({path:'qa-mobile-result/'+engine+'-'+theme+'-390-detalhe.png'});
            await detail.getByRole('button',{name:'Fechar',exact:true}).click();
            assert.equal(await detail.evaluate(el=>el.open),false);
            assert.ok(await catalogRow.evaluate(el=>document.activeElement===el),engine+' foco não retornou à lista');
          }
          const w=await width();
          assert.ok(w.page <= w.viewport+1,engine+' '+size.width+' '+id+' overflow: '+JSON.stringify(w));
          const rect = await nav.boundingBox();
          assert.ok(rect && rect.y >= 0 && rect.y+rect.height<=size.height+1,engine+' barra inferior fora da tela');
          if(size.width===390) await page.screenshot({path:'qa-mobile-result/'+engine+'-'+theme+'-390-'+id+'.png'});
        }
        await nav.locator('a[href="#inicio"]').click();
        await page.locator('#v-inicio').waitFor({state:'visible'});
        await page.getByRole('button',{name:'Configurações',exact:true}).click();
        await settings.waitFor({state:'visible'});
        assert.equal(await settings.evaluate(el=>el.open),true);
        await contrast('#mtAjustes');
        const r = await settings.boundingBox();
        assert.ok(r && r.x>=-1 && r.y>=-1 && r.x+r.width<=size.width+1 && r.y+r.height<=size.height+1,engine+' janela fora da tela');
        if(size.width===390) await page.screenshot({path:'qa-mobile-result/'+engine+'-'+theme+'-390-configuracoes.png'});
        await page.keyboard.press('Escape');
        assert.equal(await settings.evaluate(el=>el.open),false);
        await page.getByRole('button',{name:'Configurações',exact:true}).click();
        await settings.getByRole('button',{name:'Aparência',exact:true}).click();
        await page.locator('#v-perfil').waitFor({state:'visible'});
        await page.waitForFunction(()=>document.activeElement?.getAttribute('data-act')==='tema');
        assert.equal(await settings.evaluate(el=>el.open),false);
        await nav.locator('a[href="#inicio"]').click();
        await page.getByRole('button',{name:'Configurações',exact:true}).click();
        await settings.getByRole('button',{name:'Privacidade e dados',exact:true}).click();
        await page.waitForFunction(()=>document.activeElement?.getAttribute('data-act')==='exportar-dados');
        assert.deepEqual(errors,[],engine+' erros JS');
        report.push({engine,theme,size,result:'pass'});
        console.log('PASS',engine,theme,size.width+'x'+size.height);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
console.log(JSON.stringify(report,null,2));
