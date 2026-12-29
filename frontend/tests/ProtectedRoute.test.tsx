import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "../src/components/ProtectedRoute";

// ProtectedRoute reads auth state via useAuth(); mock the hook directly so
// each test can control { user, loading } without a real login flow.
const useAuthMock = vi.fn();
vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

function renderProtected() {
  return render(
    <MemoryRouter initialEntries={["/vehicles"]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/" element={<div>Home Page</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/vehicles" element={<div>Vehicles Page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  afterEach(() => {
    useAuthMock.mockReset();
  });

  it("shows a loading state while the session is being checked", () => {
    useAuthMock.mockReturnValue({ user: null, loading: true });
    renderProtected();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("redirects to /login when there is no authenticated user", () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    renderProtected();
    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("renders the protected content once a user is present", () => {
    useAuthMock.mockReturnValue({ user: { id: "1", email: "a@b.com", role: "VIEWER", name: "A" }, loading: false });
    renderProtected();
    expect(screen.getByText("Vehicles Page")).toBeInTheDocument();
  });
});
