import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The trail now lives on the home page.
  redirects() {
    return [{ source: "/projects", destination: "/#trail", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
