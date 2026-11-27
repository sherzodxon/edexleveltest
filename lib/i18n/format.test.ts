import { describe, expect, it } from "vitest";
import { formatPhone, phoneDigits } from "./format";

describe("phone mask", () => {
  it.each([
    ["+998 9", "9"], // normal typing after the prefix
    ["9+998 ", "9"], // caret was before the prefix
    ["+998 90 123 45 67", "901234567"],
    ["+998 90 123 45 678", "901234567"], // capped at 9
    ["+99890123456", "90123456"], // paste with prefix
    ["998901234567", "901234567"], // paste with bare country code
    ["901234567", "901234567"], // paste without country code
    ["+998", ""], // prefix only
    ["99812", "99812"], // national digits that happen to start with 998
  ])("%s -> %s", (input, digits) => expect(phoneDigits(input)).toBe(digits));

  it("formats partial and full input", () => {
    expect(formatPhone("")).toBe("+998 ");
    expect(formatPhone("90")).toBe("+998 90");
    expect(formatPhone("901234567")).toBe("+998 90 123 45 67");
  });
});
