/* 投放系统 · 报表框架
 * 布局对齐海外中台看板（筛选栏 + 数据区：表格 / 透视图 / 折线图）。
 * 不提供文件夹树、保存、分享。自定义列沿用推广页常用列。
 */
(function () {
  'use strict';

  var UI = window.ProductUI;
  if (!UI) return;
  var $ = UI.$;
  var escapeHtml = UI.escapeHtml;
  if (!document.getElementById('pageMsg')) {
    var pageMsg = document.createElement('div');
    pageMsg.id = 'pageMsg';
    pageMsg.className = 'page-msg';
    pageMsg.setAttribute('role', 'status');
    document.body.appendChild(pageMsg);
  }

  var fileKey = (location.pathname.split('/').pop() || '').replace(/\.html$/i, '');
  var pageKey = fileKey || '';
  var page = (window.ReportCatalog && window.ReportCatalog[pageKey]) || null;
  if (!page) return;

  var DATE_GRAINS = ['按日', '按周', '按月', '按年', '分时'];
  var USERS = ['用户A', '用户B', '用户C', '用户D', '用户E', '用户F', '用户G', '用户H', '用户I', '用户J', '用户K', '用户L'];
  var PRODUCT_GROUPS = ['奇异果', '苹果组', '无花果', '坚果组', '硕果组', '外部联运', '其他'];
  var PRODUCT_TYPES = ['分类', '塔防', '益智', '逆袭', '难度', '消除', '找茬', '其他'];
  var PRODUCT_PLATFORMS = ['TikTok Minis', 'Android', 'iOS'];
  var ICON_BASE = /\/share-site\//.test(location.pathname) ? '../素材/平台图标/' : '素材/平台图标/';
  var MATERIAL_ERROR_SRC = (/\/share-site\//.test(location.pathname) ? '../素材/' : '素材/') + '图片错误.jpg';
  var PLATFORM_ICONS = {
    'TikTok Minis': ICON_BASE + 'TikTok.png',
    Android: ICON_BASE + 'Android.png',
    iOS: ICON_BASE + 'iOS.png'
  };
  /* 管理 / 产品列表 / 小游戏 示例数据 */
  var MINIS_SEED = [
    ['44760363', 'Fun Overload', '奇异果'],
    ['44760156', 'Mind Block', '奇异果'],
    ['44760356', 'Brainy Find', '奇异果'],
    ['44760195', 'Life Story', '奇异果'],
    ['44760190', 'Brain Mix', '奇异果'],
    ['44758636', 'Flow Mix', '奇异果'],
    ['44759962', 'Life Choice', '奇异果'],
    ['44759891', 'Life Path', '奇异果'],
    ['44760174', 'Brainy Breakout', '奇异果'],
    ['44760164', 'Mind Escape', '奇异果'],
    ['44759426', 'Flow Master', '奇异果'],
    ['44759081', 'Brainy Win', '奇异果'],
    ['44758892', 'Path Flow', '奇异果'],
    ['44760064', 'Wukong Out', '奇异果'],
    ['44759538', 'Help Wukong', '奇异果'],
    ['44758558', 'Draw Rescue Wukong', '奇异果'],
    ['44759245', 'Save Wukong', '奇异果'],
    ['44760080', 'Tidy Hotpot', '奇异果'],
    ['44760005', 'Food Sort', '奇异果'],
    ['44759186', 'Hotpot Master', '奇异果'],
    ['44758887', 'Hyper Desh', '外部联运'],
    ['44760172', 'Sort Coin', '奇异果'],
    ['44759899', 'Sort Coin Master', '奇异果'],
    ['44758632', 'Piggy Coin Sort', '奇异果'],
    ['44759913', 'Sand Ball Drop', '奇异果'],
    ['44759682', 'Ball Sand', '奇异果'],
    ['44759628', 'Ball Run', '奇异果'],
    ['44759541', 'Brain Queen', '奇异果'],
    ['44758400', 'Brain Power Queen', '奇异果'],
    ['44758366', 'Eye Track', '奇异果'],
    ['44760215', '言葉を探す', '奇异果'],
    ['44759979', '文字の宝探し！', '奇异果'],
    ['44759157', '文字の奥に小文字', '奇异果'],
    ['44760160', '文字の中に文字!', '奇异果'],
    ['44760022', 'Count Sprint', '外部联运'],
    ['44759917', 'Digit Merge', '外部联运'],
    ['44759513', 'Diamond Match', '无花果'],
    ['44758889', 'Diamond ASMR', '无花果'],
    ['44758476', 'Gems Color Puzzle', '无花果'],
    ['44759278', 'Brain Power King', '奇异果'],
    ['44760120', 'Word Dig', '奇异果'],
    ['44759570', 'Cute Gun Bump', '外部联运'],
    ['44758408', 'Word Player', '奇异果'],
    ['44759961', 'Card Group', '奇异果'],
    ['44759636', 'Dual Gun Clash', '外部联运'],
    ['44758881', 'Card Assort', '奇异果'],
    ['44759773', 'Tile Stack!', '奇异果'],
    ['44758456', 'Sort Stack', '奇异果'],
    ['44760310', 'Mad Moto', '外部联运'],
    ['44760203', 'Color Tetris', '奇异果']
  ];
  var CATALOGS = {
    '广告账户': ['Help_Wukong_TT_01', 'Tidy_Hotpot_TT_01', 'Food_Sort_TT_01', 'Brain_Mix_TT_01', 'Life_Story_AND_01', 'Flow_Master_AND_01', 'Word_Dig_IOS_01', 'Color_Tetris_IOS_01'],
    '推广系列': ['王牌分拣师_minigame_VBO_US', '砍价大侦探_minigame_VBO_EU', '解压弹球馆_minigame_VBO_ROW', '脑洞故事会_app_AEO_US', '做道拿手菜_minigame_VBO_JP', '完美护理师_app_AEO_US', '文字迷踪_minigame_VBO_KR', '色彩方块_app_AEO_BR'],
    '广告组': ['广告组 01', '广告组 02', '广告组 03', '广告组 04', '广告组 05', '广告组 06', '广告组 07', '广告组 08'],
    '广告': ['广告 01', '广告 02', '广告 03', '广告 04', '广告 05', '广告 06', '广告 07', '广告 08'],
    '产品': [],
    '产品组': PRODUCT_GROUPS,
    '产品类型': PRODUCT_TYPES,
    '优化师': USERS,
    '平台': PRODUCT_PLATFORMS.slice(),
    '国家地区': ['美国 (US)', '日本 (JP)', '英国 (GB)', '德国 (DE)', '巴西 (BR)', '韩国 (KR)', '印度尼西亚 (ID)', '法国 (FR)', '加拿大 (CA)', '澳大利亚 (AU)', '墨西哥 (MX)', '意大利 (IT)'],
    '出价策略': ['目标ROAS', '最高价值'],
    '素材': ['素材A', '素材B', '素材C', '素材D', '素材E', '素材F', '素材G', '素材H'],
    '素材类型': ['视频', '图片'],
    '交易类型': ['账单支付', '充值', '取消', '广告赠款发放', '广告赠款过期', '增加余额', '扣减余额', '银行卡验证', '银行卡验证扣费退款', '订单创建支付', '订单修改支付', '剩余预算返还', '退款'],
    '账单类型': ['现金', '广告赠款']
  };
  var NEGATIVE_TXN = { '广告赠款过期': 1, '扣减余额': 1 };
  var BALANCE_METRICS = { total: 1, valid: 1, free: 1, coupon: 1, frozen: 1 };
  var HEAT_COLORS = [
    { id: 'orange', token: '--color-warning-6', name: '橙色' },
    { id: 'gold', token: '--color-data-11', name: '金色' },
    { id: 'red', token: '--color-danger-6', name: '红色' },
    { id: 'pink', token: '--color-data-15', name: '粉色' },
    { id: 'purple', token: '--color-data-9', name: '紫色' },
    { id: 'lime', token: '--color-data-13', name: '黄绿' },
    { id: 'green', token: '--color-data-7', name: '绿色' },
    { id: 'cyan', token: '--color-data-17', name: '青色' },
    { id: 'blue', token: '--color-data-1', name: '蓝色' },
    { id: 'deep', token: '--color-success-6', name: '深绿' }
  ];
  var NAME_IDS = {};
  ['广告账户', '推广系列', '广告组', '广告'].forEach(function (field) {
    var base = { '广告账户': 7341008800001001, '推广系列': 7342008800001001, '广告组': 7343008800001001, '广告': 7344008800001001 }[field];
    NAME_IDS[field] = {};
    (CATALOGS[field] || []).forEach(function (name, idx) {
      NAME_IDS[field][name] = String(base + idx);
    });
  });
  var MATERIAL_INDEX = {};
  (function () {
    var rows = [
      'HelpWukong_US_hook_01',
      'HelpWukong_US_hook_02',
      'TidyHotpot_US_cook_01',
      'TidyHotpot_US_cook_02',
      'FoodSort_US_play_01',
      'FoodSort_US_play_02',
      'BrainMix_US_story_01',
      'BrainMix_US_story_02',
      'LifeStory_AND_care_01',
      'LifeStory_AND_care_02',
      'FlowMaster_AND_flow_01',
      'FlowMaster_AND_flow_02',
      'WordDig_IOS_word_01',
      'WordDig_IOS_word_02',
      'ColorTetris_IOS_block_01',
      'ColorTetris_IOS_block_02'
    ];
    var list = rows.map(function (name, idx) {
      MATERIAL_INDEX[name] = {
        id: '771398700643095' + String(3478 + idx),
        video: true,
        linked: true,
        accountIdx: Math.floor(idx / 2)
      };
      return name;
    });
    if (pageKey === 'report-material-tiktok') {
      for (var miss = 0; miss < 4; miss += 1) {
        var missId = '771398700643095' + String(3478 + rows.length + miss);
        MATERIAL_INDEX[missId] = {
          id: missId,
          video: true,
          linked: false,
          accountIdx: miss * 2
        };
        list.push(missId);
      }
    }
    CATALOGS['素材'] = list;
    NAME_IDS['素材'] = {};
    CATALOGS['素材'].forEach(function (name) {
      NAME_IDS['素材'][name] = MATERIAL_INDEX[name].id;
    });
  })();
  function minisRelease(index) {
    var created = new Date(2026, 7, 28);
    created.setDate(created.getDate() - index);
    return formatDay(created);
  }

  var PRODUCTS = MINIS_SEED.map(function (item, index) {
    return {
      name: item[1],
      platform: 'TikTok Minis',
      group: item[2],
      type: PRODUCT_TYPES[index % PRODUCT_TYPES.length],
      release: minisRelease(index)
    };
  });
  PRODUCTS.unshift({
    name: 'Vivid Minis',
    platform: 'TikTok Minis',
    group: '其他',
    type: '其他',
    release: '2026-09-10'
  });
  var APP_PRODUCTS = {
    'Life Story': { platform: 'Android', release: '2026-06-18' },
    'Flow Master': { platform: 'Android', release: '2026-05-09' },
    'Word Dig': { platform: 'iOS', release: '2026-07-02' },
    'Color Tetris': { platform: 'iOS', release: '2026-04-21' }
  };
  PRODUCTS.forEach(function (item) {
    var app = APP_PRODUCTS[item.name];
    if (!app) return;
    item.platform = app.platform;
    item.release = app.release;
  });
  var PRODUCT_META = {};
  PRODUCTS.forEach(function (item) {
    PRODUCT_META[item.name] = {
      group: item.group,
      type: item.type,
      platform: item.platform,
      release: item.release
    };
  });
  CATALOGS['产品'] = PRODUCTS.map(function (item) { return item.name; });
  CATALOGS['地区'] = CATALOGS['国家地区'];
  var releaseSeen = {};
  CATALOGS['上线时间'] = [];
  PRODUCTS.forEach(function (item) {
    if (releaseSeen[item.release]) return;
    releaseSeen[item.release] = 1;
    CATALOGS['上线时间'].push(item.release);
  });
  CATALOGS['上线时间'].sort(function (a, b) { return a < b ? 1 : (a > b ? -1 : 0); });
  var ACCOUNT_LINKS = {
    Help_Wukong_TT_01: { product: 'Help Wukong', platform: 'TikTok Minis', optimizer: '用户A' },
    Tidy_Hotpot_TT_01: { product: 'Tidy Hotpot', platform: 'TikTok Minis', optimizer: '用户B' },
    Food_Sort_TT_01: { product: 'Food Sort', platform: 'TikTok Minis', optimizer: '用户C' },
    Brain_Mix_TT_01: { product: 'Brain Mix', platform: 'TikTok Minis', optimizer: '用户D' },
    Life_Story_AND_01: { product: 'Life Story', platform: 'Android', optimizer: '用户E' },
    Flow_Master_AND_01: { product: 'Flow Master', platform: 'Android', optimizer: '用户F' },
    Word_Dig_IOS_01: { product: 'Word Dig', platform: 'iOS', optimizer: '用户G' },
    Color_Tetris_IOS_01: { product: 'Color Tetris', platform: 'iOS', optimizer: '用户H' }
  };
  var PRODUCT_OPTIMIZER = {};
  (function () {
    var linked = {};
    Object.keys(ACCOUNT_LINKS).forEach(function (account) {
      var link = ACCOUNT_LINKS[account];
      if (link && link.product) linked[link.product] = link.optimizer;
    });
    PRODUCTS.forEach(function (item, index) {
      PRODUCT_OPTIMIZER[item.name] = linked[item.name] || USERS[index % USERS.length];
    });
  })();

  function productByName(name) {
    for (var i = 0; i < PRODUCTS.length; i += 1) {
      if (PRODUCTS[i].name === name) return PRODUCTS[i];
    }
    return null;
  }

  function productIconHtml(platform) {
    var src = PLATFORM_ICONS[platform];
    if (!src) return '';
    return '<span class="select-option-icon"><img src="' + src + '" alt="" /></span>';
  }

  function productOptions() {
    var platforms = draftFilters.platform || [];
    return PRODUCTS.filter(function (item) {
      return !platforms.length || platforms.indexOf(item.platform) >= 0;
    }).map(function (item) { return item.name; });
  }

  function pruneProducts() {
    var allowed = productOptions();
    var current = draftFilters.product_name || [];
    draftFilters.product_name = current.filter(function (name) { return allowed.indexOf(name) >= 0; });
  }

  function refreshProductSelects() {
    if (filterApis.product_name) filterApis.product_name.render();
    if (fsFilterApis.product_name) fsFilterApis.product_name.render();
  }

  function filterOptionList(item) {
    if (item.key === 'product_name') return productOptions();
    return (CATALOGS[item.source] || []).slice();
  }

  function productIconFor(name) {
    var product = productByName(name);
    return product ? productIconHtml(product.platform) : '';
  }

  function commitMulti(key, arr, origin) {
    draftFilters[key] = (arr || []).slice();
    if (key === 'platform') {
      pruneProducts();
      refreshProductSelects();
    }
    if (filterApis[key]) filterApis[key].render();
    if (fsFilterApis[key]) fsFilterApis[key].render();
  }
  var COHORT_DAYS = [0, 1, 2, 3, 4, 5, 6, 13, 20, 27, 29, 31];
  var COMPARE_OPTIONS = [
    { value: 'yesterday_dod', label: '昨日环比' },
    { value: 'period_yoy', label: '周期同比' },
    { value: 'week_ago', label: '一周前' },
    { value: 'month_ago', label: '一月前' },
    { value: 'quarter_ago', label: '一季度前' },
    { value: 'custom', label: '自定义时间', custom: true },
    { value: 'none', label: '无对比' }
  ];
  var FILTER_OPS = [
    { id: 'gt', label: '大于' },
    { id: 'gte', label: '大于等于' },
    { id: 'lt', label: '小于' },
    { id: 'lte', label: '小于等于' },
    { id: 'eq', label: '等于' },
    { id: 'neq', label: '不等于' }
  ];
  var CHART_COLORS = ['--color-data-1', '--color-data-3', '--color-data-5', '--color-data-7', '--color-data-9', '--color-data-11', '--color-data-13', '--color-data-15', '--color-data-17', '--color-data-19'];
  var ARROW = '<svg class="select-trigger__arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5L6 7.5L9 4.5"/></svg>';
  var CLEAR_SVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 3l6 6M9 3L3 9"/></svg>';
  var SORT_ASC = '<svg viewBox="0 0 10 8" aria-hidden="true"><path d="M5 1L9 7H1Z" fill="currentColor"/></svg>';
  var SORT_DESC = '<svg viewBox="0 0 10 8" aria-hidden="true"><path d="M5 7L1 1h8Z" fill="currentColor"/></svg>';
  var SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/></svg>';

  var COLUMN_MAP = {};
  page.columns.forEach(function (col) { COLUMN_MAP[col.key] = col; });
  var GROUPS = [];
  page.columns.forEach(function (col) {
    if (GROUPS.indexOf(col.group) < 0) GROUPS.push(col.group);
  });

  var dimSelected = page.defaultDims.slice();
  var draftFilters = {};
  var visibleFilters = page.defaultFilters.slice();
  var applied = null;
  var columns = page.defaultKeys.slice();
  var frozenCount = 0;
  var sortSpecs = [];
  var pageNo = 1;
  var pageSize = UI.cachedPageSize();
  var viewMode = 'table';
  var metricFilters = {};
  var metricColors = {};
  var widthMap = {};
  var pivotOpen = {};
  var pivotTotal = 0;
  var chartMetrics = [];
  var chartMetricsReady = false;
  var chartSeriesOn = {};
  var chartSeriesScope = '';
  var chartModel = null;
  var legendQuery = '';
  var columnPresets = [];
  var presetSeq = 1;
  var activePresetId = 'default';
  var editingPresetId = '';
  var columnDraft = [];
  var draftFrozenCount = 0;
  var metricCat = GROUPS[0] || '';
  var metricAnchorLock = false;
  var metricTipAnchor = null;
  var presetDeleteId = '';
  var metricPop = { kind: '', key: '' };
  var metricOp = 'gt';
  var pagerBound = false;
  var dateApi = null;
  var dimApi = null;
  var chartApi = null;
  var filterApis = {};
  var fsFilterApis = {};
  var compareValue = 'none';
  var compareCustomStart = null;
  var compareCustomEnd = null;
  var filterSnap = null;
  var fsDateApi = null;
  var fsReleaseApi = null;
  var releaseDateApi = null;

  function hash(str) {
    var h = 2166136261;
    var s = String(str);
    for (var i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function unit(seed) { return (hash(seed) % 10000) / 10000; }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function startOfDay(d) {
    var x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }

  function addDays(d, n) {
    var x = startOfDay(d);
    x.setDate(x.getDate() + n);
    return x;
  }

  function formatDay(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function formatDateTime(d) {
    return formatDay(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function stampUpdated() {
    var el = $('reportUpdated');
    if (el) el.textContent = '更新时间：' + formatDateTime(new Date());
  }

  function eachDay(start, end) {
    var days = [];
    var cur = startOfDay(start || new Date());
    var last = startOfDay(end || cur);
    if (last < cur) {
      var swap = cur;
      cur = last;
      last = swap;
    }
    var guard = 0;
    while (cur.getTime() <= last.getTime() && guard < 370) {
      days.push(new Date(cur.getTime()));
      cur = addDays(cur, 1);
      guard += 1;
    }
    return days.length ? days : [startOfDay(new Date())];
  }

  function mondayOf(d) {
    var x = startOfDay(d);
    var day = x.getDay();
    return addDays(x, day === 0 ? -6 : 1 - day);
  }

  function rangeLabel(start, end) {
    return formatDay(start) + '~' + formatDay(end);
  }

  function dimValueList(name, start, end) {
    var days = eachDay(start, end);
    var promoDates = pageKey === 'report-promo-tiktok' || pageKey === 'report-efficiency-tiktok' || pageKey === 'report-material-tiktok';
    if (name === '按日') return days.map(formatDay);
    if (name === '按周') {
      var weeks = [];
      var seen = {};
      days.forEach(function (d) {
        var monday = mondayOf(d);
        var label = promoDates ? rangeLabel(monday, addDays(monday, 6)) : formatDay(monday) + ' 当周';
        if (!seen[label]) {
          seen[label] = 1;
          weeks.push(label);
        }
      });
      return weeks;
    }
    if (name === '按月') {
      var months = [];
      var seenM = {};
      days.forEach(function (d) {
        var label = promoDates
          ? rangeLabel(new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 0))
          : d.getFullYear() + '-' + pad(d.getMonth() + 1);
        if (!seenM[label]) {
          seenM[label] = 1;
          months.push(label);
        }
      });
      return months;
    }
    if (name === '按年') {
      var years = [];
      var seenY = {};
      days.forEach(function (d) {
        var label = promoDates ? d.getFullYear() + '-01-01~' + d.getFullYear() + '-12-31' : String(d.getFullYear());
        if (!seenY[label]) {
          seenY[label] = 1;
          years.push(label);
        }
      });
      return years;
    }
    if (name === '分时') {
      var hours = days.length > 2 ? [0, 8, 16] : [];
      var labels = [];
      if (!hours.length) {
        for (var h = 0; h < 24; h += 1) hours.push(h);
      }
      days.forEach(function (d) {
        hours.forEach(function (hour) {
          labels.push(formatDay(d) + ' ' + pad(hour) + ':00');
        });
      });
      return labels;
    }
    return (CATALOGS[name] || []).slice();
  }

  function shrinkLists(lists) {
    function prod() {
      return lists.reduce(function (p, list) { return p * Math.max(list.length, 1); }, 1);
    }
    var guard = 0;
    while (prod() > 120 && guard < 24) {
      var idx = -1;
      var longest = 1;
      for (var i = lists.length - 1; i >= 0; i -= 1) {
        if (lists[i].length > longest) {
          longest = lists[i].length;
          idx = i;
        }
      }
      if (idx < 0 || longest <= 1) break;
      lists[idx] = lists[idx].slice(0, Math.max(1, Math.floor(longest / 2)));
      guard += 1;
    }
    return lists;
  }

  function cartesian(lists, limit) {
    var cap = limit || 160;
    var rows = [[]];
    lists.forEach(function (list) {
      var next = [];
      rows.forEach(function (prefix) {
        list.forEach(function (value) {
          if (next.length < cap) next.push(prefix.concat([value]));
        });
      });
      rows = next;
    });
    return rows;
  }

  function metricsFromParts(parts) {
    if (pageKey === 'report-material-tiktok') return deriveMaterial(parts);
    if (pageKey === 'report-promo-tiktok') return derivePromo(parts);
    if (pageKey === 'report-efficiency-tiktok') return deriveEfficiency(parts);
    var impr = parts.impr || 0;
    var click = parts.click || 0;
    var spend = parts.spend || 0;
    var conv = parts.conv || 0;
    var revenue = parts.revenue || 0;
    return {
      spend: spend,
      impr: impr,
      click: click,
      ctr: impr ? click / impr : 0,
      cpc: click ? Math.abs(spend) / click : 0,
      cpm: impr ? Math.abs(spend) / impr * 1000 : 0,
      conv: conv,
      cpa: conv ? Math.abs(spend) / conv : 0,
      cvr: click ? conv / click : 0,
      revenue: revenue,
      roas: Math.abs(spend) > 1e-9 ? revenue / Math.abs(spend) : 0,
      d0roas: Math.abs(spend) > 1e-9 ? (parts.d0 || 0) / Math.abs(spend) : 0,
      adshow: parts.adshow || 0,
      play3: parts.play3 || 0,
      finish: parts.finish || 0,
      avgplay: parts.avgplay || 0,
      created: parts.created || 0,
      live: parts.live || 0,
      accounts: parts.accounts || 0,
      activeAcc: parts.activeAcc || 0,
      total: parts.total || 0,
      valid: parts.valid || 0,
      free: parts.free || 0,
      coupon: parts.coupon || 0,
      frozen: parts.frozen || 0,
      issued: parts.issued || 0,
      used: parts.used || 0,
      expired: parts.expired || 0,
      amount: parts.amount || 0,
      count: parts.count || 0,
      cash: parts.cash || 0,
      grant: parts.grant || 0,
      income: parts.income || 0,
      expense: parts.expense || 0
    };
  }

  function buildParts(row) {
    var seed = row.key;
    var u = function (name) { return unit(seed + '|' + name); };
    if (pageKey === 'report-grant-tiktok') {
      var stable = (row.attrs['广告账户'] || '') + '|' + (row.attrs['优化师'] || '');
      var base = +(800 + unit(stable + '|g') * 12000).toFixed(2);
      var valid = +(base * (0.45 + unit(stable + '|v') * 0.35)).toFixed(2);
      var free = +(valid * (0.55 + unit(stable + '|f') * 0.3)).toFixed(2);
      return {
        total: base,
        valid: valid,
        free: free,
        coupon: +(valid - free).toFixed(2),
        frozen: +(base * (0.04 + unit(stable + '|z') * 0.12)).toFixed(2),
        issued: +(30 + u('iss') * 600).toFixed(2),
        used: +(20 + u('use') * 500).toFixed(2),
        expired: +(u('exp') * 180).toFixed(2)
      };
    }
    if (pageKey === 'report-txn-tiktok') {
      var type = row.attrs['交易类型'] || '';
      var bill = row.attrs['账单类型'] || '现金';
      var mag = +(40 + u('amt') * 8000).toFixed(2);
      var signed = NEGATIVE_TXN[type] ? -mag : mag;
      var cash = bill === '现金' ? signed : 0;
      var grant = bill === '广告赠款' ? signed : 0;
      return {
        amount: signed,
        count: 1 + Math.floor(u('cnt') * 6),
        cash: cash,
        grant: grant,
        income: signed > 0 ? signed : 0,
        expense: signed < 0 ? signed : 0
      };
    }
    if (pageKey === 'report-promo-tiktok' || pageKey === 'report-material-tiktok') {
      var spend = +(20 + u('spend') * 2800).toFixed(2);
      var billed = +(spend * (0.82 + u('bill') * 0.14)).toFixed(2);
      var voucher = +(spend - billed).toFixed(2);
      var impr = Math.round(400 + u('impr') * 80000);
      var click = Math.round(impr * (0.004 + u('ctr') * 0.05));
      var reach = Math.max(1, Math.round(impr * (0.35 + u('reach') * 0.4)));
      var conv = Math.round(click * (0.02 + u('cvr') * 0.22));
      var active = Math.round(conv * (0.45 + u('act') * 0.5));
      var uniqueOpen = Math.round(click * (0.08 + u('uo') * 0.2));
      var totalOpen = uniqueOpen + Math.round(uniqueOpen * u('to'));
      var uniqueAd = Math.round(click * (0.3 + u('ua') * 0.5));
      var adTotal = Math.round(uniqueAd * (1.2 + u('at') * 2.4));
      var adValue = +(spend * (0.2 + u('av') * 1.1)).toFixed(2);
      var uniquePay = Math.round(click * (0.004 + u('up') * 0.03));
      var payCount = uniquePay + Math.round(uniquePay * u('pc') * 1.5);
      var payValue = +(spend * (0.05 + u('pv') * 0.6)).toFixed(2);
      var promoParts = {
        spend: spend,
        billed: billed,
        cash: billed,
        voucher: voucher,
        impr: impr,
        click: click,
        reach: reach,
        conv: conv,
        active: active,
        uniqueOpen: uniqueOpen,
        totalOpen: totalOpen,
        uniqueAd: uniqueAd,
        adTotal: adTotal,
        adValue: adValue,
        adImpr0: Math.round(adTotal * (0.18 + u('d0i') * 0.25)),
        uniquePay: uniquePay,
        payCount: payCount,
        payValue: payValue,
        payCount0: Math.round(payCount * (0.2 + u('d0p') * 0.35)),
        expected: +(spend * (0.72 + u('exp') * 0.56)).toFixed(2),
        incentive: +(spend * (0.01 + u('inc') * 0.08)).toFixed(2),
        compensation: +(spend * u('cmp') * 0.15).toFixed(2)
      };
      COHORT_DAYS.forEach(function (day, idx) {
        var decay = Math.pow(0.86, idx);
        promoParts['adRev_' + day] = +(adValue * (0.18 + u('ar' + day) * 0.35) * decay).toFixed(2);
        promoParts['payRev_' + day] = +(payValue * (0.2 + u('pr' + day) * 0.4) * decay).toFixed(2);
      });
      if (pageKey === 'report-material-tiktok') {
        var matMeta = MATERIAL_INDEX[row.attrs['素材'] || ''] || {};
        var play = 0;
        var play2 = 0;
        var play6 = 0;
        var play25 = 0;
        var play50 = 0;
        var play75 = 0;
        if (matMeta.video !== false) {
          play = Math.round(impr * (0.55 + u('play') * 0.4));
          play2 = Math.round(play * (0.42 + u('p2') * 0.4));
          play6 = Math.round(play2 * (0.48 + u('p6') * 0.38));
          play25 = Math.round(play * (0.5 + u('p25') * 0.32));
          play50 = Math.round(play25 * (0.52 + u('p50') * 0.3));
          play75 = Math.round(play50 * (0.48 + u('p75') * 0.32));
        }
        promoParts.play = play;
        promoParts.play2 = play2;
        promoParts.play6 = play6;
        promoParts.play25 = play25;
        promoParts.play50 = play50;
        promoParts.play75 = play75;
      }
      return promoParts;
    }
    if (pageKey === 'report-efficiency-tiktok') {
      function spanInt(name, min, max) {
        return min + Math.floor(u(name) * (max - min + 1));
      }
      var collect = spanInt('col', 1000, 50000);
      var upload = spanInt('upl', 1000, 50000);
      var newAd = spanInt('new', 2000, 50000);
      var spendAd = spanInt('spd', 1000, newAd - 1000);
      var effSpend = +(40 + u('spend') * 5600).toFixed(2);
      var adTotal = Math.round(40 + u('impr') * 1200);
      var highBill = u('bill') > 0.4;
      var expected = highBill
        ? +(effSpend / (1.22 + u('ex') * 0.7)).toFixed(2)
        : +(effSpend * (1.05 + u('ex') * 0.5)).toFixed(2);
      var adValue = +(effSpend * (0.25 + u('av') * 1.4)).toFixed(2);
      var payValue = +(effSpend * (0.02 + u('pv') * 0.45)).toFixed(2);
      var productCnt = spanInt('pc', 10, 100);
      var activeAcc = spanInt('acc', 100, 4000);
      return {
        collect: collect,
        upload: upload,
        newAd: newAd,
        spendAd: spendAd,
        productCnt: productCnt,
        activeAcc: activeAcc,
        spend: effSpend,
        adRev0: +(adValue * (0.18 + u('d0a') * 0.45)).toFixed(2),
        payRev0: +(payValue * (0.2 + u('d0p') * 0.5)).toFixed(2),
        adValue: adValue,
        payValue: payValue,
        adTotal: adTotal,
        expected: expected
      };
    }
    var media = {
      impr: Math.round(400 + u('impr') * 80000),
      spend: +(20 + u('spend') * 2800).toFixed(2)
    };
    media.click = Math.round(media.impr * (0.004 + u('ctr') * 0.05));
    media.conv = Math.round(media.click * (0.02 + u('cvr') * 0.22));
    media.revenue = +(media.spend * (0.35 + u('roas') * 1.7)).toFixed(2);
    media.d0 = +(media.revenue * (0.25 + u('d0') * 0.45)).toFixed(2);
    media.adshow = Math.round(media.click * (0.4 + u('ad') * 1.4));
    return media;
  }

  function materialAccountIndex(identity) {
    var name = identity && identity['素材'];
    var meta = name && MATERIAL_INDEX[name];
    return meta ? meta.accountIdx : -1;
  }

  function materialsForAccount(idx) {
    if (idx < 0) return [];
    return (CATALOGS['素材'] || []).filter(function (name) {
      return MATERIAL_INDEX[name] && MATERIAL_INDEX[name].accountIdx === idx;
    });
  }

  function promoEntityIndex(identity, attrs) {
    var chain = ['广告', '广告组', '推广系列', '广告账户'];
    for (var i = 0; i < chain.length; i += 1) {
      var value = identity[chain[i]] || (attrs && attrs[chain[i]]);
      if (!value) continue;
      var idx = (CATALOGS[chain[i]] || []).indexOf(value);
      if (idx >= 0) return idx;
    }
    return -1;
  }

  function alignPromoIdentity(identity) {
    if (pageKey !== 'report-promo-tiktok' && pageKey !== 'report-material-tiktok') return;
    var idx = pageKey === 'report-material-tiktok' ? materialAccountIndex(identity) : -1;
    if (idx < 0) idx = promoEntityIndex(identity, null);
    if (idx >= 0) {
      ['广告账户', '推广系列', '广告组', '广告'].forEach(function (name) {
        if (identity[name]) identity[name] = CATALOGS[name][idx];
      });
      var link = ACCOUNT_LINKS[CATALOGS['广告账户'][idx]];
      if (link) {
        if (identity['产品']) identity['产品'] = link.product;
        if (identity['平台']) identity['平台'] = link.platform;
        if (identity['优化师']) identity['优化师'] = link.optimizer;
        var linked = PRODUCT_META[link.product];
        if (linked) {
          if (identity['产品组']) identity['产品组'] = linked.group;
          if (identity['产品类型']) identity['产品类型'] = linked.type;
          if (identity['上线时间']) identity['上线时间'] = linked.release;
        }
      }
      return;
    }
    var meta = identity['产品'] ? PRODUCT_META[identity['产品']] : null;
    if (!meta) return;
    if (identity['平台']) identity['平台'] = meta.platform;
    if (identity['产品组']) identity['产品组'] = meta.group;
    if (identity['产品类型']) identity['产品类型'] = meta.type;
    if (identity['上线时间']) identity['上线时间'] = meta.release;
  }

  function alignEfficiencyIdentity(identity) {
    if (pageKey !== 'report-efficiency-tiktok') return;
    var meta = identity['产品'] ? PRODUCT_META[identity['产品']] : null;
    if (meta && identity['平台']) identity['平台'] = meta.platform;
    if (identity['产品'] && identity['优化师']) {
      var owner = PRODUCT_OPTIMIZER[identity['产品']];
      if (owner) identity['优化师'] = owner;
    }
  }

  function fillEfficiencyAttrs(identity, attrs) {
    if (pageKey !== 'report-efficiency-tiktok') return;
    if (identity['产品'] || !identity['优化师']) return;
    var owned = PRODUCTS.filter(function (item) {
      if (PRODUCT_OPTIMIZER[item.name] !== identity['优化师']) return false;
      if (identity['平台'] && item.platform !== identity['平台']) return false;
      return true;
    });
    if (!owned.length) return;
    var pick = owned[hash(identity['优化师'] + '|' + (identity['平台'] || '')) % owned.length];
    attrs['产品'] = pick.name;
    if (!identity['平台']) attrs['平台'] = pick.platform;
  }

  function fillLinkedAttrs(identity, attrs) {
    if (pageKey === 'report-promo-tiktok' || pageKey === 'report-material-tiktok') {
      var idx = pageKey === 'report-material-tiktok' ? materialAccountIndex(identity) : -1;
      if (idx < 0) idx = promoEntityIndex(identity, attrs);
      if (idx >= 0) {
        ['广告账户', '推广系列', '广告组', '广告'].forEach(function (name) {
          if (!identity[name]) attrs[name] = CATALOGS[name][idx];
        });
        var link = ACCOUNT_LINKS[CATALOGS['广告账户'][idx]];
        if (link) {
          if (!identity['产品']) attrs['产品'] = link.product;
          if (!identity['平台']) attrs['平台'] = link.platform;
          if (!identity['优化师']) attrs['优化师'] = link.optimizer;
        }
        if (pageKey === 'report-material-tiktok' && !identity['素材']) {
          var owned = materialsForAccount(idx);
          if (owned.length) {
            var seed = ['按日', '按周', '按月', '按年', '广告账户', '推广系列', '广告组', '广告'].map(function (name) {
              return identity[name] || '';
            }).join('|');
            attrs['素材'] = owned[hash(seed || attrs['广告账户'] || '') % owned.length];
          }
        }
      }
    }
    var meta = PRODUCT_META[attrs['产品']];
    if (!meta) return;
    if (!identity['产品组']) attrs['产品组'] = meta.group;
    if (!identity['产品类型']) attrs['产品类型'] = meta.type;
    if (!identity['上线时间']) attrs['上线时间'] = meta.release;
    if (!identity['平台']) attrs['平台'] = meta.platform;
  }

  function genRows(dimOverride, full) {
    if (!applied) return [];
    var dims = dimOverride && dimOverride.length ? dimOverride : (applied.dims.length ? applied.dims : ['按日']);
    var lists = dims.map(function (name) {
      return dimValueList(name, applied.start, applied.end);
    });
    if (!full) lists = shrinkLists(lists);
    var combos = cartesian(lists, full ? 8000 : 160);
    var rows = [];
    var seen = {};
    combos.forEach(function (combo) {
      var identity = {};
      dims.forEach(function (name, idx) { identity[name] = combo[idx]; });
      alignPromoIdentity(identity);
      alignEfficiencyIdentity(identity);
      var key = dims.map(function (name) { return name + '=' + identity[name]; }).join('|');
      if (seen[key]) return;
      seen[key] = 1;
      var attrs = {};
      Object.keys(CATALOGS).forEach(function (name) {
        if (identity[name]) attrs[name] = identity[name];
        else {
          var list = CATALOGS[name];
          if (!list || !list.length) return;
          attrs[name] = list[hash(key + '|' + name) % list.length];
        }
      });
      fillEfficiencyAttrs(identity, attrs);
      fillLinkedAttrs(identity, attrs);
      if (!matchFilters(attrs, applied.filters || {})) return;
      var row = { key: key, dims: identity, attrs: attrs, parts: null };
      row.parts = buildParts(row);
      var values = metricsFromParts(row.parts);
      Object.keys(values).forEach(function (metric) { row[metric] = values[metric]; });
      if (pageKey === 'report-promo-tiktok') {
        row.bid_strategy = attrs['出价策略'] || '';
        row.bid = row.bid_strategy === '最高价值' ? NaN : +(0.8 + unit(key + '|bid') * 0.7).toFixed(2);
      }
      if ((pageKey === 'report-promo-tiktok' || pageKey === 'report-efficiency-tiktok' || pageKey === 'report-material-tiktok') && applied && applied.compare && applied.compare !== 'none') {
        var scaled = {};
        Object.keys(row.parts).forEach(function (partKey) {
          var factor = 0.75 + unit(key + '|' + applied.compare + '|' + partKey) * 0.5;
          scaled[partKey] = (Number(row.parts[partKey]) || 0) * factor;
        });
        row.compareParts = scaled;
        row.compare = pageKey === 'report-efficiency-tiktok'
          ? deriveEfficiency(scaled)
          : (pageKey === 'report-material-tiktok' ? deriveMaterial(scaled) : derivePromo(scaled));
      }
      rows.push(row);
    });
    return rows;
  }

  function keywordTokens(raw) {
    return String(raw || '')
      .split(/[\n\r,，;；]+/)
      .map(function (part) { return part.trim().toLowerCase(); })
      .filter(Boolean);
  }

  function matchKeyword(field, attrValue, raw) {
    var tokens = keywordTokens(raw);
    if (!tokens.length) return true;
    var name = String(attrValue || '').toLowerCase();
    var id = String((NAME_IDS[field] && NAME_IDS[field][attrValue]) || '').toLowerCase();
    var display = name;
    if (field === '素材' && MATERIAL_INDEX[attrValue] && MATERIAL_INDEX[attrValue].linked === false) display = '-';
    return tokens.some(function (token) {
      return display.indexOf(token) >= 0 || (display !== name && name.indexOf(token) >= 0) || (id && id.indexOf(token) >= 0);
    });
  }

  function multiValueHit(item, value, attrs) {
    if (pageKey === 'report-efficiency-tiktok') {
      var field = item.field;
      var dims = (applied && applied.dims) || [];
      if (field === '产品' && dims.indexOf('产品') < 0 && dims.indexOf('优化师') >= 0 && attrs['优化师']) {
        return value.some(function (name) { return PRODUCT_OPTIMIZER[name] === attrs['优化师']; });
      }
      if (field === '平台' && dims.indexOf('平台') < 0 && dims.indexOf('产品') >= 0 && attrs['产品'] && PRODUCT_META[attrs['产品']]) {
        return value.indexOf(PRODUCT_META[attrs['产品']].platform) >= 0;
      }
      if (field === '平台' && dims.indexOf('平台') < 0 && dims.indexOf('优化师') >= 0 && attrs['优化师']) {
        return PRODUCTS.some(function (prod) {
          return PRODUCT_OPTIMIZER[prod.name] === attrs['优化师'] && value.indexOf(prod.platform) >= 0;
        });
      }
    }
    return value.indexOf(attrs[item.field]) >= 0;
  }

  function matchFilters(attrs, filters) {
    var ok = true;
    page.filters.forEach(function (item) {
      if (!ok || item.key === 'date' || item.type === 'compare') return;
      var value = filters[item.key];
      if (item.type === 'multi') {
        if (value && value.length && !multiValueHit(item, value, attrs)) ok = false;
      } else if (item.type === 'keyword') {
        if (!matchKeyword(item.field, attrs[item.field], value)) ok = false;
      } else if (item.type === 'daterange') {
        if (value && value.start && value.end) {
          var day = String(attrs[item.field] || '');
          if (!day || day < value.start || day > value.end) ok = false;
        }
      }
    });
    return ok;
  }

  function ratioOf(num, den) {
    var d = Number(den) || 0;
    if (!d) return 0;
    return (Number(num) || 0) / d;
  }

  function derivePromo(p) {
    var spend = Math.abs(Number(p.spend) || 0);
    var impr = Number(p.impr) || 0;
    var click = Number(p.click) || 0;
    var reach = Number(p.reach) || 0;
    var conv = Number(p.conv) || 0;
    var active = Number(p.active) || 0;
    var uniqueOpen = Number(p.uniqueOpen) || 0;
    var totalOpen = Number(p.totalOpen) || 0;
    var uniqueAd = Number(p.uniqueAd) || 0;
    var adTotal = Number(p.adTotal) || 0;
    var adValue = Number(p.adValue) || 0;
    var uniquePay = Number(p.uniquePay) || 0;
    var payCount = Number(p.payCount) || 0;
    var payValue = Number(p.payValue) || 0;
    var revenue = adValue + payValue;
    var expected = Number(p.expected) || 0;
    var compensation = Number(p.compensation) || 0;
    var netSpend = spend - compensation;
    if (netSpend < 1e-9) netSpend = spend;
    var out = {
      spend: Number(p.spend) || 0,
      billed_cost: Number(p.billed) || 0,
      cash_spend: Number(p.cash) || 0,
      voucher_spend: Number(p.voucher) || 0,
      total_revenue: revenue,
      total_roas: ratioOf(revenue, spend),
      impressions: impr,
      clicks: click,
      ctr: ratioOf(click, impr),
      cpc: ratioOf(spend, click),
      cpm: impr ? spend / impr * 1000 : 0,
      reach: reach,
      reach_cpm: reach ? spend / reach * 1000 : 0,
      frequency: reach ? Math.round(impr / reach) : 0,
      conversion: conv,
      cost_per_conversion: ratioOf(spend, conv),
      conversion_rate: ratioOf(conv, impr),
      active: active,
      active_cost: ratioOf(spend, active),
      unique_open: uniqueOpen,
      unique_open_cost: ratioOf(spend, uniqueOpen),
      open_rate: ratioOf(uniqueOpen, click),
      total_open: totalOpen,
      open_cost: ratioOf(spend, totalOpen),
      unique_ad: uniqueAd,
      unique_ad_cost: ratioOf(spend, uniqueAd),
      ad_rate: ratioOf(uniqueAd, click),
      ad_total: adTotal,
      ad_cost: ratioOf(spend, adTotal),
      ad_value: adValue,
      ad_value_per: ratioOf(adValue, adTotal),
      ad_roas: ratioOf(adValue, spend),
      ad_impr_d0: Number(p.adImpr0) || 0,
      unique_pay: uniquePay,
      unique_pay_cost: ratioOf(spend, uniquePay),
      pay_rate: ratioOf(uniquePay, click),
      pay_count: payCount,
      pay_cost: ratioOf(spend, payCount),
      pay_value: payValue,
      pay_value_per: ratioOf(payValue, payCount),
      pay_roas: ratioOf(payValue, spend),
      pay_count_d0: Number(p.payCount0) || 0,
      expected_spend: expected,
      billing_ratio: expected ? spend / expected : 0,
      incentive: Number(p.incentive) || 0,
      compensation_spend: compensation,
      comp_roas_d0: ratioOf(Number(p.adRev_0) || 0, netSpend),
      comp_roas: ratioOf(revenue, netSpend)
    };
    COHORT_DAYS.forEach(function (day) {
      var adRev = Number(p['adRev_' + day]) || 0;
      var payRev = Number(p['payRev_' + day]) || 0;
      out['ad_revenue_d' + day] = adRev;
      out['ad_roas_d' + day] = ratioOf(adRev, spend);
      out['pay_value_d' + day] = payRev;
      out['pay_roas_d' + day] = ratioOf(payRev, spend);
    });
    return out;
  }

  function deriveMaterial(p) {
    var out = derivePromo(p);
    var play = Number(p.play) || 0;
    var play2 = Number(p.play2) || 0;
    var play6 = Number(p.play6) || 0;
    var play25 = Number(p.play25) || 0;
    var play50 = Number(p.play50) || 0;
    var play75 = Number(p.play75) || 0;
    out.play_count = Math.round(play);
    out.play_2s = Math.round(play2);
    out.play_2s_rate = ratioOf(play2, play);
    out.play_6s = Math.round(play6);
    out.play_6s_rate = ratioOf(play6, play);
    out.play_p25 = Math.round(play25);
    out.play_p25_rate = ratioOf(play25, play);
    out.play_p50 = Math.round(play50);
    out.play_p50_rate = ratioOf(play50, play);
    out.play_p75 = Math.round(play75);
    out.play_p75_rate = ratioOf(play75, play);
    return out;
  }

  function deriveEfficiency(p) {
    var spend = Math.abs(Number(p.spend) || 0);
    var adRev0 = Number(p.adRev0) || 0;
    var payRev0 = Number(p.payRev0) || 0;
    var adValue = Number(p.adValue) || 0;
    var payValue = Number(p.payValue) || 0;
    var revenue = adValue + payValue;
    var adTotal = Number(p.adTotal) || 0;
    var expected = Number(p.expected) || 0;
    var billing = expected ? spend / expected : 0;
    var credit = (adTotal >= 300 && billing > 1.2) ? Math.max(0, spend - expected) : 0;
    var creditSpend = spend - credit;
    var newAd = Math.round(Number(p.newAd) || 0);
    var spendAd = Math.min(newAd, Math.round(Number(p.spendAd) || 0));
    return {
      collect_material_cnt: Math.round(Number(p.collect) || 0),
      upload_material_cnt: Math.round(Number(p.upload) || 0),
      new_ad_cnt: newAd,
      spend_ad_cnt: spendAd,
      no_spend_ad_cnt: newAd - spendAd,
      product_cnt: Math.round(Number(p.productCnt) || 0),
      active_account_cnt: Math.round(Number(p.activeAcc) || 0),
      spend: Number(p.spend) || 0,
      ad_revenue_d0: adRev0,
      ad_revenue_roas_d0: ratioOf(adRev0, spend),
      purchase_value_d0: payRev0,
      purchase_roas_d0: ratioOf(payRev0, spend),
      total_ad_impression_value: adValue,
      total_purchase_value: payValue,
      total_revenue: revenue,
      total_roas: ratioOf(revenue, spend),
      credit: credit,
      credit_spend: creditSpend,
      credit_roas_d0: ratioOf(adRev0 + payRev0, creditSpend),
      credit_roas: ratioOf(revenue, creditSpend)
    };
  }

  function sumPartBag(rows, bagKey) {
    var acc = {};
    rows.forEach(function (row) {
      var bag = row[bagKey];
      if (!bag) return;
      Object.keys(bag).forEach(function (key) {
        acc[key] = (acc[key] || 0) + (Number(bag[key]) || 0);
      });
    });
    return acc;
  }

  function sumPart(rows, key) {
    return rows.reduce(function (sum, row) {
      return sum + (Number(row.parts && row.parts[key]) || 0);
    }, 0);
  }

  function dateGrainOn(rows) {
    var dims = (rows[0] && rows[0].dims) || {};
    return DATE_GRAINS.some(function (name) { return Object.prototype.hasOwnProperty.call(dims, name); });
  }

  var ATTR_METRICS = { bid_strategy: 1, bid: 1 };

  function sameMetricValue(a, b) {
    if (typeof a === 'number' || typeof b === 'number') {
      if (!isFinite(a) && !isFinite(b)) return true;
      return a === b;
    }
    return a === b;
  }

  function uniformMetric(rows, metric) {
    if (!rows.length) return null;
    var first = rows[0][metric];
    for (var i = 1; i < rows.length; i += 1) {
      if (!sameMetricValue(rows[i][metric], first)) return null;
    }
    return first;
  }

  var MATERIAL_COUNT_KEYS = { collect_material_cnt: 1, upload_material_cnt: 1 };

  function materialCountHidden() {
    if (pageKey !== 'report-efficiency-tiktok' || !applied) return false;
    var dims = applied.dims || [];
    if (dims.indexOf('平台') >= 0 || dims.indexOf('产品') >= 0) return true;
    var filters = applied.filters || {};
    var platform = filters.platform;
    var product = filters.product_name;
    return !!((platform && platform.length) || (product && product.length));
  }

  function metricBlank(key) {
    return !!(key && MATERIAL_COUNT_KEYS[key] && materialCountHidden());
  }

  function aggregate(metric, rows) {
    if (metricBlank(metric)) return null;
    if (!rows.length) return 0;
    if ((pageKey === 'report-promo-tiktok' || pageKey === 'report-efficiency-tiktok' || pageKey === 'report-material-tiktok') && rows[0] && rows[0].parts) {
      if (ATTR_METRICS[metric]) return uniformMetric(rows, metric);
      var summed = sumPartBag(rows, 'parts');
      var derived = pageKey === 'report-efficiency-tiktok'
        ? deriveEfficiency(summed)
        : (pageKey === 'report-material-tiktok' ? deriveMaterial(summed) : derivePromo(summed));
      return derived[metric] || 0;
    }
    if (BALANCE_METRICS[metric] && dateGrainOn(rows)) {
      return rows.reduce(function (sum, row) { return sum + (Number(row[metric]) || 0); }, 0) / rows.length;
    }
    if (metric === 'ctr') {
      var impr = sumPart(rows, 'impr');
      return impr ? sumPart(rows, 'click') / impr : 0;
    }
    if (metric === 'cpc') {
      var click = sumPart(rows, 'click');
      return click ? Math.abs(sumPart(rows, 'spend')) / click : 0;
    }
    if (metric === 'cpm') {
      var impr2 = sumPart(rows, 'impr');
      return impr2 ? Math.abs(sumPart(rows, 'spend')) / impr2 * 1000 : 0;
    }
    if (metric === 'cvr') {
      var click2 = sumPart(rows, 'click');
      return click2 ? sumPart(rows, 'conv') / click2 : 0;
    }
    if (metric === 'cpa') {
      var conv = sumPart(rows, 'conv');
      return conv ? Math.abs(sumPart(rows, 'spend')) / conv : 0;
    }
    if (metric === 'roas' || metric === 'd0roas') {
      var spend = Math.abs(sumPart(rows, 'spend'));
      if (!spend) return 0;
      return metric === 'roas' ? sumPart(rows, 'revenue') / spend : sumPart(rows, 'd0') / spend;
    }
    if (metric === 'play3' || metric === 'finish' || metric === 'avgplay') {
      return rows.reduce(function (sum, row) { return sum + (Number(row[metric]) || 0); }, 0) / rows.length;
    }
    return rows.reduce(function (sum, row) { return sum + (Number(row[metric]) || 0); }, 0);
  }

  function formatPlain(num, digits) {
    var value = Number(num);
    var neg = value < 0;
    var abs = Math.abs(value);
    var text = digits == null ? String(Math.round(abs)) : abs.toFixed(digits);
    return neg ? '-' + text : text;
  }

  function formatMetric(key, raw) {
    if (metricBlank(key)) return ' - ';
    var col = COLUMN_MAP[key];
    if (raw == null || raw === '') return '—';
    if (col && col.kind === 'text') return String(raw);
    var num = Number(raw);
    if (!col || !isFinite(num)) return '—';
    if (col.kind === 'rate') return formatPlain(num * 100, 2) + '%';
    if (col.kind === 'money') return formatPlain(num, 2);
    if (col.kind === 'int') return formatPlain(num);
    return formatPlain(num, 2);
  }

  function filterNumber(key, raw) {
    var col = COLUMN_MAP[key];
    var num = Number(raw);
    if (col && col.kind === 'rate') return num * 100;
    return num;
  }

  function metricConds(key) {
    return (metricFilters[key] || []).filter(function (cond) {
      return cond && cond.op && cond.value !== '' && isFinite(Number(cond.value));
    }).slice(0, 1);
  }

  function matchCond(num, cond) {
    var n = Number(cond.value);
    if (!isFinite(num) || !isFinite(n)) return false;
    if (cond.op === 'gt') return num > n;
    if (cond.op === 'gte') return num >= n;
    if (cond.op === 'lt') return num < n;
    if (cond.op === 'lte') return num <= n;
    if (cond.op === 'eq') return Math.abs(num - n) < 1e-9;
    if (cond.op === 'neq') return Math.abs(num - n) >= 1e-9;
    return true;
  }

  function passMetricFilters(row) {
    for (var i = 0; i < columns.length; i += 1) {
      var key = columns[i];
      if (metricBlank(key)) continue;
      var conds = metricConds(key);
      if (!conds.length) continue;
      var num = filterNumber(key, row[key]);
      if (!matchCond(num, conds[0])) return false;
    }
    return true;
  }

  function sortValue(row, key) {
    if (String(key).indexOf('__delta_') === 0) {
      var metric = key.slice(8);
      if (metricBlank(metric)) return null;
      var base = row.compare ? row.compare[metric] : null;
      return deltaNumber(row[metric], base);
    }
    if (metricBlank(key)) return null;
    if (String(key).indexOf('__id_') === 0) return dimIdPart(key.slice(5), row.dims ? row.dims[key.slice(5)] : '');
    if (isSplitDim(key) && row.dims && Object.prototype.hasOwnProperty.call(row.dims, key)) return dimNamePart(key, row.dims[key]);
    if (row.dims && Object.prototype.hasOwnProperty.call(row.dims, key)) return row.dims[key];
    return row[key];
  }

  function compareValues(a, b) {
    if (typeof a === 'number' || typeof b === 'number') {
      var av = typeof a === 'number' ? a : NaN;
      var bv = typeof b === 'number' ? b : NaN;
      if (!isFinite(av) && !isFinite(bv)) return 0;
      if (!isFinite(av)) return 1;
      if (!isFinite(bv)) return -1;
      return av - bv;
    }
    return String(a == null ? '' : a).localeCompare(String(b == null ? '' : b), 'zh');
  }

  function sortRows(rows) {
    var specs = sortSpecs.filter(function (spec) { return spec && sortKeyVisible(spec.key); });
    if (!specs.length) specs = silentSort();
    if (!specs.length) return rows.slice();
    return rows.slice().sort(function (a, b) {
      for (var i = 0; i < specs.length; i += 1) {
        var spec = specs[i];
        var delta = compareValues(sortValue(a, spec.key), sortValue(b, spec.key));
        if (delta) return spec.dir === 'asc' ? delta : -delta;
      }
      return 0;
    });
  }

  function silentSort() {
    if (pageKey === 'report-promo-tiktok' || pageKey === 'report-efficiency-tiktok' || pageKey === 'report-material-tiktok') {
      var dims = (applied && applied.dims && applied.dims.length) ? applied.dims : (page.defaultDims || []);
      var grains = grainNames();
      for (var i = 0; i < dims.length; i += 1) {
        if (grains.indexOf(dims[i]) >= 0) return [{ key: dims[i], dir: 'desc', silent: true }];
      }
    }
    if (!columns.length) return [];
    return [{ key: columns[0], dir: 'desc', silent: true }];
  }

  function queryRows() {
    return sortRows(genRows().filter(passMetricFilters));
  }

  function heatColor(id) {
    for (var i = 0; i < HEAT_COLORS.length; i += 1) {
      if (HEAT_COLORS[i].id === id) return HEAT_COLORS[i];
    }
    return null;
  }

  function heatScale(rows) {
    var scale = {};
    columns.forEach(function (key) {
      if (!metricColors[key]) return;
      var min = Infinity;
      var max = -Infinity;
      rows.forEach(function (row) {
        var num = Number(row[key]);
        if (!isFinite(num)) return;
        if (num < min) min = num;
        if (num > max) max = num;
      });
      if (min !== Infinity) scale[key] = { min: min, max: max };
    });
    return scale;
  }

  function heatAttr(key, raw, scale) {
    var spec = heatColor(metricColors[key]);
    if (!spec || !scale[key]) return '';
    var num = Number(raw);
    if (!isFinite(num)) return '';
    var t = 1;
    if (scale[key].max > scale[key].min) t = (num - scale[key].min) / (scale[key].max - scale[key].min);
    t = Math.max(0, Math.min(1, t));
    return ' style="--heat-color:var(' + spec.token + ');--heat-amt:' + Math.round(18 + t * 62) + '%"';
  }

  function thSort(label, key) {
    var spec = null;
    sortSpecs.forEach(function (item) { if (item.key === key) spec = item; });
    var cls = 'th-sort' + (spec ? ' is-active' : '');
    return '<span class="' + cls + '"><span class="th-sort__label">' + escapeHtml(label) + '</span>' +
      '<span class="th-sort__icons">' +
        '<button type="button" class="th-sort__dir asc' + (spec && spec.dir === 'asc' ? ' is-on' : '') + '" data-sort-key="' + escapeHtml(key) + '" data-sort-dir="asc" aria-label="升序">' + SORT_ASC + '</button>' +
        '<button type="button" class="th-sort__dir desc' + (spec && spec.dir === 'desc' ? ' is-on' : '') + '" data-sort-key="' + escapeHtml(key) + '" data-sort-dir="desc" aria-label="降序">' + SORT_DESC + '</button>' +
      '</span></span>';
  }

  function metricTools(key) {
    var on = metricConds(key).length > 0;
    var color = heatColor(metricColors[key]);
    var dot = color ? '<i class="th-metric__dot" style="--heat-color:var(' + color.token + ')"></i>' : '';
    return '<div class="th-metric__bar">' +
      '<button type="button" class="th-metric__btn' + (on ? ' is-on' : '') + '" data-metric-filter="' + escapeHtml(key) + '" aria-label="筛选">' +
        '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 2.2h12.4c.3 0 .5.3.3.6L9.6 8.1v4.6c0 .3-.2.5-.5.6l-2.2.9c-.4.1-.7-.1-.7-.5V8.1L1.5 2.8c-.2-.3 0-.6.3-.6z" fill="currentColor"/></svg>' +
      '</button>' +
      '<button type="button" class="th-metric__btn' + (color ? ' is-on' : '') + '" data-metric-color="' + escapeHtml(key) + '" aria-label="色彩地图">' +
        '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.2" cy="8" r="1.15" fill="currentColor"/><circle cx="8" cy="8" r="1.15" fill="currentColor"/><circle cx="12.8" cy="8" r="1.15" fill="currentColor"/></svg>' +
        dot +
      '</button></div>';
  }

  var SPLIT_DIMS = {
    '广告账户': { name: '广告账户名称', id: '广告账户ID' },
    '推广系列': { name: '推广系列名称', id: '推广系列ID' },
    '广告组': { name: '广告组名称', id: '广告组ID' },
    '广告': { name: '广告名称', id: '广告ID' },
    '地区': { name: '地区名称', id: '地区代码' }
  };

  function dimId(name, value) {
    return (NAME_IDS[name] && NAME_IDS[name][value]) || '';
  }

  function dimNamePart(dim, value) {
    var text = value || '';
    if (dim === '地区') {
      var matched = String(text).match(/^(.*)\s+\(([^)]+)\)$/);
      return matched ? matched[1] : text;
    }
    if (dim === '素材' && MATERIAL_INDEX[text] && MATERIAL_INDEX[text].linked === false) return '-';
    return text;
  }

  function dimIdPart(dim, value) {
    if (dim === '地区') {
      var matched = String(value || '').match(/\(([^)]+)\)$/);
      return matched ? matched[1] : '';
    }
    return dimId(dim, value);
  }

  function splitSpec(name) {
    if (pageKey === 'report-material-tiktok' && name === '素材') return { name: '素材名称', thumb: '缩略图', id: '素材ID' };
    if (pageKey !== 'report-promo-tiktok' && pageKey !== 'report-material-tiktok') return null;
    if (name === '地区' && pageKey !== 'report-promo-tiktok') return null;
    return SPLIT_DIMS[name] || null;
  }

  function isSplitDim(name) {
    return !!splitSpec(name);
  }

  function summaryNameOnly(name) {
    return name === '广告账户' || name === '推广系列' || name === '广告组' || name === '广告' || name === '素材';
  }

  function expandDimCols(dims) {
    var cols = [];
    dims.forEach(function (name) {
      var split = splitSpec(name);
      if (!split) {
        cols.push({ key: name, label: name, kind: 'dim', dim: name, part: 'value' });
        return;
      }
      if (split.thumb) cols.push({ key: '__thumb_' + name, label: split.thumb, kind: 'dim', dim: name, part: 'thumb' });
      cols.push({ key: name, label: split.name, kind: 'dim', dim: name, part: 'name' });
      if (split.id) cols.push({ key: '__id_' + name, label: split.id, kind: 'dim', dim: name, part: 'id' });
    });
    return cols;
  }

  function dimCellText(col, value) {
    if (!col || col.part === 'thumb') return '';
    if (col.part === 'id') return dimIdPart(col.dim, value);
    if (col.part === 'name') return dimNamePart(col.dim, value);
    return value || '';
  }

  var THUMB_PLAY = '<span class="report-thumb__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86a1 1 0 0 0-1.5.86z"/></svg></span>';

  function materialMissing(name) {
    var meta = name && MATERIAL_INDEX[name];
    return !!(meta && meta.linked === false);
  }

  function materialThumbHtml(name) {
    if (!name) return '';
    if (materialMissing(name)) {
      return '<button class="report-thumb is-error" type="button" data-material-preview="' + escapeHtml(name) + '" aria-label="获取素材失败">' +
        '<img class="report-thumb__img" src="' + escapeHtml(MATERIAL_ERROR_SRC) + '" alt="">' +
      '</button>';
    }
    return '<button class="report-thumb" type="button" data-material-preview="' + escapeHtml(name) + '" aria-label="预览' + escapeHtml(name) + '">' +
      '<span class="report-thumb__preview" aria-hidden="true"></span>' + THUMB_PLAY + '</button>';
  }

  function formatDimText(name, value) {
    var id = dimId(name, value);
    if (!value) return '';
    return id ? value + ' (' + id + ')' : value;
  }

  function entityLabel(value) {
    var fields = ['广告账户', '推广系列', '广告组', '广告'];
    for (var i = 0; i < fields.length; i += 1) {
      if (dimId(fields[i], value)) return formatDimText(fields[i], value);
    }
    return String(value || '');
  }

  function formatDimHtml(name, value) {
    var id = dimId(name, value);
    if (!value) return '';
    if (!id) return escapeHtml(value);
    return '<span class="dim-pair"><span class="dim-pair__name">' + escapeHtml(value) + '</span><span class="dim-pair__id">' + escapeHtml(id) + '</span></span>';
  }

  function pivotWidth(tree) {
    var dims = (applied && applied.dims) || [];
    if (dims.indexOf('素材') >= 0) return tree ? 300 : 260;
    return tree ? 240 : 120;
  }

  function colWidth(key, kind, tree) {
    var storeKey = key === '__pivot' ? (tree ? '__pivot' : '__pivot_flat') : key;
    if (widthMap[storeKey]) return widthMap[storeKey];
    if (String(key).indexOf('__thumb_') === 0) return 72;
    if (key === '__pivot') return pivotWidth(tree);
    return kind === 'dim' ? 120 : 112;
  }

  function rememberWidths() {
    document.querySelectorAll('#tableColgroup col').forEach(function (col) {
      var key = col.getAttribute('data-col-key');
      var width = parseFloat(col.getAttribute('data-col-width'));
      if (key && isFinite(width) && width > 0) widthMap[key] = width;
    });
  }

  function layoutCols(display) {
    var widths = display.map(function (col) { return colWidth(col.key, col.kind, !!col.tree); });
    var floors = display.map(function (col) {
      if (col.part === 'thumb') return 72;
      if (col.key === '__pivot') return pivotWidth(!!col.tree);
      if (col.kind !== 'dim') return 112;
      return 120;
    });
    var dimN = dimCount(display);
    var freezeEnd = dimN - 1;
    if (frozenCount) {
      var seen = 0;
      for (var i = dimN; i < display.length; i += 1) {
        if (display[i].kind === 'metric') {
          if (seen >= frozenCount) break;
          seen += 1;
        }
        freezeEnd = i;
        var next = display[i + 1];
        if (seen >= frozenCount && (!next || next.kind === 'metric')) break;
      }
    }
    var offsets = {};
    var left = 0;
    display.forEach(function (col, idx) {
      if (idx <= freezeEnd) {
        offsets[col.key] = left;
        left += widths[idx];
      }
    });
    return { widths: widths, floors: floors, offsets: offsets, freezeEnd: freezeEnd };
  }

  function dimCount(display) {
    var n = 0;
    display.forEach(function (col) { if (col.kind === 'dim') n += 1; });
    return n;
  }

  function syncFreezeOffsets() {
    var cols = $('tableColgroup') ? $('tableColgroup').children : [];
    var widths = [];
    Array.prototype.forEach.call(cols, function (col) {
      var width = parseFloat(col.style.width);
      if (!isFinite(width)) width = parseFloat(col.getAttribute('data-col-width')) || 0;
      widths.push(width);
    });
    document.querySelectorAll('#dataTable [data-freeze]').forEach(function (cell) {
      var idx = Number(cell.getAttribute('data-freeze'));
      var left = 0;
      for (var i = 0; i < idx; i += 1) left += widths[i] || 0;
      cell.style.left = left + 'px';
    });
  }

  function bindResize(widths, floors) {
    var table = $('dataTable');
    if (!table || !window.ColResize) return;
    window.ColResize.enable(table, {
      includeLast: true,
      minWidth: 72,
      widths: widths,
      onLayout: function () { syncFreezeOffsets(); },
      onResize: function () { syncFreezeOffsets(); }
    });
    var cols = table.querySelectorAll('colgroup col');
    Array.prototype.forEach.call(cols, function (col, idx) {
      if (floors[idx]) col.setAttribute('data-col-min', String(floors[idx]));
    });
    syncFreezeOffsets();
    rememberWidths();
  }

  function paintTable(display, bodyHtml, footHtml, showEmpty) {
    var layout = layoutCols(display);
    var table = $('dataTable');
    table.style.width = '100%';
    table.style.minWidth = layout.widths.reduce(function (sum, width) { return sum + width; }, 0) + 'px';
    $('tableColgroup').innerHTML = display.map(function (col, idx) {
      var storeKey = col.key === '__pivot' ? (col.tree ? '__pivot' : '__pivot_flat') : col.key;
      return '<col data-col-key="' + escapeHtml(storeKey) + '" data-col-width="' + layout.floors[idx] + '" style="width:' + layout.widths[idx] + 'px" />';
    }).join('');
    $('tableHead').innerHTML =
      '<tr>' + display.map(function (col, idx) {
        var cls = [];
        var headMeta = COLUMN_MAP[col.key];
        if (col.kind !== 'dim' && !(headMeta && headMeta.kind === 'text')) cls.push('is-num');
        if (col.kind === 'delta') cls.push('col-change');
        if (idx <= layout.freezeEnd) cls.push('is-freeze');
        var freeze = idx <= layout.freezeEnd ? ' data-freeze="' + idx + '"' : '';
        var headLabel = col.part === 'thumb'
          ? '<span class="th-sort"><span class="th-sort__label">' + escapeHtml(col.label) + '</span></span>'
          : thSort(col.label, col.sortKey || col.key);
        return '<th class="' + cls.join(' ') + '"' + freeze + '>' + headLabel + '</th>';
      }).join('') + '</tr>' +
      '<tr class="metric-tool-row">' + display.map(function (col, idx) {
        var cls = ['metric-tool-cell'];
        if (idx <= layout.freezeEnd) cls.push('is-freeze');
        var freeze = idx <= layout.freezeEnd ? ' data-freeze="' + idx + '"' : '';
        var toolMeta = COLUMN_MAP[col.key];
        var inner = col.kind === 'metric' && !(toolMeta && toolMeta.kind === 'text') ? metricTools(col.key) : '';
        return '<td class="' + cls.join(' ') + '"' + freeze + '>' + inner + '</td>';
      }).join('') + '</tr>';
    $('tableBody').innerHTML = bodyHtml;
    $('tableFoot').innerHTML = footHtml;
    $('tableEmpty').hidden = !showEmpty;
    bindResize(layout.widths, layout.floors);
  }

  function compareOn() {
    return !!(applied && applied.compare && applied.compare !== 'none');
  }

  function sortKeyVisible(key) {
    if (applied && applied.dims && applied.dims.indexOf(key) >= 0) return true;
    if (String(key).indexOf('__id_') === 0 && applied && applied.dims && applied.dims.indexOf(key.slice(5)) >= 0) return true;
    if (columns.indexOf(key) >= 0) return true;
    return compareOn() && String(key).indexOf('__delta_') === 0 && columns.indexOf(key.slice(8)) >= 0;
  }

  function withDeltaCols(list) {
    columns.forEach(function (key) {
      list.push({ key: key, label: COLUMN_MAP[key].name, kind: 'metric' });
      if (compareOn() && !ATTR_METRICS[key]) list.push({ key: '__delta_' + key, label: '% 变化', kind: 'delta', metric: key });
    });
    return list;
  }

  function compareAggregate(metric, rows) {
    if (!rows.length || !rows[0].compareParts) return null;
    if (pageKey === 'report-material-tiktok') return deriveMaterial(sumPartBag(rows, 'compareParts'))[metric];
    if (pageKey === 'report-promo-tiktok') return derivePromo(sumPartBag(rows, 'compareParts'))[metric];
    if (pageKey === 'report-efficiency-tiktok') return deriveEfficiency(sumPartBag(rows, 'compareParts'))[metric];
    return null;
  }

  function deltaNumber(current, base) {
    var cur = Number(current);
    var prev = Number(base);
    if (!isFinite(cur) || !isFinite(prev) || Math.abs(prev) < 1e-9) return NaN;
    return (cur - prev) / Math.abs(prev) * 100;
  }

  function formatDelta(pct) {
    if (!isFinite(pct)) return '—';
    var body = formatPlain(Math.abs(pct), 2) + '%';
    if (pct > 0) return body + ' ↑';
    if (pct < 0) return '-' + body + ' ↓';
    return '0.00%';
  }

  function formatDeltaPlain(pct) {
    if (!isFinite(pct)) return '—';
    return Number(pct).toFixed(2) + '%';
  }

  function shiftedCompareDay(dayText) {
    var day = parseDay(dayText);
    var start = applied && applied.start ? startOfDay(applied.start) : null;
    if (!day || !start || !compareOn()) return '';
    var offset = Math.round((day.getTime() - start.getTime()) / 86400000);
    var span = compareSpan(applied.compare);
    if (!span) return '';
    return formatDay(addDays(span[0], offset));
  }

  function compareLabels(rows) {
    var day = '';
    var same = !!(rows && rows.length);
    (rows || []).forEach(function (row) {
      var value = row.dims && row.dims['按日'];
      if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) { same = false; return; }
      if (!day) day = value;
      else if (day !== value) same = false;
    });
    if (same && day) return { cur: day, cmp: shiftedCompareDay(day) };
    var span = compareOn() ? compareSpan(applied.compare) : null;
    return {
      cur: applied ? formatRangeText(applied.start, applied.end) : '',
      cmp: span ? formatRangeText(span[0], span[1]) : ''
    };
  }

  function compareTipAttr(metric, current, base, labels) {
    var pct = deltaNumber(current, base);
    var payload = {
      metric: COLUMN_MAP[metric] ? COLUMN_MAP[metric].name : metric,
      cmpDay: labels.cmp || '',
      curDay: labels.cur || '',
      cmpVal: isFinite(Number(base)) ? formatMetric(metric, base) : '—',
      curVal: formatMetric(metric, current),
      delta: formatDeltaPlain(pct),
      deltaNum: isFinite(pct) ? pct : null
    };
    return ' data-compare-tip="' + encodeURIComponent(JSON.stringify(payload)) + '"';
  }

  function deltaCellHtml(metric, current, base, freezeIndex, labels) {
    if (metricBlank(metric)) {
      var blankCls = ['is-num', 'col-change'];
      var blankFreeze = '';
      if (freezeIndex >= 0) {
        blankCls.push('is-freeze');
        blankFreeze = ' data-freeze="' + freezeIndex + '"';
      }
      return '<td class="' + blankCls.join(' ') + '"' + blankFreeze + '> - </td>';
    }
    var pct = deltaNumber(current, base);
    var cls = ['is-num', 'col-change'];
    var freeze = '';
    if (freezeIndex >= 0) {
      cls.push('is-freeze');
      freeze = ' data-freeze="' + freezeIndex + '"';
    }
    var tone = 'change-cell';
    if (isFinite(pct) && pct > 0) tone += ' is-up';
    else if (isFinite(pct) && pct < 0) tone += ' is-down';
    return '<td class="' + cls.join(' ') + '"' + freeze + '><span class="' + tone + '"' + compareTipAttr(metric, current, base, labels) + '>' + escapeHtml(formatDelta(pct)) + '</span></td>';
  }

  function cellHtml(key, raw, scale, freezeIndex) {
    if (metricBlank(key)) {
      var blankCls = ['is-num'];
      var blankFreeze = '';
      if (freezeIndex >= 0) {
        blankCls.push('is-freeze');
        blankFreeze = ' data-freeze="' + freezeIndex + '"';
      }
      return '<td class="' + blankCls.join(' ') + '"' + blankFreeze + '> - </td>';
    }
    var textCol = COLUMN_MAP[key] && COLUMN_MAP[key].kind === 'text';
    var cls = textCol ? [] : ['is-num'];
    var styles = [];
    var freeze = '';
    if (freezeIndex >= 0) {
      cls.push('is-freeze');
      freeze = ' data-freeze="' + freezeIndex + '"';
    }
    if (COLUMN_MAP[key] && COLUMN_MAP[key].kind === 'money' && Number(raw) < 0) cls.push('is-neg');
    var spec = scale ? heatColor(metricColors[key]) : null;
    var range = scale && scale[key];
    var num = Number(raw);
    if (spec && range && isFinite(num)) {
      var t = range.max > range.min ? (num - range.min) / (range.max - range.min) : 1;
      t = Math.max(0, Math.min(1, t));
      cls.push('metric-heat');
      styles.push('--heat-color:var(' + spec.token + ')');
      styles.push('--heat-amt:' + Math.round(18 + t * 62) + '%');
    }
    return '<td class="' + cls.join(' ') + '"' + freeze + (styles.length ? ' style="' + styles.join(';') + '"' : '') + '>' + escapeHtml(formatMetric(key, raw)) + '</td>';
  }

  function valueCell(col, current, base, scale, freezeIndex, labels) {
    if (col.kind === 'delta') return deltaCellHtml(col.metric, current, base, freezeIndex, labels);
    return cellHtml(col.key, current, scale, freezeIndex);
  }

  function renderTable() {
    rememberWidths();
    var table = $('dataTable');
    if (table) table.classList.remove('is-pivot');
    var dims = applied.dims.length ? applied.dims : ['按日'];
    var display = withDeltaCols(expandDimCols(dims));
    var rows = queryRows();
    var total = listTotal(rows.length);
    var start = (pageNo - 1) * pageSize;
    var pageRows = rows.slice(start, start + pageSize);
    var scale = heatScale(rows);
    var layoutPreview = layoutCols(display);
    var totalLabels = compareLabels(rows);
    var body = pageRows.map(function (row) {
      var labels = compareLabels([row]);
      return '<tr>' + display.map(function (col, idx) {
        var freezeIndex = idx <= layoutPreview.freezeEnd ? idx : -1;
        if (col.kind === 'dim') {
          var dimAttr = freezeIndex >= 0 ? ' data-freeze="' + freezeIndex + '"' : '';
          if (col.part === 'thumb') {
            var thumbCls = 'dim-thumb' + (freezeIndex >= 0 ? ' is-freeze' : '');
            return '<td class="' + thumbCls + '"' + dimAttr + '>' + materialThumbHtml(row.dims[col.dim] || '') + '</td>';
          }
          var dimCls = freezeIndex >= 0 ? ' class="is-freeze"' : '';
          var dimText = dimCellText(col, row.dims[col.dim] || '');
          var dimInner = col.part === 'value' ? formatDimHtml(col.dim, row.dims[col.dim] || '') : escapeHtml(dimText);
          return '<td' + dimCls + dimAttr + ' title="' + escapeHtml(dimText) + '">' + dimInner + '</td>';
        }
        var metric = col.kind === 'delta' ? col.metric : col.key;
        var base = row.compare ? row.compare[metric] : null;
        return valueCell(col, row[metric], base, scale, freezeIndex, labels);
      }).join('') + '</tr>';
    }).join('');
    var foot = '';
    var totalPlaced = false;
    if (rows.length) {
      foot = '<tr>' + display.map(function (col, idx) {
        var freezeIndex = idx <= layoutPreview.freezeEnd ? idx : -1;
        var freezeCls = freezeIndex >= 0 ? ' is-freeze' : '';
        var freezeAttr = freezeIndex >= 0 ? ' data-freeze="' + freezeIndex + '"' : '';
        if (col.kind === 'dim') {
          var totalText = '';
          if (!totalPlaced && col.part !== 'thumb') {
            totalText = '合计';
            totalPlaced = true;
          }
          return '<td class="' + freezeCls.trim() + '"' + freezeAttr + '>' + totalText + '</td>';
        }
        var metric = col.kind === 'delta' ? col.metric : col.key;
        return valueCell(col, aggregate(metric, rows), compareAggregate(metric, rows), null, freezeIndex, totalLabels);
      }).join('') + '</tr>';
    }
    paintTable(display, body, foot, !pageRows.length);
    UI.renderPagination({ containerId: 'pagination', total: total, page: pageNo, pageSize: pageSize });
    if (!pagerBound) {
      pagerBound = true;
      UI.bindPagination({
        containerId: 'pagination',
        getPage: function () { return pageNo; },
        getPageSize: function () { return pageSize; },
        getTotal: function () { return viewMode === 'pivot' ? pivotTotal : listTotal(queryRows().length); },
        onPageChange: function (next) { pageNo = next; render(); },
        onPageSizeChange: function (size) { pageSize = size; pageNo = 1; render(); }
      });
    }
  }

  function buildPivot(rows, dims) {
    function walk(list, depth, path) {
      if (depth >= dims.length) return [];
      var name = dims[depth];
      var order = [];
      var groups = {};
      list.forEach(function (row) {
        var label = row.dims[name];
        if (!groups[label]) {
          groups[label] = [];
          order.push(label);
        }
        groups[label].push(row);
      });
      return order.map(function (label) {
        var kidsRows = groups[label];
        var id = path.concat(label).join('\u0001');
        return {
          id: id,
          dim: name,
          label: label,
          rows: kidsRows,
          children: walk(kidsRows, depth + 1, path.concat(label))
        };
      });
    }
    return walk(rows, 0, []);
  }

  function flattenPivot(nodes, depth) {
    var list = [];
    nodes.forEach(function (node) {
      var open = !!pivotOpen[node.id];
      list.push({ node: node, depth: depth, open: open, branch: node.children.length > 0 });
      if (open && node.children.length) list = list.concat(flattenPivot(node.children, depth + 1));
    });
    return list;
  }

  function renderPivot() {
    rememberWidths();
    var table = $('dataTable');
    if (table) table.classList.add('is-pivot');
    var dims = applied.dims.length ? applied.dims : ['按日'];
    var rows = queryRows();
    var tree = dims.length > 1;
    var nodes = buildPivot(rows, dims);
    var total = nodes.length;
    var pages = Math.max(1, Math.ceil(total / pageSize));
    if (pageNo > pages) pageNo = pages;
    if (pageNo < 1) pageNo = 1;
    pivotTotal = total;
    var visible = flattenPivot(nodes.slice((pageNo - 1) * pageSize, pageNo * pageSize), 0);
    var dimSortKey = dims[0];
    sortSpecs.forEach(function (spec) {
      if (spec && dims.indexOf(spec.key) >= 0) dimSortKey = spec.key;
    });
    var pivotLabel = dims.map(function (name) {
      var spec = splitSpec(name);
      return spec ? spec.name : name;
    }).join(' / ');
    var pivotCols = [{ key: '__pivot', label: pivotLabel, kind: 'dim', sortKey: dimSortKey, tree: tree }];
    dims.forEach(function (name) {
      var spec = splitSpec(name);
      if (!spec || !spec.id || summaryNameOnly(name)) return;
      pivotCols.push({ key: '__id_' + name, label: spec.id, kind: 'dim', dim: name, part: 'id' });
    });
    var display = withDeltaCols(pivotCols);
    var scaleRows = [];
    function collect(list) {
      list.forEach(function (node) {
        var fake = {};
        columns.forEach(function (key) { fake[key] = aggregate(key, node.rows); });
        scaleRows.push(fake);
        collect(node.children);
      });
    }
    collect(nodes);
    var scale = heatScale(scaleRows);
    var layoutPreview = layoutCols(display);
    var totalLabels = compareLabels(rows);
    var body = visible.map(function (item) {
      var labels = compareLabels(item.node.rows);
      return '<tr>' + display.map(function (col, idx) {
        var freezeIndex = idx <= layoutPreview.freezeEnd ? idx : -1;
        if (col.kind === 'dim' && col.part === 'id') {
          var idText = '';
          var idSame = true;
          item.node.rows.forEach(function (row) {
            var nextId = dimIdPart(col.dim, row.dims[col.dim]);
            if (!idText) idText = nextId;
            else if (idText !== nextId) idSame = false;
          });
          if (!idSame) idText = '';
          var idCls = freezeIndex >= 0 ? ' class="is-freeze"' : '';
          var idAttr = freezeIndex >= 0 ? ' data-freeze="' + freezeIndex + '"' : '';
          return '<td' + idCls + idAttr + ' title="' + escapeHtml(idText) + '">' + escapeHtml(idText) + '</td>';
        }
        if (col.kind === 'dim') {
          var pivotText = dimNamePart(item.node.dim, item.node.label);
          var text = '<span class="pivot-cell__text">' + escapeHtml(pivotText) + '</span>';
          var inner = '<span class="pivot-cell">' + text + '</span>';
          if (tree) {
            var toggle = item.branch
              ? '<button class="pivot-toggle' + (item.open ? ' is-open' : '') + '" type="button" data-pivot="' + escapeHtml(item.node.id) + '" aria-label="' + (item.open ? '收起' : '展开') + '"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4.2 2.4L8.2 6 4.2 9.6"/></svg></button>'
              : '<span class="pivot-toggle pivot-toggle--leaf" aria-hidden="true"></span>';
            inner = '<span class="pivot-cell" style="padding-left:' + (item.depth * 16) + 'px">' + toggle + text + '</span>';
          }
          return '<td class="is-freeze" data-freeze="0" title="' + escapeHtml(pivotText) + '">' + inner + '</td>';
        }
        var metric = col.kind === 'delta' ? col.metric : col.key;
        return valueCell(col, aggregate(metric, item.node.rows), compareAggregate(metric, item.node.rows), scale, freezeIndex, labels);
      }).join('') + '</tr>';
    }).join('');
    var foot = '';
    if (rows.length) {
      foot = '<tr>' + display.map(function (col, idx) {
        var freezeIndex = idx <= layoutPreview.freezeEnd ? idx : -1;
        if (col.kind === 'dim') {
          var footCls = freezeIndex >= 0 ? ' class="is-freeze"' : '';
          var footAttr = freezeIndex >= 0 ? ' data-freeze="' + freezeIndex + '"' : '';
          return '<td' + footCls + footAttr + '>' + (idx === 0 ? '合计' : '') + '</td>';
        }
        var metric = col.kind === 'delta' ? col.metric : col.key;
        return valueCell(col, aggregate(metric, rows), compareAggregate(metric, rows), null, freezeIndex, totalLabels);
      }).join('') + '</tr>';
    }
    paintTable(display, body, foot, !rows.length);
    UI.renderPagination({ containerId: 'pagination', total: total, page: pageNo, pageSize: pageSize });
  }

  function grainNames() {
    return DATE_GRAINS.filter(function (name) { return page.dimensions.indexOf(name) >= 0; });
  }

  function grainsIn(dims) {
    return grainNames().filter(function (name) { return dims.indexOf(name) >= 0; });
  }

  function grainHintText() {
    var names = grainNames();
    if (names.length < 2) return names.join('');
    return names.slice(0, -1).join('、') + '或' + names[names.length - 1];
  }

  function chartHint() {
    var dims = applied.dims || [];
    var grains = grainsIn(dims);
    var grainText = grainHintText();
    if (grains.length > 1) return '折线图只能选择一个日期维度（' + grainText + '）';
    if (dims.length > 2) return '图表最多支持两个维度';
    if (dims.length === 2 && !grains.length) return '两个维度时，其中一个必须为' + grainText;
    return '图表最多支持两个维度';
  }

  function chartReady() {
    var dims = applied.dims || [];
    var grains = grainsIn(dims);
    if (grains.length > 1) return false;
    if (dims.length > 2) return false;
    if (dims.length === 2 && !grains.length) return false;
    return true;
  }

  function chartXGrain(dims) {
    var grains = grainsIn(dims);
    return grains.length === 1 ? grains[0] : '按日';
  }

  function breakDim(dims) {
    var grains = grainNames();
    for (var i = 0; i < dims.length; i += 1) {
      if (grains.indexOf(dims[i]) < 0) return dims[i];
    }
    return '';
  }

  function ensureChartMetrics() {
    var before = chartMetrics.join('\u0001');
    if (!chartMetricsReady) {
      chartMetrics = columns.filter(function (key) { return !ATTR_METRICS[key]; }).slice(0, 2);
      chartMetricsReady = true;
    } else {
      var prev = chartMetrics.slice();
      var chartCols = columns.filter(function (key) { return !ATTR_METRICS[key]; });
      var next = prev.filter(function (key) { return chartCols.indexOf(key) >= 0; }).slice(0, 2);
      if (!next.length && prev.length && chartCols.length) next = chartCols.slice(0, 2);
      chartMetrics = next;
    }
    if (chartApi && before !== chartMetrics.join('\u0001')) chartApi.render();
  }

  function breakFilterOn(dim) {
    if (!dim || !applied) return false;
    var on = false;
    page.filters.forEach(function (item) {
      if (item.field !== dim || item.type !== 'multi') return;
      var value = (applied.filters || {})[item.key];
      if (value && value.length) on = true;
    });
    return on;
  }

  function syncChartSeries(series, scope, filtered) {
    if (chartSeriesScope !== scope) {
      chartSeriesScope = scope;
      chartSeriesOn = {};
      var breaks = series.filter(function (item) { return !item.hidden; });
      breaks.forEach(function (item, index) {
        chartSeriesOn[item.key] = !!filtered || breaks.length <= 6 || index < 5;
      });
    }
    series.forEach(function (item) {
      if (item.hidden) chartSeriesOn[item.key] = true;
      else if (chartSeriesOn[item.key] == null) chartSeriesOn[item.key] = false;
    });
  }

  function seriesPlatform(dim, value) {
    if (dim !== '产品') return '';
    var product = productByName(value);
    return product ? product.platform : '';
  }

  function axisTickText(grain, value) {
    var text = String(value || '');
    if (grain === '按日' && /^\d{4}-\d{2}-\d{2}$/.test(text)) return text.slice(5);
    if (grain === '按年') return text.slice(0, 4);
    if (grain === '按月' && text.indexOf('~') >= 0) return text.slice(0, 7);
    if ((grain === '按周' || text.indexOf('~') >= 0) && text.length >= 10) return text.slice(5, 10);
    if (grain === '分时' && text.length > 5) return text.slice(5);
    return text.length > 16 ? text.slice(0, 16) : text;
  }

  function formatAxisTick(metric, value) {
    var col = COLUMN_MAP[metric];
    if (!col || !isFinite(value)) return '';
    if (Math.abs(value) < 1e-6) return col.kind === 'rate' ? '0%' : '0';
    if (col.kind === 'rate') {
      var pct = value * 100;
      var body = Math.abs(pct - Math.round(pct)) < 0.05 ? String(Math.round(pct)) : pct.toFixed(1);
      return body + '%';
    }
    var abs = Math.abs(value);
    var sign = value < 0 ? '-' : '';
    if (abs >= 100000000) return sign + (abs / 100000000).toFixed(1) + '亿';
    if (abs >= 10000) return sign + (abs / 10000).toFixed(abs >= 100000 ? 0 : 1) + '万';
    if (col.kind === 'int' || abs >= 100) return sign + String(Math.round(abs));
    return sign + abs.toFixed(1);
  }

  function niceChartMax(max) {
    if (!isFinite(max) || max <= 0) return 1;
    var pow = Math.pow(10, Math.floor(Math.log10(max)));
    var n = max / pow;
    var nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return nice * pow;
  }

  function hideChartTip() {
    var tip = $('chartTip');
    if (!tip) return;
    tip.hidden = true;
    document.querySelectorAll('.board-chart__guide').forEach(function (node) { node.remove(); });
  }

  function showChartHover(svg, clientX, clientY) {
    var metric = svg.getAttribute('data-chart-metric');
    var lines = ((chartModel.metricLines || {})[metric] || []).filter(function (line) {
      return !!chartSeriesOn[line.key];
    });
    var pad = (svg.getAttribute('data-pad') || '52,12,12,28').split(',').map(Number);
    var rect = svg.getBoundingClientRect();
    var viewW = svg.viewBox.baseVal.width || rect.width;
    var viewH = svg.viewBox.baseVal.height || rect.height;
    var x = ((clientX - rect.left) / Math.max(rect.width, 1)) * viewW;
    var plotL = pad[0];
    var plotR = viewW - pad[1];
    var plotW = Math.max(plotR - plotL, 1);
    var days = chartModel.xOrder || [];
    var ratio = Math.min(1, Math.max(0, (x - plotL) / plotW));
    var index = days.length <= 1 ? 0 : Math.round(ratio * (days.length - 1));
    var xPos = days.length <= 1 ? plotL + plotW / 2 : plotL + plotW * index / (days.length - 1);
    var yMax = Number(svg.getAttribute('data-ymax')) || 1;
    var plotT = pad[2];
    var plotH = viewH - pad[2] - pad[3];
    var old = svg.querySelector('.board-chart__guide');
    if (old) old.remove();
    var guide = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    guide.setAttribute('class', 'board-chart__guide');
    guide.setAttribute('pointer-events', 'none');
    var rule = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    rule.setAttribute('x1', xPos);
    rule.setAttribute('x2', xPos);
    rule.setAttribute('y1', plotT);
    rule.setAttribute('y2', plotT + plotH);
    rule.setAttribute('stroke', '#C9CDD4');
    rule.setAttribute('stroke-dasharray', '3 3');
    guide.appendChild(rule);
    lines.forEach(function (line) {
      if (!isFinite(line.values[index])) return;
      var dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      var y = plotT + plotH * (1 - line.values[index] / yMax);
      dot.setAttribute('cx', xPos);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', 3.5);
      dot.setAttribute('fill', line.color);
      guide.appendChild(dot);
    });
    svg.appendChild(guide);
    var tip = $('chartTip');
    var metricName = COLUMN_MAP[metric] ? COLUMN_MAP[metric].name : metric;
    tip.innerHTML = '<div class="chart-tip__title">' + escapeHtml(String(days[index] || '')) + '</div>' + lines.map(function (line) {
      var label = line.platform ? (line.platform + ' ' + line.name) : (line.name || metricName);
      return '<div class="chart-tip__row"><span class="chart-tip__name"><i class="chart-tip__dot" style="background:' + line.color + '"></i><span>' +
        escapeHtml(label) + '</span></span><span class="chart-tip__val">' + escapeHtml(formatMetric(metric, line.values[index])) + '</span></div>';
    }).join('');
    tip.hidden = false;
    var tipRect = tip.getBoundingClientRect();
    var left = clientX + 12;
    var top = clientY + 12;
    if (left + tipRect.width > window.innerWidth - 8) left = clientX - tipRect.width - 12;
    if (top + tipRect.height > window.innerHeight - 8) top = clientY - tipRect.height - 12;
    if (left < 8) left = 8;
    if (top < 8) top = 8;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function showChartHint() {
    hideChartTip();
    chartModel = null;
    $('chartPlots').innerHTML = '<div class="board-chart__empty">' + escapeHtml(chartHint()) + '</div>';
    $('chartLegendDim').textContent = '';
    $('chartLegendList').innerHTML = '';
    var search = $('chartLegendSearchWrap');
    if (search) search.hidden = true;
  }

  function renderChart() {
    ensureChartMetrics();
    hideChartTip();
    if (!chartReady()) {
      showChartHint();
      return;
    }
    var host = $('chartPlots');
    var title = $('chartLegendDim');
    var list = $('chartLegendList');
    var search = $('chartLegendSearchWrap');
    if (!chartMetrics.length) {
      chartModel = null;
      host.innerHTML = '<div class="board-chart__empty">请选择指标</div>';
      title.textContent = '';
      list.innerHTML = '';
      if (search) search.hidden = true;
      return;
    }
    var dims = applied.dims || [];
    var xDim = chartXGrain(dims);
    var other = breakDim(dims);
    var chartDims = other ? [xDim, other] : [xDim];
    var rows = genRows(chartDims, true).filter(passMetricFilters);
    var xOrder = dimValueList(xDim, applied.start, applied.end);
    var series = [];
    if (!other) {
      series.push({ key: '__all', name: '', platform: '', hidden: true });
    } else {
      var present = {};
      rows.forEach(function (row) {
        if (row.dims[other] != null) present[row.dims[other]] = 1;
      });
      var ordered = dimValueList(other, applied.start, applied.end).filter(function (name) { return present[name]; });
      Object.keys(present).forEach(function (name) {
        if (ordered.indexOf(name) < 0) ordered.push(name);
      });
      ordered.forEach(function (name) {
        series.push({
          key: name,
          name: (summaryNameOnly(other) || isSplitDim(other)) ? dimNamePart(other, name) : formatDimText(other, name),
          platform: seriesPlatform(other, name),
          hidden: false
        });
      });
    }
    var filtered = breakFilterOn(other);
    var scope = xDim + '|' + (other || '') + '|' + (filtered ? '1' : '0') + '|' + series.map(function (item) { return item.key; }).join('\u0001');
    syncChartSeries(series, scope, filtered);
    series.forEach(function (item, index) {
      item.color = 'var(' + CHART_COLORS[index % CHART_COLORS.length] + ')';
    });
    var bucket = {};
    rows.forEach(function (row) {
      var x = row.dims[xDim];
      var key = other ? row.dims[other] : '__all';
      var id = key + '\u0001' + x;
      if (!bucket[id]) bucket[id] = [];
      bucket[id].push(row);
    });
    title.textContent = other || '';
    var legendSeries = series.filter(function (item) { return !item.hidden; });
    if (search) search.hidden = !legendSeries.length;
    var kw = legendQuery.trim().toLowerCase();
    var shown = legendSeries.filter(function (item) {
      if (!kw) return true;
      return item.name.toLowerCase().indexOf(kw) >= 0 || String(item.platform || '').toLowerCase().indexOf(kw) >= 0 || String(item.key).toLowerCase().indexOf(kw) >= 0;
    });
    if (!legendSeries.length) list.innerHTML = '';
    else if (!shown.length) list.innerHTML = '<div class="chart-legend__empty">暂无匹配</div>';
    else {
      list.innerHTML = shown.map(function (item) {
        var on = !!chartSeriesOn[item.key];
        var icon = item.platform ? productIconHtml(item.platform) : '';
        return '<button class="chart-legend__item' + (on ? ' is-on' : '') + '" type="button" data-series="' + escapeHtml(item.key) + '" title="' + escapeHtml(item.name) + '" style="--legend-color:' + item.color + '">' +
          '<span class="chart-legend__check"></span>' + icon +
          '<span class="chart-legend__name">' + escapeHtml(item.name) + '</span></button>';
      }).join('');
    }
    var metricLines = {};
    chartMetrics.forEach(function (metric) {
      metricLines[metric] = series.map(function (item) {
        return {
          key: item.key,
          name: item.name,
          platform: item.platform,
          color: item.color,
          hidden: item.hidden,
          values: xOrder.map(function (x) {
            var pack = bucket[item.key + '\u0001' + x] || [];
            return pack.length ? aggregate(metric, pack) : 0;
          }),
          rows: xOrder.reduce(function (all, x) {
            return all.concat(bucket[item.key + '\u0001' + x] || []);
          }, [])
        };
      });
    });
    chartModel = { xDim: xDim, xOrder: xOrder, metricLines: metricLines };
    var width = Math.max((host.clientWidth || 640) - 8, 360);
    host.innerHTML = chartMetrics.map(function (metric) {
      var lines = metricLines[metric].filter(function (line) { return !!chartSeriesOn[line.key]; });
      var summaryRows = [];
      lines.forEach(function (line) { summaryRows = summaryRows.concat(line.rows); });
      var summary = summaryRows.length ? aggregate(metric, summaryRows) : NaN;
      var deltaHtml = '';
      if (metricBlank(metric)) {
        if (compareOn()) deltaHtml = '<span class="change-cell"> - </span>';
      } else if (compareOn() && summaryRows.length) {
        var delta = deltaNumber(summary, compareAggregate(metric, summaryRows));
        deltaHtml = '<span class="' + (isFinite(delta) && delta > 0 ? 'change-cell is-up' : (isFinite(delta) && delta < 0 ? 'change-cell is-down' : 'change-cell')) + '">' + escapeHtml(formatDelta(delta)) + '</span>';
      }
      return '<section class="board-chart__plot" data-metric="' + escapeHtml(metric) + '"><div class="board-chart__plot-head"><span class="board-chart__plot-name">' +
        escapeHtml(COLUMN_MAP[metric].name) + '</span><span class="board-chart__plot-value">' + escapeHtml(formatMetric(metric, summary)) +
        '</span>' + deltaHtml + '</div>' + drawPlot(metric, xOrder, lines, width, xDim) + '</section>';
    }).join('');
  }

  function drawPlot(metric, xOrder, lines, width, grain) {
    var height = 200;
    var left = 52;
    var right = 12;
    var top = 12;
    var bottom = 28;
    var plotW = Math.max(width - left - right, 40);
    var plotH = Math.max(height - top - bottom, 40);
    var max = 0;
    lines.forEach(function (line) {
      line.values.forEach(function (value) {
        if (isFinite(value) && value > max) max = value;
      });
    });
    var yMax = niceChartMax(max);
    var grid = '';
    for (var tick = 0; tick <= 4; tick += 1) {
      var val = yMax * (4 - tick) / 4;
      var y = top + plotH * tick / 4;
      grid += '<line x1="' + left + '" y1="' + y + '" x2="' + (left + plotW) + '" y2="' + y + '" stroke="#E5E6EB" stroke-width="1"/>';
      grid += '<text x="' + (left - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="#86909C" font-size="12">' + escapeHtml(formatAxisTick(metric, val)) + '</text>';
    }
    function xAt(index) {
      if (xOrder.length <= 1) return left + plotW / 2;
      return left + plotW * index / (xOrder.length - 1);
    }
    function yAt(value) {
      return top + plotH * (1 - (isFinite(value) ? value : 0) / yMax);
    }
    var paths = lines.map(function (line) {
      if (line.values.length < 2 || metricBlank(metric)) return '';
      if (!line.values.some(function (value) { return isFinite(value); })) return '';
      var d = line.values.map(function (value, index) {
        return (index === 0 ? 'M' : 'L') + xAt(index).toFixed(1) + ' ' + yAt(value).toFixed(1);
      }).join(' ');
      return '<path d="' + d + '" fill="none" stroke="' + line.color + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>';
    }).join('');
    var step = xOrder.length <= 8 ? 1 : Math.ceil(xOrder.length / 7);
    var labels = '';
    xOrder.forEach(function (value, index) {
      if (index % step && index !== xOrder.length - 1) return;
      var anchor = index === 0 ? 'start' : (index === xOrder.length - 1 ? 'end' : 'middle');
      labels += '<text x="' + xAt(index) + '" y="' + (height - 8) + '" text-anchor="' + anchor + '" fill="#86909C" font-size="12">' + escapeHtml(axisTickText(grain, value)) + '</text>';
    });
    return '<svg class="board-chart__svg" viewBox="0 0 ' + width + ' ' + height + '" data-chart-metric="' + escapeHtml(metric) + '" data-ymax="' + yMax + '" data-pad="' + left + ',' + right + ',' + top + ',' + bottom + '">' +
      grid + paths + labels +
      '<rect class="board-chart__hit" x="' + left + '" y="' + top + '" width="' + plotW + '" height="' + plotH + '" fill="transparent"></rect></svg>';
  }

  function syncView() {
    var chart = viewMode === 'chart';
    var pivot = viewMode === 'pivot';
    $('tableViewBtn').classList.toggle('is-active', viewMode === 'table');
    $('pivotViewBtn').classList.toggle('is-active', pivot);
    $('chartViewBtn').classList.toggle('is-active', chart);
    $('tableViewBtn').setAttribute('aria-pressed', viewMode === 'table' ? 'true' : 'false');
    $('pivotViewBtn').setAttribute('aria-pressed', pivot ? 'true' : 'false');
    $('chartViewBtn').disabled = false;
    $('chartViewBtn').setAttribute('aria-pressed', chart ? 'true' : 'false');
    $('tableShell').hidden = chart;
    $('pagination').hidden = chart;
    $('boardChart').hidden = !chart;
  }

  function ensureCompareTip() {
    var tip = $('compareTip');
    if (tip) return tip;
    tip = document.createElement('div');
    tip.id = 'compareTip';
    tip.className = 'compare-tip';
    tip.hidden = true;
    tip.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tip);
    return tip;
  }

  function hideCompareTip() {
    var tip = $('compareTip');
    if (!tip) return;
    tip.hidden = true;
    tip.setAttribute('aria-hidden', 'true');
  }

  function showCompareTip(anchor, payload) {
    var tip = ensureCompareTip();
    var deltaValCls = 'compare-tip__val';
    if (isFinite(payload.deltaNum)) {
      if (payload.deltaNum > 0) deltaValCls += ' is-up';
      else if (payload.deltaNum < 0) deltaValCls += ' is-down';
    }
    tip.innerHTML =
      '<div class="compare-tip__title">' + escapeHtml(payload.metric || '') + '</div>' +
      '<div class="compare-tip__row compare-tip__row--muted">' +
        '<span class="compare-tip__label">' + escapeHtml(payload.cmpDay) + '</span>' +
        '<span class="compare-tip__val">' + escapeHtml(payload.cmpVal) + '</span>' +
      '</div>' +
      '<div class="compare-tip__row compare-tip__row--strong">' +
        '<span class="compare-tip__label">' + escapeHtml(payload.curDay) + '</span>' +
        '<span class="compare-tip__val">' + escapeHtml(payload.curVal) + '</span>' +
      '</div>' +
      '<div class="compare-tip__row">' +
        '<span class="compare-tip__label compare-tip__label--muted">%变更</span>' +
        '<span class="' + deltaValCls + '">' + escapeHtml(payload.delta) + '</span>' +
      '</div>';
    tip.hidden = false;
    tip.setAttribute('aria-hidden', 'false');
    var rect = anchor.getBoundingClientRect();
    var tipRect = tip.getBoundingClientRect();
    var left = rect.left + rect.width / 2 - tipRect.width / 2;
    var top = rect.top - tipRect.height - 8;
    if (left < 8) left = 8;
    if (left + tipRect.width > window.innerWidth - 8) left = window.innerWidth - tipRect.width - 8;
    if (top < 8) top = rect.bottom + 8;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function hideMaterialPreview() {
    var pop = $('materialPreview');
    if (!pop) return;
    pop.hidden = true;
    pop.setAttribute('aria-hidden', 'true');
  }

  function showMaterialPreview(name, anchor) {
    var pop = $('materialPreview');
    if (!pop || !anchor || !name) return;
    var missing = materialMissing(name);
    var media = $('materialPreviewMedia');
    if (media) {
      media.classList.toggle('is-error', missing);
      media.innerHTML = missing
        ? '<img src="' + escapeHtml(MATERIAL_ERROR_SRC) + '" alt="">'
        : THUMB_PLAY;
    }
    pop.hidden = false;
    pop.setAttribute('aria-hidden', 'false');
    var rect = anchor.getBoundingClientRect();
    var popW = 280;
    var popH = pop.offsetHeight || 520;
    var left = rect.right + 12;
    var top = rect.top;
    if (left + popW > window.innerWidth - 16) left = rect.left - popW - 12;
    if (top + popH > window.innerHeight - 16) top = window.innerHeight - popH - 16;
    if (top < 16) top = 16;
    if (left < 16) left = 16;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function render() {
    closeMetricPop();
    hideCompareTip();
    hideMaterialPreview();
    syncView();
    if (viewMode === 'chart') renderChart();
    else if (viewMode === 'pivot') renderPivot();
    else renderTable();
  }

  function applyQuery(message) {
    var dims = dimSelected.slice();
    if (!dims.length) {
      dims = ['按日'];
      dimSelected.splice(0, dimSelected.length);
      dims.forEach(function (name) { dimSelected.push(name); });
      if (dimApi) dimApi.render();
    }
    var compareOn = visibleFilters.indexOf('comparison') >= 0 && compareValue && compareValue !== 'none';
    applied = {
      dims: dims,
      start: dateApi ? dateApi.getStart() : addDays(new Date(), -6),
      end: dateApi ? dateApi.getEnd() : new Date(),
      compare: compareOn ? compareValue : 'none',
      filters: JSON.parse(JSON.stringify(draftFilters))
    };
    pageNo = 1;
    pivotOpen = {};
    render();
    stampUpdated();
    if (message) UI.showToast(message);
  }

  function loadPresets() {
    try {
      var raw = sessionStorage.getItem('delivery-report-cols:' + pageKey);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) columnPresets = parsed.items;
      if (parsed && parsed.seq) presetSeq = parsed.seq;
    } catch (err) { /* ignore */ }
  }

  function savePresets() {
    try {
      sessionStorage.setItem('delivery-report-cols:' + pageKey, JSON.stringify({ items: columnPresets, seq: presetSeq }));
    } catch (err) { /* ignore */ }
  }

  function findPreset(id) {
    for (var i = 0; i < columnPresets.length; i += 1) {
      if (columnPresets[i].id === id) return columnPresets[i];
    }
    return null;
  }

  function presetNameExists(name, excludeId) {
    var text = String(name || '').trim();
    if (!text || text === '默认列') return text === '默认列';
    return columnPresets.some(function (item) { return item.name === text && item.id !== excludeId; });
  }

  function normalizeKeys(keys) {
    var seen = {};
    var list = [];
    (keys || []).forEach(function (key) {
      if (!key || seen[key] || !COLUMN_MAP[key]) return;
      seen[key] = 1;
      list.push(key);
    });
    return list;
  }

  function applyColumns(keys, freeze, presetId) {
    columns = normalizeKeys(keys);
    if (!columns.length) columns = page.defaultKeys.slice();
    frozenCount = Math.max(0, Math.min(freeze || 0, columns.length));
    activePresetId = presetId || 'default';
    pageNo = 1;
    renderPresetMenu();
    render();
  }

  function renderPresetMenu() {
    var menu = $('presetMenu');
    if (!menu) return;
    var editIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>';
    var delIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/></svg>';
    var html = '<div class="preset-menu__title">常用列</div><div class="preset-menu__list">';
    columnPresets.forEach(function (item) {
      html += '<div class="preset-menu__item"><button class="preset-menu__name" type="button" data-preset-apply="' + escapeHtml(item.id) + '">' + escapeHtml(item.name) + '</button>' +
        '<span class="preset-menu__actions"><button class="preset-menu__action" type="button" data-preset-edit="' + escapeHtml(item.id) + '" aria-label="编辑">' + editIcon + '</button>' +
        '<button class="preset-menu__action" type="button" data-preset-delete="' + escapeHtml(item.id) + '" aria-label="删除">' + delIcon + '</button></span></div>';
    });
    html += '</div><button class="preset-menu__footer" type="button" data-preset-open-modal>自定义列</button>';
    menu.innerHTML = html;
  }

  function renderMetricModal() {
    var kw = ($('metricSearch').value || '').trim().toLowerCase();
    var grouped = {};
    GROUPS.forEach(function (group) { grouped[group] = []; });
    page.columns.forEach(function (col) {
      if (kw && col.name.toLowerCase().indexOf(kw) < 0 && col.key.toLowerCase().indexOf(kw) < 0) return;
      grouped[col.group].push(col);
    });
    var visibleGroups = GROUPS.filter(function (group) { return grouped[group].length; });
    if (visibleGroups.indexOf(metricCat) < 0) metricCat = visibleGroups[0] || '';
    $('metricCats').innerHTML = visibleGroups.map(function (group) {
      return '<button class="metric-cat' + (group === metricCat ? ' is-active' : '') + '" type="button" data-group="' + escapeHtml(group) + '">' + escapeHtml(group) + '</button>';
    }).join('') || '<div class="chart-legend__empty">无匹配</div>';
    $('metricOptions').innerHTML = visibleGroups.map(function (group) {
      var cols = grouped[group];
      var checkedCount = cols.filter(function (col) { return columnDraft.indexOf(col.key) >= 0; }).length;
      var allOn = cols.length > 0 && checkedCount === cols.length;
      return '<section class="metric-group" id="metricGroup-' + group + '" data-group="' + escapeHtml(group) + '">' +
        '<div class="metric-group__head"><input class="metric-check" type="checkbox" data-group-check="' + escapeHtml(group) + '"' + (allOn ? ' checked' : '') + ' /><span>' + escapeHtml(group) + '</span></div>' +
        '<div class="metric-group__grid">' + cols.map(function (col) {
          var on = columnDraft.indexOf(col.key) >= 0;
          var tip = col.tip ? ' data-tip="' + escapeHtml(col.tip) + '"' : '';
          return '<label class="metric-option"><input class="metric-check" type="checkbox" value="' + col.key + '"' + (on ? ' checked' : '') + ' /><span class="metric-option__name"' + tip + '>' + escapeHtml(col.name) + '</span></label>';
        }).join('') + '</div></section>';
    }).join('') || '<div class="chart-legend__empty">无匹配指标</div>';
    $('metricOptions').querySelectorAll('[data-group-check]').forEach(function (input) {
      var group = input.getAttribute('data-group-check');
      var cols = grouped[group] || [];
      var checkedCount = cols.filter(function (col) { return columnDraft.indexOf(col.key) >= 0; }).length;
      input.indeterminate = checkedCount > 0 && checkedCount < cols.length;
    });
    draftFrozenCount = Math.max(0, Math.min(draftFrozenCount, columnDraft.length));
    var html = '';
    if (!columnDraft.length) html = '<div class="chart-legend__empty">请添加指标</div>';
    columnDraft.forEach(function (key, idx) {
      if (idx === draftFrozenCount) html += '<div class="metric-freeze" data-freeze-line="1">拖到上方的列将冻结显示</div>';
      var frozen = idx < draftFrozenCount;
      var icon = frozen
        ? '<svg class="metric-selected__lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="11" width="12" height="9" rx="1"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>'
        : '<svg class="metric-selected__drag" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      html += '<div class="metric-selected__item' + (frozen ? ' is-frozen' : '') + '" draggable="true" data-metric="' + escapeHtml(key) + '" data-index="' + idx + '">' +
        icon + '<span class="metric-selected__name">' + escapeHtml(COLUMN_MAP[key].name) + '</span>' +
        '<button class="metric-selected__remove" type="button" data-remove-col="' + escapeHtml(key) + '" aria-label="移除"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l8 8M10 2L2 10"/></svg></button></div>';
    });
    if (columnDraft.length && draftFrozenCount >= columnDraft.length) {
      html += '<div class="metric-freeze" data-freeze-line="1">拖到上方的列将冻结显示</div>';
    }
    $('metricSelectedList').innerHTML = html;
    $('metricSelectedCount').textContent = '已选 ' + columnDraft.length + ' 列';
  }

  function toggleMetric(key, checked) {
    var idx = columnDraft.indexOf(key);
    if (checked && idx < 0) columnDraft.push(key);
    else if (!checked && idx >= 0) {
      columnDraft.splice(idx, 1);
      if (idx < draftFrozenCount) draftFrozenCount = Math.max(0, draftFrozenCount - 1);
    }
  }

  function openMetricModal(preset) {
    editingPresetId = preset ? preset.id : '';
    columnDraft = normalizeKeys(preset ? preset.keys : columns);
    draftFrozenCount = preset ? Math.min(preset.frozenCount || 0, columnDraft.length) : frozenCount;
    $('metricSearch').value = '';
    if ($('metricSaveCommon')) $('metricSaveCommon').checked = false;
    if ($('metricSaveName')) {
      $('metricSaveName').hidden = true;
      $('metricSaveName').value = '';
    }
    metricCat = GROUPS[0] || '';
    renderMetricModal();
    UI.openModal('metricModal');
  }

  function syncFilterVisibility() {
    page.filters.forEach(function (item) {
      if (item.key === 'date') return;
      var el = document.querySelector('[data-filter-key="' + item.key + '"]');
      if (el) el.hidden = visibleFilters.indexOf(item.key) < 0;
    });
  }

  function shortcutButtons() {
    return '<button class="date-shortcut" type="button" data-shortcut="today">今天</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="yesterday">昨天</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="last7">近7天</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="last30">近30天</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="thisWeek">本周</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="lastWeek">上周</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="thisMonth">本月</button>' +
      '<button class="date-shortcut" type="button" data-shortcut="lastMonth">上月</button>';
  }

  function datePanelHtml(prefix) {
    return '<div class="date-panel" id="' + prefix + 'Panel"><div class="date-panel__shortcuts" id="' + prefix + 'Shortcuts">' + shortcutButtons() +
      '</div><div class="date-panel__calendars"><div class="date-cal" id="' + prefix + 'CalLeft"></div><div class="date-cal" id="' + prefix + 'CalRight"></div></div></div>';
  }

  /* 对齐目标月的同一天。该月没有这一天时，取该月最后一天，不顺延到下个月。 */
  function addMonths(d, n) {
    var day = d.getDate();
    var target = new Date(d.getFullYear(), d.getMonth() + n, 1);
    var last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, last));
    return startOfDay(target);
  }

  function parseDay(str) {
    var parts = String(str || '').split('-');
    if (parts.length !== 3) return null;
    return startOfDay(new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  }

  function compareSpan(type) {
    if (!dateApi || !dateApi.getStart() || !dateApi.getEnd()) return null;
    var start = startOfDay(dateApi.getStart());
    var end = startOfDay(dateApi.getEnd());
    var span = Math.round((end.getTime() - start.getTime()) / 86400000);
    if (type === 'yesterday_dod') return [addDays(start, -1), addDays(end, -1)];
    if (type === 'period_yoy') {
      var end2 = addDays(start, -1);
      return [addDays(end2, -span), end2];
    }
    if (type === 'week_ago') return [addDays(start, -7), addDays(end, -7)];
    if (type === 'month_ago') return [addMonths(start, -1), addMonths(end, -1)];
    if (type === 'quarter_ago') return [addMonths(start, -3), addMonths(end, -3)];
    if (type === 'custom' && compareCustomStart && compareCustomEnd) {
      return [startOfDay(compareCustomStart), startOfDay(compareCustomEnd)];
    }
    return null;
  }

  /* 自定义对比与日期等长。最晚开始日是日期开始的前一天，之后的日期不可选。 */
  function compareSpanLock() {
    if (!dateApi || !dateApi.getStart() || !dateApi.getEnd()) return null;
    var start = startOfDay(dateApi.getStart());
    var end = startOfDay(dateApi.getEnd());
    var days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
    if (days < 1) return null;
    return { days: days, maxStart: addDays(start, -1) };
  }

  function formatRangeText(start, end) {
    if (!start || !end) return '';
    return formatDay(start) + ' ~ ' + formatDay(end);
  }

  function compareMeta(value) {
    for (var i = 0; i < COMPARE_OPTIONS.length; i += 1) {
      if (COMPARE_OPTIONS[i].value === value) return COMPARE_OPTIONS[i];
    }
    return COMPARE_OPTIONS[COMPARE_OPTIONS.length - 1];
  }

  function paintCompare(panelId) {
    var panel = $(panelId);
    if (!panel) return;
    panel.innerHTML = COMPARE_OPTIONS.map(function (opt) {
      var cls = 'compare-option' + (opt.value === compareValue ? ' is-active' : '');
      var extra = '';
      if (opt.custom) {
        extra = '<svg class="compare-option__chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4.5 3L7.5 6L4.5 9"/></svg>';
      } else if (opt.value !== 'none') {
        var range = compareSpan(opt.value);
        extra = range ? '<span class="compare-option__range">' + escapeHtml(formatRangeText(range[0], range[1])) + '</span>' : '';
      }
      return '<button class="' + cls + '" type="button" data-compare="' + opt.value + '"><span class="compare-option__label">' + escapeHtml(opt.label) + '</span>' + extra + '</button>';
    }).join('');
  }

  function syncCompareLabel(labelId, wrapId) {
    var label = $(labelId);
    if (!label) return;
    var active = compareValue && compareValue !== 'none';
    label.textContent = '对比：' + (active ? compareMeta(compareValue).label : '无对比');
    var wrap = $(wrapId);
    if (wrap) {
      wrap.classList.toggle('has-value', !!active);
      if (active && UI.checkFilterSetting) UI.checkFilterSetting(wrap, true);
    }
  }

  function syncCompareLabels() {
    syncCompareLabel('filterLabel_compare', 'filterWrap_compare');
    syncCompareLabel('fsLabel_compare', 'fsWrap_compare');
    paintCompare('filterPanel_compare');
    paintCompare('fsPanel_compare');
  }

  function bindCompare(prefix, openCustom) {
    var triggerId = prefix === 'fs' ? 'fsTrigger_compare' : 'filterTrigger_compare';
    var panelId = prefix === 'fs' ? 'fsPanel_compare' : 'filterPanel_compare';
    var wrapId = prefix === 'fs' ? 'fsWrap_compare' : 'filterWrap_compare';
    var trigger = $(triggerId);
    var panel = $(panelId);
    if (!trigger || !panel) return;
    paintCompare(panelId);
    syncCompareLabel(prefix === 'fs' ? 'fsLabel_compare' : 'filterLabel_compare', wrapId);
    var clearBtn = $(prefix === 'fs' ? 'fsClear_compare' : 'filterClear_compare');
    if (clearBtn && clearBtn.getAttribute('data-bound') !== '1') {
      clearBtn.setAttribute('data-bound', '1');
      clearBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        compareValue = 'none';
        compareCustomStart = null;
        compareCustomEnd = null;
        syncCompareLabels();
      });
    }
    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !panel.classList.contains('is-open');
      if (UI.closePanels) UI.closePanels();
      document.querySelectorAll('.compare-panel.is-open, .compare-custom-panel.is-open').forEach(function (el) {
        el.classList.remove('is-open');
      });
      if (willOpen) {
        paintCompare(panelId);
        panel.classList.add('is-open');
        trigger.classList.add('is-open');
      } else trigger.classList.remove('is-open');
    });
    panel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-compare]');
      if (!btn) return;
      e.stopPropagation();
      var value = btn.getAttribute('data-compare');
      panel.classList.remove('is-open');
      trigger.classList.remove('is-open');
      if (value === 'custom') {
        if (openCustom) openCustom();
        return;
      }
      compareValue = value;
      syncCompareLabels();
    });
  }

  function clearFilterControl(item) {
    delete draftFilters[item.key];
    if (item.type === 'compare') {
      compareValue = 'none';
      compareCustomStart = null;
      compareCustomEnd = null;
      syncCompareLabels();
      return;
    }
    if (item.type === 'daterange') {
      draftFilters[item.key] = null;
      if (releaseDateApi) releaseDateApi.clear(true);
      var releaseWrap = $('releaseWrap');
      if (releaseWrap) releaseWrap.classList.remove('has-value');
      return;
    }
    if (item.type === 'keyword') {
      var input = $('filter_' + item.key);
      if (input) input.value = '';
      var wrap = $('filterWrap_' + item.key);
      if (wrap) wrap.classList.remove('has-value');
      return;
    }
    if (filterApis[item.key]) {
      draftFilters[item.key] = [];
      filterApis[item.key].render();
    }
  }

  function syncBarFilters() {
    page.filters.forEach(function (item) {
      if (item.type === 'keyword') {
        var input = $('filter_' + item.key);
        var wrap = $('filterWrap_' + item.key);
        if (input) input.value = draftFilters[item.key] || '';
        if (wrap) wrap.classList.toggle('has-value', !!(input && String(input.value || '').trim()));
      } else if (item.type === 'multi' && filterApis[item.key]) {
        if (!draftFilters[item.key]) draftFilters[item.key] = [];
        filterApis[item.key].render();
      } else if (item.type === 'daterange' && releaseDateApi) {
        var val = draftFilters[item.key];
        if (val && val.start && val.end) {
          releaseDateApi.setRange(parseDay(val.start), parseDay(val.end), null, true);
          var releaseWrap = $('releaseWrap');
          if (releaseWrap) releaseWrap.classList.add('has-value');
        } else if (releaseDateApi.clear) {
          releaseDateApi.clear(true);
        }
      } else if (item.type === 'compare') {
        syncCompareLabels();
      }
    });
  }

  function settingControlHtml(item) {
    if (item.type === 'date' || item.key === 'date') {
      var label = dateApi && dateApi.getStart() && dateApi.getEnd()
        ? ('日期：' + formatDay(dateApi.getStart()) + ' ~ ' + formatDay(dateApi.getEnd()))
        : '日期：-';
      return '<div class="filter-setting-control filter-setting-control--date has-value" id="fsDateWrap">' +
        '<button class="date-range-trigger" type="button" id="fsDateTrigger"><span class="date-range-trigger__text" id="fsDateLabel">' + escapeHtml(label) + '</span></button>' +
        datePanelHtml('fsDate') + '</div>';
    }
    if (item.type === 'compare') {
      return '<div class="filter-setting-control" id="fsWrap_compare">' +
        '<button class="select-trigger" type="button" id="fsTrigger_compare"><span class="select-trigger__text" id="fsLabel_compare">对比：无对比</span>' + ARROW + '</button>' +
        '<button class="select-clear" type="button" id="fsClear_compare" aria-label="清除">' + CLEAR_SVG + '</button>' +
        '<div class="compare-panel" id="fsPanel_compare"></div>' +
        '<button class="compare-custom-trigger" type="button" id="fsCompareCustomTrigger" hidden></button>' +
        '<span id="fsCompareCustomLabel" hidden></span>' +
        '<div class="date-panel compare-custom-panel" id="fsCompareCustomPanel"><div class="date-panel__calendars"><div class="date-cal" id="fsCompareCalLeft"></div><div class="date-cal" id="fsCompareCalRight"></div></div></div></div>';
    }
    if (item.type === 'daterange') {
      var rel = draftFilters[item.key];
      var relLabel = rel && rel.start && rel.end
        ? (item.label + '：' + rel.start + ' ~ ' + rel.end)
        : (item.label + '：<span class="muted">请选择</span>');
      return '<div class="filter-setting-control filter-setting-control--date' + (rel && rel.start ? ' has-value' : '') + '" id="fsReleaseWrap">' +
        '<button class="date-range-trigger" type="button" id="fsReleaseTrigger"><span class="date-range-trigger__text" id="fsReleaseLabel">' + relLabel + '</span></button>' +
        '<button class="select-clear" type="button" id="fsReleaseClear" aria-label="清除">' + CLEAR_SVG + '</button>' +
        datePanelHtml('fsRelease') + '</div>';
    }
    if (item.type === 'keyword' && item.multiline) {
      var kw = draftFilters[item.key] || '';
      return '<div class="filter-setting-control' + (kw ? ' has-value' : '') + '" id="fsWrap_' + item.key + '">' +
        '<label class="select-trigger select-trigger--input" for="fs_' + item.key + '">' +
          '<span class="select-trigger__prefix">' + escapeHtml(item.label) + '：</span>' +
          '<input class="select-trigger__field" type="text" id="fs_' + item.key + '" placeholder="名称/ID，可多行输入" value="' + escapeHtml(kw) + '" autocomplete="off" />' +
        '</label>' +
        '<button class="select-clear" type="button" id="fsClear_' + item.key + '" aria-label="清除">' + CLEAR_SVG + '</button></div>';
    }
    if (item.type === 'keyword') {
      var text = draftFilters[item.key] || '';
      return '<div class="filter-setting-control' + (text ? ' has-value' : '') + '" id="fsWrap_' + item.key + '">' +
        '<input class="input input-clearable" id="fs_' + item.key + '" type="text" placeholder="' + escapeHtml(item.placeholder || item.label) + '" value="' + escapeHtml(text) + '" autocomplete="off" />' +
        '<button class="select-clear" type="button" id="fsClear_' + item.key + '" aria-label="清除">' + CLEAR_SVG + '</button></div>';
    }
    var options = CATALOGS[item.source] || [];
    var simple = options.length <= 7;
    return '<div class="filter-setting-control" id="fsWrap_' + item.key + '">' +
      '<button class="select-trigger" type="button" id="fsTrigger_' + item.key + '"><span class="select-trigger__text" id="fsLabel_' + item.key + '">' +
        escapeHtml(item.label) + '：<span class="muted">请选择</span></span>' + ARROW + '</button>' +
      '<button class="select-clear" type="button" id="fsClear_' + item.key + '" aria-label="清除">' + CLEAR_SVG + '</button>' +
      multiHtml('fs_' + item.key, simple) + '</div>';
  }

  function bindSettingControls() {
    fsFilterApis = {};
    var dateItem = page.filters.filter(function (item) { return item.key === 'date'; })[0];
    fsDateApi = UI.bindDateRange({
      wrapId: 'fsDateWrap',
      triggerId: 'fsDateTrigger',
      labelId: 'fsDateLabel',
      panelId: 'fsDatePanel',
      shortcutsId: 'fsDateShortcuts',
      calLeftId: 'fsDateCalLeft',
      calRightId: 'fsDateCalRight',
      excludeToday: !!(dateItem && dateItem.excludeToday),
      calendarPrevMonth: true,
      onChange: function (start, end, shortcut) {
        if (dateApi && start && end) dateApi.setRange(start, end, shortcut, true);
      }
    });
    if (fsDateApi && dateApi && dateApi.getStart() && dateApi.getEnd()) {
      fsDateApi.setRange(dateApi.getStart(), dateApi.getEnd(), null, true);
    }
    page.filters.forEach(function (item) {
      if (item.type === 'compare') {
        var fsCustom = UI.bindDateRange({
          wrapId: 'fsWrap_compare',
          triggerId: 'fsCompareCustomTrigger',
          labelId: 'fsCompareCustomLabel',
          panelId: 'fsCompareCustomPanel',
          calLeftId: 'fsCompareCalLeft',
          calRightId: 'fsCompareCalRight',
          prefix: '对比：',
          calendarPrevMonth: true,
          spanLock: compareSpanLock,
          onChange: function (start, end) {
            if (!start || !end) return;
            compareValue = 'custom';
            compareCustomStart = start;
            compareCustomEnd = end;
            syncCompareLabels();
          }
        });
        bindCompare('fs', function () { if (fsCustom) fsCustom.open(); });
        return;
      }
      if (item.type === 'daterange') {
        fsReleaseApi = UI.bindDateRange({
          wrapId: 'fsReleaseWrap',
          triggerId: 'fsReleaseTrigger',
          labelId: 'fsReleaseLabel',
          panelId: 'fsReleasePanel',
          shortcutsId: 'fsReleaseShortcuts',
          calLeftId: 'fsReleaseCalLeft',
          calRightId: 'fsReleaseCalRight',
          prefix: item.label + '：',
          calendarPrevMonth: true,
          onChange: function (start, end, shortcut) {
            if (!start || !end) return;
            draftFilters[item.key] = { start: formatDay(start), end: formatDay(end) };
            if (releaseDateApi) releaseDateApi.setRange(start, end, shortcut, true);
            var bar = $('releaseWrap');
            if (bar) bar.classList.add('has-value');
            var fsWrap = $('fsReleaseWrap');
            if (fsWrap) fsWrap.classList.add('has-value');
          }
        });
        var rel = draftFilters[item.key];
        if (fsReleaseApi && rel && rel.start && rel.end) fsReleaseApi.setRange(parseDay(rel.start), parseDay(rel.end), null, true);
        var fsReleaseClear = $('fsReleaseClear');
        if (fsReleaseClear) {
          fsReleaseClear.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            draftFilters[item.key] = null;
            if (fsReleaseApi) fsReleaseApi.clear(true);
            if (releaseDateApi) releaseDateApi.clear(true);
            var bar = $('releaseWrap');
            if (bar) bar.classList.remove('has-value');
            var fsWrap = $('fsReleaseWrap');
            if (fsWrap) fsWrap.classList.remove('has-value');
          });
        }
        return;
      }
      if (item.type === 'keyword') {
        var input = $('fs_' + item.key);
        if (!input) return;
        var wrap = $('fsWrap_' + item.key);
        function syncKw() {
          draftFilters[item.key] = input.value;
          var bar = $('filter_' + item.key);
          if (bar) bar.value = input.value;
          var barWrap = $('filterWrap_' + item.key);
          if (barWrap) barWrap.classList.toggle('has-value', !!input.value.trim());
          if (wrap) wrap.classList.toggle('has-value', !!input.value.trim());
        }
        input.addEventListener('input', syncKw);
        var clearBtn = $('fsClear_' + item.key);
        if (clearBtn) {
          clearBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            input.value = '';
            syncKw();
          });
        }
        return;
      }
      if (item.type !== 'multi') return;
      var options = CATALOGS[item.source] || [];
      var simple = options.length <= 7;
      if (!draftFilters[item.key]) draftFilters[item.key] = [];
      var api = UI.bindMultiSelect({
        wrapId: 'fsWrap_' + item.key,
        triggerId: 'fsTrigger_' + item.key,
        panelId: 'fs_' + item.key + 'Panel',
        labelId: 'fsLabel_' + item.key,
        listId: 'fs_' + item.key + 'List',
        selectedId: simple ? '' : 'fs_' + item.key + 'Selected',
        searchId: simple ? '' : 'fs_' + item.key + 'Search',
        countId: simple ? '' : 'fs_' + item.key + 'Count',
        selectAllId: simple ? '' : 'fs_' + item.key + 'All',
        clearId: simple ? 'fsClear_' + item.key : 'fs_' + item.key + 'ClearAll',
        prefix: item.label + '：',
        getOptions: function () { return filterOptionList(item); },
        getIconHtml: item.key === 'product_name' ? productIconFor : null,
        getSelected: function () { return draftFilters[item.key] || []; },
        setSelected: function (arr) { commitMulti(item.key, arr, 'fs'); }
      });
      fsFilterApis[item.key] = api;
      if (!simple) {
        var icon = $('fsClear_' + item.key);
        if (icon) {
          icon.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            commitMulti(item.key, [], 'fs');
          });
        }
      }
    });
  }

  function openFilterSettings() {
    filterSnap = {
      draft: JSON.parse(JSON.stringify(draftFilters)),
      compare: compareValue,
      customStart: compareCustomStart,
      customEnd: compareCustomEnd,
      dateStart: dateApi ? dateApi.getStart() : null,
      dateEnd: dateApi ? dateApi.getEnd() : null
    };
    var html = '';
    var i;
    for (i = 0; i < page.filters.length; i += 3) {
      html += '<div class="filter-setting-row">' + page.filters.slice(i, i + 3).map(function (item) {
        var checked = visibleFilters.indexOf(item.key) >= 0 || item.locked;
        return '<div class="filter-setting-item" data-fs-key="' + item.key + '">' +
          '<input type="checkbox" value="' + escapeHtml(item.key) + '"' + (checked ? ' checked' : '') + (item.locked ? ' disabled' : '') + ' />' +
          settingControlHtml(item) + '</div>';
      }).join('') + '</div>';
    }
    $('filterSettingGrid').innerHTML = html;
    bindSettingControls();
    UI.openModal('filterSettingModal');
  }

  function dismissFilterSettings() {
    if (!filterSnap) return;
    var snap = filterSnap;
    filterSnap = null;
    draftFilters = snap.draft || {};
    compareValue = snap.compare || 'none';
    compareCustomStart = snap.customStart || null;
    compareCustomEnd = snap.customEnd || null;
    if (dateApi && snap.dateStart && snap.dateEnd) dateApi.setRange(snap.dateStart, snap.dateEnd, null, true);
    syncBarFilters();
  }

  function submitFilterSettings() {
    var selected = [];
    $('filterSettingGrid').querySelectorAll('.filter-setting-item > input[type="checkbox"]').forEach(function (input) {
      if (input.checked || input.disabled) selected.push(input.value);
    });
    visibleFilters = page.filters.map(function (item) { return item.key; }).filter(function (key) {
      return selected.indexOf(key) >= 0;
    });
    page.filters.forEach(function (item) {
      if (item.key !== 'date' && visibleFilters.indexOf(item.key) < 0) {
        clearFilterControl(item);
        if (applied && applied.filters) delete applied.filters[item.key];
      }
    });
    syncFilterVisibility();
    filterSnap = null;
    UI.closeModal('filterSettingModal');
    UI.showToast('筛选项已更新');
  }

  function restoreDefaultFilterSettings() {
    var grid = $('filterSettingGrid');
    if (!grid) return;
    grid.querySelectorAll('.filter-setting-item > input[type="checkbox"]').forEach(function (input) {
      if (input.disabled) return;
      var on = page.defaultFilters.indexOf(input.value) >= 0;
      if (input.checked === on) return;
      input.checked = on;
      if (!on) input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  function resetFilters() {
    page.filters.forEach(function (item) {
      if (item.key !== 'date') clearFilterControl(item);
    });
    draftFilters = {};
    compareValue = 'none';
    compareCustomStart = null;
    compareCustomEnd = null;
    syncCompareLabels();
    var today = startOfDay(new Date());
    var endCap = page.filters[0] && page.filters[0].excludeToday ? addDays(today, -1) : today;
    if (dateApi) dateApi.setRange(addDays(endCap, -6), endCap, 'last7');
    applyQuery('已重置筛选条件');
  }

  function closeMetricPop() {
    metricPop = { kind: '', key: '' };
    var filterPop = $('metricFilterPop');
    var colorPop = $('metricColorPop');
    if (filterPop) filterPop.hidden = true;
    if (colorPop) colorPop.hidden = true;
  }

  function placePop(pop, anchor) {
    pop.hidden = false;
    var rect = anchor.getBoundingClientRect();
    var width = pop.offsetWidth || 280;
    var height = pop.offsetHeight || 120;
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    var top = rect.bottom + 4;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 4);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function openMetricFilter(key, anchor) {
    closeMetricPop();
    metricPop = { kind: 'filter', key: key };
    var cond = metricConds(key)[0];
    metricOp = cond ? cond.op : 'gt';
    if ($('metricFilterValue')) $('metricFilterValue').value = cond ? cond.value : '';
    var opApi = window.__reportMetricOp;
    if (opApi) opApi.syncLabel(metricOp);
    placePop($('metricFilterPop'), anchor);
  }

  function openMetricColor(key, anchor) {
    closeMetricPop();
    metricPop = { kind: 'color', key: key };
    var current = metricColors[key] || '';
    $('metricColorPop').querySelectorAll('[data-heat]').forEach(function (btn) {
      btn.classList.toggle('is-on', (btn.getAttribute('data-heat') || '') === current);
    });
    placePop($('metricColorPop'), anchor);
  }

  var ASYNC_ROW_LIMIT = 5000;
  var DOWNLOAD_TASK_KEY = 'delivery-report-download-tasks';

  function dimensionVolume() {
    if (!applied) return 0;
    var dims = applied.dims.length ? applied.dims : ['按日'];
    var total = 1;
    dims.forEach(function (name) {
      var list = dimValueList(name, applied.start, applied.end);
      total *= Math.max(list.length, 1);
    });
    return total;
  }

  function simulatedVolume() {
    if (pageKey !== 'report-promo-tiktok' || !applied) return 0;
    var dims = applied.dims.length ? applied.dims : ['按日'];
    if (dims.length === 2 && dims.indexOf('按日') >= 0 && dims.indexOf('广告账户') >= 0) return 5001;
    return 0;
  }

  function listTotal(sampled) {
    return simulatedVolume() || sampled;
  }

  function exportVolume() {
    var simulated = simulatedVolume();
    if (simulated) return simulated;
    return Math.max(queryRows().length, dimensionVolume());
  }

  function rememberDownloadTask(fileName) {
    var list = [];
    try {
      var raw = sessionStorage.getItem(DOWNLOAD_TASK_KEY);
      list = raw ? JSON.parse(raw) : [];
    } catch (err) {
      list = [];
    }
    if (!Array.isArray(list)) list = [];
    var maxId = 200012;
    list.forEach(function (item) {
      var num = Number(item && item.id);
      if (num > maxId) maxId = num;
    });
    var now = formatDateTime(new Date());
    list.unshift({
      id: String(maxId + 1),
      type: '报表',
      fileName: fileName,
      status: '进行中',
      creator: '用户A',
      createdAt: now,
      updatedAt: now
    });
    try {
      sessionStorage.setItem(DOWNLOAD_TASK_KEY, JSON.stringify(list));
    } catch (err) { /* ignore quota */ }
  }

  function taskFileName() {
    var now = new Date();
    var stamp = formatDay(now).replace(/-/g, '') + '_' + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
    var code = String(Math.floor(1000 + Math.random() * 9000));
    return (page.title || page.fileName) + '_' + stamp + '_' + code;
  }

  function exportCsv() {
    var volume = exportVolume();
    if (volume > ASYNC_ROW_LIMIT) {
      rememberDownloadTask(taskFileName());
      UI.showToast('有新的下载任务，请前往任务中心查看', 'success');
      return;
    }
    var dims = applied.dims.length ? applied.dims : ['按日'];
    var rows = queryRows();
    var headers = [];
    expandDimCols(dims).forEach(function (col) {
      if (col.part === 'thumb') return;
      headers.push(col.label);
    });
    columns.forEach(function (key) {
      headers.push(COLUMN_MAP[key].name);
      if (compareOn()) headers.push('% 变化');
    });
    var lines = [headers.map(function (name) { return '"' + String(name).replace(/"/g, '""') + '"'; }).join(',')];
    rows.forEach(function (row) {
      var cells = [];
      expandDimCols(dims).forEach(function (col) {
        if (col.part === 'thumb') return;
        cells.push(dimCellText(col, row.dims[col.dim] || ''));
      });
      columns.forEach(function (key) {
        cells.push(formatMetric(key, row[key]));
        if (compareOn()) cells.push(formatDelta(deltaNumber(row[key], row.compare ? row.compare[key] : null)));
      });
      lines.push(cells.map(function (value) { return '"' + String(value).replace(/"/g, '""') + '"'; }).join(','));
    });
    var stamp = formatDay(new Date()).replace(/-/g, '');
    UI.downloadText(page.fileName + '_' + stamp + '.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
  }

  function setFullscreen(on) {
    var panel = $('dataPanel');
    var btn = $('fullscreenBtn');
    var tip = $('fullscreenTip');
    if (!panel) return;
    var enable = !!on;
    panel.classList.toggle('is-fullscreen', enable);
    document.body.classList.toggle('report-fs-open', enable);
    var label = enable ? '退出全屏' : '全屏';
    if (btn) btn.setAttribute('aria-label', label);
    if (tip) tip.setAttribute('data-tip', label);
    requestAnimationFrame(function () {
      if (viewMode === 'chart') renderChart();
      else if (window.ColResize && $('dataTable')) {
        try { window.ColResize.refresh($('dataTable')); } catch (err) { /* ignore */ }
      }
    });
  }

  function multiHtml(id, simple) {
    if (simple) {
      return '<div class="multi-panel multi-panel--simple" id="' + id + 'Panel"><div class="multi-panel__list" id="' + id + 'List"></div></div>';
    }
    return '<div class="multi-panel" id="' + id + 'Panel"><div class="multi-panel__left"><div class="multi-panel__search">' + SEARCH_SVG +
      '<input type="text" id="' + id + 'Search" placeholder="搜索" autocomplete="off" /></div><div class="multi-panel__toolbar"><button class="multi-panel__link" type="button" id="' + id + 'All">全选</button></div><div class="multi-panel__list" id="' + id + 'List"></div></div>' +
      '<div class="multi-panel__right"><div class="multi-panel__toolbar multi-panel__toolbar--right"><span id="' + id + 'Count">已选择 0 项</span><button class="multi-panel__link" type="button" id="' + id + 'ClearAll">清空</button></div><div class="multi-panel__list" id="' + id + 'Selected"></div></div></div>';
  }

  function triggerHtml(id, prefix) {
    return '<div class="filter-item" id="' + id + 'Wrap"><button class="select-trigger" type="button" id="' + id + 'Trigger"><span class="select-trigger__text" id="' + id + 'Label">' +
      escapeHtml(prefix) + '<span class="muted">请选择</span></span>' + ARROW + '</button><button class="select-clear" type="button" id="' + id + 'Clear" aria-label="清除">' + CLEAR_SVG + '</button>';
  }

  function mount() {
    var root = $('reportRoot');
    var filterHtml = page.filters.filter(function (item) { return item.key !== 'date'; }).map(function (item) {
      var hidden = visibleFilters.indexOf(item.key) < 0 ? ' hidden' : '';
      if (item.type === 'compare') {
        return '<div class="filter-item filter-item--compare" id="filterWrap_compare" data-filter-key="comparison"' + hidden + '>' +
          '<button class="select-trigger" type="button" id="filterTrigger_compare"><span class="select-trigger__text" id="filterLabel_compare">对比：无对比</span>' + ARROW + '</button>' +
          '<button class="select-clear" type="button" id="filterClear_compare" aria-label="清除">' + CLEAR_SVG + '</button>' +
          '<div class="compare-panel" id="filterPanel_compare"></div>' +
          '<button class="compare-custom-trigger" type="button" id="compareCustomTrigger" hidden></button>' +
          '<span id="compareCustomLabel" hidden></span>' +
          '<div class="date-panel compare-custom-panel" id="compareCustomPanel"><div class="date-panel__calendars"><div class="date-cal" id="compareCalLeft"></div><div class="date-cal" id="compareCalRight"></div></div></div></div>';
      }
      if (item.type === 'daterange') {
        return '<div class="filter-item" id="releaseWrap" data-filter-key="' + item.key + '"' + hidden + '>' +
          '<button class="date-range-trigger" type="button" id="releaseTrigger"><span class="date-range-trigger__text" id="releaseLabel">' + escapeHtml(item.label) + '：<span class="muted">请选择</span></span></button>' +
          '<button class="select-clear" type="button" id="releaseClear" aria-label="清除">' + CLEAR_SVG + '</button>' +
          datePanelHtml('release') + '</div>';
      }
      if (item.type === 'keyword' && item.multiline) {
        return '<div class="filter-item" id="filterWrap_' + item.key + '" data-filter-key="' + item.key + '"' + hidden + '>' +
          '<label class="select-trigger select-trigger--input" for="filter_' + item.key + '">' +
            '<span class="select-trigger__prefix">' + escapeHtml(item.label) + '：</span>' +
            '<input class="select-trigger__field" type="text" id="filter_' + item.key + '" placeholder="名称/ID，可多行输入" autocomplete="off" />' +
          '</label>' +
          '<button class="select-clear" type="button" id="filterClear_' + item.key + '" aria-label="清除">' + CLEAR_SVG + '</button></div>';
      }
      if (item.type === 'keyword') {
        return '<div class="filter-item" id="filterWrap_' + item.key + '" data-filter-key="' + item.key + '"' + hidden + '>' +
          '<input class="input input-clearable" id="filter_' + item.key + '" type="text" placeholder="' + escapeHtml(item.placeholder || item.label) + '" autocomplete="off" />' +
          '<button class="select-clear" type="button" id="filterClear_' + item.key + '" aria-label="清除">' + CLEAR_SVG + '</button></div>';
      }
      var options = CATALOGS[item.source] || [];
      var simple = options.length <= 7;
      return triggerHtml('ff_' + item.key, item.label + '：').replace('class="filter-item"', 'class="filter-item" data-filter-key="' + item.key + '"' + hidden) +
        multiHtml('ff_' + item.key, simple) + '</div>';
    }).join('');

    root.innerHTML =
      '<div class="filter-bar" id="filterBar">' +
        '<button class="filter-gear" type="button" id="filterSettingBtn" aria-label="筛选设置"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg></button>' +
        triggerHtml('dim', '维度：').replace('class="filter-item"', 'class="filter-item filter-item--dim"') + multiHtml('dim', false) + '</div>' +
        '<div class="filter-item filter-item--date has-value" id="dateRangeWrap"><button class="date-range-trigger" type="button" id="dateRangeTrigger"><span class="date-range-trigger__text" id="dateRangeLabel">日期：-</span></button>' +
          '<div class="date-panel" id="datePanel"><div class="date-panel__shortcuts" id="dateShortcuts">' +
            '<button class="date-shortcut" type="button" data-shortcut="today">今天</button><button class="date-shortcut" type="button" data-shortcut="yesterday">昨天</button><button class="date-shortcut is-active" type="button" data-shortcut="last7">近7天</button><button class="date-shortcut" type="button" data-shortcut="last30">近30天</button><button class="date-shortcut" type="button" data-shortcut="thisWeek">本周</button><button class="date-shortcut" type="button" data-shortcut="lastWeek">上周</button><button class="date-shortcut" type="button" data-shortcut="thisMonth">本月</button><button class="date-shortcut" type="button" data-shortcut="lastMonth">上月</button>' +
          '</div><div class="date-panel__calendars"><div class="date-cal" id="dateCalLeft"></div><div class="date-cal" id="dateCalRight"></div></div></div></div>' +
        '<div id="dynamicFilters">' + filterHtml + '</div>' +
        '<div class="filter-actions"><button class="btn btn--default" type="button" id="resetBtn">重置</button><button class="btn btn--primary" type="button" id="queryBtn">查询</button></div>' +
      '</div>' +
      '<div class="data-panel has-toolbar report-data" id="dataPanel">' +
        '<div class="report-toolbar">' +
          '<div class="report-updated" id="reportUpdated">更新时间：' + formatDateTime(new Date()) + '</div>' +
          '<div class="report-toolbar__actions">' +
          '<div class="board-view-toggle" role="group" aria-label="视图切换">' +
            '<span class="tooltip-wrap" data-tip="表格"><button class="board-view-toggle__btn is-active" type="button" id="tableViewBtn" aria-label="表格" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="1.2"/><path d="M4 10h16M4 14.5h16M10 10v9M15.5 10v9"/></svg></button></span>' +
            '<span class="tooltip-wrap" data-tip="透视图"><button class="board-view-toggle__btn" type="button" id="pivotViewBtn" aria-label="透视图" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h3M6 12h3M6 17h3"/><path d="M9 7v10"/><path d="M9 12h9M9 17h9"/></svg></button></span>' +
            '<span class="tooltip-wrap" data-tip="折线图" id="chartViewTip"><button class="board-view-toggle__btn" type="button" id="chartViewBtn" aria-label="折线图" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15.5l3.2-4.2 2.8 2.6L17 8"/></svg></button></span>' +
          '</div>' +
          '<span class="tooltip-wrap" data-tip="刷新"><button class="toolbar-icon-btn" type="button" id="refreshBtn" aria-label="刷新"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"><path d="M38.837 18C36.463 12.136 30.715 8 24 8 15.163 8 8 15.163 8 24s7.163 16 16 16c7.455 0 13.72-5.1 15.496-12M40 8v10H30"/></svg></button></span>' +
          '<span class="tooltip-wrap" data-tip="全屏" id="fullscreenTip"><button class="toolbar-icon-btn" type="button" id="fullscreenBtn" aria-label="全屏"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"><path d="M42 17V9a1 1 0 0 0-1-1h-8M6 17V9a1 1 0 0 1 1-1h8m27 23v8a1 1 0 0 1-1 1h-8M6 31v8a1 1 0 0 0 1 1h8"/></svg></button></span>' +
          '<div class="metrics-icon-wrap" id="metricsWrap"><button class="toolbar-icon-btn" type="button" id="metricsBtn" aria-label="自定义列" aria-haspopup="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"><path d="M7 7H20V20H7z"/><path d="M28 7H41V20H28z"/><path d="M7 28H20V41H7z"/><path d="M28 28H41V41H28z"/></svg></button><div class="preset-menu" id="presetMenu" role="menu"></div></div>' +
          '<span class="tooltip-wrap" data-tip="下载"><button class="toolbar-icon-btn" type="button" id="exportBtn" aria-label="下载"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"><path d="m33.072 22.071-9.07 9.071-9.072-9.07M24 5v26m16 4v6H8v-6"/></svg></button></span>' +
          '</div></div>' +
        '<div class="table-shell" id="tableShell"><div class="table-wrap"><table class="data-table" id="dataTable"><colgroup id="tableColgroup"></colgroup><thead id="tableHead"></thead><tbody id="tableBody"></tbody><tfoot id="tableFoot"></tfoot></table><div class="empty-tip" id="tableEmpty" hidden>暂无数据</div></div></div>' +
        '<div class="board-chart" id="boardChart" hidden><div class="board-chart__main"><div class="board-chart__bar">' +
          triggerHtml('chartMetric', '指标：') + multiHtml('chartMetric', page.columns.length <= 7) + '</div></div>' +
          '<div class="board-chart__plots" id="chartPlots"></div></div><aside class="board-chart__legend"><div class="board-chart__legend-title" id="chartLegendDim"></div>' +
          '<div class="board-chart__legend-search" id="chartLegendSearchWrap">' + SEARCH_SVG + '<input type="text" id="chartLegendSearch" placeholder="搜索" autocomplete="off" /></div><div class="board-chart__legend-list" id="chartLegendList"></div></aside></div>' +
        '<div class="pagination" id="pagination"></div></div>';

    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal-mask modal-mask--dropdown" id="filterSettingModal" aria-hidden="true"><div class="modal modal--form modal--filter-settings" role="dialog" aria-modal="true"><div class="modal__header"><div class="modal__title">筛选设置</div><button class="modal__close" type="button" data-close="filterSettingModal" aria-label="关闭"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l8 8M10 2L2 10"/></svg></button></div><div class="modal__body"><div class="filter-check-grid" id="filterSettingGrid"></div></div><div class="modal__footer metric-modal__footer"><div class="metric-modal__footer-left"><button class="btn btn--default" type="button" id="filterSettingReset">恢复默认</button></div><div class="metric-modal__footer-actions"><button class="btn btn--default" type="button" data-close="filterSettingModal">取消</button><button class="btn btn--primary" type="button" id="filterSettingSubmit">确定</button></div></div></div></div>' +
      '<div class="modal-mask" id="metricModal" aria-hidden="true"><div class="modal metric-modal" role="dialog" aria-modal="true"><div class="modal__header"><div class="modal__title">自定义列</div><button class="modal__close" type="button" data-close="metricModal" aria-label="关闭"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l8 8M10 2L2 10"/></svg></button></div><div class="modal__body metric-modal__body"><div class="metric-layout"><div class="metric-main"><div class="metric-search">' + SEARCH_SVG + '<input type="text" id="metricSearch" placeholder="搜索" autocomplete="off" /></div><div class="metric-picker"><nav class="metric-cats" id="metricCats"></nav><div class="metric-options" id="metricOptions"></div></div></div><div class="metric-selected"><div class="metric-selected__head"><span id="metricSelectedCount">已选 0 列</span><button class="btn btn--text" type="button" id="metricClear">清空</button></div><div class="metric-selected__list" id="metricSelectedList"></div></div></div></div><div class="modal__footer metric-modal__footer"><div class="metric-modal__footer-left"><button class="btn btn--default" type="button" id="metricReset">恢复默认</button><label class="metric-save-check" for="metricSaveCommon"><input type="checkbox" id="metricSaveCommon" /><span>保存为常用列</span></label><input class="input metric-save-name" id="metricSaveName" type="text" placeholder="请输入名称" autocomplete="off" hidden /></div><div class="metric-modal__footer-actions"><button class="btn btn--default" type="button" data-close="metricModal">取消</button><button class="btn btn--primary" type="button" id="metricSubmit">提交</button></div></div></div></div>' +
      '<div class="modal-mask modal-mask--confirm" id="presetDeleteModal" aria-hidden="true"><div class="confirm-modal" role="dialog" aria-modal="true"><button class="confirm-modal__close" type="button" data-close="presetDeleteModal" aria-label="关闭"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l8 8M10 2L2 10"/></svg></button><div class="confirm-modal__main"><span class="confirm-modal__icon confirm-modal__icon--danger" aria-hidden="true"><svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 44c11.046 0 20-8.954 20-20S35.046 4 24 4 4 12.954 4 24s8.954 20 20 20Zm2.828-26.828a1 1 0 0 0-1.414 0L24 18.586l-1.414-1.414a1 1 0 0 0-1.414 1.414L22.586 20l-1.414 1.414a1 1 0 1 0 1.414 1.414L24 21.414l1.414 1.414a1 1 0 0 0 1.414-1.414L25.414 20l1.414-1.414a1 1 0 0 0 0-1.414Z"/></svg></span><div class="confirm-modal__content"><h2 class="confirm-modal__title">删除确认</h2><p class="confirm-modal__body">此操作不可撤销，确认删除吗？</p></div></div><div class="confirm-modal__footer"><button class="btn btn--default" type="button" data-close="presetDeleteModal">取消</button><button class="btn btn--primary" type="button" id="presetDeleteOk">确认</button></div></div></div>' +
      '<div class="metric-pop metric-filter" id="metricFilterPop" hidden><div class="metric-filter__row"><div class="filter-item metric-filter__ops" id="metricOpWrap"><button class="select-trigger" type="button" id="metricOpTrigger"><span class="select-trigger__text" id="metricOpLabel">大于</span>' + ARROW + '</button><div class="single-panel" id="metricOpPanel">' +
        FILTER_OPS.map(function (op) { return '<button class="single-option" type="button" data-value="' + op.id + '">' + op.label + '</button>'; }).join('') +
      '</div></div><input class="input metric-filter__value" id="metricFilterValue" type="text" inputmode="decimal" placeholder="请输入" autocomplete="off" /></div><div class="metric-filter__actions"><button class="btn btn--text" type="button" id="metricFilterClear">重置</button><button class="btn btn--primary" type="button" id="metricFilterOk">应用</button></div></div>' +
      '<div class="metric-pop metric-color" id="metricColorPop" hidden><button type="button" class="metric-color__none" data-heat="">无热图</button><div class="metric-color__grid">' +
        HEAT_COLORS.map(function (item) { return '<button class="metric-color__swatch" type="button" data-heat="' + item.id + '" style="--heat-color:var(' + item.token + ')" aria-label="' + item.name + '"></button>'; }).join('') +
      '</div></div>' +
      '<div class="chart-tip" id="chartTip" hidden></div>' +
      '<div class="report-preview" id="materialPreview" hidden aria-hidden="true"><div class="report-preview__media" id="materialPreviewMedia"></div></div>');
  }

  function bindFilters() {
    dateApi = UI.bindDateRange({
      wrapId: 'dateRangeWrap',
      triggerId: 'dateRangeTrigger',
      labelId: 'dateRangeLabel',
      panelId: 'datePanel',
      shortcutsId: 'dateShortcuts',
      calLeftId: 'dateCalLeft',
      calRightId: 'dateCalRight',
      defaultShortcut: 'last7',
      excludeToday: !!(page.filters[0] && page.filters[0].excludeToday),
      calendarPrevMonth: true
    });
    dimApi = UI.bindMultiSelect({
      wrapId: 'dimWrap',
      triggerId: 'dimTrigger',
      panelId: 'dimPanel',
      labelId: 'dimLabel',
      listId: 'dimList',
      selectedId: 'dimSelected',
      searchId: 'dimSearch',
      countId: 'dimCount',
      selectAllId: 'dimAll',
      clearId: 'dimClearAll',
      prefix: '维度：',
      sortable: true,
      getOptions: function () { return page.dimensions.slice(); },
      getSelected: function () { return dimSelected; },
      setSelected: function (arr) {
        dimSelected.splice(0, dimSelected.length);
        (arr || []).forEach(function (name) {
          if (page.dimensions.indexOf(name) >= 0 && dimSelected.indexOf(name) < 0) dimSelected.push(name);
        });
      }
    });
    $('dimClear').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      dimSelected.splice(0, dimSelected.length);
      dimApi.render();
    });
    page.filters.forEach(function (item) {
      if (item.key === 'date') return;
      if (item.type === 'compare') {
        var customApi = UI.bindDateRange({
          wrapId: 'filterWrap_compare',
          triggerId: 'compareCustomTrigger',
          labelId: 'compareCustomLabel',
          panelId: 'compareCustomPanel',
          calLeftId: 'compareCalLeft',
          calRightId: 'compareCalRight',
          prefix: '对比：',
          calendarPrevMonth: true,
          spanLock: compareSpanLock,
          onChange: function (start, end) {
            if (!start || !end) return;
            compareValue = 'custom';
            compareCustomStart = start;
            compareCustomEnd = end;
            syncCompareLabels();
          }
        });
        bindCompare('bar', function () { if (customApi) customApi.open(); });
        return;
      }
      if (item.type === 'daterange') {
        releaseDateApi = UI.bindDateRange({
          wrapId: 'releaseWrap',
          triggerId: 'releaseTrigger',
          labelId: 'releaseLabel',
          panelId: 'releasePanel',
          shortcutsId: 'releaseShortcuts',
          calLeftId: 'releaseCalLeft',
          calRightId: 'releaseCalRight',
          prefix: item.label + '：',
          calendarPrevMonth: true,
          onChange: function (start, end) {
            if (!start || !end) {
              draftFilters[item.key] = null;
              return;
            }
            draftFilters[item.key] = { start: formatDay(start), end: formatDay(end) };
            var wrap = $('releaseWrap');
            if (wrap) wrap.classList.add('has-value');
          }
        });
        var releaseClear = $('releaseClear');
        if (releaseClear) {
          releaseClear.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            draftFilters[item.key] = null;
            if (releaseDateApi) releaseDateApi.clear(true);
            var wrap = $('releaseWrap');
            if (wrap) wrap.classList.remove('has-value');
          });
        }
        return;
      }
      if (item.type === 'keyword') {
        UI.bindInputClearable({ wrapId: 'filterWrap_' + item.key, inputId: 'filter_' + item.key, clearId: 'filterClear_' + item.key });
        $('filter_' + item.key).addEventListener('input', function () {
          draftFilters[item.key] = $('filter_' + item.key).value;
        });
        return;
      }
      var options = CATALOGS[item.source] || [];
      var simple = options.length <= 7;
      draftFilters[item.key] = [];
      filterApis[item.key] = UI.bindMultiSelect({
        wrapId: 'ff_' + item.key + 'Wrap',
        triggerId: 'ff_' + item.key + 'Trigger',
        panelId: 'ff_' + item.key + 'Panel',
        labelId: 'ff_' + item.key + 'Label',
        listId: 'ff_' + item.key + 'List',
        selectedId: simple ? '' : 'ff_' + item.key + 'Selected',
        searchId: simple ? '' : 'ff_' + item.key + 'Search',
        countId: simple ? '' : 'ff_' + item.key + 'Count',
        selectAllId: simple ? '' : 'ff_' + item.key + 'All',
        clearId: simple ? 'ff_' + item.key + 'Clear' : 'ff_' + item.key + 'ClearAll',
        prefix: item.label + '：',
        getOptions: function () { return filterOptionList(item); },
        getIconHtml: item.key === 'product_name' ? productIconFor : null,
        getSelected: function () { return draftFilters[item.key] || []; },
        setSelected: function (arr) { commitMulti(item.key, arr, 'bar'); }
      });
      if (!simple) {
        $('ff_' + item.key + 'Clear').addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          commitMulti(item.key, [], 'bar');
        });
      }
    });
    chartApi = UI.bindMultiSelect({
      wrapId: 'chartMetricWrap',
      triggerId: 'chartMetricTrigger',
      panelId: 'chartMetricPanel',
      labelId: 'chartMetricLabel',
      listId: 'chartMetricList',
      selectedId: page.columns.length > 7 ? 'chartMetricSelected' : '',
      searchId: page.columns.length > 7 ? 'chartMetricSearch' : '',
      countId: page.columns.length > 7 ? 'chartMetricCount' : '',
      selectAllId: page.columns.length > 7 ? 'chartMetricAll' : '',
      clearId: page.columns.length > 7 ? 'chartMetricClearAll' : 'chartMetricClear',
      prefix: '指标：',
      getOptions: function () {
        return columns.filter(function (key) { return !ATTR_METRICS[key]; });
      },
      getLabel: function (key) { return COLUMN_MAP[key] ? COLUMN_MAP[key].name : key; },
      getSelected: function () { return chartMetrics; },
      setSelected: function (arr) {
        var next = (arr || []).filter(function (key) { return columns.indexOf(key) >= 0 && !ATTR_METRICS[key]; });
        if (next.length > 2) {
          next = next.slice(next.length - 2);
          UI.showToast('指标最多选 2 个');
        }
        chartMetrics = next;
        if (viewMode === 'chart') renderChart();
      }
    });
    if (page.columns.length > 7 && $('chartMetricClear')) {
      $('chartMetricClear').addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        chartMetrics = [];
        chartApi.render();
        if (viewMode === 'chart') renderChart();
      });
    }
    window.__reportMetricOp = UI.bindSingleSelect({
      wrapId: 'metricOpWrap',
      triggerId: 'metricOpTrigger',
      panelId: 'metricOpPanel',
      labelId: 'metricOpLabel',
      getValue: function () { return metricOp; },
      formatValue: function (value) {
        var found = '大于';
        FILTER_OPS.forEach(function (op) { if (op.id === value) found = op.label; });
        return found;
      },
      onChange: function (value) { metricOp = value || 'gt'; }
    });
  }

  function bindEvents() {
    $('queryBtn').addEventListener('click', function () { applyQuery('查询完成'); });
    $('resetBtn').addEventListener('click', resetFilters);
    $('filterSettingBtn').addEventListener('click', openFilterSettings);
    $('filterSettingSubmit').addEventListener('click', submitFilterSettings);
    $('filterSettingReset').addEventListener('click', restoreDefaultFilterSettings);
    $('filterSettingModal').querySelectorAll('[data-close="filterSettingModal"]').forEach(function (btn) {
      btn.addEventListener('click', dismissFilterSettings);
    });
    $('refreshBtn').addEventListener('click', function () {
      render();
      stampUpdated();
      UI.showToast('已刷新');
    });
    $('fullscreenBtn').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var panel = $('dataPanel');
      if (!panel) return;
      setFullscreen(!panel.classList.contains('is-fullscreen'));
    });
    $('exportBtn').addEventListener('click', exportCsv);
    $('tableViewBtn').addEventListener('click', function () { viewMode = 'table'; render(); });
    $('pivotViewBtn').addEventListener('click', function () { viewMode = 'pivot'; render(); });
    $('chartViewBtn').addEventListener('click', function () { viewMode = 'chart'; render(); });
    $('tableHead').addEventListener('click', function (e) {
      var sortBtn = e.target.closest('[data-sort-key]');
      if (sortBtn) {
        e.preventDefault();
        e.stopPropagation();
        var key = sortBtn.getAttribute('data-sort-key');
        var dir = sortBtn.getAttribute('data-sort-dir');
        var current = sortSpecs.length === 1 ? sortSpecs[0] : null;
        if (current && current.key === key && current.dir === dir) sortSpecs = [];
        else sortSpecs = [{ key: key, dir: dir }];
        pageNo = 1;
        render();
        return;
      }
      var filterBtn = e.target.closest('[data-metric-filter]');
      if (filterBtn) {
        e.preventDefault();
        e.stopPropagation();
        openMetricFilter(filterBtn.getAttribute('data-metric-filter'), filterBtn);
        return;
      }
      var colorBtn = e.target.closest('[data-metric-color]');
      if (colorBtn) {
        e.preventDefault();
        e.stopPropagation();
        openMetricColor(colorBtn.getAttribute('data-metric-color'), colorBtn);
      }
    });
    $('tableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pivot]');
      if (!btn) return;
      var id = btn.getAttribute('data-pivot');
      pivotOpen[id] = !pivotOpen[id];
      renderPivot();
    });
    $('dataTable').addEventListener('mouseover', function (e) {
      var thumb = e.target.closest('[data-material-preview]');
      if (thumb && $('dataTable').contains(thumb)) {
        if (!(e.relatedTarget && thumb.contains(e.relatedTarget))) showMaterialPreview(thumb.getAttribute('data-material-preview'), thumb);
      }
      var cell = e.target.closest('[data-compare-tip]');
      if (!cell || !$('dataTable').contains(cell)) return;
      if (e.relatedTarget && cell.contains(e.relatedTarget)) return;
      try {
        showCompareTip(cell, JSON.parse(decodeURIComponent(cell.getAttribute('data-compare-tip') || '')));
      } catch (err) {
        hideCompareTip();
      }
    });
    $('dataTable').addEventListener('mouseout', function (e) {
      var thumb = e.target.closest('[data-material-preview]');
      if (thumb && !(e.relatedTarget && thumb.contains(e.relatedTarget))) hideMaterialPreview();
      var cell = e.target.closest('[data-compare-tip]');
      if (!cell) return;
      if (e.relatedTarget && cell.contains(e.relatedTarget)) return;
      hideCompareTip();
    });
    var tableWrap = document.querySelector('#tableShell .table-wrap');
    if (tableWrap) tableWrap.addEventListener('scroll', hideMaterialPreview);
    $('metricFilterOk').addEventListener('click', function () {
      var raw = ($('metricFilterValue').value || '').trim();
      if (raw === '' || !isFinite(Number(raw))) {
        UI.showToast('请输入数值');
        return;
      }
      metricFilters[metricPop.key] = [{ op: metricOp || 'gt', value: raw }];
      pageNo = 1;
      closeMetricPop();
      render();
    });
    $('metricFilterClear').addEventListener('click', function () {
      delete metricFilters[metricPop.key];
      pageNo = 1;
      closeMetricPop();
      render();
    });
    $('metricColorPop').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-heat]');
      if (!btn) return;
      var id = btn.getAttribute('data-heat') || '';
      if (id) metricColors[metricPop.key] = id;
      else delete metricColors[metricPop.key];
      closeMetricPop();
      render();
    });
    $('chartLegendList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-series]');
      if (!btn) return;
      var name = btn.getAttribute('data-series');
      chartSeriesOn[name] = !chartSeriesOn[name];
      renderChart();
    });
    $('chartLegendSearch').addEventListener('input', function () {
      legendQuery = $('chartLegendSearch').value || '';
      if (viewMode === 'chart') renderChart();
    });
    $('chartPlots').addEventListener('mousemove', function (e) {
      var svg = e.target.closest('.board-chart__svg');
      if (!svg || !chartModel) {
        hideChartTip();
        return;
      }
      showChartHover(svg, e.clientX, e.clientY);
    });
    $('chartPlots').addEventListener('mouseleave', hideChartTip);
    $('metricsWrap').addEventListener('mouseenter', renderPresetMenu);
    $('metricsBtn').addEventListener('click', function (e) {
      e.stopPropagation();
      $('metricsWrap').classList.remove('is-open');
      openMetricModal(null);
    });
    $('presetMenu').addEventListener('click', function (e) {
      e.stopPropagation();
      var openBtn = e.target.closest('[data-preset-open-modal]');
      if (openBtn) {
        openMetricModal(null);
        return;
      }
      var applyBtn = e.target.closest('[data-preset-apply]');
      if (applyBtn) {
        var item = findPreset(applyBtn.getAttribute('data-preset-apply'));
        if (item) applyColumns(item.keys, item.frozenCount, item.id);
        return;
      }
      var editBtn = e.target.closest('[data-preset-edit]');
      if (editBtn) {
        var editing = findPreset(editBtn.getAttribute('data-preset-edit'));
        if (editing) openMetricModal(editing);
        return;
      }
      var delBtn = e.target.closest('[data-preset-delete]');
      if (delBtn) {
        presetDeleteId = delBtn.getAttribute('data-preset-delete');
        UI.openModal('presetDeleteModal');
      }
    });
    $('metricSearch').addEventListener('input', renderMetricModal);
    $('metricCats').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-group]');
      if (!btn) return;
      metricCat = btn.getAttribute('data-group');
      renderMetricModal();
      var el = document.getElementById('metricGroup-' + metricCat);
      if (el && $('metricOptions')) $('metricOptions').scrollTop = Math.max(0, el.offsetTop - 8);
    });
    $('metricOptions').addEventListener('change', function (e) {
      var input = e.target;
      if (!input.classList.contains('metric-check')) return;
      if (input.getAttribute('data-group-check')) {
        var group = input.getAttribute('data-group-check');
        page.columns.forEach(function (col) {
          if (col.group === group) toggleMetric(col.key, input.checked);
        });
      } else toggleMetric(input.value, input.checked);
      renderMetricModal();
    });
    $('metricClear').addEventListener('click', function () {
      columnDraft = [];
      draftFrozenCount = 0;
      renderMetricModal();
    });
    $('metricReset').addEventListener('click', function () {
      columnDraft = page.defaultKeys.slice();
      draftFrozenCount = 0;
      $('metricSearch').value = '';
      renderMetricModal();
    });
    $('metricSaveCommon').addEventListener('change', function () {
      var input = $('metricSaveName');
      input.hidden = !$('metricSaveCommon').checked;
      if (input.hidden) input.value = '';
    });
    $('metricSelectedList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-remove-col]');
      if (!btn) return;
      toggleMetric(btn.getAttribute('data-remove-col'), false);
      renderMetricModal();
    });
    var dragKey = '';
    $('metricSelectedList').addEventListener('dragstart', function (e) {
      var item = e.target.closest('[data-metric]');
      if (!item) return;
      dragKey = item.getAttribute('data-metric');
      item.classList.add('is-dragging');
    });
    $('metricSelectedList').addEventListener('dragover', function (e) {
      e.preventDefault();
      var item = e.target.closest('[data-metric], .metric-freeze');
      $('metricSelectedList').querySelectorAll('.is-drag-over').forEach(function (el) { el.classList.remove('is-drag-over'); });
      if (item) item.classList.add('is-drag-over');
    });
    $('metricSelectedList').addEventListener('drop', function (e) {
      e.preventDefault();
      if (!dragKey) return;
      var from = columnDraft.indexOf(dragKey);
      if (from < 0) return;
      columnDraft.splice(from, 1);
      var freezeEl = e.target.closest('.metric-freeze');
      var item = e.target.closest('[data-metric]');
      if (freezeEl) {
        var above = from < draftFrozenCount;
        columnDraft.splice(Math.max(0, draftFrozenCount - (above ? 1 : 0)), 0, dragKey);
        if (!above) draftFrozenCount += 1;
      } else if (item) {
        var to = Number(item.getAttribute('data-index'));
        if (from < to) to -= 1;
        if (to < 0) to = 0;
        columnDraft.splice(to, 0, dragKey);
        if (to < draftFrozenCount && from >= draftFrozenCount) draftFrozenCount += 1;
        if (to >= draftFrozenCount && from < draftFrozenCount) draftFrozenCount = Math.max(0, draftFrozenCount - 1);
      } else columnDraft.push(dragKey);
      dragKey = '';
      renderMetricModal();
    });
    $('metricSubmit').addEventListener('click', function () {
      if (!columnDraft.length) {
        UI.showToast('请至少选择 1 列');
        return;
      }
      var keys = normalizeKeys(columnDraft);
      var freeze = Math.min(draftFrozenCount, keys.length);
      var saveCommon = $('metricSaveCommon').checked;
      if (saveCommon) {
        var name = ($('metricSaveName').value || '').trim();
        if (!name) {
          UI.showToast('请输入名称');
          $('metricSaveName').focus();
          return;
        }
        if (presetNameExists(name, editingPresetId || undefined)) {
          UI.showToast('常用列名称已存在');
          return;
        }
        if (editingPresetId) {
          var editing = findPreset(editingPresetId);
          if (editing) {
            editing.name = name;
            editing.keys = keys.slice();
            editing.frozenCount = freeze;
          }
          savePresets();
          UI.closeModal('metricModal');
          applyColumns(keys, freeze, editingPresetId);
          editingPresetId = '';
          UI.showToast('常用列已更新');
          return;
        }
        var preset = { id: 'preset_' + (presetSeq++), name: name, keys: keys.slice(), frozenCount: freeze };
        columnPresets.push(preset);
        savePresets();
        UI.closeModal('metricModal');
        applyColumns(keys, freeze, preset.id);
        UI.showToast('常用列已保存');
        return;
      }
      if (editingPresetId) {
        var current = findPreset(editingPresetId);
        if (current) {
          current.keys = keys.slice();
          current.frozenCount = freeze;
          savePresets();
        }
        UI.closeModal('metricModal');
        applyColumns(keys, freeze, editingPresetId);
        editingPresetId = '';
        UI.showToast('自定义列已更新');
        return;
      }
      UI.closeModal('metricModal');
      applyColumns(keys, freeze, activePresetId === 'default' ? 'default' : activePresetId);
      UI.showToast('自定义列已更新');
    });
    $('presetDeleteOk').addEventListener('click', function () {
      columnPresets = columnPresets.filter(function (item) { return item.id !== presetDeleteId; });
      if (activePresetId === presetDeleteId) activePresetId = 'default';
      savePresets();
      renderPresetMenu();
      UI.closeModal('presetDeleteModal');
      UI.showToast('已删除');
    });
    document.querySelectorAll('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        UI.closeModal(btn.getAttribute('data-close'));
        if (btn.getAttribute('data-close') === 'metricModal') editingPresetId = '';
      });
    });
    document.addEventListener('mousedown', function (e) {
      if (!metricPop.kind) return;
      if (e.target.closest('#metricFilterPop, #metricColorPop, [data-metric-filter], [data-metric-color]')) return;
      closeMetricPop();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (metricPop.kind) {
        closeMetricPop();
        return;
      }
      if ($('dataPanel').classList.contains('is-fullscreen')) setFullscreen(false);
    });
  }

  loadPresets();
  mount();
  bindFilters();
  bindEvents();
  renderPresetMenu();
  syncFilterVisibility();
  applyQuery('');
})();
