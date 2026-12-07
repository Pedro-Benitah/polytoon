// Seletor de motor: detecção pelos arquivos do projeto e decisão pelo objetivo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const SCRIPT = path.resolve('scripts/escolher-motor.mjs');
const rodar = (...args) => JSON.parse(execFileSync(process.execPath, [SCRIPT, ...args, '--json'], { encoding: 'utf8' }));
function projeto(arquivos) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'polytoon-sel-')); for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); } return d; }

const casos = [
  ['three.js + React + TypeScript', { 'package.json': JSON.stringify({ dependencies: { three: '0.187.0', react: '19.0.0' }, devDependencies: { typescript: '5.9.0' } }) }, [], 'threejs'],
  ['React Three Fiber', { 'web/package.json': JSON.stringify({ dependencies: { '@react-three/fiber': '9.0.0', three: '0.187.0' } }) }, [], 'threejs'],
  ['Godot 4', { 'project.godot': 'config_version=5\n[application]\nconfig/features=PackedStringArray("4.4")\n' }, [], 'godot'],
  ['Unity URP', { 'ProjectSettings/ProjectVersion.txt': 'm_EditorVersion: 6000.0.30f1\n', 'Packages/manifest.json': '{"dependencies":{"com.unity.render-pipelines.universal":"17.0.3"}}' }, [], 'unity'],
  ['Babylon.js', { 'package.json': JSON.stringify({ dependencies: { '@babylonjs/core': '8.0.0' } }) }, [], 'babylon'],
  ['pasta vazia, objetivo render', {}, ['--objetivo', 'render'], 'blender'],
  ['pasta vazia, objetivo jogo', {}, ['--objetivo', 'jogo'], 'godot'],
  ['projeto three.js com objetivo converter', { 'package.json': JSON.stringify({ dependencies: { three: '0.187.0' } }) }, ['--objetivo', 'converter'], 'blender']
];
for (const [nome, arqs, args, esperado] of casos) {
  test(`seletor: ${nome} → ${esperado}`, () => {
    const d = projeto(arqs);
    try { assert.equal(rodar('--projeto', d, ...args).kit, esperado); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
}
test('seletor: Unity sem glTFast gera alerta', () => {
  const d = projeto({ 'ProjectSettings/ProjectVersion.txt': 'm_EditorVersion: 6000.0.30f1\n', 'Packages/manifest.json': '{"dependencies":{"com.unity.render-pipelines.universal":"17.0.3"}}' });
  try { assert.ok(rodar('--projeto', d).alertas.some((a) => a.includes('glTFast'))); } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('o bin publicado tem shebang (sem ele o atalho do npm não executa no Windows)', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  for (const arq of Object.values(pkg.bin)) assert.match(fs.readFileSync(arq, 'utf8'), /^#!\/usr\/bin\/env node\r?\n/, arq);
});
test('seletor: funciona numa pasta com espaço no caminho', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'polytoon com espaço-'));
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ dependencies: { three: '0.187.0' } }));
  try { const r = rodar('--projeto', d); assert.equal(r.kit, 'threejs'); assert.ok(fs.existsSync(r.onde), r.onde); } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
