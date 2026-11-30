import { describe, expect, it } from "vitest";
import {
  emailField,
  formatPhone,
  isEmail,
  isSafeUrl,
  normalizeEmail,
  normalizePhone,
  normalizeUrl,
  parsePhone,
  phoneField,
  urlField,
  validateEmail,
  validatePhone,
  validateUrl,
} from "@/lib/validation";

describe("email", () => {
  it.each(["name@example.com", "first.last+tag@sub.example.co.in", "a_b-c@xn--p1ai.xn--p1ai", "  Name@Example.COM  "])("accepts %s", (value) => {
    expect(validateEmail(value)).toBeNull();
    expect(isEmail(value)).toBe(true);
  });

  it.each([
    "plain",
    "@example.com",
    "name@",
    "name@example",
    "name@example.c",
    "name@-example.com",
    "name@example-.com",
    ".name@example.com",
    "na..me@example.com",
    "name.@example.com",
    "name@exa_mple.com",
    "name@@example.com",
    "name@example..com",
  ])("rejects %s", (value) => {
    expect(validateEmail(value)).toBe("Enter a valid email, like name@example.com");
  });

  it("explains spaces and length", () => {
    expect(validateEmail("na me@example.com")).toBe("Email addresses can't contain spaces");
    expect(validateEmail(`${"a".repeat(250)}@example.com`)).toMatch(/254 characters/);
    expect(isEmail(`${"a".repeat(65)}@example.com`)).toBe(false);
  });

  it("handles blank by required flag", () => {
    expect(validateEmail("  ")).toBeNull();
    expect(validateEmail("", { required: true })).toBe("Enter an email address");
  });

  it("normalizes and exposes input metadata", () => {
    expect(normalizeEmail("  Name@Example.COM ")).toBe("name@example.com");
    expect(emailField.input).toMatchObject({ inputMode: "email", autoComplete: "email", maxLength: 254, autoCapitalize: "none" });
  });
});

describe("phone", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["98765 43210", "+919876543210"],
    ["+91 98765-43210", "+919876543210"],
    ["+91 (98765) 43210", "+919876543210"],
    ["919876543210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["0091 98765 43210", "+919876543210"],
    ["6000000000", "+916000000000"],
    ["+44 20 7946 0958", "+442079460958"],
    ["+1 415 555 2671", "+14155552671"],
    ["0044 20 7946 0958", "+442079460958"],
  ])("normalizes %s to %s", (value, e164) => {
    expect(validatePhone(value)).toBeNull();
    expect(normalizePhone(value)).toBe(e164);
  });

  it("reports the country and national part", () => {
    expect(parsePhone("98765 43210")).toEqual({ e164: "+919876543210", country: "IN", national: "9876543210" });
    expect(parsePhone("+442079460958")).toEqual({ e164: "+442079460958", country: "intl", national: "442079460958" });
  });

  it("gives specific errors", () => {
    expect(validatePhone("98765")).toBe("Enter a 10-digit mobile number, like 98765 43210");
    expect(validatePhone("987654321012")).toBe("Enter a 10-digit mobile number, like 98765 43210");
    expect(validatePhone("5876543210")).toBe("Indian mobile numbers start with 6, 7, 8 or 9");
    expect(validatePhone("+91 5876543210")).toBe("Indian mobile numbers start with 6, 7, 8 or 9");
    expect(validatePhone("98765abcde")).toBe("Use digits only, with an optional + country code");
    expect(validatePhone("98+76543210")).toBe("Use digits only, with an optional + country code");
    expect(validatePhone("+0 1234 5678")).toBe("Enter the full international number, like +44 20 7946 0958");
    expect(validatePhone("+44 12")).toBe("Enter the full international number, like +44 20 7946 0958");
    expect(validatePhone("+1234567890123456")).toBe("Enter the full international number, like +44 20 7946 0958");
    expect(validatePhone("", { required: true })).toBe("Enter a mobile number");
    expect(validatePhone("")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
  });

  it("formats for display", () => {
    expect(formatPhone("9876543210")).toBe("+91 98765 43210");
    expect(formatPhone("+44 20 7946 0958")).toBe("+442079460958");
    expect(formatPhone(" garbage ")).toBe("garbage");
    expect(phoneField.input).toMatchObject({ type: "tel", inputMode: "tel", autoComplete: "tel" });
  });
});

describe("url", () => {
  it.each([
    ["example.com", "https://example.com"],
    ["  example.com/path?q=1  ", "https://example.com/path?q=1"],
    ["http://example.com", "http://example.com"],
    ["HTTPS://Example.COM/", "https://example.com/"],
    ["https://sub.example.co.in:8443/a#b", "https://sub.example.co.in:8443/a#b"],
    ["localhost:3000", "https://localhost:3000"],
    ["http://192.168.1.1/admin", "http://192.168.1.1/admin"],
    ["bücher.de", "https://xn--bcher-kva.de"],
    ["example.com:8080/x", "https://example.com:8080/x"],
  ])("normalizes %s", (value, expected) => {
    expect(validateUrl(value)).toBeNull();
    expect(normalizeUrl(value)).toBe(expected);
    expect(isSafeUrl(value)).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "javascript://comment%0aalert(1)",
    "data:text/html,<b>x</b>",
    "data:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox",
    "file:///etc/passwd",
    "ftp://example.com",
    "blob:https://example.com/uuid",
    "mailto:me@example.com",
  ])("rejects unsafe scheme %s", (value) => {
    expect(validateUrl(value)).not.toBeNull();
    expect(normalizeUrl(value)).toBeNull();
  });

  it("rejects obfuscated and malformed links", () => {
    expect(validateUrl("java\tscript:alert(1)")).not.toBeNull();
    expect(validateUrl("java\nscript:alert(1)")).not.toBeNull();
    expect(validateUrl(" \u0000javascript:alert(1)")).not.toBeNull();
    expect(validateUrl("exa mple.com")).toMatch(/spaces/);
    expect(validateUrl("https://user:pass@example.com")).toBe("Remove the username or password from the link");
    expect(validateUrl("example")).toBe("Enter a valid link, like example.com");
    expect(validateUrl("https://-bad.com")).toBe("Enter a valid link, like example.com");
    expect(validateUrl("https://example.c")).toBe("Enter a valid link, like example.com");
    expect(validateUrl("//example.com")).toBe("Enter a link like example.com or https://example.com");
    expect(validateUrl(`https://example.com/${"a".repeat(2100)}`)).toMatch(/2048/);
    expect(validateUrl("")).toBeNull();
    expect(validateUrl("", { required: true })).toBe("Enter a link");
    expect(normalizeUrl("")).toBeNull();
  });

  it("uses a text input so bare domains aren't blocked by the browser", () => {
    expect(urlField.input).toMatchObject({ type: "text", inputMode: "url", autoComplete: "url" });
  });
});
