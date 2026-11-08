import { collection, doc, getDocs, onSnapshot, setDoc, writeBatch } from 'firebase/firestore';

const BATCH = 400; // Firestore allows 500 writes per batch

const toMap = (snap) => Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));

/**
 * Firestore-backed Remote for one user: users/{uid}/notes/{id}. The users/{uid} doc is shared with
 * Nudge (same Firebase project), so Leaf only ever merges `displayName` into it.
 */
export function firestoreRemote(db, uid) {
  const notes = collection(db, 'users', uid, 'notes');
  return {
    async pull() {
      return toMap(await getDocs(notes));
    },
    async push(docs) {
      for (let i = 0; i < docs.length; i += BATCH) {
        const batch = writeBatch(db);
        docs.slice(i, i + BATCH).forEach((n) => batch.set(doc(notes, n.id), n));
        await batch.commit();
      }
    },
    subscribe(cb) {
      return onSnapshot(notes, (snap) => {
        // Skip echoes of our own pending writes; the server-confirmed snapshot follows.
        if (!snap.metadata.hasPendingWrites) cb(toMap(snap));
      }, (e) => console.warn('sync snapshot', e?.code || e));
    },
    setDisplayName(displayName) {
      return setDoc(doc(db, 'users', uid), { displayName }, { merge: true });
    },
  };
}
