import fs from 'fs';
import path from 'path';
import { getBeijingDateInfo } from './lib/lunar.mjs';
import { CATEGORIES, fetchCategoryCandidates } from './lib/rss.mjs';
import { curateAndPolishCategory } from './lib/polisher.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LATEST_FILE = path.join(DATA_DIR, 'latest.json');
const ARCHIVE_FILE = path.join(DATA_DIR, 'archive.json');
const ITEMS_PER_CATEGORY = 10;

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const dateInfo = getBeijingDateInfo();
  const globalSeen = new Set();

  const allItems = [];
  const categoryStats = [];
  let dailyQuote = '';

  for (let cIdx = 0; cIdx < CATEGORIES.length; cIdx++) {
    const cat = CATEGORIES[cIdx];
    const candidates = await fetchCategoryCandidates(cat, 16, globalSeen);
    const { quote, items } = await curateAndPolishCategory(cat.name, candidates, ITEMS_PER_CATEGORY, cIdx === 0);
    if (!dailyQuote && quote) dailyQuote = quote;

    const enriched = items.map((it, idx) => ({
      id: `${dateInfo.dateStr}-${cat.id}-${idx + 1}`,
      categoryId: cat.id,
      tag: cat.name,
      emoji: cat.emoji,
      title: it.title,
      summary: it.summary,
      image: it.image || '',
      link: it.link,
      source: it.source,
      pubDate: it.pubDate || ''
    }));

    categoryStats.push({
      id: cat.id,
      name: cat.name,
      emoji: cat.emoji,
      count: enriched.length
    });
    allItems.push(...enriched);
  }

  if (!allItems.length) {
    console.error('No news items fetched across all 4 categories.');
    process.exit(1);
  }

  const edition = {
    date: dateInfo.dateStr,
    solarDisplay: dateInfo.solarDisplay,
    weekday: dateInfo.weekday,
    lunarDisplay: dateInfo.lunarDisplay,
    updatedAt: dateInfo.updatedAt,
    quote: dailyQuote || '世界每天都在一本正经地发生离谱事，花 60 秒笑一笑，开启轻松的一天！',
    count: allItems.length,
    categories: categoryStats,
    items: allItems
  };

  fs.writeFileSync(LATEST_FILE, JSON.stringify(edition, null, 2) + '\n', 'utf8');

  let archive = [];
  try {
    if (fs.existsSync(ARCHIVE_FILE)) {
      archive = JSON.parse(fs.readFileSync(ARCHIVE_FILE, 'utf8'));
    }
  } catch (_) {}
  archive = [edition, ...archive.filter(e => e.date !== edition.date)].slice(0, 7);
  fs.writeFileSync(ARCHIVE_FILE, JSON.stringify(archive, null, 2) + '\n', 'utf8');

  console.log(`\n✓ Built edition for ${edition.solarDisplay} ${edition.weekday} (${edition.lunarDisplay})`);
  console.log(`  Total: ${edition.count} items -> ${categoryStats.map(c => `${c.name}:${c.count}`).join(' | ')}`);
}

main();
