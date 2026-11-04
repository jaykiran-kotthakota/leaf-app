/** Debounces editor keystrokes into repo saves; flush() writes the pending body now (blur, background). */
export function createSaver(repo, delayMs = 400) {
  let pending = null;
  let pendingOpts;
  let timer = null;
  const write = async () => {
    clearTimeout(timer);
    timer = null;
    const note = pending;
    pending = null;
    return note ? repo.save(note, pendingOpts) : { saved: true };
  };
  return {
    schedule(note, opts) {
      pending = note;
      pendingOpts = opts;
      clearTimeout(timer);
      timer = setTimeout(write, delayMs);
    },
    flush: write,
    hasPending: () => !!pending,
  };
}
