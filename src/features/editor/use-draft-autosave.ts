"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AutosaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "conflict";

/**
 * Debounced draft autosave controller with optimistic revision conflict handling.
 * Preserves unsaved local editor state whenever saving fails.
 */
export function useDraftAutosave<T>({
  value,
  savedKey,
  enabled = true,
  debounceMs = 1500,
  onSave,
}: {
  value: T;
  savedKey: string;
  enabled?: boolean;
  debounceMs?: number;
  onSave: (latestValue: T) => Promise<{ ok: boolean; error?: string; errorCode?: string }>;
}) {
  const [lastSyncedKey, setLastSyncedKey] = useState<string>(savedKey);
  const [asyncStatus, setAsyncStatus] = useState<"idle" | "saving" | "saved" | "error" | "conflict">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestValueRef = useRef<T>(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  const serialized = JSON.stringify(value);
  const isDirty = serialized !== lastSyncedKey;

  const markSynced = useCallback((nextSerialized: string) => {
    setLastSyncedKey(nextSerialized);
    setAsyncStatus("saved");
    setErrorMessage(null);
    setLastSavedAt(new Date().toISOString());
  }, []);

  const flushSave = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (inFlightRef.current) return { ok: false, error: "Save already in progress." };

    inFlightRef.current = true;
    setAsyncStatus("saving");
    setErrorMessage(null);

    try {
      const payloadAtStart = JSON.stringify(latestValueRef.current);
      const res = await onSave(latestValueRef.current);
      if (res.ok) {
        if (JSON.stringify(latestValueRef.current) === payloadAtStart) {
          setLastSyncedKey(payloadAtStart);
        }
        setAsyncStatus("saved");
        setLastSavedAt(new Date().toISOString());
        return { ok: true };
      }
      setAsyncStatus(res.errorCode === "CONFLICT" ? "conflict" : "error");
      setErrorMessage(res.error ?? "Failed to save draft.");
      return { ok: false, error: res.error };
    } catch (err) {
      setAsyncStatus("error");
      const msg = err instanceof Error ? err.message : "Network error while saving draft.";
      setErrorMessage(msg);
      return { ok: false, error: msg };
    } finally {
      inFlightRef.current = false;
    }
  }, [onSave]);

  useEffect(() => {
    if (!enabled || !isDirty || asyncStatus === "conflict") return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void flushSave();
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [serialized, isDirty, enabled, debounceMs, flushSave, asyncStatus]);

  const status: AutosaveState =
    asyncStatus === "saving" || asyncStatus === "error" || asyncStatus === "conflict"
      ? asyncStatus
      : isDirty
        ? "dirty"
        : asyncStatus;

  return {
    status,
    isDirty,
    errorMessage,
    lastSavedAt,
    saveNow: flushSave,
    markSynced,
  };
}
