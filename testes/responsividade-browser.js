/* ICON — inspeção de responsividade com Chromium / Playwright.
   Executa o site local e procura overflow horizontal real em 5 páginas.
   Testa também componentes horizontais, temas e navegação responsiva.
   Uso: npm install --no-save playwright; node testes/responsividade-browser.js
   Requer servidor HTTP local na porta 4173. */
'use strict';
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const site = process.env.ICON_TEST_URL || 'http://127.0.0.1:4173';
const pages = [
  'index.html',
  'dashboard_administrador.html',
  'dashboard_medico.html',
  'dashboard-secretario.html',
  'dashboard-cliente.html'
];
const sizes = [
  { width: 320, height: 700 },
  { width: 360, height: 740 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 568, height: 320 }, // celular em paisagem
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 }
];
const bad = [];
let passed = 0;

async function inspect(page) {
  return page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const pageWidth = Math.max(
      document.documentElement.scrollWidth,
      document.body?.scrollWidth || 0
    );
    const overflow = Math.max(0, Math.round(pageWidth - viewport));
    const scrollers = Array.from(document.querySelectorAll(
      '.table-scroll,.data-table-wrap,.week-scroll,.week-scroller,.calendar-scroll'
    )).filter(el => el.getClientRects().length).map(el => {
      const style = getComputedStyle(el);
      return {
        className: el.className,
        width: Math.round(el.clientWidth),
        content: Math.round(el.scrollWidth),
        scrolling: ['auto', 'scroll'].includes(style.overflowX)
      };
    });
    const clippedControls = [];
    for (const el of document.querySelectorAll(
      '.topbar button,.topbar input,.topbar select,.if-bar button,' +
      '.page-heading button,.page-header button'
    )) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const box = el.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      // Um campo de busca recolhido e ainda sem foco possui largura zero.
      if (box.right > viewport + 4 || box.left < -4) {
        clippedControls.push({
          selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''),
          x: Math.round(box.left),
          right: Math.round(box.right),
          viewport
        });
      }
    }
    const offenders = overflow > 3 ? Array.from(document.querySelectorAll('body *'))
      .map(el => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' ||
            box.width < 2 || box.height < 2 || box.right <= viewport + 2) return null;
        let clippedBy = '';
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          const over = getComputedStyle(a).overflowX;
          if (['hidden','clip','scroll','auto'].includes(over)) {
            clippedBy = a.tagName.toLowerCase() + '.' + a.className;
            break;
          }
        }
        return {
          element: el.tagName.toLowerCase() + '.' + String(el.className || '').trim().replace(/\\s+/g, '.').slice(0,85),
          right: Math.round(box.right),
          width: Math.round(box.width),
          clippedBy: clippedBy.slice(0,85)
        };
      })
      .filter(Boolean).slice(0,32) : [];
    const doc = document.querySelector('.if-bar');
    const bar = doc ? doc.getBoundingClientRect() : null;
    return {
      viewport,
      innerWidth: window.innerWidth,
      pageWidth,
      bodyWidth: document.body?.scrollWidth || 0,
      overflow,
      offenders,
      scrollers,
      clippedControls,
      bar: bar && {
        left: Math.round(bar.left),
        right: Math.round(bar.right),
        width: Math.round(bar.width)
      }
    };
  });
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--disable-dev-shm-usage'] });
  fs.mkdirSync(path.join(__dirname, 'screenshots'), { recursive: true });
  try {
    for (const file of pages) {
      for (const theme of (file === 'index.html' ? ['claro'] : ['claro', 'escuro'])) {
        const context = await browser.newContext({
          viewport: { width: 390, height: 844 },
          reducedMotion: 'reduce',
          colorScheme: theme === 'escuro' ? 'dark' : 'light'
        });
        await context.addInitScript(mode => {
          localStorage.setItem('icon.tema.v1', mode);
          for (const role of ['admin','medico','secretario','paciente']) {
            localStorage.setItem('icon.tutorial.' + role, '1');
          }
        }, theme);
        const page = await context.newPage();
        page.on('pageerror', err => bad.push(file + '/' + theme + ': JavaScript: ' + err.message));
        for (const size of sizes) {
          await page.setViewportSize(size);
          const url = site + '/' + file;
          try {
            const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
            assert(response && response.ok(), 'HTTP inválido: ' + response?.status());
            await page.waitForTimeout(450);
            // Aguarda a primeira reorganização de grid/masonry.
            if (file === 'index.html') {
              await page.evaluate(() => document.fonts?.ready?.catch?.(() => {}) || null)
                .catch(() => {});
              await page.waitForTimeout(250);
            }
            const m = await inspect(page);
            const suffix = file + '/' + theme + '/' + size.width + 'x' + size.height;
            const issues = [];
            if (m.overflow > 3) {
              issues.push('a página excede a viewport em ' + m.overflow + ' px; largura interna=' + m.innerWidth + '; elementos: ' + JSON.stringify(m.offenders));
            }
            if (m.scrollers.some(x => x.content > x.width + 3 && !x.scrolling)) {
              issues.push('tabela ou calendário sem rolagem própria');
            }
            if (m.clippedControls.length > 0) {
              issues.push('controles do cabeçalho fora da tela: ' + JSON.stringify(m.clippedControls));
            }
            if (m.bar && (m.bar.left < -3 || m.bar.right > m.viewport + 3)) {
              issues.push('faixa Fluxo Integrado fora da viewport');
            }
            if (theme === 'escuro' && !(await page.locator('body').evaluate(
              el => el.classList.contains('if-dark')
            ))) {
              issues.push('modo escuro não ativado');
            }
            if (issues.length) {
              bad.push(suffix + ': ' + issues.join('; '));
              const safeName = (file + '-' + theme + '-' + size.width).replace(/[^a-z0-9.-]+/gi,'_');
              await page.screenshot({
                path:path.join(__dirname,'screenshots',safeName + '.png'),
                fullPage:false
              }).catch(()=>{});
            } else {
              passed++;
            }
          } catch (err) {
            bad.push(file + '/' + theme + '/' + size.width + ': ' + err.message);
          }
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log('ICON: ' + passed + ' combinações de viewport e tema passaram.');
  if (bad.length) {
    console.error('Falhas encontradas (' + bad.length + '):\n' + bad.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('Sem rolagem horizontal na página, controles cortados ou calendários sem scroll.');
  }
}
main().catch(err=>{ console.error(err); process.exitCode=1; });
