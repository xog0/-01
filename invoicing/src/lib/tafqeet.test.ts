import { describe, expect, it } from "vitest";
import { amountInArabicWords, amountInEnglishWords, arabicNumber } from "./tafqeet";

describe("tafqeet — العربية", () => {
  it.each([
    [1, "فقط ريال سعودي واحد لا غير"],
    [2, "فقط ريالان سعوديان لا غير"],
    [5, "فقط خمسة ريالات سعودية لا غير"],
    [15, "فقط خمسة عشر ريالًا سعوديًا لا غير"],
    [21, "فقط واحد وعشرون ريالًا سعوديًا لا غير"],
    [100, "فقط مائة ريال سعودي لا غير"],
    [1150.25, "فقط ألف ومائة وخمسون ريالًا سعوديًا وخمس وعشرون هللة لا غير"],
    [0.5, "فقط خمسون هللة لا غير"],
    [0.01, "فقط هللة واحدة لا غير"],
    [2000, "فقط ألفا ريال سعودي لا غير"],
    [200, "فقط مائتا ريال سعودي لا غير"],
    [2000000, "فقط مليونا ريال سعودي لا غير"],
    [11500, "فقط أحد عشر ألفًا وخمسمائة ريال سعودي لا غير"],
    [3000, "فقط ثلاثة آلاف ريال سعودي لا غير"],
    [11000, "فقط أحد عشر ألف ريال سعودي لا غير"],
    [250000, "فقط مائتان وخمسون ألف ريال سعودي لا غير"],
    [1000000, "فقط مليون ريال سعودي لا غير"],
    [0, "فقط صفر ريال سعودي لا غير"],
  ])("%s", (n, expected) => {
    expect(amountInArabicWords(n)).toBe(expected);
  });

  it("numbers", () => {
    expect(arabicNumber(1234567)).toBe("مليون ومائتان وأربعة وثلاثون ألفًا وخمسمائة وسبعة وستون");
    expect(arabicNumber(12, "f")).toBe("اثنتا عشرة");
  });
});

describe("tafqeet — English", () => {
  it.each([
    [1, "One Saudi Riyal Only"],
    [1150.25, "One Thousand One Hundred Fifty Saudi Riyals and Twenty-Five Halalas Only"],
    [0.01, "One Halala Only"],
    [0, "Zero Saudi Riyals Only"],
    [2500000, "Two Million Five Hundred Thousand Saudi Riyals Only"],
  ])("%s", (n, expected) => {
    expect(amountInEnglishWords(n)).toBe(expected);
  });
});
