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

  /* 覆盖图中的页面 / 对象 / 类型组合。日期相对今天，近 7 天内 13 条，另 1 条在窗口外。 */
  var tasks = [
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
    pageSize: 20,
    paginationBound: false
  };

  var detailState = {
    id: '',
    draftStatus: '',
    appliedStatus: '',
    page: 1,
    pageSize: 20,
    paginationBound: false
  };

  var pendingId = '';

  var NAME_HEAD = {
    '素材': '素材名称',
    '推广系列': '推广系列名称',
    '广告组': '广告组名称',
    '广告': '广告名称'
  };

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

  function taskItems(row) {
    var items = [];
    function push(status, count, message) {
      var i;
      for (i = 0; i < count; i++) {
        items.push({
          name: row.objectName + '_' + pad(items.length + 1),
          status: status,
          message: message
        });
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
    prefix: '日期：',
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
    return taskItems(row).filter(function (item) {
      if (detailState.appliedStatus && item.status !== detailState.appliedStatus) return false;
      return true;
    });
  }

  function detailField(label, value, wide) {
    return '<div class="detail-kv' + (wide ? ' detail-kv--wide' : '') + '">' +
      '<div class="detail-kv__label">' + escapeHtml(label) + '</div>' +
      '<div class="detail-kv__value">' + value + '</div>' +
      '</div>';
  }

  function renderDetail() {
    var row = findTask(detailState.id);
    var grid = $('detailGrid');
    var head = $('subNameHead');
    if (!row || !grid) return;
    if (head) head.textContent = NAME_HEAD[row.objectName] || '名称';
    grid.innerHTML =
      detailField('ID', escapeHtml(row.id)) +
      detailField('操作页面', escapeHtml(row.page)) +
      detailField('操作对象', escapeHtml(row.objectName)) +
      detailField('操作类型', escapeHtml(row.action)) +
      detailField('提交数量', String(row.total)) +
      detailField('状态', statusHtml(row.status)) +
      detailField('进度', escapeHtml(progressText(row)), true) +
      detailField('创建人', escapeHtml(row.creator)) +
      detailField('创建时间', escapeHtml(row.createdAt)) +
      detailField('更新时间', escapeHtml(row.updatedAt));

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
        return '<tr>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + '</td>' +
          '<td>' + statusHtml(item.status) + '</td>' +
          '<td>' + escapeHtml(item.message) + '</td>' +
          '</tr>';
      }).join('');
    }
    if (empty) empty.hidden = total !== 0;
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
    if (window.ColResize) window.ColResize.initAll($('detailDrawer'));
  }

  function openDetail(row) {
    detailState.id = row.id;
    detailState.draftStatus = '';
    detailState.appliedStatus = '';
    detailState.page = 1;
    if (subStatusApi) subStatusApi.syncLabel('');
    renderDetail();
    UI.openDrawer('detailDrawer');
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
    pendingId = row.id;
    if (act === 'cancel') {
      if (!canCancel(row)) return;
      UI.openModal('cancelModal');
      return;
    }
    if (!canRetry(row)) return;
    UI.openModal('retryModal');
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      UI.closeModal(btn.getAttribute('data-close'));
    });
  });

  $('detailDrawerClose').addEventListener('click', function () {
    UI.closeDrawer('detailDrawer');
    detailState.id = '';
  });

  $('subQueryBtn').addEventListener('click', function () {
    detailState.appliedStatus = detailState.draftStatus || '';
    detailState.page = 1;
    renderDetail();
  });

  $('cancelOk').addEventListener('click', function () {
    var row = findTask(pendingId);
    UI.closeModal('cancelModal');
    if (!row || !canCancel(row)) return;
    row.fail = Math.max(0, row.total - row.success);
    row.processing = 0;
    row.status = '已取消';
    row.updatedAt = nowText();
    pendingId = '';
    UI.showToast('已取消该任务');
    renderTable();
    if (detailState.id === row.id) renderDetail();
  });

  $('retryOk').addEventListener('click', function () {
    var row = findTask(pendingId);
    UI.closeModal('retryModal');
    if (!row || !canRetry(row)) return;
    row.status = '进行中';
    row.fail = 0;
    row.processing = Math.max(0, row.total - row.success);
    row.updatedAt = nowText();
    pendingId = '';
    UI.showToast('已提交重试');
    renderTable();
    if (detailState.id === row.id) renderDetail();
  });

  applyFilters();
  renderTable();
})();
