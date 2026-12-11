import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chromium وPuppeteer يُحمَّلان من node_modules وقت التشغيل (لا يُجمَّعان)
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  // تضمين ملفات الخط العربي في دوال توليد PDF على Vercel
  outputFileTracingIncludes: {
    "/api/**": ["./node_modules/@fontsource/ibm-plex-sans-arabic/files/*-{arabic,latin}-{400,600,700}-normal.woff2"],
    "/p/**": ["./node_modules/@fontsource/ibm-plex-sans-arabic/files/*-{arabic,latin}-{400,600,700}-normal.woff2"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "3mb" }, // رفع الشعار
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // الروابط العامة لا تُفهرس ولا تُرسل مُحيلًا
        source: "/p/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
