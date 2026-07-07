import type { NextConfig } from "next";

const deviceIp = process.env.DEVICE_IP;
const gatewayUrl = process.env.GATEWAY_URL || "http://localhost:8080";

const nextConfig: NextConfig = {
    // Proxy all /backend/* requests to the API gateway server-side.
    // The browser always calls its own origin → no CORS, works from any device IP.
    async rewrites() {
        return [
            {
                source: "/backend/:path*",
                destination: `${gatewayUrl}/:path*`,
            },
        ];
    },

    ...(deviceIp && {
        allowedDevOrigins: [deviceIp],
    }),
};

export default nextConfig;
