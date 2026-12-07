// Exporta um Object3D para GLB no Node (sem navegador). O GLTFExporter usa FileReader, que o Node não tem:
// este polyfill cobre só o que ele usa. O kit não usa texturas, então nada de canvas.
//   import { exportarGLB } from './exportar.mjs'; await exportarGLB(objeto, 'saida/modelo.glb');
import fs from 'node:fs';
import path from 'node:path';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) { blob.arrayBuffer().then((r) => { this.result = r; this.onload?.({ target: this }); this.onloadend?.({ target: this }); }); }
    readAsDataURL(blob) { blob.arrayBuffer().then((r) => { this.result = 'data:' + (blob.type || 'application/octet-stream') + ';base64,' + Buffer.from(r).toString('base64'); this.onload?.({ target: this }); this.onloadend?.({ target: this }); }); }
  };
}
export async function exportarGLB(obj, arquivo) {
  // A cor do contorno vai também em extras (userData.corContorno), para motores que recriam o material.
  const ab = await new GLTFExporter().parseAsync(obj, { binary: true, onlyVisible: true });
  fs.mkdirSync(path.dirname(arquivo), { recursive: true }); fs.writeFileSync(arquivo, Buffer.from(ab)); return ab.byteLength;
}
