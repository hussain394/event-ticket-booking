import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { registerSchema } from './auth.schemas';
import { registerController } from './auth.controller';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), registerController);
