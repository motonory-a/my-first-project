// Publish only committed values. Keep the exact failed operation for explicit retry.
export function createJournal(db, key, initial, publish, report, saving = () => {}) {
  let current = initial, running = false, failed = null;
  async function run(operation) {
    if (running || failed) return false;
    running = true;
    saving(true);
    let next;
    try {
      next = await operation.write(current);
    } catch {
      failed = operation;
      report(operation.error);
      return false;
    } finally {
      running = false;
      saving(false);
    }
    current = next;
    report(null);
    publish(next);
    operation.done?.();
    return true;
  }
  function save(change, done) {
    return run({
      error: "保存できませんでした。前の記録は残っています。空き容量を確認してください。",
      async write(previous) {
        const next = typeof change === "function" ? change(previous) : change;
        await db.setItem(key, JSON.stringify(next));
        return next;
      },
      done,
    });
  }
  function reset(cancel, empty, done) {
    return run({
      error: "すべての消去が完了していません。記録やお知らせの予約が残っている可能性があります。",
      async write() {
        await cancel();
        await db.removeItem(key);
        return empty;
      },
      done,
    });
  }
  return {
    save, reset,
    retry() {
      if (!failed) return;
      const op = failed;
      failed = null;
      return run(op);
    },
    dismiss() {
      if (running) return;
      failed = null;
      report(null);
    },
  };
}
