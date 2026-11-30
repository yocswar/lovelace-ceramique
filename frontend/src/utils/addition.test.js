import { test, expect } from "vitest";
import { addition } from "./addition";

test("additionne deux nombres", () => {
    expect(addition(2, 3)).toBe(5);
});