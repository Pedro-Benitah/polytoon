import type { Object3D } from 'three';
/** Exporta um Object3D para GLB no Node (polyfill de FileReader incluído). Devolve o tamanho em bytes. */
export function exportarGLB(obj: Object3D, arquivo: string): Promise<number>;
