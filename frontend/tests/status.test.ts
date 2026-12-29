import { describe, it, expect } from "vitest";
import { communicationStatusFor } from "../src/lib/status";

describe("communicationStatusFor", () => {
  it("returns 'offline' when no timestamp has ever been received", () => {
    expect(communicationStatusFor(null)).toBe("offline");
    expect(communicationStatusFor(undefined)).toBe("offline");
  });

  it("returns 'online' for a timestamp within the stale threshold (<=10s old)", () => {
    const fiveSecondsAgo = new Date(Date.now() - 5000).toISOString();
    expect(communicationStatusFor(fiveSecondsAgo)).toBe("online");
  });

  it("returns 'stale' for a timestamp between 10s and 30s old", () => {
    const twentySecondsAgo = new Date(Date.now() - 20000).toISOString();
    expect(communicationStatusFor(twentySecondsAgo)).toBe("stale");
  });

  it("returns 'offline' for a timestamp older than 30s", () => {
    const sixtySecondsAgo = new Date(Date.now() - 60000).toISOString();
    expect(communicationStatusFor(sixtySecondsAgo)).toBe("offline");
  });
});
