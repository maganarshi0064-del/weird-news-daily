// 视图渲染与交互控制器：纯文本零裂图卡片、双维度筛选（主题×国内/国外）、过去7天统计、纯文案复制
(function () {
  const CATEGORY_ORDER = [
    { id: 'overview', name: '总览', emoji: '🔥' },
    { id: 'animals', name: '动物成精', emoji: '🐾' },
    { id: 'humans', name: '人类迷惑', emoji: '🤯' },
    { id: 'tech', name: '科技整活', emoji: '🤖' },
    { id: 'life', name: '生活吃货', emoji: '🍔' }
  ];
  const REGION_ORDER = [
    { id: 'all', name: '全部地区', emoji: '🌍' },
    { id: 'domestic', name: '国内', emoji: '🇨🇳' },
    { id: 'international', name: '国外', emoji: '🌐' }
  ];
  const SUB_CATEGORIES = CATEGORY_ORDER.filter(c => c.id !== 'overview');
  const OVERVIEW_PER_CAT = 5;

  let archive = [];
  let currentEdition = null;
  let activeCat = 'overview';
  let activeRegion = 'all';
  let searchQuery = '';

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  let toastTimer;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
  }

  async function copyToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(successMsg);
    }
  }

  function getItemRegion(item) {
    if (item?.region === 'domestic' || item?.region === 'international') return item.region;
    return /Google.*国际|UPI|BBC|CNN|Reuters|AP|Guardian|NYT/i.test(item?.source || '') ? 'international' : 'domestic';
  }

  function filterByRegion(items, region) {
    if (region === 'all') return items;
    return items.filter(it => getItemRegion(it) === region);
  }

  function getOverviewItems(pool) {
    const result = [];
    SUB_CATEGORIES.forEach(cat => {
      const picked = pool
        .filter(it => it.categoryId === cat.id || it.tag === cat.name)
        .slice(0, OVERVIEW_PER_CAT);
      result.push(...picked);
    });
    return result;
  }

  function getFilteredItems() {
    if (!currentEdition || !Array.isArray(currentEdition.items)) return [];
    const regionPool = filterByRegion(currentEdition.items, activeRegion);
    let items = activeCat === 'overview'
      ? getOverviewItems(regionPool)
      : regionPool.filter(it => {
          const catName = CATEGORY_ORDER.find(c => c.id === activeCat)?.name;
          return it.categoryId === activeCat || it.tag === catName;
        });
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(it =>
        `${it.title} ${it.summary} ${it.source} ${it.tag}`.toLowerCase().includes(q)
      );
    }
    return items;
  }

  function renderTabs() {
    if (!currentEdition) return;
    const regionPool = filterByRegion(currentEdition.items || [], activeRegion);
    const box = document.getElementById('tagChips');
    const frag = document.createDocumentFragment();

    CATEGORY_ORDER.forEach(cat => {
      const count = cat.id === 'overview'
        ? getOverviewItems(regionPool).length
        : regionPool.filter(it => it.categoryId === cat.id || it.tag === cat.name).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.cat = cat.id;
      btn.className = 'chip' + (cat.id === activeCat ? ' active' : '');
      btn.innerHTML = `<span>${cat.emoji} ${cat.name}</span><span class="chip-count">${count}</span>`;
      frag.appendChild(btn);
    });

    box.innerHTML = '';
    box.appendChild(frag);
  }

  function renderRegionBar() {
    if (!currentEdition) return;
    const allItems = currentEdition.items || [];
    const bar = document.getElementById('regionBar');
    const frag = document.createDocumentFragment();

    REGION_ORDER.forEach(reg => {
      const count = reg.id === 'all'
        ? allItems.length
        : allItems.filter(it => getItemRegion(it) === reg.id).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.region = reg.id;
      btn.className = 'region-pill' + (reg.id === activeRegion ? ' active' : '');
      btn.innerHTML = `<span>${reg.emoji} ${reg.name}</span><span>${count}</span>`;
      frag.appendChild(btn);
    });

    bar.innerHTML = '';
    bar.appendChild(frag);
  }

  function renderCards() {
    const list = document.getElementById('newsList');
    const filtered = getFilteredItems();

    if (!filtered.length) {
      list.innerHTML = '<div class="empty">当前筛选条件下暂无奇闻，切换地区或清空搜索词试试吧！</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const catInfo = CATEGORY_ORDER.find(c => c.id === item.categoryId || c.name === item.tag);
      const emoji = item.emoji || catInfo?.emoji || '✨';
      const reg = getItemRegion(item);
      const regLabel = reg === 'domestic' ? '🇨🇳 国内' : '🌐 国外';

      const card = document.createElement('article');
      card.className = 'news-card';
      card.innerHTML = `
        <div class="card-meta">
          <div class="meta-left">
            <span class="num-badge">NO.${num}</span>
            <span class="tag-pill">${emoji} ${escapeHtml(item.tag || '奇闻')}</span>
            <span class="region-badge ${reg}">${regLabel}</span>
          </div>
          <span class="source-label">${escapeHtml(item.source || '公开新闻')}</span>
        </div>
        <h2 class="card-title">
          <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
        </h2>
        <p class="card-summary">${escapeHtml(item.summary)}</p>
        <div class="card-footer">
          <button type="button" class="card-copy-btn" data-idx="${idx}">📋 复制这条</button>
          <a class="read-link" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">🔗 查看原文 ↗</a>
        </div>
      `;
      frag.appendChild(card);
    });

    list.innerHTML = '';
    list.appendChild(frag);
  }

  function renderWeeklyStats() {
    const box = document.getElementById('weeklyStats');
    if (!box || !archive.length) return;

    const week = archive.slice(0, 7);
    let total = 0;
    let domTotal = 0;
    let intlTotal = 0;
    const catCounts = {};
    SUB_CATEGORIES.forEach(c => { catCounts[c.id] = 0; });

    week.forEach(ed => {
      (ed.items || []).forEach(it => {
        total++;
        if (getItemRegion(it) === 'domestic') domTotal++;
        else intlTotal++;
        const matched = SUB_CATEGORIES.find(c => c.id === it.categoryId || c.name === it.tag);
        if (matched) catCounts[matched.id]++;
      });
    });

    const domPct = total ? Math.round((domTotal / total) * 100) : 50;
    const intlPct = 100 - domPct;

    const catsHtml = SUB_CATEGORIES.map(c => `
      <div class="stats-cat-box">
        <div class="stats-cat-name">${c.emoji} ${c.name}</div>
        <div class="stats-cat-num">${catCounts[c.id]}</div>
      </div>
    `).join('');

    const daysHtml = week.map((ed, idx) => {
      const isCur = currentEdition && ed.date === currentEdition.date;
      const shortDate = (ed.date || '').slice(5) || `第${idx + 1}天`;
      const cnt = (ed.items || []).length;
      return `<button type="button" class="day-chip${isCur ? ' active' : ''}" data-day-idx="${idx}">${escapeHtml(shortDate)} · ${cnt}条</button>`;
    }).join('');

    box.innerHTML = `
      <div class="stats-head">
        <span class="stats-title">📊 过去一周新闻统计</span>
        <span class="stats-sub">已收录 ${week.length} 天 · 累计 ${total} 条奇闻</span>
      </div>
      <div class="stats-ratio-bar" title="国内 ${domPct}% / 国外 ${intlPct}%">
        <div class="ratio-dom" style="width:${domPct}%"></div>
        <div class="ratio-intl" style="width:${intlPct}%"></div>
      </div>
      <div class="stats-ratio-legend">
        <span>🇨🇳 国内累计：<strong>${domTotal}</strong> 条（${domPct}%）</span>
        <span>🌐 国外累计：<strong>${intlTotal}</strong> 条（${intlPct}%）</span>
      </div>
      <div class="stats-cats">${catsHtml}</div>
      <div class="stats-days">${daysHtml}</div>
    `;
  }

  function renderEdition(ed) {
    currentEdition = ed;
    const todayFallback = window.LunarClock.getTodayDisplay();
    const solar = ed.solarDisplay || ed.date || todayFallback.solar;
    const weekday = ed.weekday || todayFallback.weekday;
    const lunar = ed.lunarDisplay || todayFallback.lunar;
    const items = ed.items || [];
    const domCount = items.filter(it => getItemRegion(it) === 'domestic').length;
    const intlCount = items.length - domCount;

    document.getElementById('solarDatePill').textContent = `📅 ${solar} ${weekday}`;
    document.getElementById('lunarDatePill').textContent = lunar ? `🌙 ${lunar}` : '🌙 农历';
    document.getElementById('editionMeta').textContent = `国内 ${domCount} + 国外 ${intlCount} 共 ${items.length} 条 · ${ed.updatedAt ? `更新于 ${ed.updatedAt}` : '每日自动更新'}`;
    document.getElementById('dailyQuote').textContent = ed.quote || '愿你今天步履从容，眼里有光，心中有暖。早安！';

    renderTabs();
    renderRegionBar();
    renderCards();
    renderWeeklyStats();
  }

  function renderArchiveSelect() {
    const sel = document.getElementById('archiveSelect');
    const frag = document.createDocumentFragment();
    archive.forEach((ed, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = idx === 0 ? `今日早报 (${ed.date})` : `往期 (${ed.date})`;
      frag.appendChild(opt);
    });
    sel.innerHTML = '';
    sel.appendChild(frag);
    sel.classList.toggle('hidden', archive.length <= 1);
  }

  function buildPlainBrief() {
    if (!currentEdition) return '';
    const catInfo = CATEGORY_ORDER.find(c => c.id === activeCat);
    const regInfo = REGION_ORDER.find(r => r.id === activeRegion);
    const items = getFilteredItems();
    const solar = currentEdition.solarDisplay || currentEdition.date;
    const lunar = currentEdition.lunarDisplay ? ` · ${currentEdition.lunarDisplay}` : '';
    const scopeLabel = activeRegion === 'all'
      ? (catInfo?.name || '总览')
      : `${catInfo?.name || '总览'} · ${regInfo?.name || ''}`;
    const lines = [
      `📰【60秒奇葩早报 · ${scopeLabel}】`,
      `📅 ${solar} ${currentEdition.weekday || ''}${lunar}`,
      '————————————'
    ];
    items.forEach((it, i) => {
      const regTag = getItemRegion(it) === 'domestic' ? '国内' : '国外';
      lines.push(`${i + 1}. [${regTag}·${it.tag}] ${it.title}`);
      if (it.summary && it.summary !== it.title) lines.push(`   ${it.summary}`);
    });
    lines.push('————————————');
    lines.push(`☀️ 今日早安寄语：${currentEdition.quote || ''}`);
    return lines.join('\n');
  }

  // Theme setup (Day / Night)
  window.NewsStore.initTheme();
  function syncThemeSwitch() {
    const mode = window.NewsStore.isDarkTheme() ? 'dark' : 'light';
    document.querySelectorAll('#themeSwitch .theme-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === mode);
    });
  }
  syncThemeSwitch();
  document.getElementById('themeSwitch').addEventListener('click', e => {
    const btn = e.target.closest('button[data-theme]');
    if (!btn) return;
    window.NewsStore.setTheme(btn.dataset.theme);
    syncThemeSwitch();
    showToast(btn.dataset.theme === 'dark' ? '🌙 已切换至夜间护眼版' : '☀️ 已切换至日间蓝白版');
  });

  // Event delegation for category tabs
  document.getElementById('tagChips').addEventListener('click', e => {
    const btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    activeCat = btn.dataset.cat;
    renderTabs();
    renderCards();
  });

  // Event delegation for region switcher
  document.getElementById('regionBar').addEventListener('click', e => {
    const btn = e.target.closest('button[data-region]');
    if (!btn) return;
    activeRegion = btn.dataset.region;
    renderTabs();
    renderRegionBar();
    renderCards();
  });

  // Event delegation for clicking a day inside 7-day stats
  document.getElementById('weeklyStats').addEventListener('click', e => {
    const btn = e.target.closest('button[data-day-idx]');
    if (!btn) return;
    const idx = Number(btn.dataset.dayIdx);
    const ed = archive[idx];
    if (!ed) return;
    const sel = document.getElementById('archiveSelect');
    if (sel) sel.value = String(idx);
    renderEdition(ed);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Event delegation for single-item copy (pure text, no URLs)
  document.getElementById('newsList').addEventListener('click', e => {
    const btn = e.target.closest('button.card-copy-btn');
    if (!btn) return;
    const item = getFilteredItems()[Number(btn.dataset.idx)];
    if (!item) return;
    const regTag = getItemRegion(item) === 'domestic' ? '国内' : '国外';
    const text = item.summary && item.summary !== item.title
      ? `【${regTag}·${item.tag}】${item.title}\n${item.summary}`
      : `【${regTag}·${item.tag}】${item.title}`;
    copyToClipboard(text, '📋 已复制这条奇闻文案');
  });

  // Debounced search
  let searchTimer;
  document.getElementById('searchInput').addEventListener('input', e => {
    clearTimeout(searchTimer);
    const val = e.target.value;
    searchTimer = setTimeout(() => {
      searchQuery = val;
      renderCards();
    }, 120);
  });

  document.getElementById('archiveSelect').addEventListener('change', e => {
    const ed = archive[Number(e.target.value)];
    if (ed) renderEdition(ed);
  });

  document.getElementById('copyBriefBtn').addEventListener('click', () => {
    const text = buildPlainBrief();
    if (!text) return;
    const catName = CATEGORY_ORDER.find(c => c.id === activeCat)?.name || '今日';
    const regName = activeRegion === 'all' ? '' : `·${REGION_ORDER.find(r => r.id === activeRegion)?.name || ''}`;
    copyToClipboard(text, `📋 已复制「${catName}${regName}」纯文案早报！`);
  });

  // RSS subscribe modal
  const rssModal = document.getElementById('rssModal');
  const rssBtn = document.getElementById('rssBtn');
  const closeRssModal = document.getElementById('closeRssModal');
  if (rssBtn && rssModal) {
    rssBtn.addEventListener('click', () => rssModal.classList.remove('hidden'));
    closeRssModal?.addEventListener('click', () => rssModal.classList.add('hidden'));
    rssModal.addEventListener('click', e => {
      if (e.target === rssModal) rssModal.classList.add('hidden');
      const copyBtn = e.target.closest('button.rss-copy-btn');
      if (copyBtn?.dataset.url) {
        copyToClipboard(copyBtn.dataset.url, '📡 已复制 RSS 订阅地址！');
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !rssModal.classList.contains('hidden')) {
        rssModal.classList.add('hidden');
      }
    });
  }

  // Back to top button
  const backTopBtn = document.getElementById('backTopBtn');
  window.addEventListener('scroll', () => {
    backTopBtn.classList.toggle('visible', window.scrollY > 360);
  }, { passive: true });
  backTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  async function init() {
    const today = window.LunarClock.getTodayDisplay();
    document.getElementById('solarDatePill').textContent = `📅 ${today.solar} ${today.weekday}`;
    document.getElementById('lunarDatePill').textContent = `🌙 ${today.lunar}`;

    // 1. Instant render from local cache if available
    const cached = window.NewsStore.loadCachedArchive();
    if (cached.length) {
      archive = cached;
      renderArchiveSelect();
      renderEdition(archive[0]);
    }

    // 2. Fetch fresh data in background and update smoothly
    try {
      const fresh = await window.NewsStore.fetchFreshArchive();
      if (fresh.length) {
        archive = fresh;
        renderArchiveSelect();
        renderEdition(archive[0]);
      }
    } catch (err) {
      if (!cached.length) {
        document.getElementById('newsList').innerHTML = `<div class="empty">${escapeHtml(err.message)}</div>`;
      }
    }
  }

  init();
})();
