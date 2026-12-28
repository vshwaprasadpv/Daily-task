import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';

const REVIEWS_KEY = 'performance_reviews';
const HOLIDAYS_KEY = 'holidays';

const REVIEWS_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'performance_reviews.json');
const HOLIDAYS_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'holidays.json');

function readLocalJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function mirrorLocalJson(filePath, data) {
  if (process.env.VERCEL) return;
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors in serverless/container environments
  }
}

/**
 * Retrieves performance reviews & monthly targets from PostgreSQL,
 * seeding once from local JSON on initial access if not yet stored.
 */
export async function getPerformanceReviews() {
  try {
    const record = await prisma.appSetting.findUnique({ where: { key: REVIEWS_KEY } });
    if (record && record.value && typeof record.value === 'object') {
      return record.value;
    }

    const seedData = readLocalJson(REVIEWS_FILE_PATH, {});
    await prisma.appSetting.upsert({
      where: { key: REVIEWS_KEY },
      update: { value: seedData },
      create: { key: REVIEWS_KEY, value: seedData },
    });
    return seedData;
  } catch (err) {
    console.warn('[AppDataStore] Falling back to local performance_reviews.json:', err?.message);
    return readLocalJson(REVIEWS_FILE_PATH, {});
  }
}

/**
 * Persists performance reviews & monthly targets to PostgreSQL
 * (and mirrors to local JSON when running outside Vercel).
 */
export async function savePerformanceReviews(data) {
  await prisma.appSetting.upsert({
    where: { key: REVIEWS_KEY },
    update: { value: data },
    create: { key: REVIEWS_KEY, value: data },
  });
  mirrorLocalJson(REVIEWS_FILE_PATH, data);
  return true;
}

/**
 * Retrieves office holidays list from PostgreSQL,
 * seeding once from local JSON on initial access if not yet stored.
 */
export async function getHolidays() {
  try {
    const record = await prisma.appSetting.findUnique({ where: { key: HOLIDAYS_KEY } });
    if (record && Array.isArray(record.value)) {
      return record.value;
    }

    const seedData = readLocalJson(HOLIDAYS_FILE_PATH, []);
    await prisma.appSetting.upsert({
      where: { key: HOLIDAYS_KEY },
      update: { value: seedData },
      create: { key: HOLIDAYS_KEY, value: seedData },
    });
    return Array.isArray(seedData) ? seedData : [];
  } catch (err) {
    console.warn('[AppDataStore] Falling back to local holidays.json:', err?.message);
    const local = readLocalJson(HOLIDAYS_FILE_PATH, []);
    return Array.isArray(local) ? local : [];
  }
}

/**
 * Persists office holidays list to PostgreSQL
 * (and mirrors to local JSON when running outside Vercel).
 */
export async function saveHolidays(holidays) {
  const clean = Array.isArray(holidays) ? holidays : [];
  await prisma.appSetting.upsert({
    where: { key: HOLIDAYS_KEY },
    update: { value: clean },
    create: { key: HOLIDAYS_KEY, value: clean },
  });
  mirrorLocalJson(HOLIDAYS_FILE_PATH, clean);
  return true;
}
