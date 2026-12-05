import { secureSessionStorage } from './secure-session-storage';

// Native keeps the session encrypted in the Keychain / Keystore.
export const sessionStorage = secureSessionStorage;
