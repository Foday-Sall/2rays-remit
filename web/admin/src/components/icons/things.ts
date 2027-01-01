import { BLUE, DARK, GOLD, LEATHER, MINT, ORANGE, PAPER, RED, SKY, STEEL, disc, go, line, rect, shadow, shape, word } from './parts';

const EDGE = 'stroke="#8b95a8" stroke-width="1"';

export const THINGS = {
  overview: shadow(27) + rect(4, 6, 56, 52, 8, PAPER, EDGE) + rect(12, 32, 10, 18, 2.5, BLUE) + go(rect(27, 16, 10, 34, 2.5, ORANGE)) + rect(42, 25, 10, 25, 2.5, MINT) + line('M10 51h44', '#6d788c', 2),
  activity: shadow(23) + rect(9, 7, 46, 52, 6, LEATHER, 'stroke="#46260f" stroke-width="1"') + rect(14, 13, 36, 41, 3, PAPER) + rect(22, 3, 20, 10, 3, STEEL, 'stroke="#6d788c" stroke-width="1"')
    + go(line('m18 24 3 3 5-6M18 36l3 3 5-6', '#0d7a4a', 3)) + line('M31 25h14M31 37h14M19 47h26', '#9aa3b5', 2.8),
  phone: shadow(17) + rect(15, 2, 34, 58, 8, DARK, 'stroke="#000" stroke-width=".8"') + rect(19, 8, 26, 44, 3, SKY) + rect(26, 4, 12, 2.400, 1.2, '#6d788c') + disc(32, 56, 2.200, STEEL)
    + go(disc(32, 29, 11, MINT, 'stroke="#fff" stroke-width="1.600"') + shape('M27.500 23.500c1-1 3-1 3.700.200l1.800 3.300c.4.800.2 1.700-.5 2.300l-1.100 1c1.200 2.300 2.800 3.900 5.100 5.100l1-1.100c.6-.7 1.500-.9 2.300-.5l3.300 1.800c1.200.7 1.200 2.700.200 3.700-1.600 1.700-4 2-6.800.9-4.500-1.800-8.200-5.500-10-10-1.100-2.800-.7-5.100 1-6.700Z', '#fff', 'transform="translate(32 29) scale(.82) translate(-34 -31)"')),
  mail: shadow(27) + rect(4, 13, 56, 41, 5, PAPER, EDGE) + line('M6 51 25 34M58 51 39 34', '#b8ac92', 1.4) + shape('M4.500 16C6 14 7.500 13 10 13h44c2.500 0 4 1 5.500 3L35 35.500a5 5 0 0 1-6 0Z', SKY, 'stroke="#2e7cb8" stroke-width="1"') + go(disc(32, 36, 7, RED, 'stroke="#fff" stroke-width="1.600"')),
  calendar: shadow(25) + rect(6, 9, 52, 49, 7, PAPER, EDGE) + shape('M6 16a7 7 0 0 1 7-7h38a7 7 0 0 1 7 7v8H6Z', RED) + rect(16, 3, 6, 13, 3, STEEL, 'stroke="#6d788c" stroke-width="1"') + rect(42, 3, 6, 13, 3, STEEL, 'stroke="#6d788c" stroke-width="1"')
    + [14, 27, 40].map((x) => rect(x, 30, 10, 9, 2, '#c3cad8')).join('') + rect(14, 43, 10, 9, 2, '#c3cad8') + rect(27, 43, 10, 9, 2, '#c3cad8') + go(rect(40, 43, 10, 9, 2, BLUE)),
  clock: shadow(21) + disc(32, 32, 27, STEEL, 'stroke="#6d788c" stroke-width="1"') + disc(32, 32, 21.500, PAPER) + line('M32 14v4M32 46v4M14 32h4M46 32h4', '#252a3c', 2.400) + line('M32 32V19M32 32l10 6', '#252a3c', 3.6) + go(line('M32 32 20 42', '#e5443b', 2.2)) + disc(32, 32, 3, RED),
  gauge: shadow(28) + shape('M3 45a29 29 0 0 1 58 0v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z', DARK) + line('M11 44a21 21 0 0 1 10-18', '#22b573', 6) + line('M27 23.500a21 21 0 0 1 12 1', '#f0b429', 6) + line('M45 28a21 21 0 0 1 8 16', '#e5443b', 6) + go(line('m32 46 12-14', '#fff', 4)) + disc(32, 46, 5.500, STEEL),
  note: shadow(22) + rect(9, 5, 40, 53, 5, GOLD, 'stroke="#a96f0a" stroke-width="1"') + rect(9, 5, 40, 10, 5, ORANGE) + line('M16 25h25M16 34h25M16 43h15', '#7a4e04', 2.6, 'opacity=".7"') + go('<g transform="rotate(38 46 40)">' + rect(42, 16, 9, 34, 2, BLUE) + rect(42, 14, 9, 7, 2, RED) + shape('m42 50 4.500 9 4.500-9Z', '#f2d6b0') + shape('m45 56 1.500 3 1.500-3Z', '#252a3c') + '</g>'),
  percent: shadow(22) + shape('M35 4h20a5 5 0 0 1 5 5v20c0 1.500-.6 2.800-1.600 3.800L34 57.400a5.500 5.500 0 0 1-7.800 0L6.600 37.800a5.500 5.500 0 0 1 0-7.800L31 5.600C32 4.600 33.500 4 35 4Z', RED, 'stroke="#8c1a17" stroke-width="1"') + disc(49, 15, 4.500, PAPER) + go(word(29, 43, 28, '#fff', '%')),
  lock: shadow(20) + go(line('M19 30V20a13 13 0 0 1 26 0v10', '#6d788c', 8.5) + line('M19 30V20a13 13 0 0 1 26 0v10', '#dde3ee', 4.5)) + rect(11, 27, 42, 32, 7, GOLD, 'stroke="#8a5a06" stroke-width="1.200"') + disc(32, 40, 5.500, '#3a2602') + shape('M30 42h4l2 10h-8Z', '#3a2602'),
  hash: shadow(19) + shape('M13 3h38v57l-6.300-4-6.400 4-6.300-4-6.300 4-6.400-4-6.300 4Z', PAPER, EDGE) + line('M20 13h24M20 47h24', '#9aa3b5', 2.6) + go(line('m29 21-3 19M40 21l-3 19M22.500 27h21M21 35h21', '#2f6bea', 3.6)),
  inbox: shadow(27) + rect(17, 7, 30, 32, 3, PAPER, EDGE) + line('M23 16h18M23 23h18', '#9aa3b5', 2.6) + shape('M4 34h16a12 12 0 0 0 24 0h16v18a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6Z', BLUE, 'stroke="#1c43a8" stroke-width="1"') + go(line('m27 32 4 4 7-8', '#0d7a4a', 3.6)),
  done: shadow(21) + disc(32, 32, 27, MINT, 'stroke="#0d7a4a" stroke-width="1"') + go(line('m19 33 9 9 17-19', '#fff', 7)),
  refund: shadow(21) + disc(32, 32, 27, ORANGE, 'stroke="#a34b04" stroke-width="1"') + go(line('M22 26h15a10 10 0 0 1 0 20H26M29 17l-9 9 9 9', '#fff', 5.5)),
};
