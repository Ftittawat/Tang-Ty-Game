"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ScoreEvent, ScoreState } from "@/lib/score";

/** Wait before opening a new stream when the old one died for good (e.g. the server restarted). */
const RECONNECT_MS = 1500;

/**
 * Live score of a room over Server-Sent Events. Starts from the server-rendered state; every
 * message carries a version, so an older state (a late HTTP reply, a replayed snapshot) never wins.
 */
export function useScoreStream(initial: ScoreState, onEvent?: (e: ScoreEvent) => void) {
  const { code } = initial;
  const [state, setState] = useState(initial);
  const [connected, setConnected] = useState(false);
  /** The room was closed (or expired): stop listening and let the page say so. */
  const [closed, setClosed] = useState(false);
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  });

  /** A newer state from somewhere else (the reply to a remote's own request). */
  const accept = useCallback((s: ScoreState) => setState((cur) => (s.version > cur.version ? s : cur)), []);

  useEffect(() => {
    let es: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let done = false;

    const finish = () => {
      done = true;
      clearTimeout(timer);
      es?.close();
      setConnected(false);
      setClosed(true);
    };

    /** A stream the server refused: a gone room answers 404, anything else is worth another try. */
    const retry = async () => {
      const res = await fetch(`/api/score/${code}`, { cache: "no-store" }).catch(() => null);
      if (done) return;
      if (res?.status === 404) finish();
      else timer = setTimeout(open, RECONNECT_MS);
    };

    const open = () => {
      if (done) return;
      clearTimeout(timer);
      es?.close();
      const source = new EventSource(`/api/score/${code}/events`);
      es = source;
      source.onopen = () => setConnected(true);
      source.onmessage = (m) => {
        const e = JSON.parse(m.data) as ScoreEvent;
        if (e.closed) return finish();
        setConnected(true);
        // A reset sends the room back to 0 but its version still goes up, so this ordering holds.
        setState((cur) => (e.version >= cur.version ? { code: e.code, a: e.a, b: e.b, version: e.version } : cur));
        onEventRef.current?.(e);
      };
      source.onerror = () => {
        setConnected(false);
        // EventSource retries a dropped connection itself; only a refused one (CLOSED) needs a new one.
        if (source.readyState === EventSource.CLOSED && !done) void retry();
      };
    };

    // Phones freeze background tabs: a stream that comes back from there may be stale, so start fresh.
    const onVisible = () => {
      if (document.visibilityState === "visible") open();
    };

    open();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      done = true;
      clearTimeout(timer);
      es?.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [code]);

  return { state, connected, closed, accept };
}

/** Keeps the screen on while the page is open (needs https; quietly does nothing elsewhere). */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (cancelled) l.release();
        else lock = l;
      } catch {}
    };
    request();
    // The lock is dropped whenever the tab is hidden; take it again on return.
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, []);
}
