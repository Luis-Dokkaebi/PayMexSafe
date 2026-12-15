"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRun, decide, runToCompletion, step, tick, type SimState } from "@/lib/sim/engine";
import { seedFromString } from "@/lib/math/rng";

export const SPEEDS = [
  { value: 1, label: "Real (1x)" },
  { value: 2, label: "2x" },
  { value: 5, label: "5x" },
  { value: 10, label: "10x" },
  { value: 30, label: "30x" },
] as const;

const TICK_MS = 250;
const HISTORY_KEY = "pms.runs.v1";
const CHECKPOINT_KEY = "pms.checkpoint.v1";

export interface RunHistoryItem {
  runId: string;
  seed: number;
  startedAt: string;
  simSeconds: number;
  completed: number;
  done: boolean;
}

function readHistory(): RunHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as RunHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function newRunId(): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, "0");
  return `RUN-${stamp}-${rand}`;
}

/** Duración planeada de máquina (sin espera humana) para un ETA defendible. */
function plannedMachineSeconds(runId: string, seed: number): number {
  return runToCompletion(createRun(runId, seed)).t;
}

export function useSimulation(initialRunId = "RUN-DEMO-0001") {
  const [state, setState] = useState<SimState>(() => createRun(initialRunId, seedFromString(initialRunId)));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(5);
  const [history, setHistory] = useState<RunHistoryItem[]>([]);
  const [planned, setPlanned] = useState<number | null>(null);
  const [savedCheckpoint, setSavedCheckpoint] = useState<{ runId: string; t: number } | null>(null);
  const lastWall = useRef<number>(0);
  const startedAt = useRef<string>(new Date().toISOString());

  useEffect(() => {
    setHistory(readHistory());
    try {
      const raw = window.localStorage.getItem(CHECKPOINT_KEY);
      if (raw) {
        const cp = JSON.parse(raw) as SimState;
        if (!cp.done) setSavedCheckpoint({ runId: cp.runId, t: cp.t });
      }
    } catch {
      window.localStorage.removeItem(CHECKPOINT_KEY);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setPlanned(plannedMachineSeconds(state.runId, state.seed)), 50);
    return () => window.clearTimeout(id);
  }, [state.runId, state.seed]);

  useEffect(() => {
    if (!playing) return;
    lastWall.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = ((now - lastWall.current) / 1000) * speed;
      lastWall.current = now;
      setState((s) => (s.done ? s : tick(s, dt)));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  // Persistencia de checkpoints e historial (modo demo: navegador; producción: Supabase).
  const checkpoints = state.checkpoints;
  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(state));
      const item: RunHistoryItem = {
        runId: state.runId,
        seed: state.seed,
        startedAt: startedAt.current,
        simSeconds: Math.round(state.t),
        completed: Object.values(state.agents).filter((a) => a.status === "completado" || a.status === "advertencia").length,
        done: state.done,
      };
      const next = [item, ...readHistory().filter((h) => h.runId !== state.runId)].slice(0, 12);
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      setHistory(next);
    } catch {
      /* almacenamiento lleno o bloqueado: la simulación sigue en memoria */
    }
    // Solo en cada checkpoint, aprobación o fin: no en cada tick.
  }, [checkpoints, state.done, state.approvals.length, state.runId]);

  useEffect(() => {
    if (state.done) setPlaying(false);
  }, [state.done]);

  const start = useCallback((runId: string, seed?: number) => {
    setPlaying(false);
    startedAt.current = new Date().toISOString();
    setState(createRun(runId, seed ?? seedFromString(runId)));
  }, []);

  const resumeSaved = useCallback(() => {
    const raw = window.localStorage.getItem(CHECKPOINT_KEY);
    if (!raw) return;
    try {
      setState(JSON.parse(raw) as SimState);
      setSavedCheckpoint(null);
    } catch {
      window.localStorage.removeItem(CHECKPOINT_KEY);
    }
  }, []);

  const approve = useCallback((agentId: string, ok: boolean) => {
    setState((s) => decide(s, agentId, ok, "revisor demo (tú)"));
  }, []);

  const stepOnce = useCallback(() => {
    setPlaying(false);
    setState((s) => step(s));
  }, []);

  const humanWait = useMemo(
    () => state.approvals.reduce((s, a) => s + ((a.decidedAt ?? state.t) - a.requestedAt), 0),
    [state.approvals, state.t],
  );

  return { state, playing, setPlaying, speed, setSpeed, start, approve, stepOnce, history, planned, humanWait, savedCheckpoint, resumeSaved };
}
