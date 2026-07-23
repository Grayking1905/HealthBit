import type { NextFunction, Request, Response } from 'express';

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
): void {
  const message =
    error instanceof Error ? error.message : 'Internal server error';

  if (message === 'Email already registered') {
    response.status(409).json({ error: message });
    return;
  }

  if (message === 'Invalid email or password') {
    response.status(401).json({ error: message });
    return;
  }

  console.error(error);
  response.status(500).json({ error: message });
}
