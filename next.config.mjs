/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['pdfkit', 'fontkit', 'exceljs'],
  devIndicators: false,
  productionBrowserSourceMaps: false,
  allowedDevOrigins: ['10.10.9.166', '192.168.0.227', 'localhost:3000'],
};

export default nextConfig;
