// Optional Google sign-in that upgrades the anonymous account in place (same uid, no data migration).
const IN_USE = new Set(['auth/credential-already-in-use', 'auth/email-already-in-use']);

const summary = (user, linked) => ({ uid: user.uid, email: user.email || null, linked });

/**
 * Link Google to the current anonymous user. If that Google account already has a uid (e.g. from Nudge or another device)
 * (signed in on another device), switch to it and restart sync so this device's notes merge in.
 * @param {object|null} cred   Google credential (native), or null when api.link runs a popup (web)
 * @param {{ auth, api: { link, signIn, credentialFromError? }, restartSync: () => Promise<void> }} deps
 */
export async function upgradeToGoogle(cred, { auth, api, restartSync }) {
  try {
    const { user } = await api.link(auth.currentUser, cred);
    return summary(user, true);
  } catch (e) {
    if (!IN_USE.has(e?.code)) throw e;
    const existing = cred || api.credentialFromError?.(e);
    if (!existing) throw e;
    const { user } = await api.signIn(existing);
    await restartSync();
    return summary(user, false);
  }
}

/** Sign out of Google and continue as a new, empty anonymous user. */
export async function downgradeToAnonymous({ api, restartSync, clearLocal, stopSync }) {
  await api.signOut();
  // Stop the old session first so a late snapshot can't write that account's notes back.
  stopSync?.();
  // Don't carry this account's notes into a fresh anonymous account (shared devices).
  await clearLocal?.();
  const { user } = await api.signInAnonymously();
  await restartSync();
  return summary(user, false);
}
