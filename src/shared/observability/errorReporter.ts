// Cầu nối báo lỗi không phụ thuộc trực tiếp vào @sentry/react trong bundle không phải Production
// (performance-observability-plan.md Giai đoạn 2.2).

export type ErrorReporter = (error: unknown, context?: { route?: string; messageKey?: string }) => void;

let activeReporter: ErrorReporter | null = null;

export function registerErrorReporter(reporter: ErrorReporter | null): void {
  activeReporter = reporter;
}

export function reportAppError(error: unknown, context?: { route?: string; messageKey?: string }): void {
  try {
    activeReporter?.(error, context);
  } catch {
    // Error tracker failure must never crash UI
  }
}
