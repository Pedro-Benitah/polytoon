// Tipos do núcleo do kit (para projetos TypeScript estritos, sem allowJs).
import * as THREE from 'three';
export interface Malha { P: THREE.Vector3[]; T: [number, number, number][]; semContorno?: boolean; tom?: number }
export interface OpcoesMaterial { metal?: number; rug?: number; emissivo?: THREE.ColorRepresentation; emInt?: number; transparente?: boolean; opacidade?: number; contorno?: THREE.ColorRepresentation; semContorno?: boolean; jitter?: number; lados?: THREE.Side }
export interface Materiais { (nome: string, cor: THREE.ColorRepresentation, o?: OpcoesMaterial): THREE.MeshStandardMaterial; contorno(m: THREE.Material): THREE.MeshBasicMaterial; contornoVertice(): THREE.MeshBasicMaterial }
export interface Montador { add(grupo: THREE.Object3D, material: THREE.Material, nome: string, ...malhas: (Malha | Malha[] | null | undefined)[]): void; montar(): void }
export const V: (x?: number, y?: number, z?: number) => THREE.Vector3;
export const PI: number;
export function clamp(x: number, a?: number, b?: number): number;
export function lerp(a: number, b: number, t: number): number;
export function criarRng(semente?: number): () => number;
export function juntar(...ms: (Malha | Malha[])[]): Malha;
export function clonar(m: Malha): Malha;
export function aplicarM(m: Malha, M: THREE.Matrix4): Malha;
export function volume(m: Malha): number;
export function orientarFora(m: Malha): Malha;
export function deGeo(g: THREE.BufferGeometry): Malha;
export function em(m: Malha, pos?: THREE.Vector3 | null, quat?: THREE.Quaternion | null, esc?: THREE.Vector3 | null): Malha;
export function qDe(de: THREE.Vector3, para: THREE.Vector3): THREE.Quaternion;
export function qE(x: number, y: number, z: number, ordem?: THREE.EulerOrder): THREE.Quaternion;
export function anelPts(c: THREE.Vector3, X: THREE.Vector3, Z: THREE.Vector3, n: number, rx: number, rzF: number, rzB?: number, k?: number[] | null, fase?: number): THREE.Vector3[];
export function costurar(aneis: THREE.Vector3[][], o?: { tampaIni?: boolean; tampaFim?: boolean; fecharV?: boolean; fechada?: boolean }): Malha;
export function tubo(pts: THREE.Vector3[], raios: (number | [number, number?])[], o?: { n?: number; frente?: THREE.Vector3; k?: number[] | null; tampaIni?: boolean; tampaFim?: boolean }): Malha;
export function placa(grade: THREE.Vector3[][], esp: number, o?: { fecharU?: boolean }): Malha;
export function faixaLaco(pts: THREE.Vector3[], h: number, esp: number, o?: { centro?: THREE.Vector3 | null; cima?: THREE.Vector3; sai?: number }): Malha;
export function prisma(perfil: [number, number][], esp: number): Malha;
export function caixa(w: number, h: number, d: number): Malha;
export function caixaC(w: number, h: number, d: number, c?: number): Malha;
export function cilindro(r1: number, r2: number, h: number, n?: number): Malha;
export function esfera(r: number, w?: number, h?: number): Malha;
export function ico(r: number, d?: number): Malha;
export function octa(r: number): Malha;
export function toro(R: number, r: number, nR?: number, nr?: number): Malha;
export function cone(r: number, h: number, n?: number): Malha;
export function torno(perfil: [number, number][], n?: number): Malha;
export function entre(m: Malha, a: THREE.Vector3, b: THREE.Vector3): Malha;
export function haste(a: THREE.Vector3, b: THREE.Vector3, r1: number, r2?: number, n?: number): Malha;
export function acertar(m: Malha, origem: THREE.Vector3, dir: THREE.Vector3): { d: number; p: THREE.Vector3; n: THREE.Vector3 } | null;
export function decalPoligono(alvo: Malha, pts2: [number, number][], mapa: (u: number, v: number) => THREE.Vector3, o?: { dir?: THREE.Vector3; sai?: number; esp?: number }): Malha;
export function facetada(malhas: Malha[], rng: () => number, amp?: number): THREE.BufferGeometry;
export function casco(m: Malha, w: number, cor?: THREE.Color | null): THREE.BufferGeometry;
export function larguraContorno(m: Malha, wMin: number, wMax: number): number;
export function criarMateriais(): Materiais;
export function osso(nome: string, pai: THREE.Object3D | null, pivoW: THREE.Vector3): THREE.Group;
export function criarMontador(mat: Materiais, o?: { contorno?: boolean; wMin?: number | null; wMax?: number | null; semente?: number; amp?: number; corNoVertice?: boolean }): Montador;
export function fundir(raiz: THREE.Object3D): THREE.Group;
export function aoChao<T extends THREE.Object3D>(g: T): T;
