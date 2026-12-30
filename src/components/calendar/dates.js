export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MIN_YEAR = 1900;

export const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
export const leadOf = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
export const toYmd = (d) => ({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate() });
export const stamp = ({ y, m, d }) => y * 10000 + m * 100 + d;
