import os from 'os';

function getLocalIPv4Origins() {
  const ips = [];
  try {
    const nets = os.networkInterfaces();
    for (const iface of Object.values(nets)) {
      if (!iface) continue;
      for (const addr of iface) {
        if (addr.family === 'IPv4' && !addr.internal) {
          ips.push(addr.address);
        }
      }
    }
  } catch {}
  return ips;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['pdfkit', 'fontkit', 'exceljs', 'node-cron'],
  devIndicators: false,
  productionBrowserSourceMaps: false,
  allowedDevOrigins: [
    ...getLocalIPv4Origins(),
    '10.*.*.*',
    '192.168.*.*',
    '**.lhr.life',
    '**.loca.lt',
    'localhost',
    '127.0.0.1',
  ],
};

export default nextConfig;
