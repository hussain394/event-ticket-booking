import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { ProtectedRoute } from "../components/RouteGuards";

const { mockLogin } = vi.hoisted(() => ({ mockLogin: vi.fn() }));
vi.mock("../api/auth", () => ({
  loginRequest: (...args: unknown[]) => mockLogin(...args),
  registerRequest: vi.fn(),
}));
function StateView() {
  const auth = useAuth();
  return (
    <div>
      {auth.user?.name ?? "Signed out"}
      <button onClick={() => auth.login("user@example.com", "password123")}>
        Log in
      </button>
      <button onClick={auth.logout}>Log out</button>
    </div>
  );
}
describe("AuthContext and protected routes", () => {
  beforeEach(() => {
    localStorage.clear();
    mockLogin.mockReset();
  });
  it("persists login state and clears it when signing out", async () => {
    mockLogin.mockResolvedValue({
      user: {
        id: "u1",
        name: "Taylor",
        email: "user@example.com",
        role: "USER",
      },
      token: "abc",
    });
    render(
      <AuthProvider>
        <StateView />
      </AuthProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Taylor")).toBeInTheDocument();
    expect(localStorage.getItem("ticket_token")).toBe("abc");
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(screen.getByText("Signed out")).toBeInTheDocument();
    expect(localStorage.getItem("ticket_token")).toBeNull();
  });
  it("redirects signed-out users to login", () => {
    render(
      <MemoryRouter initialEntries={["/private"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<h1>Login screen</h1>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<h1>Private screen</h1>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText("Login screen")).toBeInTheDocument();
  });
});
