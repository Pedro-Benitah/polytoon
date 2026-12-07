import * as THREE from 'three';
import type { Materiais } from './nucleo.js';
export type Tema = 'atompunk' | 'futurista' | 'neon';
export interface OpcoesObjeto { mat?: Materiais; tema?: Tema; semente?: number; contorno?: boolean; corNoVertice?: boolean; cores?: Record<string, number>; wMax?: number; corCorpo?: number; corDestaque?: number; corTela?: number; corLuz?: number; [k: string]: unknown }
export function criarFoguete(o?: OpcoesObjeto & { chama?: boolean }): THREE.Group;
export function criarDisco(o?: OpcoesObjeto & { corCupula?: number }): THREE.Group;
export function criarNave(o?: OpcoesObjeto): THREE.Group;
export function criarIlha(o?: OpcoesObjeto & { raio?: number; altura?: number; palmeiras?: number; pedras?: number; arbustos?: number; mar?: boolean }): THREE.Group;
export function criarPalmeira(o?: OpcoesObjeto): THREE.Group;
export function criarComputadorRetro(o?: OpcoesObjeto): THREE.Group;
export function criarConsole(o?: OpcoesObjeto & { largura?: number }): THREE.Group;
export function criarPainel(o?: OpcoesObjeto & { largura?: number; altura?: number }): THREE.Group;
export function criarRack(o?: OpcoesObjeto): THREE.Group;
export function criarMesa(o?: OpcoesObjeto & { largura?: number; prof?: number; altura?: number }): THREE.Group;
export type EasterEgg = 'pato' | 'robo' | 'planeta' | 'cristal' | 'gato' | 'disco';
export function criarEasterEgg(tipo?: EasterEgg, o?: OpcoesObjeto): THREE.Group;
export function criarAmbienteTech(o?: OpcoesObjeto & { largura?: number; profundidade?: number; easterEgg?: EasterEgg; pessoas?: THREE.Object3D[] }): THREE.Group;
export const CATALOGO: Record<string, (o?: OpcoesObjeto & { tipo?: EasterEgg }) => THREE.Group>;
export function fundir(raiz: THREE.Object3D): THREE.Group;
