/**
 * Shape checks for source responses.
 *
 * A source that changes its format must fail the job loudly rather than
 * write half-empty files, so every parser goes through these guards and
 * throws a SourceShapeError that names the source and the offending field.
 */

export class SourceShapeError extends Error {
  constructor(source: string, detail: string) {
    super(`${source}: unexpected response shape (${detail})`);
    this.name = 'SourceShapeError';
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{3}$/.test(value);
}
