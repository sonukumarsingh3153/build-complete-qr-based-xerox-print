/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["127.0.0.1", "*.p4.mlaiworld.com", "*.vercel.run", "*.mlai.run"],
  agentRules: false,
  serverExternalPackages: ["sharp", "node:sqlite"],
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
};

export default nextConfig;
