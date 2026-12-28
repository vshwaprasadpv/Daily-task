/**
 * Shared helpers and visual metadata for Studio Asset Inventory & Asset Vault views.
 */

export const ASSET_STOCK_PRESETS = [
  {
    key: 'camera',
    label: 'Cinema / DSLR Camera',
    url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&q=80',
  },
  {
    key: 'mic',
    label: 'Studio Microphone',
    url: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=500&q=80',
  },
  {
    key: 'light',
    label: 'Studio Lighting',
    url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&q=80',
  },
  {
    key: 'lens',
    label: 'Camera Lens',
    url: 'https://images.unsplash.com/photo-1617005082133-548c4dd27f35?w=500&q=80',
  },
  {
    key: 'tripod',
    label: 'Tripod / Rig / Stand',
    url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&q=80',
  },
  {
    key: 'storage',
    label: 'SD Card / SSD Storage',
    url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&q=80',
  },
  {
    key: 'power',
    label: 'Battery & Charger',
    url: 'https://images.unsplash.com/photo-1624996379697-f01d168b1a52?w=500&q=80',
  },
  {
    key: 'tech',
    label: 'General Studio Tech',
    url: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=500&q=80',
  },
];

export function hasOriginalImage(asset) {
  return Boolean(asset?.imageUrl && String(asset.imageUrl).trim().length > 0);
}

export function getAssetImageUrl(name = '') {
  const n = name.toLowerCase();
  if (n.includes('canon') || n.includes('sony') || n.includes('camera') || n.includes('d5600') || n.includes('90 d') || n.includes('200 d') || n.includes('gh5') || n.includes('lumix')) {
    return ASSET_STOCK_PRESETS[0].url;
  }
  if (n.includes('mic') || n.includes('saramonic') || n.includes('boya') || n.includes('acoustic') || n.includes('rode') || n.includes('audio') || n.includes('microphone')) {
    return ASSET_STOCK_PRESETS[1].url;
  }
  if (n.includes('light') || n.includes('softbox') || n.includes('godox') || n.includes('simpex') || n.includes('diffuser') || n.includes('led') || n.includes('bulb') || n.includes('reflector')) {
    return ASSET_STOCK_PRESETS[2].url;
  }
  if (n.includes('lens') || n.includes('sigma') || n.includes('tamron')) {
    return ASSET_STOCK_PRESETS[3].url;
  }
  if (n.includes('tripod') || n.includes('stand') || n.includes('monopod') || n.includes('slider') || n.includes('rig')) {
    return ASSET_STOCK_PRESETS[4].url;
  }
  if (n.includes('card') || n.includes('sandisk') || n.includes('sd') || n.includes('memory') || n.includes('hard drive') || n.includes('ssd')) {
    return ASSET_STOCK_PRESETS[5].url;
  }
  if (n.includes('battery') || n.includes('charger') || n.includes('power bank')) {
    return ASSET_STOCK_PRESETS[6].url;
  }
  return ASSET_STOCK_PRESETS[7].url;
}

export const ASSET_CATEGORY_LABELS = {
  PHOTOGRAPHY_VIDEO: 'Photo & Video',
  MISCELLANEOUS: 'Miscellaneous',
};

export const ASSET_STATUS_META = {
  AVAILABLE: {
    label: 'Available',
    badgeClass: 'bg-emerald-500/12 text-emerald-400 border border-emerald-500/25',
    solidBadgeClass: 'bg-emerald-600 text-white keep-white',
    dotClass: 'bg-emerald-500',
  },
  CHECKED_OUT: {
    label: 'Checked Out',
    badgeClass: 'bg-amber-500/12 text-amber-400 border border-amber-500/25',
    solidBadgeClass: 'bg-amber-600 text-white keep-white',
    dotClass: 'bg-amber-500',
  },
  UNDER_MAINTENANCE: {
    label: 'Maintenance',
    badgeClass: 'bg-red-500/12 text-red-400 border border-red-500/25',
    solidBadgeClass: 'bg-red-600 text-white keep-white',
    dotClass: 'bg-red-500',
  },
  RETIRED: {
    label: 'Retired',
    badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--glass-border)]',
    solidBadgeClass: 'bg-zinc-600 text-white keep-white',
    dotClass: 'bg-zinc-400',
  },
};

export function getOverdueDays(expectedReturnAt) {
  if (!expectedReturnAt) return 0;
  const due = new Date(expectedReturnAt);
  const today = new Date();
  due.setHours(23, 59, 59, 999);
  if (today <= due) return 0;
  return Math.max(1, Math.ceil((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)));
}

export function downloadCsvFile(filename, headers, rows) {
  const csvLines = [
    headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...rows.map((row) =>
      row.map((val) => `"${String(val ?? 'N/A').replace(/"/g, '""')}"`).join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
