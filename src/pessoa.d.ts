import * as THREE from 'three';
import type { Materiais } from './nucleo.js';
export type Osso = 'quadril' | 'tronco' | 'cabeca' | 'bracoE' | 'bracoD' | 'anteE' | 'anteD' | 'maoE' | 'maoD' | 'pernaE' | 'pernaD' | 'canelaE' | 'canelaD' | 'peE' | 'peD';
export type Pose = Partial<Record<Osso, [number, number, number]>>;
export type NomePose = 'repouso' | 'A' | 'aceno' | 'apontar' | 'sentado' | 'digitar' | 'maosNaCintura' | 'flutuar' | 'andar' | 'respirar';
export interface OpcoesPessoa {
  sexo?: 'f' | 'm' | 'feminino' | 'masculino';
  roupa?: 'casual' | 'banho' | 'astronauta' | 'macacao' | 'nu';
  estilo?: 'maio' | 'biquini' | 'sunga' | 'bermuda';
  cabelo?: 'curto' | 'topete' | 'longo' | 'chanel' | 'rabo' | 'coque' | 'afro' | 'careca';
  /** índice 0–6 em PALETAS.pele (claro → escuro) ou cor hex */
  pele?: number;
  corCabelo?: keyof typeof import('./paletas.js').PALETAS.cabelo | number;
  corOlho?: number; cor1?: number; cor2?: number; corDestaque?: number; corLuva?: number; corBota?: number; corTenis?: number; corChinelo?: number; corMochila?: number; corCinto?: number;
  visor?: 'vidro' | 'dourado'; brilho?: boolean; luvas?: boolean; short?: boolean;
  altura?: number; cabeca?: number; dedos?: number; semente?: number; nome?: string;
  pose?: NomePose | Pose; contorno?: boolean; fundido?: boolean; mat?: Materiais;
  /** cor no vértice + materiais compartilhados: ~3× menos chamadas de desenho (multidões) */
  corNoVertice?: boolean;
}
export interface Pessoa {
  raiz: THREE.Group;
  /** null quando fundido */
  ossos: Record<Osso, THREE.Group> | null;
  posar(pose?: NomePose | Pose, t?: number): void;
  info: { tipo: 'pessoa'; sexo: 'f' | 'm'; roupa: string; cabelo: string; altura: number; alturaOlhos: number };
}
export const POSES: Record<string, Pose>;
export function criarPessoa(o?: OpcoesPessoa): Pessoa;
