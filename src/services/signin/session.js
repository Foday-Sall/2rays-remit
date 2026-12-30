// The server ends a sign-in after a week without use. This tells the app, so it can ask the person to sign in again.
let listener = null;
export const onSignedOut = (fn) => { listener = fn; return () => { if (listener === fn) listener = null; }; };
export const signedOut = () => listener?.();
