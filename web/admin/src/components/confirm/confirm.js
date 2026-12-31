// Asks before anything that moves money or changes an account. Gives back the typed text, true, or null.
// With fields ([key, label, value, hint, picks]) it gives back what was typed in each.
let open = null;
export const connectConfirm = (show) => { open = show; };
export const ask = (title, message, options = {}) => new Promise((done) => open({ title, message, done, ...options }));
