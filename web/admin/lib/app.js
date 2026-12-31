// Where the admin is now.
export const state = { view: 'overview', after: [], q: '', status: '', kyc: 'pending', only: '', id: '', part: '', graph: 'cents', summary: {}, myName: '' };

// The router fills these in, so pages and helpers never import it.
const calls = {};
export const connect = (set) => { Object.assign(calls, set); };
export const render = () => calls.render();
export const show = (view, set) => calls.show(view, set);
export const showSignIn = (note, access) => calls.showSignIn(note, access);
