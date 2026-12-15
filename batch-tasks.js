/* 工具 / 任务中心 / 批量任务 */
(function () {
  'use strict';

  var UI = window.ProductUI;
  if (!UI) return;

  var STATUS_DOT = {
    '待开始': 'status-dot--pending',
    '进行中': 'status-dot--processing',
    '已完成': 'status-dot--done',
    '已失败': 'status-dot--error',
    '已取消': 'status-dot--ignored'
  };

  function $(id) { return document.getElementById(id); }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function formatYMD(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function shiftDate(offset) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    return d;
  }

  function at(offset, time) {
    return formatYMD(shiftDate(offset)) + ' ' + time;
  }

  function last7() {
    return [shiftDate(6), shiftDate(0)];
  }

  function nowText() {
    var d = new Date();
    return formatYMD(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function task(id, page, objectName, action, total, status, success, fail, processing, creator, createdOffset, createdTime, updatedTime) {
    return {
      id: id,
      page: page,
      objectName: objectName,
      action: action,
      total: total,
      status: status,
      success: success,
      fail: fail,
      processing: processing,
      creator: creator,
      createdAt: at(createdOffset, createdTime),
      updatedAt: at(createdOffset, updatedTime)
    };
  }

  /* 覆盖图中的页面 / 对象 / 类型组合。日期相对今天，近 7 天内 15 条，另 1 条在窗口外。 */
  var tasks = [
    task('100016', '素材/素材库', '素材', '推送到渠道', 6, '进行中', 3, 0, 3, '用户B', 0, '11:32:00', '11:36:10'),
    task('100015', '素材/素材库', '素材', '推送到渠道', 4, '已完成', 4, 0, 0, '用户A', 0, '11:06:00', '11:12:28'),
    task('100014', '素材/素材库', '素材', '推送到渠道', 12, '待开始', 0, 0, 0, '用户A', 0, '10:20:00', '10:20:00'),
    task('100013', '素材/素材库', '素材', '同步到XMP', 20, '进行中', 6, 2, 12, '用户B', 0, '09:40:00', '09:48:18'),
    task('100012', '推广/TikTok', '推广系列', '开启', 15, '已完成', 15, 0, 0, '用户A', 1, '16:08:00', '16:12:41'),
    task('100011', '推广/TikTok', '推广系列', '暂停', 8, '已取消', 3, 5, 0, '用户C', 1, '11:15:00', '11:18:06'),
    task('100010', '推广/TikTok', '推广系列', '删除', 10, '已失败', 3, 7, 0, '用户B', 2, '14:02:00', '14:06:33'),
    task('100009', '推广/TikTok', '推广系列', '修改预算', 6, '进行中', 2, 0, 4, '用户A', 2, '18:22:00', '18:26:10'),
    task('100008', '推广/TikTok', '广告组', '开启', 9, '已完成', 9, 0, 0, '用户C', 3, '09:05:00', '09:11:52'),
    task('100007', '推广/TikTok', '广告组', '暂停', 4, '待开始', 0, 0, 0, '用户B', 3, '15:30:00', '15:30:00'),
    task('100006', '推广/TikTok', '广告组', '删除', 7, '已失败', 1, 6, 0, '用户A', 4, '08:48:00', '08:55:12'),
    task('100005', '推广/TikTok', '广告组', '修改预算', 5, '已完成', 5, 0, 0, '用户C', 4, '13:10:00', '13:16:40'),
    task('100004', '推广/TikTok', '广告组', '修改出价', 11, '进行中', 4, 1, 6, '用户B', 5, '10:02:00', '10:09:27'),
    task('100003', '推广/TikTok', '广告', '开启', 18, '已完成', 18, 0, 0, '用户A', 5, '16:40:00', '16:48:05'),
    task('100002', '推广/TikTok', '广告', '暂停', 3, '已取消', 0, 3, 0, '用户C', 6, '11:28:00', '11:29:16'),
    task('100001', '推广/TikTok', '广告', '删除', 14, '已失败', 8, 6, 0, '用户B', 8, '09:12:00', '09:20:44')
  ];

  var state = {
    draft: { objectName: '', action: '', status: '', creator: '', start: null, end: null },
    applied: null,
    page: 1,
    pageSize: UI.cachedPageSize(),
    paginationBound: false
  };

  var detailState = {
    id: '',
    draftStatus: '',
    appliedStatus: '',
    appliedKeyword: '',
    page: 1,
    pageSize: UI.cachedPageSize(),
    paginationBound: false
  };

  var pendingConfirm = null;
  var selectedKeys = {};

  var MATERIAL_BASES = ['CountSprint', 'DigitMerge', 'WordDig', 'MadMoto', 'DiamondMatch', 'TileStack'];
  var ENTITY_NAMES = ['Count Sprint', 'Digit Merge', 'Word Dig', 'Mad Moto', 'Diamond Match', 'Tile Stack'];
  var ACCOUNTS = [
    { name: 'COUNT_SPRINT_TT_1', id: '7341008810000001' },
    { name: 'DIGIT_MERGE_TT_2', id: '7341008810000002' },
    { name: 'WORD_DIG_TT_3', id: '7341008810000003' },
    { name: 'MAD_MOTO_TT_4', id: '7341008810000004' }
  ];

  var MATERIAL_COLS = [
    { check: true, width: 48 },
    { label: '操作对象', width: 120 },
    { label: '素材名称', width: 240 },
    { label: '操作类型', width: 120 },
    { label: '操作内容', width: 240 },
    { label: '状态', width: 100 },
    { label: '说明', width: 180 },
    { label: '操作', width: 120, action: true }
  ];

  var PROMO_COLS = [
    { check: true, width: 48 },
    { label: '广告账户', width: 200 },
    { label: '操作对象', width: 120 },
    { label: '对象明细', width: 200 },
    { label: '操作类型', width: 120 },
    { label: '操作内容', width: 180 },
    { label: '状态', width: 100 },
    { label: '说明', width: 180 },
    { label: '操作', width: 120, action: true }
  ];

  function statusHtml(status) {
    var cls = STATUS_DOT[status] || '';
    return '<span class="status-dot ' + cls + '">' + escapeHtml(status || '-') + '</span>';
  }

  function progressText(row) {
    if (row.status === '待开始') return '-';
    if (row.status === '进行中') {
      return '成功：' + row.success + '；失败：' + row.fail + '；进行中：' + row.processing;
    }
    return '成功：' + row.success + '；失败：' + row.fail;
  }

  function canCancel(row) {
    return row.status === '待开始' || row.status === '进行中';
  }

  function canRetry(row) {
    return row.status === '已失败' || row.status === '已取消';
  }

  function linkBtn(label, act, id, enabled) {
    return '<button class="link" type="button" data-act="' + act + '" data-id="' + escapeHtml(id) + '"' +
      (enabled ? '' : ' disabled') + '>' + label + '</button>';
  }

  function findTask(id) {
    var found = null;
    tasks.some(function (row) {
      if (String(row.id) !== String(id)) return false;
      found = row;
      return true;
    });
    return found;
  }

  function changeText(action, index) {
    if (action === '开启') return '暂停 → 开启';
    if (action === '暂停') return '开启 → 暂停';
    if (action === '删除') return index % 2 === 0 ? '暂停 → 删除' : '开启 → 删除';
    if (action === '修改预算') return '100.00 → 2000.00';
    if (action === '修改出价') return '1.00 → 1.20';
    return '-';
  }

  function taskItems(row) {
    var items = [];
    var material = row.objectName === '素材';
    function push(status, count, message) {
      var i;
      for (i = 0; i < count; i++) {
        var n = items.length;
        var item = {
          key: row.id + '-' + (n + 1),
          action: row.action,
          status: status,
          message: message
        };
        if (material) {
          var materialAccount = ACCOUNTS[n % ACCOUNTS.length];
          item.materialName = MATERIAL_BASES[n % MATERIAL_BASES.length] + '_1080x1920_' + pad(n + 1);
          item.accountName = materialAccount.name;
          item.accountId = materialAccount.id;
          item.channelMaterialId = status === '已完成'
            ? ('178900000010001' + String(10000 + n).slice(-4))
            : '';
          item.change = '-';
        } else {
          var account = ACCOUNTS[n % ACCOUNTS.length];
          var product = ENTITY_NAMES[n % ENTITY_NAMES.length];
          var seq = n + 1;
          item.accountName = account.name;
          item.accountId = account.id;
          item.campaignName = product + '-CAMP-' + seq;
          item.campaignId = String(1805523000000100 + seq);
          item.change = changeText(row.action, n);
          if (row.objectName === '广告组' || row.objectName === '广告') {
            item.adgroupName = product + '-ADG-' + seq;
            item.adgroupId = String(1905523000000100 + seq);
          }
          if (row.objectName === '广告') {
            item.adName = product + '-AD-' + seq;
            item.adId = String(2005523000000100 + seq);
          }
        }
        items.push(item);
      }
    }
    if (row.status === '待开始') {
      push('待开始', row.total, '-');
    } else if (row.status === '进行中') {
      push('已完成', row.success, '-');
      push('已失败', row.fail, '执行失败');
      push('进行中', row.processing, '-');
    } else if (row.status === '已取消') {
      push('已完成', row.success, '-');
      push('已取消', row.fail, '-');
    } else {
      push('已完成', row.success, '-');
      push('已失败', row.fail, '执行失败');
    }
    return items;
  }

  function ensureItems(row) {
    if (!row.items) row.items = taskItems(row);
    return row.items;
  }

  function recomputeStatus(row) {
    var items = row.items || [];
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

  function syncCounts(row) {
    var counts = { '已完成': 0, '已失败': 0, '进行中': 0, '待开始': 0, '已取消': 0 };
    ensureItems(row).forEach(function (item) {
      if (counts[item.status] != null) counts[item.status] += 1;
    });
    row.total = row.items.length;
    row.success = counts['已完成'];
    row.fail = counts['已失败'];
    row.processing = counts['进行中'];
    row.status = recomputeStatus(row);
    if (row.status === '已取消') row.fail = counts['已取消'] + counts['已失败'];
    row.updatedAt = nowText();
  }

  function itemCanCancel(item) {
    return item.status === '待开始' || item.status === '进行中';
  }

  function itemCanRetry(item) {
    return item.status === '已失败' || item.status === '已取消';
  }

  function cancelItems(row, keys) {
    var set = {};
    (keys || []).forEach(function (key) { set[key] = true; });
    var found = 0;
    ensureItems(row).forEach(function (item) {
      if (!set[item.key] || !itemCanCancel(item)) return;
      item.status = '已取消';
      item.message = '-';
      found += 1;
    });
    if (!found) return 0;
    syncCounts(row);
    return found;
  }

  function retryItems(row, keys) {
    var set = {};
    (keys || []).forEach(function (key) { set[key] = true; });
    var found = 0;
    ensureItems(row).forEach(function (item) {
      if (!set[item.key] || !itemCanRetry(item)) return;
      item.status = '进行中';
      item.message = '-';
      found += 1;
    });
    if (!found) return 0;
    syncCounts(row);
    return found;
  }

  function applyTaskCancel(row) {
    ensureItems(row).forEach(function (item) {
      if (item.status === '待开始' || item.status === '进行中') {
        item.status = '已取消';
        item.message = '-';
      }
    });
    syncCounts(row);
    row.status = '已取消';
    row.fail = Math.max(0, row.total - row.success);
    row.processing = 0;
    row.updatedAt = nowText();
  }

  function applyTaskRetry(row) {
    ensureItems(row).forEach(function (item) {
      if (item.status === '已失败' || item.status === '已取消') {
        item.status = '进行中';
        item.message = '-';
      }
    });
    syncCounts(row);
    row.status = '进行中';
    row.fail = 0;
    row.processing = ensureItems(row).filter(function (item) { return item.status === '进行中'; }).length;
    row.updatedAt = nowText();
  }

  function inDateRange(row) {
    var applied = state.applied;
    if (!applied || !applied.start || !applied.end) return true;
    var day = String(row.createdAt || '').slice(0, 10);
    return day >= formatYMD(applied.start) && day <= formatYMD(applied.end);
  }

  function filteredRows() {
    var applied = state.applied;
    var list = tasks.slice();
    if (applied) {
      list = list.filter(function (row) {
        if (applied.objectName && row.objectName !== applied.objectName) return false;
        if (applied.action && row.action !== applied.action) return false;
        if (applied.status && row.status !== applied.status) return false;
        if (applied.creator && row.creator !== applied.creator) return false;
        if (!inDateRange(row)) return false;
        return true;
      });
    }
    list.sort(function (a, b) {
      if (a.createdAt === b.createdAt) return String(b.id).localeCompare(String(a.id));
      return a.createdAt < b.createdAt ? 1 : -1;
    });
    return list;
  }

  function renderTable() {
    var rows = filteredRows();
    var total = rows.length;
    var totalPages = Math.max(1, Math.ceil(total / state.pageSize) || 1);
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.pageSize;
    var pageRows = rows.slice(start, start + state.pageSize);
    var body = $('tableBody');
    var empty = $('emptyTip');
    if (body) {
      body.innerHTML = pageRows.map(function (row) {
        var progress = progressText(row);
        return '<tr>' +
          '<td>' + escapeHtml(row.id) + '</td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(row.page) + '">' + escapeHtml(row.page) + '</td>' +
          '<td>' + escapeHtml(row.objectName) + '</td>' +
          '<td>' + escapeHtml(row.action) + '</td>' +
          '<td>' + row.total + '</td>' +
          '<td>' + statusHtml(row.status) + '</td>' +
          '<td class="cell-progress" title="' + escapeHtml(progress) + '">' + escapeHtml(progress) + '</td>' +
          '<td>' + escapeHtml(row.creator) + '</td>' +
          '<td>' + escapeHtml(row.createdAt) + '</td>' +
          '<td>' + escapeHtml(row.updatedAt) + '</td>' +
          '<td class="col-action"><div class="action-links">' +
            linkBtn('详情', 'detail', row.id, true) +
            linkBtn('取消', 'cancel', row.id, canCancel(row)) +
            linkBtn('重试', 'retry', row.id, canRetry(row)) +
          '</div></td>' +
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
        getTotal: function () { return filteredRows().length; },
        onPageChange: function (p) { state.page = p; renderTable(); },
        onPageSizeChange: function (s) { state.pageSize = s; state.page = 1; renderTable(); }
      });
    }
    if (window.ColResize) window.ColResize.initAll(document);
  }

  function applyFilters() {
    state.applied = {
      objectName: state.draft.objectName || '',
      action: state.draft.action || '',
      status: state.draft.status || '',
      creator: state.draft.creator || '',
      start: state.draft.start,
      end: state.draft.end
    };
    state.page = 1;
  }

  function optionMatches(opt, objectName) {
    if (!objectName) return true;
    var objects = (opt.getAttribute('data-objects') || '').split(',');
    return objects.indexOf(objectName) !== -1;
  }

  function syncLinkedOptions() {
    var objectName = state.draft.objectName || '';
    var panel = $('actionPanel');
    if (panel) {
      panel.querySelectorAll('.single-option').forEach(function (opt) {
        opt.hidden = !optionMatches(opt, objectName);
      });
    }
    var actionOpt = document.querySelector('#actionPanel .single-option[data-value="' + state.draft.action + '"]');
    if (state.draft.action && (!actionOpt || actionOpt.hidden)) {
      state.draft.action = '';
      if (actionApi) actionApi.syncLabel('');
    }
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

  var objectApi = UI.bindSingleSelect({
    wrapId: 'objectWrap',
    triggerId: 'objectTrigger',
    panelId: 'objectPanel',
    labelId: 'objectLabel',
    clearId: 'objectClear',
    prefix: '操作对象：',
    getValue: function () { return state.draft.objectName; },
    onChange: function (v) {
      state.draft.objectName = v;
      syncLinkedOptions();
    }
  });

  var actionApi = UI.bindSingleSelect({
    wrapId: 'actionWrap',
    triggerId: 'actionTrigger',
    panelId: 'actionPanel',
    labelId: 'actionLabel',
    clearId: 'actionClear',
    prefix: '操作类型：',
    getValue: function () { return state.draft.action; },
    onChange: function (v) { state.draft.action = v; }
  });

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

  var creatorApi = UI.bindSearchSelect({
    wrapId: 'creatorWrap',
    triggerId: 'creatorTrigger',
    panelId: 'creatorPanel',
    labelId: 'creatorLabel',
    listId: 'creatorList',
    searchId: 'creatorSearch',
    clearId: 'creatorClear',
    prefix: '创建人：',
    getOptions: function () { return ['用户A', '用户B', '用户C']; },
    getValue: function () { return state.draft.creator; },
    onChange: function (v) { state.draft.creator = v; }
  });

  function parseMultiLineKw(raw) {
    return String(raw || '')
      .split(/[\n\r,，;；\s]+/)
      .map(function (s) { return s.trim().toLowerCase(); })
      .filter(Boolean);
  }

  function bindDetailKeyword(wrapId, inputId, clearId) {
    var api = UI.bindInputClearable({
      wrapId: wrapId,
      inputId: inputId,
      clearId: clearId
    });
    var input = $(inputId);
    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        applyDetailQuery();
      });
    }
    return api;
  }

  var subNameApi = bindDetailKeyword('subNameWrap', 'subNameKeyword', 'subNameClear');
  var subAccountApi = bindDetailKeyword('subAccountWrap', 'subAccountKeyword', 'subAccountClear');

  var subStatusApi = UI.bindSingleSelect({
    wrapId: 'subStatusWrap',
    triggerId: 'subStatusTrigger',
    panelId: 'subStatusPanel',
    labelId: 'subStatusLabel',
    clearId: 'subStatusClear',
    prefix: '状态：',
    getValue: function () { return detailState.draftStatus; },
    onChange: function (v) { detailState.draftStatus = v; }
  });

  function resetFilters() {
    state.draft.objectName = '';
    state.draft.action = '';
    state.draft.status = '';
    state.draft.creator = '';
    if (objectApi) objectApi.syncLabel('');
    if (actionApi) actionApi.syncLabel('');
    if (statusApi) statusApi.syncLabel('');
    if (creatorApi) creatorApi.syncLabel('');
    syncLinkedOptions();
    var range = last7();
    if (dateApi) dateApi.setRange(range[0], range[1], 'last7');
    state.draft.start = dateApi ? dateApi.getStart() : range[0];
    state.draft.end = dateApi ? dateApi.getEnd() : range[1];
    applyFilters();
    renderTable();
  }

  function detailItems(row) {
    var material = row.objectName === '素材';
    var keyword = String(detailState.appliedKeyword || '').trim().toLowerCase();
    var tokens = material ? [] : parseMultiLineKw(detailState.appliedKeyword);
    return ensureItems(row).filter(function (item) {
      if (detailState.appliedStatus && item.status !== detailState.appliedStatus) return false;
      if (material) {
        if (!keyword) return true;
        return String(item.materialName || '').toLowerCase().indexOf(keyword) !== -1;
      }
      if (!tokens.length) return true;
      var name = String(item.accountName || '').toLowerCase();
      var id = String(item.accountId || '').toLowerCase();
      return tokens.some(function (token) {
        return name.indexOf(token) !== -1 || id.indexOf(token) !== -1;
      });
    });
  }

  function textCell(value) {
    var text = value == null || value === '' ? '-' : String(value);
    return '<td class="cell-ellipsis" title="' + escapeHtml(text) + '">' + escapeHtml(text) + '</td>';
  }

  function entityCell(name, id, dash) {
    if (!name && !id && !dash) return '<td>-</td>';
    var idHtml = '';
    if (id) {
      idHtml = '<span class="pair__id"><span class="pair__id-text" title="' + escapeHtml(id) + '">' + escapeHtml(id) + '</span>' +
        '<button class="copy-btn" type="button" data-copy="' + escapeHtml(id) + '" aria-label="复制">' + UI.COPY_ICON + '</button></span>';
    } else if (dash) {
      idHtml = '<span class="pair__id"><span class="pair__id-text">-</span></span>';
    }
    return '<td><div class="pair"><div class="pair__name" title="' + escapeHtml(name || '-') + '">' + escapeHtml(name || '-') + '</div>' + idHtml + '</div></td>';
  }

  function objectOf(row, item) {
    if (row.objectName === '推广系列') return { name: item.campaignName, id: item.campaignId };
    if (row.objectName === '广告组') return { name: item.adgroupName, id: item.adgroupId };
    if (row.objectName === '广告') return { name: item.adName, id: item.adId };
    return { name: '', id: '' };
  }

  function itemLink(label, act, key, enabled) {
    return '<button class="link" type="button" data-act="' + act + '" data-key="' + escapeHtml(key) + '"' +
      (enabled ? '' : ' disabled') + '>' + label + '</button>';
  }

  function renderSubColumns(material) {
    var cols = material ? MATERIAL_COLS : PROMO_COLS;
    var colgroup = $('subColgroup');
    var head = $('subHead');
    if (colgroup) {
      colgroup.innerHTML = cols.map(function (col) {
        var cls = col.check ? ' class="col-check"' : '';
        return '<col' + cls + ' data-col-width="' + col.width + '" />';
      }).join('');
    }
    if (head) {
      head.innerHTML = '<tr>' + cols.map(function (col) {
        if (col.check) {
          return '<th class="col-check"><label class="cell-check"><input type="checkbox" id="subCheckAll" aria-label="全选" /></label></th>';
        }
        var cls = col.action ? ' class="col-action"' : '';
        return '<th' + cls + '>' + escapeHtml(col.label) + '</th>';
      }).join('') + '</tr>';
    }
  }

  function syncSubBatch(rows) {
    var selected = (rows || []).filter(function (item) { return selectedKeys[item.key]; });
    var cancelBtn = $('subBatchCancelBtn');
    var retryBtn = $('subBatchRetryBtn');
    var hasSelection = selected.length > 0;
    if (cancelBtn) cancelBtn.disabled = !hasSelection;
    if (retryBtn) retryBtn.disabled = !hasSelection;
    var start = (detailState.page - 1) * detailState.pageSize;
    var pageRows = (rows || []).slice(start, start + detailState.pageSize);
    var pageSelected = pageRows.filter(function (item) { return selectedKeys[item.key]; }).length;
    var all = $('subCheckAll');
    if (all) {
      all.disabled = pageRows.length === 0;
      all.checked = pageRows.length > 0 && pageSelected === pageRows.length;
      all.indeterminate = pageSelected > 0 && pageSelected < pageRows.length;
    }
  }

  function renderDetail() {
    var row = findTask(detailState.id);
    if (!row) return;
    var material = row.objectName === '素材';
    var nameWrap = $('subNameWrap');
    var accountWrap = $('subAccountWrap');
    var resetBtn = $('subResetBtn');
    var batchCancelBtn = $('subBatchCancelBtn');
    var batchRetryBtn = $('subBatchRetryBtn');
    if (nameWrap) nameWrap.hidden = !material;
    if (accountWrap) accountWrap.hidden = material;
    if (resetBtn) resetBtn.hidden = false;
    if (batchCancelBtn) batchCancelBtn.hidden = false;
    if (batchRetryBtn) batchRetryBtn.hidden = false;
    var table = $('subTable');
    if (table) table.classList.remove('is-flat');
    renderSubColumns(material);

    var rows = detailItems(row);
    var total = rows.length;
    var totalPages = Math.max(1, Math.ceil(total / detailState.pageSize) || 1);
    if (detailState.page > totalPages) detailState.page = totalPages;
    var start = (detailState.page - 1) * detailState.pageSize;
    var pageRows = rows.slice(start, start + detailState.pageSize);
    var body = $('subTableBody');
    var empty = $('subEmptyTip');
    if (body) {
      body.innerHTML = pageRows.map(function (item) {
        var actions = '<td class="col-action"><div class="action-links">' +
          itemLink('取消', 'cancel-item', item.key, itemCanCancel(item)) +
          itemLink('重试', 'retry-item', item.key, itemCanRetry(item)) +
          '</div></td>';
        if (material) {
          return '<tr>' +
            '<td class="col-check"><label class="cell-check"><input type="checkbox" data-row-check="' + escapeHtml(item.key) + '"' +
            (selectedKeys[item.key] ? ' checked' : '') + ' aria-label="选择" /></label></td>' +
            textCell(row.objectName) +
            entityCell(item.materialName, item.status === '已完成' ? item.channelMaterialId : '', true) +
            textCell(item.action) +
            entityCell(item.accountName, item.accountId) +
            '<td>' + statusHtml(item.status) + '</td>' +
            textCell(item.message) +
            actions +
            '</tr>';
        }
        var object = objectOf(row, item);
        return '<tr>' +
          '<td class="col-check"><label class="cell-check"><input type="checkbox" data-row-check="' + escapeHtml(item.key) + '"' +
          (selectedKeys[item.key] ? ' checked' : '') + ' aria-label="选择" /></label></td>' +
          entityCell(item.accountName, item.accountId) +
          textCell(row.objectName) +
          entityCell(object.name, object.id) +
          textCell(item.action) +
          textCell(item.change) +
          '<td>' + statusHtml(item.status) + '</td>' +
          textCell(item.message) +
          actions +
          '</tr>';
      }).join('');
    }
    if (empty) empty.hidden = total !== 0;
    syncSubBatch(rows);
    UI.renderPagination({
      containerId: 'subPagination',
      total: total,
      page: detailState.page,
      pageSize: detailState.pageSize
    });
    if (!detailState.paginationBound) {
      detailState.paginationBound = true;
      UI.bindPagination({
        containerId: 'subPagination',
        getPage: function () { return detailState.page; },
        getPageSize: function () { return detailState.pageSize; },
        getTotal: function () {
          var current = findTask(detailState.id);
          return current ? detailItems(current).length : 0;
        },
        onPageChange: function (p) { detailState.page = p; renderDetail(); },
        onPageSizeChange: function (s) { detailState.pageSize = s; detailState.page = 1; renderDetail(); }
      });
    }
    if (window.ColResize) window.ColResize.refresh($('subTable'));
  }

  function activeKeyword() {
    var row = findTask(detailState.id);
    var input = row && row.objectName === '素材' ? $('subNameKeyword') : $('subAccountKeyword');
    return input ? input.value : '';
  }

  function applyDetailQuery() {
    detailState.appliedStatus = detailState.draftStatus || '';
    detailState.appliedKeyword = activeKeyword();
    detailState.page = 1;
    selectedKeys = {};
    renderDetail();
  }

  function resetDetailFilters() {
    detailState.draftStatus = '';
    detailState.appliedStatus = '';
    detailState.appliedKeyword = '';
    detailState.page = 1;
    selectedKeys = {};
    if (subStatusApi) subStatusApi.syncLabel('');
    if (subNameApi) subNameApi.clear();
    if (subAccountApi) subAccountApi.clear();
    renderDetail();
  }

  function openDetail(row) {
    detailState.id = row.id;
    detailState.draftStatus = '';
    detailState.appliedStatus = '';
    detailState.appliedKeyword = '';
    detailState.page = 1;
    selectedKeys = {};
    if (subStatusApi) subStatusApi.syncLabel('');
    if (subNameApi) subNameApi.clear();
    if (subAccountApi) subAccountApi.clear();
    UI.openDrawer('detailDrawer');
    renderDetail();
    requestAnimationFrame(function () {
      if (window.ColResize) window.ColResize.refresh($('subTable'));
    });
  }

  $('queryBtn').addEventListener('click', function () {
    applyFilters();
    renderTable();
  });
  $('resetBtn').addEventListener('click', resetFilters);

  $('tableBody').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled) return;
    var row = findTask(btn.getAttribute('data-id'));
    if (!row) return;
    var act = btn.getAttribute('data-act');
    if (act === 'detail') {
      openDetail(row);
      return;
    }
    if (act === 'cancel') {
      if (!canCancel(row)) return;
      pendingConfirm = { kind: 'cancel', id: row.id };
      $('cancelBody').textContent = '确认立即中断当前任务吗？';
      UI.openModal('cancelModal');
      return;
    }
    if (!canRetry(row)) return;
    pendingConfirm = { kind: 'retry', id: row.id };
    $('retryBody').textContent = '确认从上一次失败的步骤开始重试吗？';
    UI.openModal('retryModal');
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      UI.closeModal(btn.getAttribute('data-close'));
      pendingConfirm = null;
    });
  });

  $('detailDrawerClose').addEventListener('click', function () {
    UI.closeDrawer('detailDrawer');
    detailState.id = '';
    selectedKeys = {};
  });

  $('subQueryBtn').addEventListener('click', applyDetailQuery);
  $('subResetBtn').addEventListener('click', resetDetailFilters);

  function refreshAfterItemChange(row) {
    renderTable();
    if (detailState.id === row.id) renderDetail();
  }

  function openItemConfirm(kind, key) {
    var row = findTask(detailState.id);
    if (!row) return;
    var item = ensureItems(row).filter(function (entry) { return entry.key === key; })[0];
    if (!item) return;
    if (kind === 'cancel') {
      if (!itemCanCancel(item)) return;
      pendingConfirm = { kind: 'cancel-item', id: row.id, key: key };
      $('cancelBody').textContent = '确认立即中断该项吗？';
      UI.openModal('cancelModal');
      return;
    }
    if (!itemCanRetry(item)) return;
    pendingConfirm = { kind: 'retry-item', id: row.id, key: key };
    $('retryBody').textContent = '确认从上一次失败的步骤开始重试吗？';
    UI.openModal('retryModal');
  }

  function openBatchConfirm(kind) {
    var row = findTask(detailState.id);
    if (!row) return;
    var selected = detailItems(row).filter(function (item) { return selectedKeys[item.key]; });
    if (kind === 'cancel') {
      var cancelKeys = selected.filter(itemCanCancel).map(function (item) { return item.key; });
      if (!cancelKeys.length) {
        UI.showToast('已选项中没有可取消的记录');
        return;
      }
      pendingConfirm = { kind: 'cancel-items', id: row.id, keys: cancelKeys };
      $('cancelBody').textContent = '确认立即中断已选项吗？';
      UI.openModal('cancelModal');
      return;
    }
    var retryKeys = selected.filter(itemCanRetry).map(function (item) { return item.key; });
    if (!retryKeys.length) {
      UI.showToast('已选项中没有可重试的记录');
      return;
    }
    pendingConfirm = { kind: 'retry-items', id: row.id, keys: retryKeys };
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

  $('detailDrawer').addEventListener('click', function (e) {
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn && UI.copyText) {
      e.preventDefault();
      UI.copyText(copyBtn.getAttribute('data-copy'));
      return;
    }
    var btn = e.target.closest('[data-act="cancel-item"], [data-act="retry-item"]');
    if (!btn || btn.disabled) return;
    openItemConfirm(btn.getAttribute('data-act') === 'cancel-item' ? 'cancel' : 'retry', btn.getAttribute('data-key'));
  });

  $('subTable').addEventListener('change', function (e) {
    var input = e.target;
    if (!input || input.type !== 'checkbox') return;
    var row = findTask(detailState.id);
    if (!row) return;
    var rows = detailItems(row);
    if (input.id === 'subCheckAll') {
      var start = (detailState.page - 1) * detailState.pageSize;
      rows.slice(start, start + detailState.pageSize).forEach(function (item) {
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

  $('cancelOk').addEventListener('click', function () {
    var pending = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal('cancelModal');
    if (!pending) return;
    var row = findTask(pending.id);
    if (!row) return;
    if (pending.kind === 'cancel-item' || pending.kind === 'cancel-items') {
      var keys = pending.kind === 'cancel-item' ? [pending.key] : pending.keys;
      if (!cancelItems(row, keys)) return;
      if (pending.kind === 'cancel-items') selectedKeys = {};
      UI.showToast(pending.kind === 'cancel-item' ? '已取消该项' : '已取消已选项');
      refreshAfterItemChange(row);
      return;
    }
    if (pending.kind !== 'cancel' || !canCancel(row)) return;
    applyTaskCancel(row);
    UI.showToast('已取消该任务');
    refreshAfterItemChange(row);
  });

  $('retryOk').addEventListener('click', function () {
    var pending = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal('retryModal');
    if (!pending) return;
    var row = findTask(pending.id);
    if (!row) return;
    if (pending.kind === 'retry-item' || pending.kind === 'retry-items') {
      var keys = pending.kind === 'retry-item' ? [pending.key] : pending.keys;
      if (!retryItems(row, keys)) return;
      if (pending.kind === 'retry-items') selectedKeys = {};
      UI.showToast('已提交重试');
      refreshAfterItemChange(row);
      return;
    }
    if (pending.kind !== 'retry' || !canRetry(row)) return;
    applyTaskRetry(row);
    UI.showToast('已提交重试');
    refreshAfterItemChange(row);
  });

  applyFilters();
  renderTable();
})();
