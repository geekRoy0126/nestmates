function notImplemented(..._args: unknown[]): Promise<never> {
  void _args;
  throw new Error("not implemented");
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export const addExpenseAs = notImplemented as (...a: any[]) => Promise<any>;
export const deleteExpenseAs = notImplemented;
export const getLedgerAs = notImplemented as (...a: any[]) => Promise<any>;
export const recordPaymentAs = notImplemented;
export const reportAs = notImplemented as (...a: any[]) => Promise<any[]>;
