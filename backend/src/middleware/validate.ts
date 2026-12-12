import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';

type RequestTarget = 'body' | 'query' | 'params';

/**
 * Validates `req[target]` against a Zod schema.
 * For `query`, stores parsed output on `res.locals.query` (Express 5 `req.query` is read-only).
 */
export function validate<T>(schema: ZodType<T>, target: RequestTarget = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(result.error);
      return;
    }

    if (target === 'body') {
      req.body = result.data;
    } else if (target === 'params') {
      req.params = result.data as Record<string, string>;
    } else {
      res.locals.query = result.data;
    }
    next();
  };
}
