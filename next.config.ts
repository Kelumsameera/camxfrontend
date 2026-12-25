import type { NextConfig } from "next";

// React only needs eval, and the local API only needs plain http, during development.
const dev = process.env.NODE_ENV !== "production";

// Pages only talk to this site, the picture and video library and, after consent, the statistics and advertising tags.
const GOOGLE = "https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.google.com https://google.com https://www.googleadservices.com https://pagead2.googlesyndication.com";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; " +
              `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://connect.facebook.net https://accounts.google.com/gsi/client; ` +
              "media-src 'self' https://res.cloudinary.com; " +
              "worker-src 'self' blob:; " +
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; " +
              "font-src 'self' data: https://fonts.gstatic.com; " +
              "img-src 'self' data: https: blob:; " +
              `connect-src 'self' https://api.cloudinary.com https://accounts.google.com/gsi/ ${GOOGLE} https://www.facebook.com https://connect.facebook.net${dev ? " http: ws:" : ""}; ` +
              "frame-src 'self' https://www.google.com https://accounts.google.com/gsi/ https://td.doubleclick.net https://www.googletagmanager.com https://www.youtube-nocookie.com; " +
              "object-src 'none'; " +
              "base-uri 'self'; " +
              "form-action 'self' https://sandbox.payhere.lk https://www.payhere.lk;",
          },
        ],
      },
    ];
  },
  images: {
    qualities: [75, 80],

    remotePatterns: [
      {
        protocol: "https",
        hostname: "static.cdnlogo.com",
      },

      {
        protocol: "https",
        hostname: "www.ezviz.com",
      },

      {
        protocol: "https",
        hostname: "example.com",
      },

      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },

      {
        protocol: "https",
        hostname: "img.icons8.com",
      },

      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },

      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },

      {
        protocol: "https",
        hostname: "cdn.pixabay.com",
      },
      {
        protocol: "https",
        hostname: "www.google.com",
        pathname: "/maps/**",
      }
    ],
  },
};

export default nextConfig;
