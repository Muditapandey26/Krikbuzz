// Sends balls to one client in order: no gaps, no duplicates.
export function createFeed({ since, fetchSince, send }) {
  let last = since;
  let syncing = false;
  const buffer = new Map();

  function emit(ball) {
    if (ball.seq <= last) return;
    send(ball);
    last = ball.seq;
  }

  function flush() {
    while (buffer.has(last + 1)) emit(buffer.get(last + 1));
    for (const seq of buffer.keys()) if (seq <= last) buffer.delete(seq);
  }

  async function sync() {
    if (syncing) return;
    syncing = true;
    try {
      for (let pass = 0; pass < 3; pass++) {
        for (const ball of await fetchSince(last)) emit(ball);
        flush();
        if (!buffer.size) break;
      }
    } finally {
      syncing = false;
    }
  }

  async function push(ball) {
    buffer.set(ball.seq, ball);
    if (syncing) return; // history first; this ball waits in the buffer
    flush();
    if (buffer.size) await sync(); // something is missing
  }

  async function catchUp(latestSeq) {
    if (latestSeq > last) await sync();
  }

  return { sync, push, catchUp };
}