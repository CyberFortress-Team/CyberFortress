import { CtfStageData } from '../types/ctf';
import { ctfStagesPart1 } from './ctfStagesPart1';
import { ctfStagesPart2 } from './ctfStagesPart2';

export const CTF_STAGES: CtfStageData[] = [...ctfStagesPart1, ...ctfStagesPart2];

export const TOTAL_CTF_STAGES = CTF_STAGES.length;
export const TOTAL_CTF_CHALLENGES = CTF_STAGES.reduce((acc, s) => acc + s.challenges.length, 0);
export const TOTAL_CTF_POINTS = CTF_STAGES.reduce(
  (acc, s) => acc + s.challenges.reduce((cAcc, c) => cAcc + c.points, 0),
  0
);
