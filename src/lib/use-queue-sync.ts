import NetInfo from "@react-native-community/netinfo";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { sendQueued } from "./api";
import { offlineQueue } from "./queue-instance";

/** Flushes the offline queue when signal returns, when the app comes to the front, and every 30s while open. */
export function useQueueSync(onFlushed?: () => void) {
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const cb = useRef(onFlushed);
  cb.current = onFlushed;

  const refresh = useCallback(async () => {
    const all = await offlineQueue.list();
    setPending(all.filter((a) => !a.failed).length);
    setFailed(all.filter((a) => a.failed).length);
  }, []);

  const flush = useCallback(async (force = false) => {
    const sent = await offlineQueue.flush(sendQueued, force);
    await refresh();
    if (sent > 0) cb.current?.();
  }, [refresh]);

  useEffect(() => {
    void flush();
    const net = NetInfo.addEventListener((s) => { if (s.isConnected) void flush(); });
    const app = AppState.addEventListener("change", (s) => { if (s === "active") void flush(); });
    const timer = setInterval(() => void flush(), 30_000);
    return () => { net(); app.remove(); clearInterval(timer); };
  }, [flush]);

  return { pending, failed, flush, refresh };
}
