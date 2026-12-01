/* 投放系统 · 工具 / 任务中心 / 创建广告
 * 承接推广页「立即提交」写入的任务，并展示每条广告的创建进度。
 * 存储键与 tiktok-create-ad.js 保持一致。
 */
(function () {
  'use strict';

  var UI = window.ProductUI;
  if (!UI) return;

  var $ = UI.$;
  var escapeHtml = UI.escapeHtml;
  var STORE_KEY = 'wonder_ads_create_ad_tasks_v1';

  var STATUS_DOT = {
    '待开始': 'status-dot--pending',
    '进行中': 'status-dot--processing',
    '已完成': 'status-dot--done',
    '已失败': 'status-dot--error',
    '已取消': 'status-dot--ignored',
    '成功': 'status-dot--done',
    '失败': 'status-dot--error'
  };

  var FAIL_REASONS = [
    '40502：达到广告数量上限',
    '40133：请求过于频繁'
  ];

  /* 平台、产品与推广页同一套：选项无平台图标的是平台；产品随平台加载并带图标 */
  var ICON_BASE = /\/share-site\//.test(location.pathname) ? '../素材/平台图标/' : '素材/平台图标/';
  var PLATFORM_ICONS = {
    'TikTok Minis': ICON_BASE + 'TikTok.png',
    Android: ICON_BASE + 'Android.png',
    iOS: ICON_BASE + 'iOS.png'
  };
  var PLATFORMS = ['TikTok Minis', 'Android', 'iOS'];
  var MINIS_SEED = [
    ['44760363', 'Fun Overload'],
    ['44760156', 'Mind Block'],
    ['44760356', 'Brainy Find'],
    ['44760195', 'Life Story'],
    ['44760190', 'Brain Mix'],
    ['44758636', 'Flow Mix'],
    ['44759962', 'Life Choice'],
    ['44759891', 'Life Path'],
    ['44760174', 'Brainy Breakout'],
    ['44760164', 'Mind Escape'],
    ['44759426', 'Flow Master'],
    ['44759081', 'Brainy Win'],
    ['44758892', 'Path Flow'],
    ['44760064', 'Wukong Out'],
    ['44759538', 'Help Wukong'],
    ['44758558', 'Draw Rescue Wukong'],
    ['44759245', 'Save Wukong'],
    ['44760080', 'Tidy Hotpot'],
    ['44760005', 'Food Sort'],
    ['44759186', 'Hotpot Master'],
    ['44758887', 'Hyper Desh'],
    ['44760172', 'Sort Coin'],
    ['44759899', 'Sort Coin Master'],
    ['44758632', 'Piggy Coin Sort'],
    ['44759913', 'Sand Ball Drop'],
    ['44759682', 'Ball Sand'],
    ['44759628', 'Ball Run'],
    ['44759541', 'Brain Queen'],
    ['44758400', 'Brain Power Queen'],
    ['44758366', 'Eye Track'],
    ['44760215', '言葉を探す'],
    ['44759979', '文字の宝探し！'],
    ['44759157', '文字の奥に小文字'],
    ['44760160', '文字の中に文字!'],
    ['44760022', 'Count Sprint'],
    ['44759917', 'Digit Merge'],
    ['44759513', 'Diamond Match'],
    ['44758889', 'Diamond ASMR'],
    ['44758476', 'Gems Color Puzzle'],
    ['44759278', 'Brain Power King'],
    ['44760120', 'Word Dig'],
    ['44759570', 'Cute Gun Bump'],
    ['44758408', 'Word Player'],
    ['44759961', 'Card Group'],
    ['44759636', 'Dual Gun Clash'],
    ['44758881', 'Card Assort'],
    ['44759773', 'Tile Stack!'],
    ['44758456', 'Sort Stack'],
    ['44760310', 'Mad Moto'],
    ['44760203', 'Color Tetris']
  ];
  var APP_SEED = [
    ['10001', 'Life Story', 'Android'],
    ['10002', 'Flow Master', 'Android'],
    ['10003', 'Path Flow', 'Android'],
    ['10004', 'Brain Power King', 'iOS'],
    ['10005', 'Word Dig', 'iOS'],
    ['10006', 'Cute Gun Bump', 'iOS'],
    ['10007', 'Mad Moto', 'Android'],
    ['10008', 'Color Tetris', 'iOS']
  ];
  var PRODUCTS = MINIS_SEED.map(function (item) {
    return { productId: item[0], name: item[1], platform: 'TikTok Minis' };
  }).concat(APP_SEED.map(function (item) {
    return { productId: item[0], name: item[1], platform: item[2] };
  }));

  var accountSerial = 1;

  function productAbbr(name) {
    var words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return 'MINI';
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words.map(function (word) { return word.charAt(0); }).join('').slice(0, 4).toUpperCase();
  }

  /* 一条任务默认 10 个广告账户，且都挂在同一款产品上 */
  function accountsFor(productName, count) {
    var total = count || 10;
    var abbr = productAbbr(productName);
    var opts = ['A', 'B', 'C'];
    var list = [];
    var i;
    for (i = 0; i < total; i += 1) {
      accountSerial += 1;
      list.push({
        id: '73410088' + String(10000000 + accountSerial),
        name: abbr + '_TT_BV_TM_YH' + opts[i % 3] + '_' + (i < 9 ? '0' : '') + (i + 1)
      });
    }
    return list;
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatYMD(d) {
    if (!d) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function shiftDate(offset) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    return d;
  }

  function at(offset, time) {
    var d = shiftDate(offset);
    return formatYMD(d) + ' ' + time;
  }

  function ymdCompact(offset) {
    var d = shiftDate(offset);
    return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate());
  }

  function nowText() {
    var d = new Date();
    return formatYMD(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function last7() {
    var end = shiftDate(0);
    var start = shiftDate(6);
    return [start, end];
  }

  function statusHtml(status) {
    var cls = STATUS_DOT[status] || '';
    return '<span class="status-dot ' + cls + '">' + escapeHtml(status || '-') + '</span>';
  }

  function readStore() {
    try {
      var list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  function writeStore(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
    } catch (err) { /* 原型忽略配额失败 */ }
  }

  function persistTask(task) {
    if (!task || task.source === 'seed') return;
    var list = readStore();
    var found = false;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (String(list[i].id) === String(task.id)) {
        list[i] = task;
        found = true;
        break;
      }
    }
    if (!found) list.unshift(task);
    writeStore(list);
  }

  function fakeId(kind, n) {
    var base = kind === 'campaign' ? 1851000000000000 : kind === 'adGroup' ? 1852000000000000 : 1853000000000000;
    return String(base + n);
  }

  function lineStatus(status) {
    if (status === '成功') return '已完成';
    if (status === '失败') return '已失败';
    return status;
  }

  function assignResultIds(task) {
    var campaignIds = {};
    var groupIds = {};
    var seq = 1;
    (task.items || []).forEach(function (item) {
      if (item.status !== '已完成') return;
      var campaignKey = item.accountId + '\n' + item.campaignName;
      var groupKey = campaignKey + '\n' + item.adGroupName;
      if (!campaignIds[campaignKey]) campaignIds[campaignKey] = item.campaignId || fakeId('campaign', seq++);
      item.campaignId = campaignIds[campaignKey];
      if (!groupIds[groupKey]) groupIds[groupKey] = item.adGroupId || fakeId('adGroup', seq++);
      item.adGroupId = groupIds[groupKey];
      if (!item.adId) item.adId = fakeId('ad', seq++);
    });
  }

  function buildItems(cfg) {
    var dim = cfg.dim || '推广系列';
    var items = [];
    var campaignSeq = 0;
    var groupSeq = 0;
    var adSeq = 0;
    var day = ymdCompact(cfg.offset);
    cfg.accounts.forEach(function (acc) {
      var accountCampaign = null;
      var accountGroup = null;
      var i;
      for (i = 0; i < cfg.perAccount; i += 1) {
        var campaignIndex;
        var groupIndex;
        var adIndex;
        if (dim === '广告') {
          if (accountCampaign == null) accountCampaign = campaignSeq++;
          if (accountGroup == null) accountGroup = groupSeq++;
          campaignIndex = accountCampaign;
          groupIndex = accountGroup;
          adIndex = adSeq++;
        } else if (dim === '广告组') {
          if (accountCampaign == null) accountCampaign = campaignSeq++;
          campaignIndex = accountCampaign;
          groupIndex = groupSeq++;
          adIndex = adSeq++;
        } else {
          campaignIndex = campaignSeq++;
          groupIndex = groupSeq++;
          adIndex = adSeq++;
        }
        var index = items.length;
        var status = lineStatus((cfg.statuses && cfg.statuses[index]) || cfg.fillStatus || '已完成');
        var message = '';
        if (status === '已失败') {
          message = (cfg.messages && cfg.messages[index]) || FAIL_REASONS[index % FAIL_REASONS.length];
        }
        items.push({
          key: acc.id + '-' + index,
          accountId: acc.id,
          accountName: acc.name,
          campaignName: day + '_' + cfg.productName + '_minigame_VBO_troas_US_EU_ROW_' + (campaignIndex + 1),
          adGroupName: day + '_' + (groupIndex + 1),
          adName: day + '_' + (adIndex + 1),
          campaignId: '',
          adGroupId: '',
          adId: '',
          status: status,
          message: message
        });
      }
    });
    return items;
  }

  function makeTask(cfg) {
    var task = {
      id: cfg.id,
      source: 'seed',
      productId: cfg.productId,
      productName: cfg.productName,
      channel: cfg.channel || 'TikTok',
      platform: cfg.platform || 'TikTok Minis',
      setup: '升级版Smart+ 推广系列',
      objective: 'TikTok 即时增长',
      promoType: '小游戏',
      splitDimension: cfg.dim || '推广系列',
      creativeAlloc: cfg.alloc || '账户复用',
      budgetText: cfg.budgetText,
      bidText: cfg.bidText,
      accounts: cfg.accounts.map(function (acc) { return { id: acc.id, name: acc.name }; }),
      creator: cfg.creator,
      createdAt: at(cfg.offset, cfg.time),
      finishedAt: cfg.finished ? at(cfg.offset, cfg.finished) : '',
      updatedAt: cfg.finished ? at(cfg.offset, cfg.finished) : at(cfg.offset, cfg.time),
      status: cfg.status,
      items: buildItems(cfg)
    };
    assignResultIds(task);
    return task;
  }

  function buildSeeds() {
    return [
      makeTask({
        id: '100001', offset: 0, time: '09:18:22', status: '进行中',
        productId: '44760363', productName: 'Fun Overload', creator: '用户A',
        accounts: accountsFor('Fun Overload'), perAccount: 2, dim: '推广系列',
        statuses: ['成功', '成功', '进行中', '待开始'], fillStatus: '待开始',
        budgetText: '预算优化开 · 日预算 10000.00', bidText: '目标ROAS 1.20'
      }),
      makeTask({
        id: '100002', offset: 0, time: '11:06:40', status: '待开始',
        productId: '44760356', productName: 'Brainy Find', creator: '用户C',
        accounts: accountsFor('Brainy Find'), perAccount: 2,
        statuses: ['待开始', '待开始'], fillStatus: '待开始',
        budgetText: '预算优化开 · 日预算 200.00', bidText: '目标ROAS 1.00'
      }),
      makeTask({
        id: '100003', offset: 1, time: '16:42:11', finished: '16:48:02', status: '已完成',
        productId: '44760156', productName: 'Mind Block', creator: '用户A',
        accounts: accountsFor('Mind Block'), perAccount: 3, dim: '广告组',
        budgetText: '预算优化开 · 总预算 50000.00', bidText: '目标ROAS 1.20'
      }),
      makeTask({
        id: '100004', offset: 1, time: '18:26:05', status: '进行中',
        productId: '44760064', productName: 'Wukong Out', creator: '用户B',
        accounts: accountsFor('Wukong Out'), perAccount: 3, dim: '广告组', alloc: '平均分配',
        statuses: ['成功', '成功', '成功', '进行中', '待开始', '待开始'], fillStatus: '待开始',
        budgetText: '预算优化关 · 日预算 200.00', bidText: '最高价值'
      }),
      makeTask({
        id: '100005', offset: 2, time: '10:15:33', finished: '10:21:18', status: '已失败',
        productId: '44760195', productName: 'Life Story', creator: '用户B',
        accounts: accountsFor('Life Story'), perAccount: 2,
        statuses: ['成功', '成功', '失败', '失败'],
        messages: [null, null, '40502：达到广告数量上限', '40133：请求过于频繁'],
        budgetText: '预算优化开 · 日预算 10000.00', bidText: '目标ROAS 1.00'
      }),
      makeTask({
        id: '100006', offset: 3, time: '14:02:47', finished: '14:06:11', status: '已失败',
        productId: '44760190', productName: 'Brain Mix', creator: '用户A',
        accounts: accountsFor('Brain Mix'), perAccount: 2, fillStatus: '失败',
        statuses: ['失败', '失败'],
        messages: ['40502：达到广告数量上限', '40133：请求过于频繁'],
        budgetText: '预算优化开 · 日预算 200.00', bidText: '目标ROAS 1.20'
      }),
      makeTask({
        id: '100007', offset: 4, time: '09:40:16', finished: '09:44:02', status: '已取消',
        productId: '44758636', productName: 'Flow Mix', creator: '用户B',
        accounts: accountsFor('Flow Mix'), perAccount: 2, fillStatus: '已取消',
        statuses: ['成功', '已取消'],
        budgetText: '预算优化开 · 总预算 50000.00', bidText: '目标ROAS 1.00'
      }),
      makeTask({
        id: '100008', offset: 5, time: '13:28:54', finished: '13:36:20', status: '已完成',
        productId: '44759962', productName: 'Life Choice', creator: '用户C',
        accounts: accountsFor('Life Choice'), perAccount: 2, dim: '广告', alloc: '平均分配',
        budgetText: '预算优化关 · 日预算 200.00', bidText: '目标ROAS 1.20'
      }),
      makeTask({
        id: '100009', offset: 6, time: '17:11:09', finished: '17:18:41', status: '已失败',
        productId: '44759891', productName: 'Life Path', creator: '用户A',
        accounts: accountsFor('Life Path'), perAccount: 3, dim: '广告组',
        statuses: ['成功', '成功', '失败'],
        messages: [null, null, '40502：达到广告数量上限'],
        budgetText: '预算优化开 · 日预算 10000.00', bidText: '最高价值'
      }),
      makeTask({
        id: '100010', offset: 8, time: '11:22:30', finished: '11:29:04', status: '已完成',
        productId: '44760174', productName: 'Brainy Breakout', creator: '用户B',
        accounts: accountsFor('Brainy Breakout'), perAccount: 2,
        budgetText: '预算优化开 · 日预算 200.00', bidText: '目标ROAS 1.00'
      }),
      makeTask({
        id: '100011', offset: 10, time: '15:47:18', finished: '15:50:44', status: '已失败',
        productId: '44760164', productName: 'Mind Escape', creator: '用户C',
        accounts: accountsFor('Mind Escape'), perAccount: 1, fillStatus: '失败',
        statuses: ['失败', '失败'],
        messages: ['40133：请求过于频繁', '40502：达到广告数量上限'],
        budgetText: '预算优化开 · 日预算 10000.00', bidText: '目标ROAS 1.20'
      }),
      makeTask({
        id: '100012', offset: 12, time: '08:33:57', status: '进行中',
        productId: '44759426', productName: 'Flow Master', creator: '用户A',
        accounts: accountsFor('Flow Master'), perAccount: 3, fillStatus: '待开始',
        statuses: ['成功', '进行中', '待开始'],
        budgetText: '预算优化关 · 日预算 200.00', bidText: '目标ROAS 1.00'
      })
    ];
  }

  function normalizeTask(task) {
    task.source = task.source || 'submit';
    task.accounts = task.accounts || [];
    task.items = task.items || [];
    task.budgetText = task.budgetText || '-';
    task.bidText = task.bidText || '-';
    task.channel = task.channel || 'TikTok';
    task.platform = task.platform || 'TikTok Minis';
    task.updatedAt = task.updatedAt || task.finishedAt || task.createdAt || '';
    (task.items || []).forEach(function (item) {
      item.status = lineStatus(item.status);
    });
    if (task.status === '部分成功') task.status = '已失败';
    return task;
  }

  function sortTasks() {
    tasks.sort(function (a, b) {
      if (a.createdAt === b.createdAt) return String(b.id).localeCompare(String(a.id));
      return a.createdAt < b.createdAt ? 1 : -1;
    });
  }

  var tasks = buildSeeds();

  function settleStoreIds(list) {
    var seen = {};
    var n;
    for (n = 100001; n <= 100012; n += 1) seen[String(n)] = true;
    var changed = false;
    list.forEach(function (task) {
      var id = String(task && task.id || '');
      if (/^\d{6}$/.test(id) && !seen[id]) {
        seen[id] = true;
        return;
      }
      task.id = '';
      changed = true;
    });
    list.forEach(function (task) {
      if (task.id) return;
      var next = 100013;
      while (seen[String(next)]) next += 1;
      task.id = String(next);
      seen[task.id] = true;
    });
    if (changed) writeStore(list);
    return list;
  }

  function reloadSubmitted() {
    var incoming = settleStoreIds(readStore()).map(normalizeTask);
    var seeds = tasks.filter(function (task) { return task.source !== 'submit'; });
    var oldIds = tasks.filter(function (task) { return task.source === 'submit'; }).map(function (task) {
      return String(task.id);
    }).join('|');
    tasks = incoming.concat(seeds);
    sortTasks();
    var newIds = incoming.map(function (task) { return String(task.id); }).join('|');
    return oldIds !== newIds;
  }

  function findTask(id) {
    var i;
    for (i = 0; i < tasks.length; i += 1) {
      if (String(tasks[i].id) === String(id)) return tasks[i];
    }
    return null;
  }

  function levelStats(task, level) {
    var groups = {};
    (task.items || []).forEach(function (item) {
      var key = item.accountId + '\n' + item.campaignName;
      if (level !== 'campaign') key += '\n' + item.adGroupName;
      if (level === 'ad') key += '\n' + item.adName + '\n' + (item.key || '');
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    var total = 0;
    var ok = 0;
    Object.keys(groups).forEach(function (key) {
      total += 1;
      if (groups[key].every(function (item) { return item.status === '已完成'; })) ok += 1;
    });
    return { ok: ok, total: total };
  }

  function progressText(task) {
    var campaign = levelStats(task, 'campaign');
    var group = levelStats(task, 'adGroup');
    var ad = levelStats(task, 'ad');
    return '系列 ' + campaign.ok + '/' + campaign.total +
      ' · 组 ' + group.ok + '/' + group.total +
      ' · 广告 ' + ad.ok + '/' + ad.total;
  }

  function failCount(task) {
    return (task.items || []).filter(function (item) { return item.status === '已失败'; }).length;
  }

  function recomputeStatus(task) {
    var items = task.items || [];
    if (!items.length) return '待开始';
    var counts = { '已完成': 0, '已失败': 0, '进行中': 0, '待开始': 0, '已取消': 0 };
    items.forEach(function (item) {
      if (counts[item.status] != null) counts[item.status] += 1;
    });
    var n = items.length;
    if (counts['进行中'] || (counts['待开始'] && counts['待开始'] !== n)) return '进行中';
    if (counts['待开始'] === n) return '待开始';
    if (counts['已完成'] === n) return '已完成';
    if (counts['已失败'] === n) return '已失败';
    if (counts['已取消'] === n) return '已取消';
    if (counts['已失败']) return '已失败';
    if (counts['已取消']) return '已取消';
    return '已完成';
  }

  function canCancel(task) {
    return task.status === '待开始' || task.status === '进行中';
  }

  function canRetry(task) {
    return task.status === '已失败' || task.status === '已取消';
  }

  function cancelTask(task) {
    (task.items || []).forEach(function (item) {
      if (item.status === '待开始' || item.status === '进行中') {
        item.status = '已取消';
        item.message = '';
      }
    });
    task.status = '已取消';
    if (!task.finishedAt) task.finishedAt = nowText();
    task.updatedAt = nowText();
    persistTask(task);
  }

  function retryFailed(task, onlyKey) {
    var onlySet = null;
    if (Array.isArray(onlyKey)) {
      onlySet = {};
      onlyKey.forEach(function (key) { onlySet[key] = true; });
    } else if (onlyKey) {
      onlySet = {};
      onlySet[onlyKey] = true;
    }
    var any = false;
    (task.items || []).forEach(function (item) {
      if (item.status !== '已失败' && item.status !== '已取消') return;
      if (onlySet && !onlySet[item.key]) return;
      item.status = '待开始';
      item.message = '';
      any = true;
    });
    if (!any) return false;
    task.status = '待开始';
    task.finishedAt = '';
    task.updatedAt = nowText();
    persistTask(task);
    return true;
  }

  function cancelItems(task, keys) {
    var set = {};
    (keys || []).forEach(function (key) { set[key] = true; });
    var found = 0;
    (task.items || []).forEach(function (item) {
      if (!set[item.key]) return;
      if (item.status !== '待开始' && item.status !== '进行中') return;
      item.status = '已取消';
      item.message = '';
      found += 1;
    });
    if (!found) return 0;
    task.status = recomputeStatus(task);
    task.updatedAt = nowText();
    if (task.status !== '待开始' && task.status !== '进行中' && !task.finishedAt) {
      task.finishedAt = task.updatedAt;
    }
    persistTask(task);
    return found;
  }

  function cancelItem(task, key) {
    return cancelItems(task, [key]) > 0;
  }

  var state = {
    draft: { channel: '', platform: [], product: [], account: '', status: '', creator: '', start: null, end: null },
    applied: null,
    page: 1,
    pageSize: 20,
    paginationBound: false
  };

  var detailId = '';
  var subDraft = { status: '', account: '' };
  var subApplied = { status: '', account: '' };
  var subPage = 1;
  var subPageSize = 10;
  var subPaginationBound = false;
  var pendingConfirm = null;
  var selectedKeys = {};

  function parseMultiLineKw(raw) {
    return String(raw || '')
      .split(/[\n\r,，;；\s]+/)
      .map(function (s) { return s.trim().toLowerCase(); })
      .filter(Boolean);
  }

  function matchAccountKw(task, raw) {
    var tokens = parseMultiLineKw(raw);
    if (!tokens.length) return true;
    return (task.accounts || []).some(function (acc) {
      var name = String(acc.name || '').toLowerCase();
      var id = String(acc.id || '').toLowerCase();
      return tokens.some(function (token) {
        return name.indexOf(token) !== -1 || id.indexOf(token) !== -1;
      });
    });
  }

  function productOptions() {
    return PRODUCTS.filter(function (item) {
      return !state.draft.platform.length || state.draft.platform.indexOf(item.platform) >= 0;
    }).map(function (item) { return item.name; });
  }

  function productPlatform(name) {
    var i;
    for (i = 0; i < PRODUCTS.length; i += 1) {
      if (PRODUCTS[i].name === name) return PRODUCTS[i].platform;
    }
    return '';
  }

  function productIconHtml(platform) {
    var src = PLATFORM_ICONS[platform];
    if (!src) return '';
    return '<span class="select-option-icon"><img src="' + src + '" alt="" /></span>';
  }

  function pruneProducts() {
    var allowed = productOptions();
    state.draft.product = (state.draft.product || []).filter(function (name) {
      return allowed.indexOf(name) >= 0;
    });
  }

  function applyFilters() {
    state.applied = {
      channel: state.draft.channel || '',
      platform: (state.draft.platform || []).slice(),
      product: (state.draft.product || []).slice(),
      account: state.draft.account || '',
      status: state.draft.status || '',
      creator: state.draft.creator || '',
      start: state.draft.start,
      end: state.draft.end
    };
    state.page = 1;
  }

  function inDateRange(task) {
    var applied = state.applied;
    if (!applied || !applied.start || !applied.end) return true;
    var day = String(task.createdAt || '').slice(0, 10);
    return day >= formatYMD(applied.start) && day <= formatYMD(applied.end);
  }

  function getFilteredRows() {
    var applied = state.applied;
    if (!applied) return tasks.slice();
    var account = applied.account || '';
    return tasks.filter(function (task) {
      if (applied.channel && task.channel !== applied.channel) return false;
      if (applied.platform.length && applied.platform.indexOf(task.platform) < 0) return false;
      if (applied.product.length && applied.product.indexOf(task.productName) < 0) return false;
      if (!matchAccountKw(task, account)) return false;
      if (applied.status && task.status !== applied.status) return false;
      if (applied.creator && task.creator !== applied.creator) return false;
      if (!inDateRange(task)) return false;
      return true;
    });
  }

  function idCell(id) {
    return escapeHtml(id);
  }

  function linkBtn(label, act, id, enabled, extra) {
    return '<button class="link" type="button" data-act="' + act + '" data-id="' + escapeHtml(id) + '"' +
      (extra || '') + (enabled ? '' : ' disabled') + '>' + label + '</button>';
  }

  function actionHtml(task) {
    return '<div class="action-links">' +
      linkBtn('详情', 'detail', task.id, true) +
      linkBtn('取消', 'cancel', task.id, canCancel(task)) +
      linkBtn('重试', 'retry', task.id, canRetry(task)) +
      '</div>';
  }

  function accountNames(task) {
    return (task.accounts || []).map(function (acc) { return acc.name; }).filter(Boolean);
  }

  function accountCell(names) {
    if (!names.length) return '-';
    return '<span class="acct-tip" data-accounts="' + encodeURIComponent(JSON.stringify(names)) + '">' +
      escapeHtml(names.join('、')) + '</span>';
  }

  function renderTable() {
    var rows = getFilteredRows();
    var total = rows.length;
    var totalPages = Math.max(1, Math.ceil(total / state.pageSize) || 1);
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.pageSize;
    var pageRows = rows.slice(start, start + state.pageSize);
    var body = $('tableBody');
    var empty = $('emptyTip');
    if (body) {
      body.innerHTML = pageRows.map(function (task) {
        var names = accountNames(task);
        var progress = progressText(task);
        return '<tr>' +
          '<td>' + idCell(task.id) + '</td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(task.channel || '') + '">' + escapeHtml(task.channel || '-') + '</td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(task.platform || '') + '">' + escapeHtml(task.platform || '-') + '</td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(task.productName || '') + '">' + escapeHtml(task.productName || '-') + '</td>' +
          '<td>' + accountCell(names) + '</td>' +
          '<td>' + statusHtml(task.status) + '</td>' +
          '<td class="cell-ellipsis cell-progress" title="' + escapeHtml(progress) + '">' + escapeHtml(progress) + '</td>' +
          '<td>' + escapeHtml(task.creator || '-') + '</td>' +
          '<td>' + escapeHtml(task.createdAt || '-') + '</td>' +
          '<td>' + escapeHtml(task.updatedAt || '-') + '</td>' +
          '<td class="col-action">' + actionHtml(task) + '</td>' +
          '</tr>';
      }).join('');
    }
    if (empty) empty.hidden = total !== 0;

    UI.renderPagination({
      containerId: 'pagination',
      total: total,
      page: state.page,
      pageSize: state.pageSize
    });
    if (!state.paginationBound) {
      state.paginationBound = true;
      UI.bindPagination({
        containerId: 'pagination',
        getPage: function () { return state.page; },
        getPageSize: function () { return state.pageSize; },
        getTotal: function () { return getFilteredRows().length; },
        onPageChange: function (p) { state.page = p; renderTable(); },
        onPageSizeChange: function (s) { state.pageSize = s; state.page = 1; renderTable(); }
      });
    }
    if (window.ColResize) window.ColResize.initAll(document);
  }

  function pairCell(name, id) {
    var idHtml = id
      ? '<span class="pair__id"><span class="pair__id-text" title="' + escapeHtml(id) + '">' + escapeHtml(id) + '</span>' +
        '<button class="copy-btn" type="button" data-copy="' + escapeHtml(id) + '" aria-label="复制">' + UI.COPY_ICON + '</button></span>'
      : '<span class="pair__id"><span class="pair__id-text">-</span></span>';
    return '<div class="pair"><div class="pair__name" title="' + escapeHtml(name || '-') + '">' + escapeHtml(name || '-') + '</div>' + idHtml + '</div>';
  }

  function kv(label, valueHtml, wide) {
    return '<div class="detail-kv' + (wide ? ' detail-kv--wide' : '') + '">' +
      '<span class="detail-kv__label">' + escapeHtml(label) + '</span>' +
      '<span class="detail-kv__value">' + valueHtml + '</span></div>';
  }

  function textOrDash(value) {
    var text = String(value || '').trim();
    return text ? escapeHtml(text) : '-';
  }

  function detailItems(task) {
    var status = subApplied.status;
    var tokens = parseMultiLineKw(subApplied.account);
    return (task.items || []).filter(function (item) {
      if (status && item.status !== status) return false;
      if (!tokens.length) return true;
      var name = String(item.accountName || '').toLowerCase();
      var id = String(item.accountId || '').toLowerCase();
      return tokens.some(function (token) {
        return name.indexOf(token) !== -1 || id.indexOf(token) !== -1;
      });
    });
  }

  function itemAction(task, item) {
    var extra = ' data-key="' + escapeHtml(item.key) + '"';
    return '<div class="action-links">' +
      linkBtn('取消', 'cancel-item', task.id, itemCanCancel(item), extra) +
      linkBtn('重试', 'retry-item', task.id, itemCanRetry(item), extra) +
      '</div>';
  }

  function itemCanCancel(item) {
    return item.status === '待开始' || item.status === '进行中';
  }

  function itemCanRetry(item) {
    return item.status === '已失败' || item.status === '已取消';
  }

  function currentPageRows(rows) {
    var start = (subPage - 1) * subPageSize;
    return rows.slice(start, start + subPageSize);
  }

  function selectedItems(rows) {
    return rows.filter(function (item) { return selectedKeys[item.key]; });
  }

  function syncSubBatch(rows) {
    var selected = selectedItems(rows || []);
    var cancelBtn = $('subBatchCancelBtn');
    var retryBtn = $('subBatchRetryBtn');
    var hasSelection = selected.length > 0;
    if (cancelBtn) cancelBtn.disabled = !hasSelection;
    if (retryBtn) retryBtn.disabled = !hasSelection;
    var pageRows = currentPageRows(rows || []);
    var pageSelected = pageRows.filter(function (item) { return selectedKeys[item.key]; }).length;
    var all = $('subCheckAll');
    if (all) {
      all.disabled = pageRows.length === 0;
      all.checked = pageRows.length > 0 && pageSelected === pageRows.length;
      all.indeterminate = pageSelected > 0 && pageSelected < pageRows.length;
    }
  }

  function renderDetail() {
    var task = findTask(detailId);
    var body = $('subTableBody');
    var empty = $('subEmptyTip');
    if (!task) {
      if (body) body.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    var rows = detailItems(task);
    var total = rows.length;
    var totalPages = Math.max(1, Math.ceil(total / subPageSize) || 1);
    if (subPage > totalPages) subPage = totalPages;
    var start = (subPage - 1) * subPageSize;
    var pageRows = rows.slice(start, start + subPageSize);
    if (body) {
      body.innerHTML = pageRows.map(function (item) {
        var message = item.status === '已失败' && item.message
          ? '<span class="task-msg is-fail">' + escapeHtml(item.message) + '</span>'
          : '-';
        return '<tr>' +
          '<td class="col-check"><label class="cell-check"><input type="checkbox" data-row-check="' + escapeHtml(item.key) + '"' +
          (selectedKeys[item.key] ? ' checked' : '') + ' aria-label="选择" /></label></td>' +
          '<td>' + pairCell(item.accountName, item.accountId) + '</td>' +
          '<td>' + pairCell(item.campaignName, item.campaignId) + '</td>' +
          '<td>' + pairCell(item.adGroupName, item.adGroupId) + '</td>' +
          '<td>' + pairCell(item.adName, item.adId) + '</td>' +
          '<td>' + statusHtml(item.status) + '</td>' +
          '<td>' + message + '</td>' +
          '<td class="col-action">' + itemAction(task, item) + '</td>' +
          '</tr>';
      }).join('');
    }
    if (empty) empty.hidden = total !== 0;
    syncSubBatch(rows);
    UI.renderPagination({
      containerId: 'subPagination',
      total: total,
      page: subPage,
      pageSize: subPageSize
    });
    if (!subPaginationBound) {
      subPaginationBound = true;
      UI.bindPagination({
        containerId: 'subPagination',
        getPage: function () { return subPage; },
        getPageSize: function () { return subPageSize; },
        getTotal: function () {
          var current = findTask(detailId);
          return current ? detailItems(current).length : 0;
        },
        onPageChange: function (p) { subPage = p; renderDetail(); },
        onPageSizeChange: function (s) { subPageSize = s; subPage = 1; renderDetail(); }
      });
    }
    if (window.ColResize) window.ColResize.initAll(document.getElementById('detailDrawer'));
  }

  function openDetail(id) {
    detailId = String(id);
    subDraft = { status: '', account: '' };
    subApplied = { status: '', account: '' };
    subPage = 1;
    selectedKeys = {};
    if (subStatusApi) subStatusApi.syncLabel('');
    if (subAccountApi) subAccountApi.clear();
    renderDetail();
    UI.openDrawer('detailDrawer');
  }

  function refreshViews() {
    renderTable();
    if (detailId && document.getElementById('detailDrawer').classList.contains('is-open')) renderDetail();
  }

  var dateApi = UI.bindDateRange({
    wrapId: 'dateRangeWrap',
    triggerId: 'dateRangeTrigger',
    labelId: 'dateRangeLabel',
    panelId: 'datePanel',
    shortcutsId: 'dateShortcuts',
    calLeftId: 'dateCalLeft',
    calRightId: 'dateCalRight',
    prefix: '创建时间：',
    defaultShortcut: 'last7',
    onChange: function (start, end) {
      state.draft.start = start;
      state.draft.end = end;
    }
  });
  if (dateApi) {
    state.draft.start = dateApi.getStart();
    state.draft.end = dateApi.getEnd();
  }

  var productApi = null;
  var accountApi = UI.bindInputClearable({
    wrapId: 'accountKeywordWrap',
    inputId: 'accountKeyword',
    clearId: 'accountKeywordClear'
  });
  $('accountKeyword').addEventListener('input', function () { state.draft.account = this.value; });
  $('accountKeyword').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    $('queryBtn').click();
  });

  var channelApi = UI.bindSingleSelect({
    wrapId: 'channelWrap',
    triggerId: 'channelTrigger',
    panelId: 'channelPanel',
    labelId: 'channelLabel',
    clearId: 'channelClear',
    prefix: '渠道：',
    getValue: function () { return state.draft.channel; },
    onChange: function (v) { state.draft.channel = v; }
  });

  var platformApi = UI.bindMultiSelect({
    wrapId: 'platformWrap',
    triggerId: 'platformTrigger',
    panelId: 'platformPanel',
    labelId: 'platformLabel',
    listId: 'platformList',
    clearId: 'platformClear',
    prefix: '平台：',
    getOptions: function () { return PLATFORMS.slice(); },
    getSelected: function () { return state.draft.platform; },
    setSelected: function (arr) {
      state.draft.platform = arr || [];
      pruneProducts();
      if (productApi) productApi.render();
    }
  });

  productApi = UI.bindMultiSelect({
    wrapId: 'productWrap',
    triggerId: 'productTrigger',
    panelId: 'productPanel',
    labelId: 'productLabel',
    listId: 'productList',
    selectedId: 'productSelected',
    searchId: 'productSearch',
    countId: 'productCount',
    selectAllId: 'productSelectAll',
    clearId: 'productClear',
    prefix: '产品：',
    getOptions: productOptions,
    getIconHtml: function (name) { return productIconHtml(productPlatform(name)); },
    getSelected: function () { return state.draft.product; },
    setSelected: function (arr) { state.draft.product = arr || []; }
  });
  var productPanelClearBtn = $('productPanelClear');
  if (productPanelClearBtn) {
    productPanelClearBtn.addEventListener('click', function () {
      state.draft.product = [];
      if (productApi) productApi.render();
    });
  }

  var statusApi = UI.bindSingleSelect({
    wrapId: 'statusWrap',
    triggerId: 'statusTrigger',
    panelId: 'statusPanel',
    labelId: 'statusLabel',
    clearId: 'statusClear',
    prefix: '状态：',
    getValue: function () { return state.draft.status; },
    onChange: function (v) { state.draft.status = v; }
  });

  var creatorApi = UI.bindSingleSelect({
    wrapId: 'creatorWrap',
    triggerId: 'creatorTrigger',
    panelId: 'creatorPanel',
    labelId: 'creatorLabel',
    clearId: 'creatorClear',
    prefix: '创建人：',
    getValue: function () { return state.draft.creator; },
    onChange: function (v) { state.draft.creator = v; }
  });

  var subStatusApi = UI.bindSingleSelect({
    wrapId: 'subStatusWrap',
    triggerId: 'subStatusTrigger',
    panelId: 'subStatusPanel',
    labelId: 'subStatusLabel',
    clearId: 'subStatusClear',
    prefix: '状态：',
    getValue: function () { return subDraft.status; },
    onChange: function (v) { subDraft.status = v; }
  });

  var subAccountApi = UI.bindInputClearable({
    wrapId: 'subAccountWrap',
    inputId: 'subAccountKeyword',
    clearId: 'subAccountClear'
  });
  $('subAccountKeyword').addEventListener('input', function () { subDraft.account = this.value; });
  $('subAccountKeyword').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    $('subQueryBtn').click();
  });

  function resetMain() {
    state.draft.channel = '';
    state.draft.platform = [];
    state.draft.product = [];
    state.draft.account = '';
    state.draft.status = '';
    state.draft.creator = '';
    if (channelApi) channelApi.syncLabel('');
    if (platformApi) platformApi.render();
    if (productApi) productApi.render();
    if (accountApi) accountApi.clear();
    if (statusApi) statusApi.syncLabel('');
    if (creatorApi) creatorApi.syncLabel('');
    var range = last7();
    if (dateApi) dateApi.setRange(range[0], range[1], 'last7');
    state.draft.start = dateApi ? dateApi.getStart() : range[0];
    state.draft.end = dateApi ? dateApi.getEnd() : range[1];
    reloadSubmitted();
    applyFilters();
    renderTable();
  }

  $('queryBtn').addEventListener('click', function () {
    reloadSubmitted();
    applyFilters();
    renderTable();
  });
  $('resetBtn').addEventListener('click', resetMain);

  $('tableBody').addEventListener('click', function (e) {
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      e.preventDefault();
      UI.copyText(copyBtn.getAttribute('data-copy'));
      return;
    }
    var btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled) return;
    var task = findTask(btn.getAttribute('data-id'));
    if (!task) return;
    var act = btn.getAttribute('data-act');
    if (act === 'detail') {
      openDetail(task.id);
      return;
    }
    if (act === 'cancel') {
      pendingConfirm = { kind: 'cancel', id: task.id };
      $('cancelBody').textContent = '确认立即中断当前任务吗？';
      UI.openModal('cancelModal');
      return;
    }
    if (act === 'retry') {
      pendingConfirm = { kind: 'retry-task', id: task.id };
      $('retryBody').textContent = '确认从上一次失败的步骤开始重试吗？';
      UI.openModal('retryModal');
    }
  });

  $('detailDrawer').addEventListener('click', function (e) {
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      e.preventDefault();
      UI.copyText(copyBtn.getAttribute('data-copy'));
      return;
    }
    var btn = e.target.closest('[data-act="retry-item"], [data-act="cancel-item"]');
    if (!btn || btn.disabled) return;
    var act = btn.getAttribute('data-act');
    if (act === 'cancel-item') {
      pendingConfirm = { kind: 'cancel-item', id: btn.getAttribute('data-id'), key: btn.getAttribute('data-key') };
      $('cancelBody').textContent = '确认立即中断该广告吗？';
      UI.openModal('cancelModal');
      return;
    }
    pendingConfirm = { kind: 'retry-item', id: btn.getAttribute('data-id'), key: btn.getAttribute('data-key') };
    $('retryBody').textContent = '确认从上一次失败的步骤开始重试吗？';
    UI.openModal('retryModal');
  });

  $('subTable').addEventListener('change', function (e) {
    var input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') return;
    var task = findTask(detailId);
    if (!task) return;
    var rows = detailItems(task);
    if (input.id === 'subCheckAll') {
      currentPageRows(rows).forEach(function (item) {
        if (input.checked) selectedKeys[item.key] = true;
        else delete selectedKeys[item.key];
      });
      renderDetail();
      return;
    }
    var key = input.getAttribute('data-row-check');
    if (!key) return;
    if (input.checked) selectedKeys[key] = true;
    else delete selectedKeys[key];
    syncSubBatch(rows);
  });

  function openBatchConfirm(kind) {
    var task = findTask(detailId);
    if (!task) return;
    var selected = selectedItems(detailItems(task));
    if (kind === 'cancel') {
      var cancelKeys = selected.filter(itemCanCancel).map(function (row) { return row.key; });
      if (!cancelKeys.length) {
        UI.showToast('已选项中没有可取消的广告');
        return;
      }
      pendingConfirm = { kind: 'cancel-items', id: task.id, keys: cancelKeys };
      $('cancelBody').textContent = '确认立即中断已选广告吗？';
      UI.openModal('cancelModal');
      return;
    }
    var retryKeys = selected.filter(itemCanRetry).map(function (row) { return row.key; });
    if (!retryKeys.length) {
      UI.showToast('已选项中没有可重试的广告');
      return;
    }
    pendingConfirm = { kind: 'retry-items', id: task.id, keys: retryKeys };
    $('retryBody').textContent = '确认从上一次失败的步骤开始重试吗？';
    UI.openModal('retryModal');
  }

  $('subBatchCancelBtn').addEventListener('click', function () {
    if (this.disabled) return;
    openBatchConfirm('cancel');
  });
  $('subBatchRetryBtn').addEventListener('click', function () {
    if (this.disabled) return;
    openBatchConfirm('retry');
  });

  $('detailDrawerClose').addEventListener('click', function () {
    detailId = '';
    UI.closeDrawer('detailDrawer');
  });

  function applySubFilters() {
    subApplied = { status: subDraft.status || '', account: subDraft.account || '' };
    subPage = 1;
    selectedKeys = {};
    renderDetail();
  }

  $('subQueryBtn').addEventListener('click', applySubFilters);
  $('subResetBtn').addEventListener('click', function () {
    subDraft = { status: '', account: '' };
    if (subStatusApi) subStatusApi.syncLabel('');
    if (subAccountApi) subAccountApi.clear();
    applySubFilters();
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      UI.closeModal(btn.getAttribute('data-close'));
      pendingConfirm = null;
    });
  });

  $('cancelOk').addEventListener('click', function () {
    var pending = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal('cancelModal');
    if (!pending) return;
    if (pending.kind === 'cancel-items') {
      var batchTask = findTask(pending.id);
      var cancelled = batchTask ? cancelItems(batchTask, pending.keys) : 0;
      if (!cancelled) return;
      selectedKeys = {};
      UI.showToast('已取消已选广告', 'success');
      refreshViews();
      return;
    }
    if (pending.kind === 'cancel-item') {
      var lineTask = findTask(pending.id);
      if (!lineTask || !cancelItem(lineTask, pending.key)) return;
      UI.showToast('已取消该广告', 'success');
      refreshViews();
      return;
    }
    if (pending.kind !== 'cancel') return;
    var task = findTask(pending.id);
    if (!task || !canCancel(task)) return;
    cancelTask(task);
    UI.showToast('已取消该任务', 'success');
    refreshViews();
  });

  $('retryOk').addEventListener('click', function () {
    var pending = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal('retryModal');
    if (!pending) return;
    var task = findTask(pending.id);
    if (!task) return;
    if (pending.kind !== 'retry-item' && pending.kind !== 'retry-items' && !canRetry(task)) return;
    var ok = pending.kind === 'retry-item' || pending.kind === 'retry-items'
      ? retryFailed(task, pending.kind === 'retry-items' ? pending.keys : pending.key)
      : retryFailed(task);
    if (!ok) return;
    if (pending.kind === 'retry-items') selectedKeys = {};
    UI.showToast('已提交重试', 'success');
    refreshViews();
  });

  function bindAccountBubble() {
    var bubble = document.createElement('div');
    bubble.className = 'acct-bubble';
    bubble.hidden = true;
    document.body.appendChild(bubble);
    var anchor = null;
    var timer = null;
    var pressing = false;

    function selectionInside() {
      var sel = window.getSelection();
      return !!(sel && !sel.isCollapsed && sel.anchorNode && bubble.contains(sel.anchorNode));
    }

    function hide() {
      if (pressing || selectionInside()) return;
      bubble.hidden = true;
      anchor = null;
    }

    function scheduleHide() {
      clearTimeout(timer);
      timer = setTimeout(hide, 180);
    }

    function place() {
      if (!anchor) return;
      var rect = anchor.getBoundingClientRect();
      if (!rect.width && !rect.height) {
        bubble.hidden = true;
        anchor = null;
        return;
      }
      bubble.hidden = false;
      var bw = bubble.offsetWidth;
      var bh = bubble.offsetHeight;
      var left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - bw - 8));
      var top = rect.bottom + 4;
      if (top + bh > window.innerHeight - 8) top = rect.top - bh - 4;
      if (top < 8) top = 8;
      bubble.style.left = left + 'px';
      bubble.style.top = top + 'px';
    }

    function open(el) {
      var names = [];
      try {
        names = JSON.parse(decodeURIComponent(el.getAttribute('data-accounts') || ''));
      } catch (err) {
        names = [];
      }
      if (!names.length) return;
      clearTimeout(timer);
      anchor = el;
      bubble.innerHTML = names.map(function (name) {
        return '<div class="acct-bubble__line">' + escapeHtml(name) + '</div>';
      }).join('');
      place();
    }

    document.addEventListener('mouseover', function (e) {
      var tip = e.target.closest ? e.target.closest('.acct-tip') : null;
      if (tip) {
        open(tip);
        return;
      }
      if (bubble.contains(e.target)) clearTimeout(timer);
    });

    document.addEventListener('mouseout', function (e) {
      var fromTip = e.target.closest && e.target.closest('.acct-tip');
      var toNode = e.relatedTarget;
      var toTip = toNode && toNode.closest && toNode.closest('.acct-tip');
      var toBubble = toNode && bubble.contains(toNode);
      var fromBubble = bubble.contains(e.target);
      if (fromTip && fromTip === anchor && !toBubble) scheduleHide();
      if (fromBubble && !toTip && !(toNode && bubble.contains(toNode))) scheduleHide();
    });

    bubble.addEventListener('mousedown', function () {
      pressing = true;
      clearTimeout(timer);
    });

    document.addEventListener('mousedown', function (e) {
      if (bubble.hidden) return;
      if (bubble.contains(e.target) || (anchor && anchor.contains(e.target))) return;
      pressing = false;
      var sel = window.getSelection();
      if (sel) sel.removeAllRanges();
      bubble.hidden = true;
      anchor = null;
    });

    document.addEventListener('mouseup', function () {
      pressing = false;
    });

    window.addEventListener('scroll', function () {
      if (anchor) hide();
    }, true);
  }

  bindAccountBubble();

  window.addEventListener('focus', function () {
    if (!reloadSubmitted()) return;
    state.page = 1;
    refreshViews();
  });

  reloadSubmitted();
  applyFilters();
  renderTable();
})();
