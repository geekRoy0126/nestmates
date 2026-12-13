export type DomainErrorCode =
  | "INVALID_WEIGHT"
  | "INVALID_NAME"
  | "INVALID_FREQUENCY"
  | "DUPLICATE_MEMBER"
  | "UNKNOWN_MEMBER"
  | "NO_MEMBERS"
  | "INVALID_AMOUNT"
  | "NO_PARTICIPANTS"
  | "INVALID_SHARES"
  | "EXACT_MISMATCH"
  | "UNBALANCED"
  | "TOO_MANY_MEMBERS"
  | "NOT_ASSIGNEE"
  | "UNKNOWN_CHORE"
  | "NOT_SWAP_TARGET"
  | "SWAP_NOT_PENDING"
  | "ALREADY_DONE"
  | "NOT_MEMBER"
  | "NOT_ADMIN"
  | "LAST_ADMIN"
  | "INVALID_MONTH"
  | "INVALID_INVITE"
  | "INVALID_DATE"
  | "UNKNOWN_EXPENSE";

/** Thrown by domain functions for invalid input; the UI maps `code` to a message (CLAUDE.md decision 4). */
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
  }
}
