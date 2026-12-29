import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "../src/pages/LoginPage";

const loginMock = vi.fn();
const useAuthMock = vi.fn();
vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

function renderLogin() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
}

describe("LoginPage", () => {
  afterEach(() => {
    loginMock.mockReset();
    useAuthMock.mockReset();
  });

  it("calls login() with the entered email and password on submit", async () => {
    loginMock.mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({ user: null, login: loginMock });
    renderLogin();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "admin@fleetdemo.local" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Admin123!" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledWith("admin@fleetdemo.local", "Admin123!"));
  });

  it("shows the server's error message when login fails", async () => {
    loginMock.mockRejectedValue(new Error("Invalid email or password"));
    useAuthMock.mockReturnValue({ user: null, login: loginMock });
    renderLogin();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "admin@fleetdemo.local" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
  });

  it("does not render the login form when a user is already authenticated (redirects instead)", () => {
    useAuthMock.mockReturnValue({ user: { id: "1", email: "a@b.com", role: "ADMIN", name: "A" }, login: loginMock });
    renderLogin();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });
});
