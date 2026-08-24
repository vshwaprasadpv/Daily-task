/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['pdfkit', 'fontkit', 'exceljs'],
  devIndicators: false,
  productionBrowserSourceMaps: false,
  experimental: {
    allowedDevOrigins: ['10.10.9.166', 'localhost:3000'],
  },
};

export default nextConfig;
