/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/dashboard.html", destination: "/dashboard", permanent: true },
      { source: "/signin.html", destination: "/signin", permanent: true },
      { source: "/signup.html", destination: "/signup", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/subscription", destination: "/dashboard?tab=subscription", permanent: false },
    ];
  },
};

export default nextConfig;
