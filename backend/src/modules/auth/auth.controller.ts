import { NextFunction, Request, Response } from 'express';
import * as authService from './auth.service';
import { LoginInput, RegisterInput } from './auth.schemas';

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.register(req.body as RegisterInput);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.login(req.body as LoginInput);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
