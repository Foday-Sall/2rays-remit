// Design tokens for 2Rays — extracted from the three reference screens:
// PIN screen (2RAYS logo, light-blue dots, borderless keypad),
// contacts screen (navy text, cyan accent, flag avatars),
// dashboard (royal-blue gradient hero card, pastel quick-action circles).
export const colors = {
  // surfaces
  bg: '#F5F9FF',
  white: '#FFFFFF',
  card: '#FFFFFF',
  hairline: '#EAF0F8',
  border: '#DCE4F2', // input and card outlines
  fieldBg: '#EEF4FF', // filled input background
  disabled: '#D6DEF4',

  // text
  ink: '#1E2A5E', // deep navy — primary text (contacts reference)
  inkDark: '#1A1A1A', // keypad digits (PIN reference)
  grayBlue: '#8A93A8', // secondary text (contacts reference)
  gray: '#5A6B85', // dates (dashboard reference)

  // brand blues
  navy: '#0A24B8', // dashboard header strip
  blue: '#1434CB', // primary action + accent text (dashboard reference)
  blueVivid: '#1E4FFF', // hero gradient mid
  streak: '#3E9BFF', // hero gradient highlight
  heroFrom: '#0B2CD8', // hero gradient start
  heroTo: '#0A2AD1', // hero gradient end

  // cyan (send-money screen)
  cyan: '#29B6F6',
  cyanText: '#22B8F0',

  // PIN screen
  pinEmpty: '#A9DFF7',
  pinFilled: '#1A54C0',

  // 2RAYS brand (logo)
  brandRed: '#E8262A',
  brandBlue: '#1A54C0',

  // money
  positive: '#1FBF3B',
  orange: '#E8862E',

  // pastel icon circles (dashboard reference)
  periwinkle: '#C7D6F7',
  paleYellow: '#FBF0D9',
  paleRed: '#F6D9D6',
  paleGreen: '#C9F2CB',
  paleCyan: '#D8F1FB',

  // promo banner gradient
  promoFrom: '#DCEBFF',
  promoTo: '#B9D6FF',
};

export const fonts = {
  regular: 'GTWalsheimRegular',
  bold: 'GTWalsheimBold',
  black: 'GTWalsheimBlack',
};

export const spacing = {
  xs: 4,
  s: 8,
  m: 12,
  ml: 16,
  l: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  card: 24,
  pill: 28,
  field: 14,
};

// Fixed demo exchange rate (GMD -> USD). Clearly labelled in the UI.
export const GMD_PER_USD = 72;
export const FEE_GMD = 50;

// Type scale (mobile-app-ui-design skill): 4 text sizes + 1 amount size, 2 weights.
export const type = { caption: 13, body: 16, title: 20, heading: 28, amount: 40 };
