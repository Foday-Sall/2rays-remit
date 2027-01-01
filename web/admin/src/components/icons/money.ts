import { BLUE, DARK, GOLD, LEATHER, MINT, ORANGE, PAPER, RED, SKY, STEEL, disc, go, line, rect, shadow, shape, word } from './parts';

const coin = (x: number, y: number, r: number, sign: string) => disc(x, y, r, GOLD, 'stroke="#8a5a06" stroke-width="1"') + disc(x, y, r - 3.5, 'none', 'stroke="#fff6d2" stroke-width="1.4"') + word(x, y + r * 0.36, r * 1.05, '#7a4e04', sign);
const note = (y: number, fill: string) => rect(5, y, 54, 28, 4, fill, 'stroke="#1c43a8" stroke-width="1"') + rect(9, y + 4, 46, 20, 2, 'none', 'stroke="#fff" stroke-width="1.2" opacity=".7"') + disc(32, y + 14, 8.5, '#fff') + word(32, y + 18.5, 13, '#1c43a8', 'D');

export const MONEY = {
  cash: shadow(25) + note(12, SKY) + go(note(26, BLUE)),
  rates: shadow(25) + coin(23, 26, 20, '$') + go(coin(42, 39, 19, 'D')),
  payments: shadow(27) + rect(4, 12, 56, 40, 6, BLUE, 'stroke="#1c43a8" stroke-width="1"') + rect(4, 20, 56, 8, 0, DARK) + rect(11, 34, 12, 9, 2, GOLD, 'stroke="#8a5a06" stroke-width=".8"')
    + line('M11 48h18', '#fff', 2.4, 'opacity=".85"') + go(disc(44, 43, 6, '#e5443b') + disc(51, 43, 6, '#f0b429', 'opacity=".92"')),
  wallet: shadow(26) + go(rect(14, 6, 36, 26, 3, MINT, 'stroke="#0d7a4a" stroke-width=".9"') + disc(32, 17, 6, '#fff', 'opacity=".85"') + word(32, 20.5, 10, '#0d7a4a', 'D'))
    + rect(6, 20, 52, 38, 8, LEATHER, 'stroke="#46260f" stroke-width="1"') + line('M11 26h42', '#e0ab82', 1, 'stroke-dasharray="3 3"') + rect(38, 31, 22, 15, 5, LEATHER, 'stroke="#46260f" stroke-width="1.4"') + disc(46, 38.5, 3.2, GOLD),
  bank: shadow(28) + shape('M29.500 4.800a5 5 0 0 1 5 0L57 18c2.500 1.500 1.500 5-1.500 5h-47C5.500 23 4.500 19.500 7 18Z', RED, 'stroke="#8c1a17" stroke-width="1"') + disc(32, 15, 3.5, PAPER)
    + go([13, 23.500, 34, 44.500].map((x) => rect(x, 25, 6.500, 24, 2, STEEL, 'stroke="#6d788c" stroke-width=".8"')).join('')) + rect(8, 49, 48, 5, 1.5, STEEL, 'stroke="#6d788c" stroke-width=".8"') + rect(4, 54, 56, 5, 1.5, STEEL, 'stroke="#6d788c" stroke-width=".8"'),
  send: shadow(22) + go(shape('M58 6 5 27c-2.500 1-2.400 3.500.200 4.300L22 36.500Z', SKY, 'stroke="#2e7cb8" stroke-width="1"') + shape('M58 6 37 56c-1 2.400-3.600 2.200-4.500-.2L27 40Z', BLUE, 'stroke="#1c43a8" stroke-width="1"')
    + shape('M58 6 22 36.500 24 50l6-9.500Z', '#dff3ff', 'stroke="#2e7cb8" stroke-width=".8"')) + line('M6 48q7-1 11-5M8 57q10 0 15-8', '#73c5f5', 2.4, 'stroke-dasharray="4 4"'),
  transfers: shadow(24) + go(shape('M8 14h30V7c0-2.400 2.600-3.300 4.400-1.800L58 18c1.400 1.200 1.400 3 0 4.200L42.400 35c-1.800 1.500-4.400.4-4.400-1.800V26H8a6 6 0 0 1 0-12Z', BLUE, 'stroke="#1c43a8" stroke-width="1"'))
    + shape('M56 38H26v-7c0-2.200-2.600-3.300-4.400-1.800L6 42c-1.400 1.200-1.400 3 0 4.200L21.600 59c1.800 1.500 4.400.6 4.400-1.800V50h30a6 6 0 0 0 0-12Z', ORANGE, 'stroke="#a34b04" stroke-width="1"'),
};
