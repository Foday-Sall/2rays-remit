export const emptyState = {
  hydrated: false,
  registered: false,
  profile: { name: '', phone: '' },
  pinSet: false, // the PIN itself is in secure storage
  pinFails: 0,
  lockUntil: 0, // no unlock before this time
  auth: null,
  txs: [],
};

export function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...action.state, hydrated: true };
    case 'REGISTER':
      return {
        ...state,
        registered: true,
        profile: action.profile,
        pinSet: true,
        auth: action.auth || null,
      };
    case 'AUTH_USER':
      return {
        ...state,
        registered: true,
        auth: action.auth,
        profile: { ...state.profile, name: action.auth.name || state.profile.name },
      };
    case 'SET_FINGERPRINT':
      return { ...state, fingerprintOff: !action.on };
    case 'SET_PIN':
      return { ...state, pinSet: true };
    case 'ADD_TX':
      return { ...state, txs: [action.tx, ...state.txs] };
    case 'SERVER_TXS': {
      // Keeps what this phone already knows about a transfer (its id, the card used) and takes the rest from the server.
      const local = new Map(state.txs.filter((tx) => tx.transferId).map((tx) => [tx.transferId, tx]));
      const fromServer = action.txs.map((tx) => ({ ...local.get(tx.transferId), ...tx, id: local.get(tx.transferId)?.id || tx.id }));
      const known = new Set(action.txs.map((tx) => tx.transferId));
      const txs = [...fromServer, ...state.txs.filter((tx) => !known.has(tx.transferId))];
      return { ...state, txs: txs.sort((a, b) => new Date(b.date) - new Date(a.date)) };
    }
    case 'TX_STATUS':
      return { ...state, txs: state.txs.map((tx) => (tx.id === action.id ? { ...tx, status: action.status } : tx)) };
    case 'PIN_FAIL': {
      // Every 5th wrong PIN locks: 30s, 60s, 120s, up to 15 minutes.
      const fails = (state.pinFails || 0) + 1;
      const lockUntil = fails % 5 === 0 ? Date.now() + Math.min(30000 * 2 ** (fails / 5 - 1), 900000) : state.lockUntil;
      return { ...state, pinFails: fails, lockUntil };
    }
    case 'PIN_OK':
      return { ...state, pinFails: 0, lockUntil: 0 };
    case 'LOGOUT':
      return { ...emptyState, hydrated: true, fingerprintOff: state.fingerprintOff };
    default:
      return state;
  }
}
