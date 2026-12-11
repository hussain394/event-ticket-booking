import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { loginSchema, registerSchema } from './auth.schemas';
import { loginController, registerController } from './auth.controller';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), registerController);
authRouter.post('/login', validate(loginSchema), loginController);
