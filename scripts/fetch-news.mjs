import fs from 'fs';
import path from 'path';
import { getBeijingDateInfo } from './lib/lunar.mjs';
import { CATEGORIES, fetchCategoryCandidates } from './lib/rss.mjs';
import { curateAndPolishCategory } from './lib/polisher.mjs';
import { generateRssFeeds } from './lib/rss-builder.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LATEST_FILE = path.join(DATA_DIR, 'latest.json');
const ARCHIVE_FILE = path.join(DATA_DIR, 'archive.json');
const ITEMS_PER_REGION_PER_CAT = 10; // 每类 10 国内 + 10 国外 = 20 条，4 类共 40 国内 + 40 国外 = 80 条/天
const ITEMS_PER_CATEGORY = ITEMS_PER_REGION_PER_CAT * 2;

// 15 句不重复的治愈早安寄语兜底库（即便某天 AI 接口限流也能保证每天不同）
const FALLBACK_BLESSINGS = [
  '愿你今天步履从容，忙有所得，闲有所乐，眼里有微光，心中有暖意。早安！',
  '清晨的风总带着新的温柔，不必追赶所有人的节奏，按自己的步调慢慢发光就好。早安！',
  '新的一天如约而至，愿琐碎的日子里常有不期而遇的小欢喜，照顾好自己，早安！',
  '愿你今天遇见的人都温柔，做的事都顺心，所有的努力都在悄无声息地向你奔赴。早安！',
  '把昨天的疲惫留在夜色里，今天只管轻装上阵，去拥抱阳光、微风和好心情。早安！',
  '日子不一定每天都滚烫，但愿你总能发现微小而确定的甜。新的一天，一切顺遂！',
  '愿你保持热爱，也允许自己偶尔放空，在平凡的一天里收获属于自己的笃定与松弛。早安！',
  '阳光会按时照亮窗台，好运也在赶来的路上，别着急，慢慢来，今天也会是很棒的一天。',
  '愿你今天有说走就走的勇气，也有停下来看云的耐心，心里永远住着一个晴朗的春天。早安！',
  '每一个崭新的清晨都是生活递来的空白画纸，愿你今天落笔轻松，收获满怀好风景。',
  '好好吃早饭，好好晒太阳，愿今天所有的忙碌都有回响，所有的期待都能如愿以偿。早安！',
  '世界很大，喧嚣很多，但你只需要守住心里那一小块安宁与自在。祝你今天愉快！',
  '愿今天吹向你的风是温柔的，听到的消息是开心的，回家的路灯也是暖黄的。早安！',
  '不必等待特别的日子才开心，普通周三或周五的清晨，也值得一杯热饮和一份好心情。',
  '愿你在奔赴热爱的路上，既能披荆斩棘，也能随时被生活里的小确幸温柔接住。早安！'
];

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const dateInfo = getBeijingDateInfo();

  // Load previous days' archive so today's news & morning quote avoid repeating recent days
  let existingArchive = [];
  try {
    if (fs.existsSync(ARCHIVE_FILE)) {
      existingArchive = JSON.parse(fs.readFileSync(ARCHIVE_FILE, 'utf8'));
    }
  } catch (_) {}

  const previousDays = existingArchive.filter(e => e.date !== dateInfo.dateStr);
  const recentSeen = new Set();
  previousDays.slice(0, 3).forEach(ed => {
    (ed.items || []).forEach(it => {
      if (it.link) recentSeen.add(it.link);
      if (it.title) recentSeen.add(it.title.replace(/\s+/g, '').slice(0, 20).toLowerCase());
    });
  });
  const recentQuotes = previousDays.slice(0, 5).map(ed => ed.quote).filter(Boolean);

  const globalSeen = new Set();
  const allItems = [];
  const categoryStats = [];
  let dailyQuote = '';

  for (let cIdx = 0; cIdx < CATEGORIES.length; cIdx++) {
    const cat = CATEGORIES[cIdx];
    const candidates = await fetchCategoryCandidates(cat, ITEMS_PER_REGION_PER_CAT, globalSeen, recentSeen);
    const { quote, items } = await curateAndPolishCategory(
      cat.name,
      candidates,
      ITEMS_PER_CATEGORY,
      cIdx === 0,
      recentQuotes
    );
    if (!dailyQuote && quote && !recentQuotes.includes(quote)) {
      dailyQuote = quote;
    }

    const enriched = items.map((it, idx) => ({
      id: `${dateInfo.dateStr}-${cat.id}-${idx + 1}`,
      categoryId: cat.id,
      tag: cat.name,
      emoji: cat.emoji,
      region: it.region === 'domestic' ? 'domestic' : 'international',
      title: it.title,
      summary: it.summary,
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

  const dayOfYear = Math.floor((Date.now() + 8 * 3600 * 1000) / 86400000);
  const fallbackQuote = FALLBACK_BLESSINGS[dayOfYear % FALLBACK_BLESSINGS.length];

  const domesticCount = allItems.filter(it => it.region === 'domestic').length;
  const intlCount = allItems.length - domesticCount;

  const edition = {
    date: dateInfo.dateStr,
    solarDisplay: dateInfo.solarDisplay,
    weekday: dateInfo.weekday,
    lunarDisplay: dateInfo.lunarDisplay,
    updatedAt: dateInfo.updatedAt,
    quote: dailyQuote || fallbackQuote,
    count: allItems.length,
    regionStats: { domestic: domesticCount, international: intlCount },
    categories: categoryStats,
    items: allItems
  };

  fs.writeFileSync(LATEST_FILE, JSON.stringify(edition, null, 2) + '\n', 'utf8');

  const updatedArchive = [edition, ...previousDays].slice(0, 7);
  fs.writeFileSync(ARCHIVE_FILE, JSON.stringify(updatedArchive, null, 2) + '\n', 'utf8');

  generateRssFeeds(updatedArchive, process.cwd());

  console.log(`\n✓ Built edition for ${edition.solarDisplay} ${edition.weekday} (${edition.lunarDisplay})`);
  console.log(`  Quote: ${edition.quote}`);
  console.log(`  Total: ${edition.count} items (国内:${domesticCount} | 国外:${intlCount}) -> ${categoryStats.map(c => `${c.name}:${c.count}`).join(' | ')}`);
}

main();
