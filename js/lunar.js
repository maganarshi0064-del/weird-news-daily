// 前端公历 + 农历实时日期工具（零依赖）
window.LunarClock = (function () {
  const CN_MONTHS = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  const CN_DAYS = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function getTodayDisplay() {
    const now = new Date();
    const solar = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    const weekday = WEEKDAYS[now.getDay()];
    let lunar = '';
    try {
      const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
      }).formatToParts(now);
      const yearName = parts.find(p => p.type === 'yearName')?.value || '';
      const monthRaw = parts.find(p => p.type === 'month')?.value || '';
      const dayNum = Number(parts.find(p => p.type === 'day')?.value || 0);
      let monthLabel = monthRaw;
      const isLeap = /闰/.test(monthRaw);
      const m = monthRaw.match(/\d+/);
      if (m) monthLabel = (isLeap ? '闰' : '') + (CN_MONTHS[Number(m[0])] || `${m[0]}月`);
      lunar = `农历${yearName ? yearName + '年' : ''}${monthLabel}${CN_DAYS[dayNum] || `${dayNum}日`}`;
    } catch (_) {}
    return { solar, weekday, lunar };
  }

  return { getTodayDisplay };
})();
