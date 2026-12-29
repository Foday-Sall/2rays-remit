// Our own Send money icon: a paper plane carrying a coin, with two rays behind it (one red, one blue, like the logo).
// a is the deep shade, b the main one, c the pale one, r the red ray.
export const moneyPlaneParts = (a, b, c, r) => '<g class="rays">'
  + `<path d="M1 21.500C4.500 21.300 7 20.200 9.300 18.200L11 20.600C8.300 22.600 5 23 1 21.500Z" fill="${r}"/>`
  + `<path d="M4.500 30C7.800 29 10.200 27 12.300 24.300L14.500 26C12 29 8.700 30.700 4.500 30Z" fill="${b}"/></g>`
  + `<g class="go"><path d="M30 2 4 11.500 16 18.500Z" fill="${c}"/><path d="M30 2 16 18.500 15.500 26 19.200 22.400Z" fill="${a}"/>`
  + `<path d="M30 2 19.200 22.400 22.500 28.500Z" fill="${b}"/><circle cx="15.500" cy="11.600" r="2.700" fill="${b}"/></g>`;

export default `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${moneyPlaneParts('#0B1F8F', '#1434CB', '#B9C8FF', '#E43B16')}</svg>`;
