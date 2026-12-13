import { api } from "./client";
import type { AuthResponse } from "../types/api";
export const loginRequest = (email: string, password: string) =>
  api
    .post<AuthResponse>("/auth/login", { email, password })
    .then((r) => r.data);
export const registerRequest = (
  name: string,
  email: string,
  password: string,
) =>
  api
    .post<AuthResponse>("/auth/register", { name, email, password })
    .then((r) => r.data);
