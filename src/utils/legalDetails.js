// Returns the date as YYYY-MM-DD when it is a real day, else null.
export function birthDate(month, day, year) {
  if (year.length !== 4) return null;
  const date = new Date(Date.UTC(+year, +month - 1, +day));
  const real = date.getUTCFullYear() === +year && date.getUTCMonth() === +month - 1 && date.getUTCDate() === +day;
  return real && +year >= 1900 ? date.toISOString().slice(0, 10) : null;
}

export function ageOn(isoDate, today = new Date()) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const hadBirthday = today.getUTCMonth() + 1 > month || (today.getUTCMonth() + 1 === month && today.getUTCDate() >= day);
  return today.getUTCFullYear() - year - (hadBirthday ? 0 : 1);
}
