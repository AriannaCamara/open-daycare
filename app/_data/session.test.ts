import { describe, expect, it } from "vitest";
import { initialFromName, isStaffRole, roleLabel } from "./session";

describe("isStaffRole", () => {
  it("accepts staff", () => {
    expect(isStaffRole("staff")).toBe(true);
  });

  it("accepts admin", () => {
    expect(isStaffRole("admin")).toBe(true);
  });

  it("rejects parent", () => {
    expect(isStaffRole("parent")).toBe(false);
  });

  it("rejects a missing role", () => {
    expect(isStaffRole(null)).toBe(false);
  });
});

describe("roleLabel", () => {
  it("labels staff and parent in Spanish", () => {
    expect(roleLabel("staff")).toBe("Staff");
    expect(roleLabel("parent")).toBe("Padre");
  });

  it("returns an empty label for a missing role", () => {
    expect(roleLabel(null)).toBe("");
  });
});

describe("initialFromName", () => {
  it("takes the first letter, uppercased", () => {
    expect(initialFromName("Caro Giménez")).toBe("C");
    expect(initialFromName("  ana ")).toBe("A");
  });

  it("returns an empty string without a name", () => {
    expect(initialFromName(null)).toBe("");
    expect(initialFromName("")).toBe("");
  });
});
