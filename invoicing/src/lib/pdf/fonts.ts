import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

// خط IBM Plex Sans Arabic مضمَّن في المستند (Base64) حتى يُعرض العربي بشكل صحيح في PDF دون إنترنت
const DIR = path.join(process.cwd(), "node_modules/@fontsource/ibm-plex-sans-arabic/files");
const WEIGHTS = [400, 600, 700] as const;
const SUBSETS = ["arabic", "latin"] as const;

let cache: Promise<string> | null = null;

export function fontFaceCss(): Promise<string> {
  cache ??= (async () => {
    const rules: string[] = [];
    for (const subset of SUBSETS) {
      for (const w of WEIGHTS) {
        const file = path.join(DIR, `ibm-plex-sans-arabic-${subset}-${w}-normal.woff2`);
        const b64 = (await readFile(file)).toString("base64");
        const range = subset === "arabic"
          ? "U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC"
          : "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
        rules.push(`@font-face{font-family:'Plex Arabic';font-weight:${w};font-style:normal;src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${range};}`);
      }
    }
    return rules.join("\n");
  })();
  return cache;
}
