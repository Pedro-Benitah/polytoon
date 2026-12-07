// Teste fim a fim da demo num Chrome real: cada modo gera sem erro, o canvas não fica vazio,
// os modos de multidão reduzem as chamadas de desenho e o GLB exportado é um glTF válido.
//   CHROME_PATH=<chrome> node --test test/e2e/      (opcional: SHOT=<arquivo.png> salva uma captura)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { servir } from './servidor.mjs';

const CANDIDATOS = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const chrome = CANDIDATOS.find((c) => c && fs.existsSync(c));
let srv, nav, pag; const erros = [];

before(async () => {
  assert.ok(chrome, 'Chrome não encontrado: defina CHROME_PATH');
  srv = await servir(path.resolve(import.meta.dirname, '../..'));
  nav = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  pag = await nav.newPage(); await pag.setViewport({ width: 1280, height: 800 });
  pag.on('pageerror', (e) => erros.push(String(e)));
  pag.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  await pag.goto(`${srv.url}/demo/`, { waitUntil: 'networkidle0' });
  await pag.waitForFunction(() => window.__polytoon?.pronto, { timeout: 60000 });
});
after(async () => { await nav?.close(); srv?.fechar(); });

const escolher = async (id, v) => { await pag.select(`#${id}`, v); await pag.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); };
const stats = () => pag.evaluate(() => ({ calls: Number(document.getElementById('sCalls').textContent.replace(/,/g, '')), tri: Number(document.getElementById('sTri').textContent.replace(/,/g, '')) }));
const pixelsPintados = () => pag.evaluate(() => {
  const c = document.querySelector('#palco canvas'); const t = document.createElement('canvas'); t.width = 160; t.height = 100;
  const g = t.getContext('2d'); g.drawImage(c, 0, 0, 160, 100); const d = g.getImageData(0, 0, 160, 100).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0xdf) + Math.abs(d[i + 1] - 0xe6) + Math.abs(d[i + 2] - 0xea) > 40) n++;
  return n / (160 * 100);
});

test('pessoa: abre sem erros e desenha o modelo', async () => {
  const s = await stats(); assert.ok(s.calls > 10 && s.tri > 1000, JSON.stringify(s));
  assert.ok(await pixelsPintados() > 0.02); assert.deepEqual(erros, []);
});

test('todos os objetos e cenas geram sem erro', async () => {
  await escolher('modo', 'objeto');
  for (const v of await pag.$$eval('#objeto option', (os) => os.map((o) => o.value))) { await escolher('objeto', v); assert.ok((await stats()).tri > 50, v); }
  await escolher('modo', 'cena');
  for (const v of ['sala-atompunk', 'sala-futurista', 'ilha']) { await escolher('cena', v); assert.ok((await stats()).tri > 5000, v); }
  assert.deepEqual(erros, []);
});

test('multidão: corNoVertice e fundido reduzem as chamadas de desenho', async () => {
  await escolher('modo', 'multidao');
  const c = {};
  for (const m of ['normal', 'corNoVertice', 'fundido']) { await escolher('modoMontagem', m); c[m] = (await stats()).calls; }
  assert.ok(c.corNoVertice < c.normal * 0.6 && c.fundido < c.corNoVertice, JSON.stringify(c));
  assert.deepEqual(erros, []);
});

test('exporta um GLB válido no navegador', async () => {
  await escolher('modo', 'pessoa');
  const cab = await pag.evaluate(async () => {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const scene = window.__polytoonCena(); const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
    const v = new DataView(glb); return { magic: String.fromCharCode(...new Uint8Array(glb, 0, 4)), versao: v.getUint32(4, true), bytes: glb.byteLength };
  });
  assert.equal(cab.magic, 'glTF'); assert.equal(cab.versao, 2); assert.ok(cab.bytes > 10000);
  if (process.env.SHOT) { await escolher('modo', 'cena'); await escolher('cena', 'ilha'); await pag.screenshot({ path: process.env.SHOT }); }
});
