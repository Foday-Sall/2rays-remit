const { isInApp } = require('../../../web/customer/platform/inApp');

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko)';

test('browsers inside other apps are told apart from real browsers', () => {
  for (const agent of [`${iphone} Mobile/15E148 Instagram 300.0`, `${iphone} Mobile/15E148 [FBAN/FBIOS]`, `${iphone} Mobile/15E148`, `${android} Version/4.0 Chrome/126 Mobile Safari/537.36; wv)`, `${android.replace('Pixel 8)', 'Pixel 8; wv)')} Chrome/126`]) {
    expect(isInApp(agent)).toBe(true);
  }
  for (const agent of [`${iphone} Version/18.0 Mobile/15E148 Safari/604.1`, `${iphone} CriOS/126 Mobile/15E148 Safari/604.1`, `${android} Chrome/126 Mobile Safari/537.36`, 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/126 Safari/537.36']) {
    expect(isInApp(agent)).toBe(false);
  }
  // Added to the home screen.
  expect(isInApp(`${iphone} Mobile/15E148`, true)).toBe(false);
});
