import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CommunicationStatusPill, OperatingStatusPill, SeverityPill } from "../src/components/ui/StatusPill";

describe("StatusPill components", () => {
  it("renders the correct label for each communication status", () => {
    render(<CommunicationStatusPill status="online" />);
    expect(screen.getByText("Online")).toBeInTheDocument();
  });

  it("renders 'Offline' for an offline communication status", () => {
    render(<CommunicationStatusPill status="offline" />);
    expect(screen.getByText("Offline")).toBeInTheDocument();
  });

  it("renders the correct label for each operating status", () => {
    render(<OperatingStatusPill status="MOVING" />);
    expect(screen.getByText("Moving")).toBeInTheDocument();
  });

  it("renders 'Unknown' for an UNKNOWN operating status rather than a blank label", () => {
    render(<OperatingStatusPill status="UNKNOWN" />);
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });

  it("renders the correct label for each alert severity", () => {
    render(<SeverityPill severity="CRITICAL" />);
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });
});
