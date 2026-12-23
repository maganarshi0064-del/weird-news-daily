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

  const FALLBACK_BLESSINGS = [
    '愿你今天步履从容，忙有所得，闲有所乐，眼里有微光，心中有暖意。早安！',
    '清晨的风总带着新的温柔，不必追赶所有人的节奏，按自己的步调慢慢发光就好。早安！',
    '新的一天如约而至，愿琐碎的日子里常有不期而遇的小欢喜，照顾好自己，早安！',
    '愿你今天遇见的人都温柔，做的事都顺心，所有的努力都在悄无声息地向你奔赴。早安！',
    '把昨天的疲惫留在夜色里，今天只管轻装上阵，去拥抱阳光、微风和好心情。早安！',
    '日子不一定每天都滚烫，但愿你总能发现微小而确定的甜。新的一天，一切顺遂！',
    '愿你保持热爱，也允许自己偶尔放空，在平凡的一天里收获属于自己的笃定与松弛。早安！'
  ];
  const dayIdx = Number(dateInfo.dateStr.slice(-2)) % FALLBACK_BLESSINGS.length;

  const edition = {
    date: dateInfo.dateStr,
    solarDisplay: dateInfo.solarDisplay,
    weekday: dateInfo.weekday,
    lunarDisplay: dateInfo.lunarDisplay,
    updatedAt: dateInfo.updatedAt,
    quote: dailyQuote || FALLBACK_BLESSINGS[dayIdx],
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
