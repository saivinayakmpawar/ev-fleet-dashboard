import { describe, it, expect } from "vitest";
import { toCsv } from "../src/services/csv.service";

describe("toCsv (RFC 4180 encoding, pure unit test)", () => {
  const columns = [
    { key: "a", header: "Col A" },
    { key: "b", header: "Col B" },
  ];

  it("joins plain fields with commas and CRLF line endings", () => {
    const csv = toCsv([{ a: "x", b: "y" }], columns);
    expect(csv).toBe("Col A,Col B\r\nx,y\r\n");
  });

  it("quotes a field containing a comma", () => {
    const csv = toCsv([{ a: "x,y", b: "z" }], columns);
    expect(csv).toContain('"x,y",z');
  });

  it("doubles embedded quote characters and wraps the field in quotes", () => {
    const csv = toCsv([{ a: 'say "hi"', b: "z" }], columns);
    expect(csv).toContain('"say ""hi"""');
  });

  it("quotes a field containing a newline", () => {
    const csv = toCsv([{ a: "line1\nline2", b: "z" }], columns);
    expect(csv).toContain('"line1\nline2"');
  });

  it("quotes a field with leading/trailing whitespace", () => {
    const csv = toCsv([{ a: " padded ", b: "z" }], columns);
    expect(csv).toContain('" padded "');
  });

  it("renders null/undefined as an empty field, not the string 'null'", () => {
    const csv = toCsv([{ a: null, b: undefined }], columns);
    expect(csv).toBe("Col A,Col B\r\n,\r\n");
  });
});
