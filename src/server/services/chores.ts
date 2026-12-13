import type { Db } from "../db";

function notImplemented(..._args: unknown[]): Promise<never> {
  void _args;
  throw new Error("not implemented");
}
export const defineChoreAs = notImplemented as (...a: unknown[]) => Promise<{ id: string }>;
export const archiveChoreAs = notImplemented;
export const listChoresAs = notImplemented as (...a: unknown[]) => Promise<{ name: string; weight: number }[]>;
export const getWeekAs = notImplemented as (db: Db, ...a: unknown[]) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const setAwayAs = notImplemented;
export const markDoneAs = notImplemented;
export const requestSwapAs = notImplemented as (...a: unknown[]) => Promise<{ id: string }>;
export const acceptSwapAs = notImplemented;
