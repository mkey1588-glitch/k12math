/** Aggregates every grade's concepts into one K-12 list. */
import type { Concept } from '../types';
import k from './k';
import g1 from './g1';
import g2 from './g2';
import g3 from './g3';
import g4 from './g4';
import g5 from './g5';
import g6 from './g6';
import g7 from './g7';
import g8 from './g8';
import alg1 from './alg1';
import geo from './geo';
import alg2 from './alg2';
import adv from './adv';

export const CONCEPTS: Concept[] = [...k, ...g1, ...g2, ...g3, ...g4, ...g5, ...g6, ...g7, ...g8, ...alg1, ...geo, ...alg2, ...adv];
