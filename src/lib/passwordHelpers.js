/**
 * Shared helpers and metadata for Employee Password Vault & Admin Password Manager.
 */

export const PASSWORD_CATEGORIES = [
  'Design Tools',
  'Social Media',
  'Hosting',
  'Development',
  'Marketing',
  'Other',
];

export const AVAILABLE_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'TEAM_LEAD',
  'GRAPHIC_DESIGNER',
  'UI_DESIGNER',
  'VIDEO_EDITOR',
  'MOTION_DESIGNER',
  'CONTENT_WRITER',
  'SOCIAL_MEDIA_EXECUTIVE',
  'SOCIAL_MEDIA_MANAGER',
  'WEB_DEVELOPER',
  'SEO_EXECUTIVE',
  'SEO_MANAGER',
  'MARKETING_EXECUTIVE',
];

const AVATAR_GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-indigo-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-blue-600',
];

export function getPlatformGradient(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

export function extractDomain(url = '') {
  if (!url) return '';
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function generateStrongPassword(length = 16) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+?';
  const all = upper + lower + digits + symbols;

  const pick = (pool) => {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return pool[arr[0] % pool.length];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j =
      typeof crypto !== 'undefined' && crypto.getRandomValues
        ? crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
        : Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function getPasswordStrength(password = '') {
  if (!password) return { label: 'Empty', score: 0, pct: 0, colorClass: 'bg-[var(--bg-hover)]', textClass: 'text-[var(--text-muted)]' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) return { label: 'Weak', score, pct: 30, colorClass: 'bg-red-500', textClass: 'text-[var(--danger)]' };
  if (score === 3) return { label: 'Fair', score, pct: 58, colorClass: 'bg-amber-500', textClass: 'text-amber-500' };
  if (score === 4) return { label: 'Strong', score, pct: 82, colorClass: 'bg-sky-500', textClass: 'text-sky-500' };
  return { label: 'Very Strong', score, pct: 100, colorClass: 'bg-emerald-500', textClass: 'text-emerald-500' };
}
