(function () {
  const TAG_EMOJI = {
    '全部': '🔥',
    '动物成精': '🐾',
    '人类迷惑': '🤯',
    '离谱现场': '🚨',
    '科技整活': '🤖',
    '吃货奇闻': '🍔'
  };

  let archive = [];
  let currentEdition = null;
  let activeTag = '全部';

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

  function renderTags() {
    if (!currentEdition) return;
    const tagSet = new Set(['全部']);
    (currentEdition.items || []).forEach(it => { if (it.tag) tagSet.add(it.tag); });
    const box = document.getElementById('tagChips');
    box.innerHTML = '';
    for (const tag of tagSet) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (tag === activeTag ? ' active' : '');
      btn.textContent = `${TAG_EMOJI[tag] || '✨'} ${tag}`;
      btn.addEventListener('click', () => {
        activeTag = tag;
        renderTags();
        renderCards();
      });
      box.appendChild(btn);
    }
  }

  function renderCards() {
    const list = document.getElementById('newsList');
    if (!currentEdition || !currentEdition.items?.length) {
      list.innerHTML = '<div class="empty">暂时还没有新闻数据，请稍后再来看看。</div>';
      return;
    }

    const filtered = activeTag === '全部'
      ? currentEdition.items
      : currentEdition.items.filter(it => it.tag === activeTag);

    if (!filtered.length) {
      list.innerHTML = '<div class="empty">这个分类今天暂时没有上榜奇闻，换个分类看看吧！</div>';
      return;
    }

    list.innerHTML = '';
    filtered.forEach((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const card = document.createElement('article');
      const hasImg = Boolean(item.image);
      card.className = 'news-card' + (hasImg ? ' has-img' : '');

      const mediaHtml = hasImg
        ? `<div class="card-media"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.card-media').remove(); this.closest('.news-card')?.classList.remove('has-img');" /></div>`
        : '';

      const emoji = TAG_EMOJI[item.tag] || '✨';
      card.innerHTML = `
        ${mediaHtml}
        <div class="card-body">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="card-meta">
              <span class="num-badge">NO.${num}</span>
              <span class="tag-pill">${emoji} ${escapeHtml(item.tag || '奇闻')}</span>
            </div>
            <h2 class="card-title">
              <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
            </h2>
            <p class="card-summary">${escapeHtml(item.summary)}</p>
          </div>
          <div class="card-footer">
            <span>来源：${escapeHtml(item.source || '公开新闻')}</span>
            <a class="read-link" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">🔗 查看原文 ↗</a>
          </div>
        </div>
      `;
      list.appendChild(card);
    });
  }

  function renderEdition(ed) {
    currentEdition = ed;
    activeTag = '全部';
    document.getElementById('editionDate').textContent = `${ed.date} ${ed.weekday || ''}`.trim();
    document.getElementById('editionCount').textContent = `共 ${ed.items?.length || 0} 条奇闻`;
    document.getElementById('editionUpdated').textContent = ed.updatedAt ? `更新于 ${ed.updatedAt}` : '';
    document.getElementById('dailyQuote').textContent = ed.quote || '今天也要开心！';
    renderTags();
    renderCards();
  }

  function renderArchiveSelect() {
    const sel = document.getElementById('archiveSelect');
    sel.innerHTML = '';
    archive.forEach((ed, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = idx === 0 ? `今日早报 (${ed.date})` : `往期 (${ed.date})`;
      sel.appendChild(opt);
    });
    sel.classList.toggle('hidden', archive.length <= 1);
  }

  function buildPlainBrief() {
    if (!currentEdition) return '';
    const lines = [
      `📰【60秒奇葩早报】${currentEdition.date} ${currentEdition.weekday || ''}`,
      '————————————'
    ];
    (currentEdition.items || []).forEach((it, i) => {
      lines.push(`${i + 1}. [${it.tag}] ${it.title}`);
      if (it.summary && it.summary !== it.title) {
        lines.push(`   ${it.summary}`);
      }
      lines.push(`   原文：${it.link}`);
    });
    lines.push('————————————');
    lines.push(`☀️ 今日微语：${currentEdition.quote || ''}`);
    return lines.join('\n');
  }

  // Theme
  function syncTheme() {
    const dark = document.documentElement.classList.contains('dark');
    document.getElementById('themeBtn').textContent = dark ? '☀️ 浅色' : '🌙 深色';
  }
  try {
    const saved = localStorage.getItem('weird_news_theme');
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch (_) {}
  syncTheme();
  document.getElementById('themeBtn').addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('weird_news_theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light'); } catch (_) {}
    syncTheme();
  });

  document.getElementById('archiveSelect').addEventListener('change', e => {
    const ed = archive[Number(e.target.value)];
    if (ed) renderEdition(ed);
  });

  document.getElementById('copyBriefBtn').addEventListener('click', async () => {
    const text = buildPlainBrief();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 已复制今天 60 秒早报，可直接发微信群！');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('📋 已复制今天 60 秒早报！');
    }
  });

  async function init() {
    try {
      const [archResp, latestResp] = await Promise.all([
        fetch(`./data/archive.json?t=${Date.now()}`, { cache: 'no-cache' }),
        fetch(`./data/latest.json?t=${Date.now()}`, { cache: 'no-cache' })
      ]);
      if (archResp.ok) {
        const data = await archResp.json();
        if (Array.isArray(data) && data.length) archive = data;
      }
      if (!archive.length && latestResp.ok) {
        const latest = await latestResp.json();
        archive = [latest];
      }
      if (archive.length) {
        renderArchiveSelect();
        renderEdition(archive[0]);
      } else {
        document.getElementById('newsList').innerHTML = '<div class="empty">暂无早报数据。</div>';
      }
    } catch (err) {
      document.getElementById('newsList').innerHTML = `<div class="empty">加载早报失败：${escapeHtml(err.message)}</div>`;
    }
  }

  init();
})();
