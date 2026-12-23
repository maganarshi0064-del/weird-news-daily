// 数据与状态管理层：负责抓取 JSON、本地缓存秒开兜底与主题持久化
window.NewsStore = (function () {
  const CACHE_KEY = 'weird_news_archive_cache_v3';
  const THEME_KEY = 'weird_news_theme';

  function loadCachedArchive() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveCachedArchive(archive) {
    try {
      if (Array.isArray(archive) && archive.length) {
        localStorage.setItem(CACHE_KEY, JSON.stringify(archive.slice(0, 7)));
      }
    } catch (_) {}
  }

  async function fetchFreshArchive() {
    const bust = Date.now();
    try {
      const archResp = await fetch(`./data/archive.json?t=${bust}`, { cache: 'no-cache' });
      if (archResp.ok) {
        const data = await archResp.json();
        if (Array.isArray(data) && data.length) {
          saveCachedArchive(data);
          return data;
        }
      }
    } catch (_) {}

    const latestResp = await fetch(`./data/latest.json?t=${bust}`, { cache: 'no-cache' });
    if (latestResp.ok) {
      const latest = await latestResp.json();
      const arr = [latest];
      saveCachedArchive(arr);
      return arr;
    }
    throw new Error('网络繁忙，暂时无法获取最新早报');
  }

  function applyTheme(mode) {
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }

  function initTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') {
        applyTheme(saved);
        return;
      }
    } catch (_) {}
    const hour = new Date().getHours();
    const autoMode = (hour >= 19 || hour < 6) ? 'dark' : 'light';
    applyTheme(autoMode);
  }

  function setTheme(mode) {
    const clean = mode === 'dark' ? 'dark' : 'light';
    applyTheme(clean);
    try { localStorage.setItem(THEME_KEY, clean); } catch (_) {}
    return clean;
  }

  function isDarkTheme() {
    return document.documentElement.classList.contains('dark');
  }

  return {
    loadCachedArchive,
    fetchFreshArchive,
    initTheme,
    setTheme,
    isDarkTheme
  };
})();
