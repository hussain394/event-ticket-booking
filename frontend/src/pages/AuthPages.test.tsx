import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { LoginPage, RegisterPage } from "./AuthPages";
import { Toaster } from "react-hot-toast";

const { mockLogin, mockRegister } = vi.hoisted(() => ({
  mockLogin: vi.fn(),
  mockRegister: vi.fn(),
}));
vi.mock("../api/auth", () => ({
  loginRequest: (...args: unknown[]) => mockLogin(...args),
  registerRequest: (...args: unknown[]) => mockRegister(...args),
}));

function renderAuth(page: "login" | "register") {
  return render(
    <MemoryRouter initialEntries={[`/${page}`]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/events" element={<h1>Events page</h1>} />
        </Routes>
        <Toaster />
      </AuthProvider>
    </MemoryRouter>,
  );
}
describe("authentication pages", () => {
  it("shows registration validation and creates an account", async () => {
    mockRegister.mockResolvedValue({
      user: {
        id: "u2",
        name: "Sam User",
        email: "new@example.com",
        role: "USER",
      },
      token: "new-token",
    });
    renderAuth("register");
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    expect(
      await screen.findByText(/name must be at least/i),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Sam User" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "new@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    expect(await screen.findByText("Events page")).toBeInTheDocument();
  });
  it("logs in and redirects after success", async () => {
    mockLogin.mockResolvedValue({
      user: {
        id: "u1",
        name: "Demo User",
        email: "user@tickets.dev",
        role: "USER",
      },
      token: "test-token",
    });
    renderAuth("login");
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "user@tickets.dev" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() =>
      expect(screen.getByText("Events page")).toBeInTheDocument(),
    );
  });
  it("shows the API error after a rejected login", async () => {
    mockLogin.mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 401,
        data: { error: { message: "Invalid email or password." } },
      },
    });
    renderAuth("login");
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "bad@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    expect(
      await screen.findByText("Invalid email or password."),
    ).toBeInTheDocument();
  });
});
