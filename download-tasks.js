/* 投放系统 · 工具 / 任务中心 / 下载任务 */
(function () {
  'use strict';

  var UI = window.ProductUI;
  if (!UI) return;

  var $ = UI.$;
  var escapeHtml = UI.escapeHtml;

  var STATUS_DOT = {
    '待开始': 'status-dot--pending',
    '进行中': 'status-dot--processing',
    '已完成': 'status-dot--done',
    '已失败': 'status-dot--error',
    '已取消': 'status-dot--ignored'
  };

  var REPORT_NAMES = [
    'TikTok推广_广告账户',
    'TikTok推广_推广系列',
    'TikTok推广_广告组',
    'TikTok推广_广告'
  ];

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function shiftDate(offset) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    return d;
  }

  function formatYMD(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function stamp(offset, time) {
    var d = shiftDate(offset);
    var compact = String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate());
    return compact + '_' + String(time || '000000').replace(/:/g, '');
  }

  function at(offset, time) {
    return formatYMD(shiftDate(offset)) + ' ' + time;
  }

  function fileName(type, reportName, offset, time, code) {
    var prefix = type === '素材' ? '素材' : reportName;
    return prefix + '_' + stamp(offset, time) + '_' + code;
  }

  function task(id, type, reportName, code, status, creator, offset, time, updated) {
    var createdAt = at(offset, time);
    return {
      id: id,
      type: type,
      fileName: fileName(type, reportName, offset, time, code),
      status: status,
      creator: creator,
      createdAt: createdAt,
      updatedAt: at(offset, updated || time)
    };
  }

  function readSessionTasks() {
    try {
      var raw = sessionStorage.getItem('delivery-report-download-tasks');
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  var tasks = readSessionTasks().concat([
    task('200012', '素材', '', '4821', '已完成', '用户A', 0, '10:20:18', '10:21:06'),
    task('200011', '报表', REPORT_NAMES[0], '1038', '已完成', '用户B', 0, '11:06:42', '11:07:15'),
    task('200010', '素材', '', '7742', '进行中', '用户A', 0, '14:32:09', '14:32:09'),
    task('200009', '报表', REPORT_NAMES[1], '2206', '待开始', '用户C', 1, '09:18:33', '09:18:33'),
    task('200008', '素材', '', '9150', '已失败', '用户B', 1, '16:44:21', '16:45:02'),
    task('200007', '报表', REPORT_NAMES[2], '3364', '已取消', '用户A', 2, '13:08:55', '13:12:40'),
    task('200006', '素材', '', '5087', '已完成', '用户C', 3, '08:26:14', '08:27:01'),
    task('200005', '报表', REPORT_NAMES[3], '6619', '已完成', '用户A', 4, '18:51:47', '18:52:20'),
    task('200004', '素材', '', '1402', '进行中', '用户B', 5, '11:15:36', '11:16:02'),
    task('200003', '报表', REPORT_NAMES[0], '8735', '已失败', '用户C', 6, '15:40:28', '15:41:11'),
    task('200002', '素材', '', '2590', '已完成', '用户A', 8, '09:05:16', '09:06:03'),
    task('200001', '报表', REPORT_NAMES[1], '4471', '已完成', '用户B', 10, '17:22:49', '17:23:30')
  ]);

  function statusHtml(status) {
    var cls = STATUS_DOT[status] || '';
    return '<span class="status-dot ' + cls + '">' + escapeHtml(status || '-') + '</span>';
  }

  function last7() {
    return [shiftDate(6), shiftDate(0)];
  }

  var state = {
    draft: { type: '', creator: '', status: '', start: null, end: null },
    applied: null,
    page: 1,
    pageSize: UI.cachedPageSize(),
    paginationBound: false
  };

  function applyFilters() {
    state.applied = {
      type: state.draft.type || '',
      creator: state.draft.creator || '',
      status: state.draft.status || '',
      start: state.draft.start,
      end: state.draft.end
    };
    state.page = 1;
  }

  function inDateRange(row) {
    var applied = state.applied;
    if (!applied || !applied.start || !applied.end) return true;
    var day = String(row.createdAt || '').slice(0, 10);
    return day >= formatYMD(applied.start) && day <= formatYMD(applied.end);
  }

  function getFilteredRows() {
    var applied = state.applied;
    if (!applied) return tasks.slice();
    return tasks.filter(function (row) {
      if (applied.type && row.type !== applied.type) return false;
      if (applied.creator && row.creator !== applied.creator) return false;
      if (applied.status && row.status !== applied.status) return false;
      if (!inDateRange(row)) return false;
      return true;
    });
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
      body.innerHTML = pageRows.map(function (row) {
        var canDownload = row.status === '已完成';
        var canCancel = row.status === '待开始' || row.status === '进行中';
        var canRetry = row.status === '已失败' || row.status === '已取消';
        return '<tr>' +
          '<td>' + escapeHtml(row.id) + '</td>' +
          '<td>' + escapeHtml(row.type) + '</td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(row.fileName) + '">' + escapeHtml(row.fileName) + '</td>' +
          '<td>' + statusHtml(row.status) + '</td>' +
          '<td>' + escapeHtml(row.creator) + '</td>' +
          '<td>' + escapeHtml(row.createdAt) + '</td>' +
          '<td>' + escapeHtml(row.updatedAt) + '</td>' +
          '<td class="col-action"><div class="action-links">' +
            '<button class="link" type="button" data-act="download" data-id="' + escapeHtml(row.id) + '"' +
            (canDownload ? '' : ' disabled') + '>下载</button>' +
            '<button class="link" type="button" data-act="cancel" data-id="' + escapeHtml(row.id) + '"' +
            (canCancel ? '' : ' disabled') + '>取消</button>' +
            '<button class="link" type="button" data-act="retry" data-id="' + escapeHtml(row.id) + '"' +
            (canRetry ? '' : ' disabled') + '>重试</button>' +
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
        getTotal: function () { return getFilteredRows().length; },
        onPageChange: function (p) { state.page = p; renderTable(); },
        onPageSizeChange: function (s) { state.pageSize = s; state.page = 1; renderTable(); }
      });
    }
    if (window.ColResize) window.ColResize.initAll(document);
  }

  function findTask(id) {
    var i;
    for (i = 0; i < tasks.length; i += 1) {
      if (String(tasks[i].id) === String(id)) return tasks[i];
    }
    return null;
  }

  function downloadRow(row) {
    var content = row.type === '报表'
      ? '\ufeff文件名称,' + row.fileName + '\n'
      : 'prototype pack: ' + row.fileName + '\n';
    var mime = row.type === '报表' ? 'text/csv;charset=utf-8' : 'application/octet-stream';
    UI.downloadText(row.fileName, content, mime);
    UI.showToast('开始下载', 'success');
  }

  function nowText() {
    var d = new Date();
    return formatYMD(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  var pendingConfirm = null;

  function cancelRow(row) {
    row.status = '已取消';
    row.updatedAt = nowText();
  }

  function retryRow(row) {
    row.status = '进行中';
    row.updatedAt = nowText();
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

  var typeApi = UI.bindSingleSelect({
    wrapId: 'typeWrap',
    triggerId: 'typeTrigger',
    panelId: 'typePanel',
    labelId: 'typeLabel',
    clearId: 'typeClear',
    prefix: '文件类型：',
    getValue: function () { return state.draft.type; },
    onChange: function (v) { state.draft.type = v; }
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

  function resetFilters() {
    state.draft.type = '';
    state.draft.creator = '';
    state.draft.status = '';
    if (typeApi) typeApi.syncLabel('');
    if (creatorApi) creatorApi.syncLabel('');
    if (statusApi) statusApi.syncLabel('');
    var range = last7();
    if (dateApi) dateApi.setRange(range[0], range[1], 'last7');
    state.draft.start = dateApi ? dateApi.getStart() : range[0];
    state.draft.end = dateApi ? dateApi.getEnd() : range[1];
    applyFilters();
    renderTable();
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
    if (act === 'download') {
      if (row.status !== '已完成') return;
      downloadRow(row);
      return;
    }
    if (act === 'cancel') {
      if (row.status !== '待开始' && row.status !== '进行中') return;
      pendingConfirm = { kind: 'cancel', id: row.id };
      UI.openModal('cancelModal');
      return;
    }
    if (act === 'retry') {
      if (row.status !== '已失败' && row.status !== '已取消') return;
      pendingConfirm = { kind: 'retry', id: row.id };
      UI.openModal('retryModal');
    }
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      pendingConfirm = null;
      UI.closeModal(btn.getAttribute('data-close'));
    });
  });

  $('cancelOk').addEventListener('click', function () {
    var pending = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal('cancelModal');
    var row = pending && findTask(pending.id);
    if (!row || (row.status !== '待开始' && row.status !== '进行中')) return;
    cancelRow(row);
    renderTable();
    UI.showToast('已取消该任务');
  });

  $('retryOk').addEventListener('click', function () {
    var pending = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal('retryModal');
    var row = pending && findTask(pending.id);
    if (!row || (row.status !== '已失败' && row.status !== '已取消')) return;
    retryRow(row);
    renderTable();
    UI.showToast('已提交重试');
  });

  applyFilters();
  renderTable();
})();
