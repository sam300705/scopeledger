import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader:false,
  async headers(){
    const common=[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    ];
    // Match the root explicitly. Keep the document download's own sandbox CSP.
    const pages=[...common,
      {key:"Content-Security-Policy",value:"base-uri 'none'; object-src 'none'; frame-src 'none'"},
    ];
    return [
      {source:"/",headers:pages},
      {source:"/portal",headers:pages},
      {source:"/api/:path*",headers:common},
    ];
  },
};

export default nextConfig;
