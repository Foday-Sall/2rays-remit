import { BLUE, DARK, MINT, ORANGE, PAPER, RED, SKY, disc, go, line, rect, shadow, shape } from './parts';

// A head and shoulders. s is how big, x and y where the middle of the face sits.
const someone = (x: number, y: number, s: number, shirt: string, skin = '#9a5f3a') => `<g transform="translate(${x} ${y}) scale(${s})">`
  + shape('M-17 27c0-11 7.500-17 17-17s17 6 17 17c0 2-1.500 3-3.500 3h-27c-2 0-3.500-1-3.500-3Z', shirt) + shape('M-5 9h10v5c-2 3-8 3-10 0Z', skin)
  + disc(0, -2, 12.5, skin, 'stroke="#5c3418" stroke-width=".8"') + shape('M-12.500-3c-1-9 4.500-13.500 12.500-13.500S13.500-12 12.500-3c-5-.5-8.500-3-10-6.500-3 4-8 6.500-15 6.500Z', DARK)
  + disc(-4.500, 0, 1.5, '#1d0f08') + disc(4.500, 0, 1.5, '#1d0f08') + line('M-4 5q4 3 8 0', '#3d1f0f', 1.600) + '</g>';

export const PEOPLE = {
  person: shadow(20) + go(someone(32, 26, 1.28, BLUE)),
  customers: shadow(27) + someone(44, 24, 0.92, ORANGE, '#b9784f') + go(someone(23, 30, 1.02, BLUE)),
  join: shadow(22) + someone(27, 27, 1.15, ORANGE) + go(disc(49, 46, 12, MINT, 'stroke="#fff" stroke-width="2.400"') + line('M49 40v12M43 46h12', '#fff', 3.4)),
  ids: shadow(28) + rect(3, 11, 58, 43, 6, PAPER, 'stroke="#8b95a8" stroke-width="1"') + shape('M3 17a6 6 0 0 1 6-6h46a6 6 0 0 1 6 6v5H3Z', BLUE) + rect(8, 27, 20, 22, 3, SKY) + `<g transform="translate(18 37) scale(.52)">${disc(0, -3, 11, '#9a5f3a') + shape('M-11-4c0-8 5-11 11-11s11 3 11 11c-5 0-8-2-9-5-3 3-7 5-13 5Z', '#1b1f2e') + shape('M-16 23c0-9 7-14 16-14s16 5 16 14Z', '#2f6bea')}</g>`
    + line('M33 30h21M33 37h21M33 44h12', '#9aa3b5', 2.8) + go(disc(51, 47, 10, MINT, 'stroke="#fff" stroke-width="2"') + line('m46.500 47 3.200 3.200 5.800-6', '#fff', 3)),
  shield: shadow(18) + shape('M32 3 56 12v17c0 15-10 25-24 30C18 54 8 44 8 29V12Z', ORANGE, 'stroke="#a34b04" stroke-width="1.200"') + shape('M32 9 50 16v13c0 11-7 19-18 24-11-5-18-13-18-24V16Z', 'none', 'stroke="#ffe2bd" stroke-width="1.600"')
    + go(rect(28.5, 19, 7, 20, 3.5, '#fff') + disc(32, 46, 4, '#fff')),
  stop: shadow(21) + shape('M21.500 4h21L59 20.500v21L42.500 58h-21L5 41.500v-21Z', RED, 'stroke="#8c1a17" stroke-width="1.200"') + shape('M23 8.500h18L54.500 22v18L41 53.500H23L9.500 40V22Z', 'none', 'stroke="#fff" stroke-width="2"') + go(rect(17, 27, 30, 8, 3, '#fff')),
};
