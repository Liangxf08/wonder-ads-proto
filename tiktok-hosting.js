/* 投放系统 · 工具 / 广告托管 / TikTok托管
 * 筛选：托管名称/ID、托管对象、创建人、状态。查询才刷表；重置立即重查。
 * 托管名称允许重复。新建、复制默认启用，执行次数从 0 起。状态只在列表开关里改。
 */
(function () {
  'use strict';

  var UI = window.ProductUI;
  if (!UI) return;

  var $ = UI.$;
  var escapeHtml = UI.escapeHtml;
  var logDateApi = null;
  var logActionFilter = null;
  var logResultFilter = null;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function formatDateTime(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function at(dayOffset, time) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - dayOffset);
    return formatDateTime(d).slice(0, 11) + time;
  }

  function nowText() {
    return formatDateTime(new Date());
  }

  function currentOperator() {
    var user = window.DeliveryShell && window.DeliveryShell.currentUser
      ? window.DeliveryShell.currentUser()
      : null;
    return (user && user.nickname) || '用户A';
  }

  function metricItem(id, metric, period, op, value) {
    return { id: id, metric: metric, period: period, op: op, value: String(value) };
  }

  function actionItem(id, extra) {
    var row = {
      id: id,
      type: 'feishu',
      receivers: ['用户A'],
      webhook: '',
      status: '',
      mode: 'set',
      amount: '',
      cap: ''
    };
    Object.keys(extra || {}).forEach(function (key) { row[key] = extra[key]; });
    return row;
  }

  function sampleCfg(tab, metrics, actions) {
    return {
      tab: tab,
      filters: null,
      values: null,
      logic: 'all',
      metrics: metrics,
      actions: actions,
      timezone: 'UTC+8',
      effect: 'long',
      effectStart: '',
      effectEnd: '',
      frequency: 'daily',
      weekdays: [],
      time: '09:30:00'
    };
  }

  function hostRow(id, name, object, trigger, action, count, creator, createdOffset, createdTime, lastOffset, lastTime, enabled, config) {
    return {
      id: String(id),
      name: name,
      object: object,
      trigger: trigger,
      action: action,
      count: count,
      creator: creator,
      createdAt: at(createdOffset, createdTime),
      lastExecAt: count ? at(lastOffset, lastTime) : '',
      enabled: enabled !== false,
      pageForm: true,
      config: config
    };
  }

  var rows = [
    hostRow(1001, '账户余额提醒', '广告账户', '总消耗昨天大于300 且 账户余额今天小于500', '飞书消息推送', 6, '用户A', 0, '10:06:14', 0, '10:18:26', true, sampleCfg('account', [
      metricItem('m1001a', '总消耗', '昨天', '大于', '300'),
      metricItem('m1001b', '账户余额', '今天', '小于', '500')
    ], [actionItem('a1001')])),
    hostRow(1002, '低ROAS系列关停', '推广系列', '总消耗过去2天大于0 且 累计总ROAS小于0.6', '飞书消息推送、状态设置为暂停', 4, '用户A', 1, '09:40:33', 0, '09:12:20', true, sampleCfg('campaign', [
      metricItem('m1002a', '总消耗', '过去2天', '大于', '0'),
      metricItem('m1002b', '累计总ROAS', '昨天', '小于', '0.6')
    ], [actionItem('a1002a'), actionItem('a1002b', { type: 'status', status: '暂停' })])),
    hostRow(1003, '低消耗系列关停', '推广系列', '总消耗近3天(含今天)小于等于1', '飞书群推送、状态设置为暂停', 2, '用户A', 2, '11:05:47', 1, '14:22:08', false, sampleCfg('campaign', [
      metricItem('m1003a', '总消耗', '近3天(含今天)', '小于等于', '1')
    ], [actionItem('a1003a', { type: 'group', webhook: 'https://example.com/feishu-webhook' }), actionItem('a1003b', { type: 'status', status: '暂停' })])),
    hostRow(1004, '高ROAS系列加预算', '推广系列', '总消耗昨天大于500 且 D0 广告ROAS大于0.8', '飞书消息推送、日预算增加500', 3, '用户A', 3, '16:08:41', 1, '09:36:15', true, sampleCfg('campaign', [
      metricItem('m1004a', '总消耗', '昨天', '大于', '500'),
      metricItem('m1004b', 'D0 广告ROAS', '昨天', '大于', '0.8')
    ], [actionItem('a1004a'), actionItem('a1004b', { type: 'daily', mode: 'inc', amount: '500', cap: '10000' })]))
  ];

  var execLogs = {};
  var nextId = 1005;

  var state = {
    draft: { name: '', object: '', creator: '', status: '' },
    applied: null,
    page: 1,
    pageSize: UI.cachedPageSize(),
    paginationBound: false,
    form: { mode: 'add', id: '', name: '', object: '', trigger: '', action: '', objectLocked: false },
    statusId: '',
    statusEnabled: false,
    deleteId: '',
    logId: '',
    logDraft: { start: '', end: '', object: '', action: '', result: '' },
    logApplied: { start: '', end: '', object: '', action: '', result: '' },
    logPage: 1,
    logPageSize: UI.cachedPageSize(),
    logPaginationBound: false,
    cfg: null
  };

  function findRow(id) {
    var i;
    for (i = 0; i < rows.length; i += 1) {
      if (rows[i].id === String(id)) return rows[i];
    }
    return null;
  }

  function copyName(name) {
    return name + '-副本';
  }

  function applyFilters() {
    state.applied = {
      name: state.draft.name || '',
      object: state.draft.object || '',
      creator: state.draft.creator || '',
      status: state.draft.status || ''
    };
    state.page = 1;
  }

  function getFilteredRows() {
    var applied = state.applied;
    var list = rows.slice().sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    if (!applied) return list;
    var kw = applied.name.trim().toLowerCase();
    return list.filter(function (row) {
      if (kw) {
        var nameHit = row.name.toLowerCase().indexOf(kw) !== -1;
        var idHit = String(row.id).toLowerCase().indexOf(kw) !== -1;
        if (!nameHit && !idHit) return false;
      }
      if (applied.object && row.object !== applied.object) return false;
      if (applied.creator && row.creator !== applied.creator) return false;
      if (applied.status === '启用' && !row.enabled) return false;
      if (applied.status === '禁用' && row.enabled) return false;
      return true;
    });
  }

  function renderTable() {
    var list = getFilteredRows();
    var total = list.length;
    var totalPages = Math.max(1, Math.ceil(total / state.pageSize) || 1);
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.pageSize;
    var pageRows = list.slice(start, start + state.pageSize);
    var body = $('tableBody');
    var empty = $('emptyTip');

    if (body) {
      body.innerHTML = pageRows.map(function (row) {
        var on = row.enabled ? ' is-on' : '';
        var switched = row.enabled ? 'true' : 'false';
        return '<tr data-id="' + escapeHtml(row.id) + '">' +
          '<td><button class="switch' + on + '" type="button" role="switch" aria-checked="' + switched + '" aria-label="状态" data-switch="' + escapeHtml(row.id) + '"></button></td>' +
          '<td>' + escapeHtml(row.id) + '</td>' +
          '<td>' + escapeHtml(row.name) + '</td>' +
          '<td>' + escapeHtml(row.object) + '</td>' +
          '<td>' + escapeHtml(row.trigger) + '</td>' +
          '<td>' + escapeHtml(row.action) + '</td>' +
          '<td>' + escapeHtml(String(row.count)) + '</td>' +
          '<td>' + escapeHtml(row.creator) + '</td>' +
          '<td>' + escapeHtml(row.lastExecAt || '-') + '</td>' +
          '<td>' + escapeHtml(row.createdAt) + '</td>' +
          '<td class="col-action"><div class="action-links">' +
            '<button class="link" type="button" data-act="log" data-id="' + escapeHtml(row.id) + '">日志</button>' +
            '<button class="link" type="button" data-act="edit" data-id="' + escapeHtml(row.id) + '">编辑</button>' +
            '<button class="link" type="button" data-act="copy" data-id="' + escapeHtml(row.id) + '">复制</button>' +
            '<button class="link" type="button" data-act="delete" data-id="' + escapeHtml(row.id) + '">删除</button>' +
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
        onPageSizeChange: function (size) { state.pageSize = size; state.page = 1; renderTable(); }
      });
    }
    if (window.ColResize) window.ColResize.initAll(document);
  }

  function entityCell(name, id, copyLabel) {
    return '<div class="log-entity">' +
      '<div class="log-entity__name" title="' + escapeHtml(name) + '">' + escapeHtml(name) + '</div>' +
      '<div class="log-entity__id">' +
        '<span class="log-entity__id-text" title="' + escapeHtml(id) + '">' + escapeHtml(id) + '</span>' +
        '<button class="copy-btn" type="button" data-copy="' + escapeHtml(id) + '" title="' + escapeHtml(copyLabel) + '" aria-label="' + escapeHtml(copyLabel) + '">' + UI.COPY_ICON + '</button>' +
      '</div></div>';
  }

  function syncRowExec(row) {
    var list = execLogs[row.id] || [];
    var ok = list.filter(function (item) { return item.ok; }).slice().sort(function (a, b) {
      return String(b.time).localeCompare(String(a.time));
    });
    row.count = ok.length;
    row.lastExecAt = ok.length ? ok[0].time : '';
  }

  function last7Range() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var start = new Date(today.getTime());
    start.setDate(start.getDate() - 6);
    return [start, today];
  }

  function emptyLogQuery() {
    return { start: '', end: '', object: '', action: '', result: '' };
  }

  function defaultLogQuery() {
    var range = last7Range();
    return { start: ymd(range[0]), end: ymd(range[1]), object: '', action: '', result: '' };
  }

  function cloneLogQuery(query) {
    return {
      start: query.start || '',
      end: query.end || '',
      object: query.object || '',
      action: query.action || '',
      result: query.result || ''
    };
  }

  function matchLogObject(log, raw) {
    var text = String(raw || '').trim();
    if (!text) return true;
    var tokens = parseKwChunks(text);
    if (!tokens.length) tokens = [text];
    var name = String(log.objectName || '').toLowerCase();
    var id = String(log.objectId || '').toLowerCase();
    return tokens.some(function (token) {
      var needle = String(token || '').trim().toLowerCase();
      return !!needle && (name.indexOf(needle) >= 0 || id.indexOf(needle) >= 0);
    });
  }

  function filteredLogs(id) {
    var query = state.logApplied || emptyLogQuery();
    return (execLogs[id] || []).filter(function (log) {
      var day = String(log.time || '').slice(0, 10);
      if (query.start && day < query.start) return false;
      if (query.end && day > query.end) return false;
      if (!matchLogObject(log, query.object)) return false;
      if (query.action && log.action !== query.action) return false;
      if (query.result === '成功' && !log.ok) return false;
      if (query.result === '失败' && log.ok) return false;
      return true;
    }).sort(function (a, b) {
      return String(b.time).localeCompare(String(a.time));
    });
  }

  function renderLogRows() {
    var body = $('logDrawerBody');
    var pager = $('logPagination');
    var list = filteredLogs(state.logId);
    if (!list.length) {
      body.innerHTML = '<div class="log-table__empty">暂无日志</div>';
      if (pager) {
        pager.hidden = true;
        pager.innerHTML = '';
      }
      return;
    }
    var total = list.length;
    var totalPages = Math.max(1, Math.ceil(total / state.logPageSize) || 1);
    if (state.logPage > totalPages) state.logPage = totalPages;
    var start = (state.logPage - 1) * state.logPageSize;
    var pageLogs = list.slice(start, start + state.logPageSize);
    body.innerHTML =
      '<div class="log-table-shell"><table class="log-table log-table--exec">' +
        '<colgroup><col style="width:168px"/><col style="width:200px"/><col style="width:200px"/><col style="width:140px"/><col style="width:80px"/><col/></colgroup>' +
        '<thead><tr><th>操作时间</th><th>广告账户</th><th>托管对象</th><th>执行动作</th><th>结果</th><th>说明</th></tr></thead>' +
        '<tbody>' +
        pageLogs.map(function (log) {
          return '<tr>' +
            '<td>' + escapeHtml(log.time) + '</td>' +
            '<td>' + entityCell(log.accountName, log.accountId, '复制账户ID') + '</td>' +
            '<td>' + entityCell(log.objectName, log.objectId, '复制对象ID') + '</td>' +
            '<td>' + escapeHtml(log.action) + '</td>' +
            '<td><span class="tag tag--' + (log.ok ? 'enabled' : 'disabled') + '">' + (log.ok ? '成功' : '失败') + '</span></td>' +
            '<td class="log-table__value">' + escapeHtml(log.detail || '-') + '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    if (pager) {
      pager.hidden = false;
      UI.renderPagination({
        containerId: 'logPagination',
        total: total,
        page: state.logPage,
        pageSize: state.logPageSize
      });
      if (!state.logPaginationBound) {
        state.logPaginationBound = true;
        UI.bindPagination({
          containerId: 'logPagination',
          getPage: function () { return state.logPage; },
          getPageSize: function () { return state.logPageSize; },
          getTotal: function () { return filteredLogs(state.logId).length; },
          onPageChange: function (p) {
            state.logPage = p;
            renderLogRows();
          },
          onPageSizeChange: function (size) {
            state.logPageSize = size;
            state.logPage = 1;
            renderLogRows();
          }
        });
      }
    }
  }

  function openLog(row) {
    state.logId = row.id;
    state.logPage = 1;
    state.logPageSize = UI.cachedPageSize();
    $('logDrawerTitle').textContent = '日志 · ' + row.name;
    resetLogFilters();
    renderLogRows();
    UI.openDrawer('logDrawer');
  }

  function openStatus(row) {
    state.statusId = row.id;
    state.statusEnabled = !row.enabled;
    $('statusTitle').textContent = state.statusEnabled ? '启用确认' : '禁用确认';
    $('statusBody').textContent = state.statusEnabled ? '确认启用该托管吗？' : '确认禁用该托管吗？';
    UI.openModal('statusModal');
  }

  function confirmStatus() {
    var row = findRow(state.statusId);
    var enabled = state.statusEnabled;
    state.statusId = '';
    UI.closeModal('statusModal');
    if (!row || row.enabled === enabled) return;
    row.enabled = enabled;
    renderTable();
    UI.showToast('提交成功', 'success');
  }

  function confirmDelete() {
    var id = state.deleteId;
    state.deleteId = '';
    UI.closeModal('deleteModal');
    if (!id) return;
    rows = rows.filter(function (row) { return row.id !== id; });
    delete execLogs[id];
    renderTable();
    UI.showToast('删除成功', 'success');
  }

  var nameClear = UI.bindInputClearable({ wrapId: 'nameWrap', inputId: 'filterName', clearId: 'nameClear' });

  $('filterName').addEventListener('input', function () {
    state.draft.name = this.value || '';
  });
  $('filterName').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('queryBtn').click();
    }
  });

  var objectFilter = UI.bindSingleSelect({
    wrapId: 'objectWrap',
    triggerId: 'objectTrigger',
    panelId: 'objectPanel',
    labelId: 'objectLabel',
    clearId: 'objectClear',
    prefix: '托管对象：',
    getValue: function () { return state.draft.object; },
    onChange: function (v) { state.draft.object = v || ''; }
  });

  var creatorFilter = UI.bindSearchSelect({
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
    onChange: function (v) { state.draft.creator = v || ''; }
  });

  var statusFilter = UI.bindSingleSelect({
    wrapId: 'statusWrap',
    triggerId: 'statusTrigger',
    panelId: 'statusPanel',
    labelId: 'statusLabel',
    clearId: 'statusClear',
    prefix: '状态：',
    getValue: function () { return state.draft.status; },
    onChange: function (v) { state.draft.status = v || ''; }
  });

  var LOG_DATE_HTML =
    '<div class="th-date filter-item--date" id="logDateWrap">' +
      '<button class="date-range-trigger" type="button" id="logDateTrigger">' +
        '<span class="date-range-trigger__text" id="logDateLabel">操作时间：<span class="muted">请选择</span></span>' +
      '</button>' +
      '<div class="date-panel" id="logDatePanel">' +
        '<div class="date-panel__shortcuts" id="logDateShortcuts">' +
          '<button class="date-shortcut" type="button" data-shortcut="today">今天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="yesterday">昨天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="last7">近7天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="last30">近30天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="thisWeek">本周</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="lastWeek">上周</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="thisMonth">本月</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="lastMonth">上月</button>' +
        '</div>' +
        '<div class="date-panel__calendars">' +
          '<div class="date-cal" id="logDateCalLeft"></div>' +
          '<div class="date-cal" id="logDateCalRight"></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  function mountLogDate() {
    var host = $('logDateHost');
    if (!host) return;
    var old = $('logDatePanel');
    if (old && old.parentElement === document.body) old.parentElement.removeChild(old);
    host.innerHTML = LOG_DATE_HTML;
    logDateApi = UI.bindDateRange({
      wrapId: 'logDateWrap',
      triggerId: 'logDateTrigger',
      labelId: 'logDateLabel',
      panelId: 'logDatePanel',
      shortcutsId: 'logDateShortcuts',
      calLeftId: 'logDateCalLeft',
      calRightId: 'logDateCalRight',
      prefix: '操作时间：',
      defaultShortcut: 'last7',
      onChange: function (startDate, endDate) {
        state.logDraft.start = startDate ? ymd(startDate) : '';
        state.logDraft.end = endDate ? ymd(endDate) : '';
        var item = $('logDateItem');
        if (item) item.classList.toggle('has-value', !!(startDate && endDate));
      }
    });
    var panel = $('logDatePanel');
    if (panel && !panel.__thStop) {
      panel.__thStop = true;
      panel.addEventListener('click', function (e) { e.stopPropagation(); });
    }
  }

  function syncLogFilterControls() {
    var input = $('logObjectInput');
    if (input) input.value = state.logDraft.object || '';
    var wrap = $('logObjectWrap');
    if (wrap) wrap.classList.toggle('has-value', !!state.logDraft.object);
    if (logActionFilter) logActionFilter.syncLabel(state.logDraft.action || '');
    if (logResultFilter) logResultFilter.syncLabel(state.logDraft.result || '');
  }

  function applyLogLast7() {
    var range = last7Range();
    if (logDateApi && typeof logDateApi.setRange === 'function') {
      logDateApi.setRange(range[0], range[1], 'last7');
    }
    state.logDraft.start = logDateApi && logDateApi.getStart() ? ymd(logDateApi.getStart()) : ymd(range[0]);
    state.logDraft.end = logDateApi && logDateApi.getEnd() ? ymd(logDateApi.getEnd()) : ymd(range[1]);
    var item = $('logDateItem');
    if (item) item.classList.add('has-value');
  }

  function resetLogFilters() {
    state.logDraft = defaultLogQuery();
    state.logApplied = defaultLogQuery();
    state.logPage = 1;
    UI.closePanels();
    mountLogDate();
    applyLogLast7();
    syncLogFilterControls();
  }

  function applyLogFilters() {
    UI.closePanels();
    state.logApplied = cloneLogQuery(state.logDraft);
    state.logPage = 1;
    renderLogRows();
  }

  mountLogDate();
  applyLogLast7();
  var logObjectClear = UI.bindInputClearable({ wrapId: 'logObjectWrap', inputId: 'logObjectInput', clearId: 'logObjectClear' });
  logActionFilter = UI.bindSingleSelect({
    wrapId: 'logActionWrap',
    triggerId: 'logActionTrigger',
    panelId: 'logActionPanel',
    labelId: 'logActionLabel',
    clearId: 'logActionClear',
    prefix: '执行动作：',
    getValue: function () { return state.logDraft.action; },
    onChange: function (v) { state.logDraft.action = v || ''; }
  });
  logResultFilter = UI.bindSingleSelect({
    wrapId: 'logResultWrap',
    triggerId: 'logResultTrigger',
    panelId: 'logResultPanel',
    labelId: 'logResultLabel',
    clearId: 'logResultClear',
    prefix: '结果：',
    getValue: function () { return state.logDraft.result; },
    onChange: function (v) { state.logDraft.result = v || ''; }
  });
  $('logObjectInput').addEventListener('input', function () {
    var flat = flattenKwText(this.value);
    if (flat !== this.value) this.value = flat;
    state.logDraft.object = this.value || '';
    $('logObjectWrap').classList.toggle('has-value', !!state.logDraft.object);
    if (logObjectClear && logObjectClear.sync) logObjectClear.sync();
  });
  $('logObjectInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyLogFilters();
    }
  });
  $('logObjectInput').addEventListener('paste', function (e) {
    var clip = e.clipboardData || window.clipboardData;
    if (!clip) return;
    var pasted = clip.getData('text');
    if (!/[\r\n]/.test(pasted)) return;
    e.preventDefault();
    var flat = flattenKwText(pasted);
    var start = this.selectionStart || 0;
    var end = this.selectionEnd || 0;
    this.value = flattenKwText(this.value.slice(0, start) + flat + this.value.slice(end));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  });
  $('logDateClear').addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (logDateApi && typeof logDateApi.clear === 'function') logDateApi.clear(true);
    state.logDraft.start = '';
    state.logDraft.end = '';
    var label = $('logDateLabel');
    if (label) label.innerHTML = '操作时间：<span class="muted">请选择</span>';
    $('logDateItem').classList.remove('has-value');
  });
  $('logFilterQuery').addEventListener('click', applyLogFilters);
  $('logFilterReset').addEventListener('click', function () {
    resetLogFilters();
    renderLogRows();
  });
  $('logFilter').addEventListener('click', function (e) {
    if (!e.target.closest('#logDateTrigger')) return;
    setTimeout(function () {
      var panel = $('logDatePanel');
      var trigger = $('logDateTrigger');
      if (!panel || !trigger) return;
      if (panel.classList.contains('is-open')) portal(panel, trigger, { natural: true });
      else unportal(panel);
    }, 0);
  }, true);

  $('queryBtn').addEventListener('click', function () {
    applyFilters();
    renderTable();
  });

  $('resetBtn').addEventListener('click', function () {
    state.draft = { name: '', object: '', creator: '', status: '' };
    $('filterName').value = '';
    if (nameClear && nameClear.sync) nameClear.sync();
    if (objectFilter) objectFilter.syncLabel('');
    if (creatorFilter) creatorFilter.syncLabel('');
    if (statusFilter) statusFilter.syncLabel('');
    applyFilters();
    renderTable();
  });

  $('addBtn').addEventListener('click', function () { openCreate('推广系列'); });

  function setCreateMenu(open) {
    var menu = $('createMenu');
    var caret = $('createCaret');
    var split = $('createSplit');
    if (!menu || !caret || !split) return;
    menu.hidden = !open;
    caret.setAttribute('aria-expanded', open ? 'true' : 'false');
    split.classList.toggle('is-open', open);
  }

  $('createCaret').addEventListener('click', function (e) {
    e.stopPropagation();
    setCreateMenu($('createMenu').hidden);
  });

  $('createMenu').addEventListener('click', function (e) {
    var item = e.target.closest('[data-create]');
    if (!item) return;
    e.stopPropagation();
    setCreateMenu(false);
    openCreate(item.getAttribute('data-create') || '');
  });

  document.addEventListener('click', function (e) {
    closeFloating();
    var split = $('createSplit');
    if (!split || split.contains(e.target)) return;
    setCreateMenu(false);
  });

  $('tableBody').addEventListener('click', function (e) {
    var sw = e.target.closest('[data-switch]');
    if (sw) {
      var statusRow = findRow(sw.getAttribute('data-switch'));
      if (statusRow) openStatus(statusRow);
      return;
    }
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var row = findRow(btn.getAttribute('data-id'));
    if (!row) return;
    var act = btn.getAttribute('data-act');
    if (act === 'log') openLog(row);
    else if (act === 'edit') openCreate(row.object, row);
    else if (act === 'copy') openCreate(row.object, row, true);
    else if (act === 'delete') {
      state.deleteId = row.id;
      UI.openModal('deleteModal');
    }
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-close');
      if (id === 'statusModal') state.statusId = '';
      if (id === 'deleteModal') state.deleteId = '';
      UI.closeModal(id);
    });
  });

  $('statusOk').addEventListener('click', confirmStatus);
  $('deleteOk').addEventListener('click', confirmDelete);
  $('logDrawerClose').addEventListener('click', function () {
    UI.closePanels();
    closeDatePortal('logDatePanel', 'logDateTrigger');
    UI.closeDrawer('logDrawer');
    state.logId = '';
  });
  $('logDrawerBody').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var text = btn.getAttribute('data-copy') || '';
    if (!text) return;
    UI.copyText(text);
  });

  var ICON_BASE = /\/share-site\//.test(location.pathname) ? '../素材/平台图标/' : '素材/平台图标/';
  var PLATFORM_ICONS = {
    'TikTok Minis': ICON_BASE + 'TikTok.png',
    Android: ICON_BASE + 'Android.png',
    iOS: ICON_BASE + 'iOS.png'
  };
  var OBJECT_TAB = { '广告账户': 'account', '推广系列': 'campaign', '广告组': 'adgroup', '广告': 'ad' };
  var ALL_TABS = ['account', 'campaign', 'adgroup', 'ad'];
  var FILTER_DEFS = [
    { key: 'account', name: '广告账户', tabs: ALL_TABS },
    { key: 'campaign', name: '推广系列', tabs: ['campaign', 'adgroup', 'ad'] },
    { key: 'adgroup', name: '广告组', tabs: ['adgroup', 'ad'] },
    { key: 'ad', name: '广告', tabs: ['ad'] },
    { key: 'promo_type', name: '推广类型', tabs: ['campaign', 'adgroup'] },
    { key: 'bid_strategy', name: '出价策略', tabs: ['adgroup'] },
    { key: 'create_time', name: '创建时间', tabs: ['campaign', 'adgroup', 'ad'] },
    { key: 'status', name: '状态', tabs: ALL_TABS },
    { key: 'platform', name: '平台', tabs: ALL_TABS },
    { key: 'product', name: '产品', tabs: ALL_TABS },
    { key: 'optimizer', name: '优化师', tabs: ALL_TABS }
  ];
  var KEYWORD_PREFIX = { account: '广告账户', campaign: '推广系列', adgroup: '广告组', ad: '广告' };
  function metricDef(name, key, tabs) {
    return { name: name, key: key, tabs: tabs || ALL_TABS };
  }
  var HOST_METRICS = [
    metricDef('账户余额', 'balance', ['account']),
    metricDef('总消耗', 'spend'),
    metricDef('净消耗', 'billed_cost', ['account']),
    metricDef('现金消耗', 'cash_spend', ['account']),
    metricDef('赠款消耗', 'voucher_spend', ['account']),
    metricDef('累计总收入', 'total_revenue'),
    metricDef('累计总ROAS', 'total_roas'),
    metricDef('展示量', 'impressions'),
    metricDef('点击量', 'clicks'),
    metricDef('点击率', 'ctr'),
    metricDef('平均点击成本', 'cpc'),
    metricDef('千次展示成本', 'cpm'),
    metricDef('广告展示总数', 'total_ad_impression'),
    metricDef('累计广告收入', 'total_ad_revenue'),
    metricDef('D0 广告ROAS', 'ad_roas_d0'),
    metricDef('D1 广告ROAS', 'ad_roas_d1'),
    metricDef('D2 广告ROAS', 'ad_roas_d2'),
    metricDef('D3 广告ROAS', 'ad_roas_d3'),
    metricDef('D4 广告ROAS', 'ad_roas_d4'),
    metricDef('D5 广告ROAS', 'ad_roas_d5'),
    metricDef('D6 广告ROAS', 'ad_roas_d6'),
    metricDef('付费数', 'total_purchase'),
    metricDef('累计付费收入', 'total_iap_revenue'),
    metricDef('D0 付费ROAS', 'iap_roas_d0'),
    metricDef('D1 付费ROAS', 'iap_roas_d1'),
    metricDef('D2 付费ROAS', 'iap_roas_d2'),
    metricDef('D3 付费ROAS', 'iap_roas_d3'),
    metricDef('D4 付费ROAS', 'iap_roas_d4'),
    metricDef('D5 付费ROAS', 'iap_roas_d5'),
    metricDef('D6 付费ROAS', 'iap_roas_d6')
  ];
  var OPS = ['大于', '大于等于', '小于', '小于等于', '等于'];
  var PERIODS = ['今天', '昨天', '近2天(含今天)', '近3天(含今天)', '近7天(含今天)', '过去2天', '过去3天', '过去7天'];
  var ACTION_LABEL = { feishu: '飞书消息推送', group: '飞书群推送', status: '修改状态', daily: '修改日预算', total: '修改总预算' };
  var MODE_LABEL = { set: '调整至', inc: '增加数值', incPct: '增加比例', dec: '减少数值', decPct: '减少比例' };
  var MODE_ORDER = ['set', 'inc', 'incPct', 'dec', 'decPct'];
  var WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  var RUN_STATUS = ['开启', '暂停'];
  var OPTIMIZERS = ['用户A', '用户B', '用户C', '用户D', '用户E'];
  var FILTER_OPTIMIZERS = Array.from({ length: 12 }, function (_, i) {
    return '用户' + String.fromCharCode(65 + i);
  });
  var MINIS_NAMES = 'Fun Overload,Mind Block,Brainy Find,Life Story,Brain Mix,Flow Mix,Life Choice,Life Path,Brainy Breakout,Mind Escape,Flow Master,Brainy Win,Path Flow,Wukong Out,Help Wukong,Draw Rescue Wukong,Save Wukong,Tidy Hotpot,Food Sort,Hotpot Master,Hyper Desh,Sort Coin,Sort Coin Master,Piggy Coin Sort,Sand Ball Drop,Ball Sand,Ball Run,Brain Queen,Brain Power Queen,Eye Track,言葉を探す,文字の宝探し！,文字の奥に小文字,文字の中に文字!,Count Sprint,Digit Merge,Diamond Match,Diamond ASMR,Gems Color Puzzle,Brain Power King,Word Dig,Cute Gun Bump,Word Player,Card Group,Dual Gun Clash,Card Assort,Tile Stack!,Sort Stack,Mad Moto,Color Tetris'.split(',');
  var PRODUCTS = MINIS_NAMES.map(function (name) {
    return { name: name, platform: 'TikTok Minis' };
  }).concat([
    { name: 'Life Story', platform: 'Android' },
    { name: 'Flow Master', platform: 'Android' },
    { name: 'Path Flow', platform: 'Android' },
    { name: 'Brain Power King', platform: 'iOS' },
    { name: 'Word Dig', platform: 'iOS' },
    { name: 'Cute Gun Bump', platform: 'iOS' },
    { name: 'Mad Moto', platform: 'Android' },
    { name: 'Color Tetris', platform: 'iOS' }
  ]);
  var PROMO_CATALOG = (function () {
    var minisPool = PRODUCTS.filter(function (item) { return item.platform === 'TikTok Minis'; });
    var appPool = PRODUCTS.filter(function (item) { return item.platform !== 'TikTok Minis'; });
    var accounts = [];
    var campaigns = [];
    var adgroups = [];
    var ads = [];
    var i;
    for (i = 0; i < 20; i += 1) {
      var accProduct = PRODUCTS[i % PRODUCTS.length];
      accounts.push({
        id: String(7341008800001001 + i),
        name: accProduct.name.replace(/\s+/g, '_').toUpperCase() + '_TT_' + (i + 1)
      });
      var campProduct = i < 15 ? minisPool[i % minisPool.length] : appPool[(i - 15) % appPool.length];
      campaigns.push({
        id: String(1805523000000400 + i),
        name: campProduct.name + '-CAMP-' + (i + 1)
      });
      var adgProduct = PRODUCTS[(i + 7) % PRODUCTS.length];
      adgroups.push({
        id: String(1905523000000800 + i),
        name: adgProduct.name + '-ADG-' + (i + 1)
      });
      var adProduct = PRODUCTS[(i + 11) % PRODUCTS.length];
      ads.push({
        id: String(2005523000001200 + i),
        name: adProduct.name + '-AD-' + (i + 1)
      });
    }
    return { account: accounts, campaign: campaigns, adgroup: adgroups, ad: ads };
  })();
  var KW_MISS_LABEL = {
    account: '广告账户不存在',
    campaign: '推广系列不存在',
    adgroup: '广告组不存在',
    ad: '广告不存在'
  };

  function execItem(time, account, object, action, ok, detail) {
    return {
      time: time,
      accountName: account.name,
      accountId: account.id,
      objectName: object.name,
      objectId: object.id,
      action: action,
      ok: !!ok,
      detail: detail || ''
    };
  }

  function accountAt(index) {
    return PROMO_CATALOG.account[index];
  }

  function campaignAt(index) {
    return PROMO_CATALOG.campaign[index];
  }

  execLogs['1001'] = [
    execItem(at(0, '10:18:26'), accountAt(0), accountAt(0), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(0, '10:12:08'), accountAt(1), accountAt(1), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(0, '10:10:00'), accountAt(6), accountAt(6), '飞书消息推送', false, '接口返回的错误码：错误说明'),
    execItem(at(0, '09:48:33'), accountAt(2), accountAt(2), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(1, '18:22:15'), accountAt(3), accountAt(3), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(1, '09:30:00'), accountAt(4), accountAt(4), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(2, '09:30:00'), accountAt(5), accountAt(5), '飞书消息推送', true, '用户A、用户B')
  ];
  execLogs['1002'] = [
    execItem(at(0, '09:12:20'), accountAt(0), campaignAt(0), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(0, '09:12:20'), accountAt(0), campaignAt(0), '修改状态', true, '开启 → 暂停'),
    execItem(at(0, '09:12:20'), accountAt(1), campaignAt(1), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(0, '09:12:20'), accountAt(1), campaignAt(1), '修改状态', true, '开启 → 暂停'),
    execItem(at(0, '09:12:20'), accountAt(2), campaignAt(2), '修改状态', false, '接口返回的错误码：错误说明')
  ];
  execLogs['1003'] = [
    execItem(at(1, '14:22:08'), accountAt(2), campaignAt(2), '飞书群推送', true, 'Webhook地址'),
    execItem(at(1, '14:22:08'), accountAt(2), campaignAt(2), '飞书群推送', true, '接口返回的错误码：错误说明'),
    execItem(at(1, '14:22:08'), accountAt(2), campaignAt(2), '修改状态', true, '开启 → 暂停'),
    execItem(at(1, '14:18:40'), accountAt(3), campaignAt(3), '修改状态', true, '暂停 → 开启'),
    execItem(at(1, '14:18:40'), accountAt(4), campaignAt(4), '修改状态', false, '接口返回的错误码：错误说明')
  ];
  execLogs['1004'] = [
    execItem(at(1, '09:36:15'), accountAt(3), campaignAt(3), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(1, '09:36:15'), accountAt(3), campaignAt(3), '修改日预算', true, '100.00 → 2000.00'),
    execItem(at(1, '09:36:15'), accountAt(4), campaignAt(4), '飞书消息推送', true, '用户A、用户B'),
    execItem(at(1, '09:36:15'), accountAt(4), campaignAt(4), '修改日预算', false, '接口返回的错误码：错误说明'),
    execItem(at(1, '09:36:15'), accountAt(5), campaignAt(5), '修改总预算', true, '100.00 → 2000.00'),
    execItem(at(1, '09:36:15'), accountAt(6), campaignAt(6), '修改总预算', false, '接口返回的错误码：错误说明')
  ];
  rows.forEach(syncRowExec);
  var createDateApi = null;
  var TIMEZONES = (function () {
    var list = [];
    var h;
    for (h = -12; h <= 14; h += 1) {
      if (h === 0) list.push('UTC+0');
      else if (h > 0) list.push('UTC+' + h);
      else list.push('UTC' + h);
    }
    return list;
  })();
  var BUDGET_MIN = 20;
  var BUDGET_MAX = 10000000;
  var ARROW = '<svg class="select-trigger__arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5L6 7.5L9 4.5"/></svg>';
  var SEARCH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/></svg>';
  var CLOSE_ICON = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 3l6 6M9 3L3 9"/></svg>';
  var dateApi = null;

  function opts(list) {
    return list.map(function (item) { return { value: item, label: item }; });
  }

  function filtersForTab(tab) {
    var list = FILTER_DEFS.filter(function (item) { return item.tabs.indexOf(tab) >= 0; });
    if (tab !== 'account') return list;
    var order = ['account', 'platform', 'product', 'optimizer', 'status'];
    return list.slice().sort(function (a, b) { return order.indexOf(a.key) - order.indexOf(b.key); });
  }

  function emptyFilterValues() {
    return {
      account: '',
      campaign: '',
      adgroup: '',
      ad: '',
      promo_type: [],
      bid_strategy: [],
      createStart: '',
      createEnd: '',
      status: '',
      statuses: [],
      platform: [],
      product: [],
      optimizer: []
    };
  }

  function filterValueFilled(key, values, tab) {
    values = values || emptyFilterValues();
    if (KEYWORD_PREFIX[key]) return !!String(values[key] || '').trim();
    if (key === 'create_time') return !!(values.createStart && values.createEnd);
    if (key === 'status' && tab === 'account') return !!values.status;
    if (key === 'status') return !!(values.statuses && values.statuses.length);
    return !!(values[key] && values[key].length);
  }

  function filtersFromValues(tab, values) {
    return filtersForTab(tab).filter(function (item) {
      return filterValueFilled(item.key, values, tab);
    }).map(function (item) {
      return { id: UI.uid('f'), field: item.key };
    });
  }

  function normalizeFilters(copy) {
    var allowed = {};
    filtersForTab(copy.tab).forEach(function (item) { allowed[item.key] = true; });
    if (!copy.filters) {
      var derived = filtersFromValues(copy.tab, copy.values);
      return derived.length ? derived : [emptyFilterRow(copy.tab)];
    }
    var seen = {};
    return copy.filters.filter(function (row) {
      if (!row || !row.field || !allowed[row.field] || seen[row.field]) return false;
      seen[row.field] = true;
      return true;
    }).map(function (row) {
      return { id: row.id || UI.uid('f'), field: row.field };
    });
  }

  function clearFilterValue(key) {
    if (!state.cfg || !key) return;
    if (KEYWORD_PREFIX[key]) state.cfg.values[key] = '';
    else if (key === 'create_time') {
      state.cfg.values.createStart = '';
      state.cfg.values.createEnd = '';
    } else if (key === 'status' && state.cfg.tab === 'account') state.cfg.values.status = '';
    else if (key === 'status') state.cfg.values.statuses = [];
    else state.cfg.values[key] = [];
    if (key === 'platform') pruneProducts();
  }

  function pruneProducts() {
    if (!state.cfg) return;
    var allowed = {};
    filterOptions('product').forEach(function (opt) { allowed[opt.value] = true; });
    state.cfg.values.product = (state.cfg.values.product || []).filter(function (name) { return allowed[name]; });
    var productBox = document.querySelector('#filterRows [data-filter-key="product"]');
    if (productBox) syncFilterBox(productBox);
  }

  function filterFieldOptions(rowId) {
    var used = {};
    (state.cfg.filters || []).forEach(function (row) {
      if (row.id !== rowId && row.field) used[row.field] = true;
    });
    return filtersForTab(state.cfg.tab).filter(function (item) {
      return !used[item.key];
    }).map(function (item) {
      return { value: item.key, label: filterPrefix(item.key) };
    });
  }

  function metricOptionsForTab(tab) {
    return HOST_METRICS.filter(function (item) {
      return item.tabs.indexOf(tab) >= 0;
    }).map(function (item) { return item.name; });
  }

  function metricOptions() {
    var tab = state.cfg ? state.cfg.tab : 'campaign';
    return metricOptionsForTab(tab).map(function (name) { return { value: name, label: name }; });
  }

  function actionKeysForTab(tab) {
    if (tab === 'campaign' || tab === 'adgroup') return ['feishu', 'group', 'status', 'daily', 'total'];
    if (tab === 'ad') return ['feishu', 'group', 'status'];
    return ['feishu', 'group'];
  }

  function actionKeys() {
    return actionKeysForTab(state.cfg ? state.cfg.tab : 'campaign');
  }

  function unusedFilterKey() {
    var used = {};
    ((state.cfg && state.cfg.filters) || []).forEach(function (row) { if (row.field) used[row.field] = true; });
    var next = '';
    filtersForTab(state.cfg.tab).forEach(function (item) { if (!next && !used[item.key]) next = item.key; });
    return next;
  }

  function unusedActionType() {
    var used = {};
    ((state.cfg && state.cfg.actions) || []).forEach(function (row) { if (row.type) used[row.type] = true; });
    var keys = actionKeys();
    var i;
    for (i = 0; i < keys.length; i += 1) if (!used[keys[i]]) return keys[i];
    return '';
  }

  function actionTypeOptions(rowId) {
    var used = {};
    ((state.cfg && state.cfg.actions) || []).forEach(function (row) {
      if (row.id !== rowId && row.type) used[row.type] = true;
    });
    return actionKeys().filter(function (key) { return !used[key]; }).map(function (key) {
      return { value: key, label: ACTION_LABEL[key] };
    });
  }

  function syncAddButtons() {
    var filterBtn = $('addFilterBtn');
    var actionBtn = $('addActionBtn');
    if (filterBtn) filterBtn.disabled = !state.cfg || !unusedFilterKey();
    if (actionBtn) actionBtn.disabled = !state.cfg || !unusedActionType();
  }

  function emptyMetric() {
    return { id: UI.uid('m'), metric: '', period: '', op: '', value: '' };
  }

  function emptyAction(type) {
    return {
      id: UI.uid('a'),
      type: type || 'feishu',
      receivers: [currentOperator()],
      webhook: '',
      status: '',
      mode: 'set',
      amount: '',
      cap: ''
    };
  }

  function defaultFilterField() {
    return 'account';
  }

  function emptyFilterRow(tab, field) {
    return { id: UI.uid('f'), field: field || defaultFilterField() };
  }

  function defaultCfg(tab) {
    tab = tab || 'campaign';
    return {
      tab: tab,
      filters: [emptyFilterRow(tab)],
      values: emptyFilterValues(),
      logic: 'all',
      metrics: [emptyMetric()],
      actions: [emptyAction()],
      timezone: 'UTC+8',
      effect: 'long',
      effectStart: '',
      effectEnd: '',
      frequency: 'daily',
      weekdays: [],
      time: '09:30:00'
    };
  }

  function cloneCfg(src, tab) {
    var base = defaultCfg(tab);
    if (!src) return base;
    var copy = JSON.parse(JSON.stringify(src));
    copy.tab = tab || copy.tab || base.tab;
    var values = emptyFilterValues();
    var incoming = copy.values || {};
    Object.keys(values).forEach(function (key) {
      if (Array.isArray(values[key])) values[key] = (incoming[key] || []).slice();
      else values[key] = incoming[key] || '';
    });
    copy.values = values;
    copy.filters = normalizeFilters(copy);
    if (!copy.metrics || !copy.metrics.length) copy.metrics = [emptyMetric()];
    if (!copy.actions || !copy.actions.length) copy.actions = [emptyAction()];
    var allowedMetrics = {};
    metricOptionsForTab(copy.tab).forEach(function (name) { allowedMetrics[name] = true; });
    copy.metrics.forEach(function (row) {
      if (row.metric && !allowedMetrics[row.metric]) row.metric = '';
    });
    var allowedActions = {};
    actionKeysForTab(copy.tab).forEach(function (key) { allowedActions[key] = true; });
    copy.actions.forEach(function (row) {
      if (row.type === 'bot') row.type = 'group';
      if (!allowedActions[row.type]) {
        row.type = 'feishu';
        row.receivers = row.receivers && row.receivers.length ? row.receivers : [currentOperator()];
      }
    });
    if (!copy.logic) copy.logic = 'all';
    return copy;
  }

  function snapshotCfg() {
    var copy = JSON.parse(JSON.stringify(state.cfg));
    if (copy.effect !== 'custom') {
      copy.effectStart = '';
      copy.effectEnd = '';
    }
    if (copy.frequency !== 'weekly') copy.weekdays = [];
    return copy;
  }

  function metricPhrase(row) {
    return row.metric + (row.period || '') + (row.op || '') + String(row.value || '').trim();
  }

  function triggerText(cfg) {
    var joiner = cfg.logic === 'all' ? ' 且 ' : ' 或 ';
    return (cfg.metrics || []).map(metricPhrase).join(joiner) || '-';
  }

  function actionPhrase(row) {
    if (row.type === 'feishu') return '飞书消息推送';
    if (row.type === 'group' || row.type === 'bot') return '飞书群推送';
    if (row.type === 'status') return '状态设置为' + (row.status || '');
    if (row.type === 'daily' || row.type === 'total') {
      var name = row.type === 'daily' ? '日预算' : '总预算';
      if (row.mode === 'inc') return name + '增加' + row.amount;
      if (row.mode === 'incPct') return name + '增加' + row.amount + '%';
      if (row.mode === 'dec') return name + '减少' + row.amount;
      if (row.mode === 'decPct') return name + '减少' + row.amount + '%';
      return name + '调整至' + row.amount;
    }
    return ACTION_LABEL[row.type] || '';
  }

  function actionsText(cfg) {
    return (cfg.actions || []).map(actionPhrase).filter(Boolean).join('、') || '-';
  }

  function findCfgRow(list, id) {
    var i;
    for (i = 0; i < list.length; i += 1) if (list[i].id === id) return list[i];
    return null;
  }

  function isNumber(value) {
    return /^-?\d+(\.\d+)?$/.test(String(value == null ? '' : value).trim());
  }

  function flattenKwText(raw) {
    return String(raw || '').replace(/[\r\n]+/g, ',').replace(/,{2,}/g, ',').replace(/^,|,$/g, '');
  }

  function parseKwChunks(raw) {
    return flattenKwText(raw).split(/[,，;；]+/).map(function (part) {
      return part.trim();
    }).filter(Boolean);
  }

  function catalogHit(key, token) {
    var list = PROMO_CATALOG[key] || [];
    var needle = String(token || '').trim().toLowerCase();
    if (!needle) return false;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (String(list[i].id).toLowerCase() === needle) return true;
      if (String(list[i].name).toLowerCase() === needle) return true;
    }
    return false;
  }

  function missingKwTokens(key, raw) {
    var missing = [];
    parseKwChunks(raw).forEach(function (chunk) {
      if (catalogHit(key, chunk)) return;
      var parts = chunk.split(/\s+/).filter(Boolean);
      if (parts.length > 1 && parts.every(function (part) { return catalogHit(key, part); })) return;
      if (parts.length > 1) {
        parts.forEach(function (part) {
          if (!catalogHit(key, part)) missing.push(part);
        });
        return;
      }
      missing.push(chunk);
    });
    return missing;
  }

  function formatMoneyBlur(raw) {
    var text = String(raw == null ? '' : raw).trim();
    if (!text) return '';
    if (text.charAt(text.length - 1) === '.') text = text.slice(0, -1);
    if (!/^\d+(\.\d+)?$/.test(text)) return '';
    var n = Number(text);
    if (!isFinite(n) || n < 0) return '';
    return n.toFixed(2);
  }

  function sanitizeMoney(raw) {
    var text = String(raw == null ? '' : raw).replace(/[^\d.]/g, '');
    var dot = text.indexOf('.');
    if (dot >= 0) text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, 2);
    return text;
  }

  function moneyNumber(value) {
    var text = String(value == null ? '' : value).trim();
    if (text.charAt(text.length - 1) === '.') text = text.slice(0, -1);
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
    var n = Number(text);
    if (!isFinite(n) || n <= 0) return null;
    return n;
  }

  function isPercentMode(mode) {
    return mode === 'incPct' || mode === 'decPct';
  }

  function budgetInRange(value) {
    var n = moneyNumber(value);
    if (n == null) return false;
    return n >= BUDGET_MIN && n < BUDGET_MAX;
  }

  function budgetAllowed(row, field, value) {
    var n = moneyNumber(value);
    if (n == null) return false;
    if (field === 'cap' || (field === 'amount' && row.mode === 'set')) return budgetInRange(value);
    if (field === 'amount' && isPercentMode(row.mode)) {
      if (row.mode === 'decPct' && n > 100) return false;
      return n > 0;
    }
    return n > 0;
  }

  function isWebhook(value) {
    return /^https?:\/\/\S+$/i.test(String(value || '').trim());
  }

  function ymd(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseYmd(str) {
    var parts = String(str || '').split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function setCreateError(message) {
    var item = $('createNameItem');
    if (!item) return;
    if (!message) {
      item.classList.remove('is-error');
      return;
    }
    $('createNameError').textContent = message;
    item.classList.add('is-error');
  }

  function openCreate(target, row, asCopy) {
    setCreateMenu(false);
    closeFloating();
    var copying = !!asCopy && !!(row && row.id);
    var editing = !copying && !!(row && row.id);
    var tab = OBJECT_TAB[target] || 'campaign';
    state.form.mode = editing ? 'edit' : (copying ? 'copy' : 'add');
    state.form.id = editing ? row.id : '';
    state.form.sourceName = copying ? row.name : '';
    state.form.object = target;
    state.form.name = copying ? copyName(row.name) : (editing ? row.name : '');
    state.cfg = cloneCfg((editing || copying) && row && row.config ? row.config : null, tab);
    $('ruleCard').hidden = false;
    $('campaignCfg').hidden = false;
    $('createTitle').textContent = (editing ? '编辑托管' : '添加托管') + ' · ' + target;
    $('createName').value = state.form.name;
    $('createNameWrap').classList.toggle('has-value', !!state.form.name);
    setCreateError('');
    clearCfgErrors();
    paintForm();
    UI.openDrawer('createDrawer');
    $('createBody').scrollTop = 0;
  }

  function closeCreate() {
    closeFloating();
    UI.closeDrawer('createDrawer');
    setCreateError('');
    clearCfgErrors();
    state.cfg = null;
  }

  function submitCreate() {
    var name = $('createName').value.trim();
    var nameOk = true;
    if (!name) {
      setCreateError('请输入托管名称');
      nameOk = false;
    } else {
      setCreateError('');
    }
    var cfgOk = validateCfg();
    if (!nameOk || !cfgOk) {
      var first = document.querySelector('#createDrawer .form-item.is-error, #createDrawer .form-item.th-item-error');
      if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center' });
      return;
    }
    var cfg = snapshotCfg();
    var trigger = triggerText(cfg);
    var action = actionsText(cfg);
    if (state.form.mode === 'edit') {
      var current = findRow(state.form.id);
      if (!current) {
        closeCreate();
        return;
      }
      var nameChanged = current.name !== name;
      var cfgChanged = JSON.stringify(current.config || null) !== JSON.stringify(cfg);
      if (!nameChanged && !cfgChanged) {
        closeCreate();
        UI.showToast('未修改任何内容', 'info');
        return;
      }
      current.name = name;
      current.trigger = trigger;
      current.action = action;
      current.config = cfg;
      closeCreate();
      renderTable();
      UI.showToast('提交成功', 'success');
      return;
    }
    var created = {
      id: String(nextId),
      name: name,
      object: state.form.object,
      trigger: trigger,
      action: action,
      count: 0,
      creator: currentOperator(),
      createdAt: nowText(),
      lastExecAt: '',
      enabled: true,
      pageForm: true,
      config: cfg
    };
    nextId += 1;
    rows.unshift(created);
    execLogs[created.id] = [];
    state.page = 1;
    closeCreate();
    renderTable();
    UI.showToast('提交成功', 'success');
  }

  function setTriggerLabel(box, text, placeholder, title) {
    if (!box) return;
    var el = box.querySelector('.select-trigger__text');
    var btn = box.querySelector('.select-trigger');
    if (!el) return;
    if (text) {
      el.innerHTML = escapeHtml(text);
      if (btn) btn.title = title || text;
      box.classList.add('has-value');
    } else {
      el.innerHTML = '<span class="muted">' + escapeHtml(placeholder || '请选择') + '</span>';
      if (btn) btn.removeAttribute('title');
      box.classList.remove('has-value');
    }
  }

  function syncSeg(id, attr, value) {
    var root = $(id);
    if (!root) return;
    root.querySelectorAll('.seg__item').forEach(function (btn) {
      var on = btn.getAttribute(attr) === value;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function syncStatic() {
    var cfg = state.cfg;
    if (!cfg) return;
    setTriggerLabel($('tzBox'), cfg.timezone || 'UTC+8', '请选择');
    syncSeg('freqSeg', 'data-freq', cfg.frequency);
    var weekText = '';
    if (cfg.weekdays && cfg.weekdays.length === 1) weekText = cfg.weekdays[0];
    else if (cfg.weekdays && cfg.weekdays.length > 1) weekText = '已选 ' + cfg.weekdays.length + ' 项';
    setTriggerLabel($('weekBox'), weekText, '请选择星期', (cfg.weekdays || []).join('、'));
    setTriggerLabel($('timeBox'), cfg.time || '09:30:00', '请选择');
    syncSeg('logicSeg', 'data-logic', cfg.logic);
    syncSeg('effectSeg', 'data-effect', cfg.effect);
    $('weekBox').hidden = cfg.frequency !== 'weekly';
    $('timeBox').hidden = cfg.frequency !== 'daily' && cfg.frequency !== 'weekly';
    $('effectDateHost').hidden = cfg.effect !== 'custom';
  }

  function singleSpec(options, get, set) {
    return { mode: 'single', options: options, get: get, set: set };
  }

  function multiSpec(options, getSelected, setSelected) {
    return { mode: 'multi', options: options, getSelected: getSelected, setSelected: setSelected };
  }

  function specOf(box) {
    if (!box || !state.cfg) return null;
    var kind = box.getAttribute('data-kind');
    var rowId = box.getAttribute('data-row') || '';
    var cfg = state.cfg;
    if (kind === 'filter-field') {
      var fieldRow = findCfgRow(cfg.filters, rowId);
      return singleSpec(function () { return filterFieldOptions(rowId); }, function () { return fieldRow ? fieldRow.field : ''; }, function (v) {
        if (!fieldRow || fieldRow.field === v) return;
        clearFilterValue(fieldRow.field);
        fieldRow.field = v;
        renderFilters();
      });
    }
    if (kind === 'filter-multi') {
      var multiKey = box.getAttribute('data-filter-key');
      var multiSpecRow = multiSpec(function () { return filterOptions(multiKey); }, function () { return filterSelected(multiKey); }, function (arr) {
        setFilterSelected(multiKey, arr);
      });
      if (multiKey === 'product' || multiKey === 'optimizer') multiSpecRow.dual = true;
      return multiSpecRow;
    }
    if (kind === 'filter-single') {
      return singleSpec(function () { return filterOptions('status'); }, function () { return cfg.values.status || ''; }, function (v) {
        cfg.values.status = v || '';
      });
    }
    if (kind === 'timezone') return singleSpec(function () { return opts(TIMEZONES); }, function () { return cfg.timezone; }, function (v) { cfg.timezone = v; });
    if (kind === 'weekdays') return multiSpec(function () { return opts(WEEKDAYS); }, function () { return cfg.weekdays; }, function (arr) { cfg.weekdays = arr; });
    if (kind === 'time') return { mode: 'time' };
    if (kind === 'metric-period') {
      var periodRow = findCfgRow(cfg.metrics, rowId);
      return singleSpec(function () { return opts(PERIODS); }, function () { return periodRow ? periodRow.period : ''; }, function (v) { if (periodRow) periodRow.period = v; });
    }
    if (kind === 'metric') {
      var metricRow = findCfgRow(cfg.metrics, rowId);
      return singleSpec(function () { return metricOptions(); }, function () { return metricRow ? metricRow.metric : ''; }, function (v) { if (metricRow) metricRow.metric = v; });
    }
    if (kind === 'metric-op') {
      var opRow = findCfgRow(cfg.metrics, rowId);
      return singleSpec(function () { return opts(OPS); }, function () { return opRow ? opRow.op : ''; }, function (v) { if (opRow) opRow.op = v; });
    }
    if (kind === 'action-type') {
      var typeAction = findCfgRow(cfg.actions, rowId);
      return singleSpec(function () {
        return actionTypeOptions(rowId);
      }, function () { return typeAction ? typeAction.type : 'feishu'; }, function (v) {
        if (!typeAction || typeAction.type === v) return;
        typeAction.type = v;
        renderActions();
      });
    }
    if (kind === 'receivers') {
      var recv = findCfgRow(cfg.actions, rowId);
      var recvSpec = multiSpec(function () { return opts(FILTER_OPTIMIZERS); }, function () { return recv ? recv.receivers : []; }, function (arr) { if (recv) recv.receivers = arr; });
      recvSpec.dual = true;
      return recvSpec;
    }
    if (kind === 'action-status') {
      var statusRow = findCfgRow(cfg.actions, rowId);
      return singleSpec(function () { return opts(RUN_STATUS); }, function () { return statusRow ? statusRow.status : ''; }, function (v) { if (statusRow) statusRow.status = v; });
    }
    if (kind === 'budget-mode') {
      var budgetRow = findCfgRow(cfg.actions, rowId);
      return singleSpec(function () {
        return MODE_ORDER.map(function (key) { return { value: key, label: MODE_LABEL[key] }; });
      }, function () { return budgetRow ? budgetRow.mode : 'set'; }, function (v) {
        if (!budgetRow || budgetRow.mode === v) return;
        budgetRow.mode = v;
        renderActions();
      });
    }
    return null;
  }

  function optionByValue(spec, value) {
    if (!spec || !spec.options) return null;
    var options = spec.options();
    var i;
    for (i = 0; i < options.length; i += 1) if (options[i].value === value) return options[i];
    return null;
  }

  function optionLabel(spec, value) {
    var opt = optionByValue(spec, value);
    return opt ? opt.label : value;
  }

  function optionMarkHtml(opt) {
    var icon = opt.icon ? '<span class="select-option-icon"><img src="' + escapeHtml(opt.icon) + '" alt="" /></span>' : '';
    var sub = opt.sub ? '<span class="th-opt-sub">' + escapeHtml(opt.sub) + '</span>' : '';
    return icon + '<span title="' + escapeHtml(opt.label) + '">' + escapeHtml(opt.label) + '</span>' + sub;
  }

  function optionMatches(opt, kw) {
    if (!kw) return true;
    var blob = (opt.label + ' ' + (opt.sub || '') + ' ' + (opt.search || '') + ' ' + opt.value).toLowerCase();
    return blob.indexOf(kw) >= 0;
  }

  function triggerHtml(label, placeholder, title, html) {
    var inner = html || (label ? escapeHtml(label) : '<span class="muted">' + escapeHtml(placeholder || '请选择') + '</span>');
    var tip = title || label;
    var titleAttr = tip ? ' title="' + escapeHtml(tip) + '"' : '';
    return '<button class="select-trigger" type="button"' + titleAttr + '><span class="select-trigger__text">' + inner + '</span>' + ARROW + '</button>';
  }

  function selectBox(kind, rowId, cls, label, boxOpts) {
    boxOpts = boxOpts || {};
    var rowAttr = rowId ? ' data-row="' + escapeHtml(rowId) + '"' : '';
    var filterAttr = boxOpts.filterKey ? ' data-filter-key="' + escapeHtml(boxOpts.filterKey) + '"' : '';
    var panel = boxOpts.multi ? '<div class="multi-panel"></div>' : '<div class="single-panel"></div>';
    var clear = (boxOpts.multi && boxOpts.clear !== false) || boxOpts.clear
      ? '<button class="select-clear" type="button" data-clear="1" aria-label="清除">' + CLOSE_ICON + '</button>'
      : '';
    return '<div class="th-select ' + cls + (label ? ' has-value' : '') + '" data-kind="' + kind + '"' + rowAttr + filterAttr + '>' +
      triggerHtml(label, boxOpts.placeholder, boxOpts.title, boxOpts.html) + clear + panel + '</div>';
  }

  function numBox(field, rowId, value, unit) {
    return '<div class="th-num"><input class="input" data-num="' + field + '" data-row="' + escapeHtml(rowId) +
      '" type="text" inputmode="decimal" placeholder="请输入" value="' + escapeHtml(value || '') + '" autocomplete="off" />' +
      '<span class="th-num__unit">' + escapeHtml(unit || 'USD') + '</span></div>';
  }

  function thresholdBox(row) {
    return '<div class="th-num th-num--plain">' +
      '<input class="input" data-metric-value="' + escapeHtml(row.id) + '" type="text" inputmode="decimal" placeholder="数值" value="' +
      escapeHtml(row.value || '') + '" autocomplete="off" />' +
      '</div>';
  }

  function filterPrefix(key) {
    if (KEYWORD_PREFIX[key]) return KEYWORD_PREFIX[key];
    if (key === 'status' && state.cfg && state.cfg.tab === 'account') return '投放状态';
    var i;
    for (i = 0; i < FILTER_DEFS.length; i += 1) if (FILTER_DEFS[i].key === key) return FILTER_DEFS[i].name;
    return '';
  }

  function filterSelected(key) {
    var values = state.cfg.values;
    if (key === 'status') return state.cfg.tab === 'account' ? [] : (values.statuses || []).slice();
    return (values[key] || []).slice();
  }

  function productPlatform(name) {
    var i;
    for (i = 0; i < PRODUCTS.length; i += 1) if (PRODUCTS[i].name === name) return PRODUCTS[i].platform;
    return '';
  }

  function filterOptions(key) {
    var tab = state.cfg.tab;
    if (key === 'promo_type') return opts(tab === 'adgroup' ? ['小游戏', '短剧', 'Android', 'iOS'] : ['MINIS', '应用安装']);
    if (key === 'bid_strategy') return opts(['最高价值', '目标ROAS']);
    if (key === 'status') return opts(tab === 'account' ? ['启用', '禁用'] : ['投放中', '部分投放', '已暂停', '已删除']);
    if (key === 'platform') return opts(['TikTok Minis', 'Android', 'iOS']);
    if (key === 'optimizer') return opts(FILTER_OPTIMIZERS);
    if (key === 'product') {
      var platforms = state.cfg.values.platform || [];
      var seen = {};
      var list = [];
      PRODUCTS.forEach(function (item) {
        if (platforms.length && platforms.indexOf(item.platform) < 0) return;
        if (seen[item.name]) return;
        seen[item.name] = true;
        list.push({ value: item.name, label: item.name, icon: PLATFORM_ICONS[item.platform] || '' });
      });
      return list;
    }
    return [];
  }

  function setFilterSelected(key, arr) {
    if (key === 'status') state.cfg.values.statuses = arr.slice();
    else state.cfg.values[key] = arr.slice();
    if (key !== 'platform') return;
    pruneProducts();
  }

  function filterDisplay(key) {
    var values = state.cfg.values;
    if (key === 'status' && state.cfg.tab === 'account') return values.status || '';
    var arr = key === 'status' ? (values.statuses || []) : (values[key] || []);
    if (!arr.length) return '';
    if (arr.length === 1) return arr[0];
    return '已选 ' + arr.length + ' 项';
  }

  function filterTitle(key) {
    if (key === 'status' && state.cfg.tab === 'account') return state.cfg.values.status || '';
    var arr = key === 'status' ? state.cfg.values.statuses : state.cfg.values[key];
    return (arr || []).join('、');
  }

  function filterTriggerHtml(key) {
    var text = filterDisplay(key);
    if (!text) return '<span class="muted">请选择</span>';
    var icon = '';
    if (key === 'product' && state.cfg.values.product.length === 1) {
      var src = PLATFORM_ICONS[productPlatform(state.cfg.values.product[0])];
      if (src) icon = '<span class="select-option-icon"><img src="' + src + '" alt="" /></span>';
    }
    return icon + escapeHtml(text);
  }

  function syncFilterBox(box) {
    if (!box) return;
    var key = box.getAttribute('data-filter-key');
    var text = filterDisplay(key);
    var el = box.querySelector('.select-trigger__text');
    var btn = box.querySelector('.select-trigger');
    if (el) el.innerHTML = filterTriggerHtml(key);
    if (text) {
      if (btn) btn.title = filterTitle(key) || text;
      box.classList.add('has-value');
    } else {
      if (btn) btn.removeAttribute('title');
      box.classList.remove('has-value');
    }
  }

  function keywordControl(key) {
    var value = state.cfg.values[key] || '';
    return '<div class="th-filter-kw-wrap">' +
      '<div class="input-clearable th-filter-kw' + (value ? ' has-value' : '') + '">' +
        '<input class="input" type="text" data-filter-kw="' + key + '" placeholder="名称/ID，可多行输入" value="' + escapeHtml(value) + '" autocomplete="off" />' +
        '<button class="select-clear" type="button" data-kw-clear="' + key + '" aria-label="清除">' + CLOSE_ICON + '</button>' +
      '</div>' +
    '</div>';
  }

  function createDateControl() {
    var start = state.cfg.values.createStart;
    var end = state.cfg.values.createEnd;
    var has = !!(start && end);
    var label = has ? (start + ' ~ ' + end) : '<span class="muted">开始时间 ~ 结束时间</span>';
    return '<div class="filter-item filter-item--date' + (has ? ' has-value' : '') + '" id="filterDateWrap">' +
      '<button class="date-range-trigger" type="button" id="filterDateTrigger"><span class="date-range-trigger__text" id="filterDateLabel">' + label + '</span></button>' +
      '<button class="select-clear" type="button" id="filterDateClear" aria-label="清除">' + CLOSE_ICON + '</button>' +
      '<div class="date-panel" id="filterDatePanel">' +
        '<div class="date-panel__shortcuts" id="filterDateShortcuts">' +
          '<button class="date-shortcut" type="button" data-shortcut="today">今天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="yesterday">昨天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="last7">近7天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="last30">近30天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="thisWeek">本周</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="lastWeek">上周</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="thisMonth">本月</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="lastMonth">上月</button>' +
        '</div>' +
        '<div class="date-panel__calendars"><div class="date-cal" id="filterDateCalLeft"></div><div class="date-cal" id="filterDateCalRight"></div></div>' +
      '</div></div>';
  }

  function choiceControl(key) {
    var single = key === 'status' && state.cfg.tab === 'account';
    var text = filterDisplay(key);
    return selectBox(single ? 'filter-single' : 'filter-multi', '', '', text, {
      filterKey: key,
      multi: !single,
      clear: single,
      placeholder: '请选择',
      html: filterTriggerHtml(key),
      title: text ? (filterTitle(key) || text) : ''
    });
  }

  function filterValueControl(key) {
    if (!key) {
      return selectBox('filter-multi', '', '', '', { multi: true, clear: false, placeholder: '请选择' });
    }
    if (KEYWORD_PREFIX[key]) return keywordControl(key);
    if (key === 'create_time') return createDateControl();
    return choiceControl(key);
  }

  function mountCreateDate() {
    createDateApi = null;
    if (!$('filterDateWrap')) return;
    createDateApi = UI.bindDateRange({
      wrapId: 'filterDateWrap',
      triggerId: 'filterDateTrigger',
      labelId: 'filterDateLabel',
      panelId: 'filterDatePanel',
      shortcutsId: 'filterDateShortcuts',
      calLeftId: 'filterDateCalLeft',
      calRightId: 'filterDateCalRight',
      prefix: '',
      placeholder: '开始时间 ~ 结束时间',
      onChange: function (start, end) {
        if (!state.cfg) return;
        state.cfg.values.createStart = start ? ymd(start) : '';
        state.cfg.values.createEnd = end ? ymd(end) : '';
        var wrap = $('filterDateWrap');
        if (wrap) wrap.classList.toggle('has-value', !!(start && end));
        refreshLiveErrors();
      }
    });
    var panel = $('filterDatePanel');
    if (panel && !panel.__thStop) {
      panel.__thStop = true;
      panel.addEventListener('click', function (e) { e.stopPropagation(); });
    }
    var clearBtn = $('filterDateClear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (createDateApi) createDateApi.clear();
      });
    }
    if (state.cfg.values.createStart && state.cfg.values.createEnd && createDateApi) {
      createDateApi.setRange(parseYmd(state.cfg.values.createStart), parseYmd(state.cfg.values.createEnd), '', true);
      $('filterDateWrap').classList.add('has-value');
    }
  }

  function renderFilters() {
    if (!state.cfg) return;
    closeFloating();
    $('filterRows').innerHTML = (state.cfg.filters || []).map(function (row) {
      return '<div class="th-filter-line" data-filter-row="' + escapeHtml(row.id) + '">' +
        selectBox('filter-field', row.id, 'th-filter-field', filterPrefix(row.field), { placeholder: '请选择' }) +
        '<div class="th-filter-value">' + filterValueControl(row.field) + '</div>' +
        '<button class="th-icon-btn" type="button" data-remove-filter="' + escapeHtml(row.id) + '" aria-label="删除">' + CLOSE_ICON + '</button>' +
        '</div>';
    }).join('');
    mountCreateDate();
    if ($('itemFilters').classList.contains('th-item-error')) markFilters(false);
    syncAddButtons();
  }

  function addFilter() {
    if (!state.cfg) return;
    var next = unusedFilterKey();
    if (!next) {
      syncAddButtons();
      return;
    }
    state.cfg.filters.push(emptyFilterRow(state.cfg.tab, next));
    renderFilters();
  }

  function renderMetrics() {
    if (!state.cfg) return;
    closeFloating();
    $('metricRows').innerHTML = state.cfg.metrics.map(function (row) {
      var remove = state.cfg.metrics.length > 1
        ? '<button class="th-icon-btn" type="button" data-remove-metric="' + escapeHtml(row.id) + '" aria-label="删除">' + CLOSE_ICON + '</button>'
        : '';
      return '<div class="th-row">' +
        selectBox('metric', row.id, 'th-w168', row.metric, { placeholder: '指标' }) +
        selectBox('metric-period', row.id, 'th-w168', row.period, { placeholder: '日期' }) +
        selectBox('metric-op', row.id, 'th-w168', row.op, { placeholder: '运算符' }) +
        thresholdBox(row) +
        remove +
        '</div>';
    }).join('');
    $('metricRows').querySelectorAll('[data-metric-value]').forEach(function (input) {
      input.addEventListener('blur', function () {
        if (!state.cfg) return;
        var metricText = String(input.value || '').trim();
        input.value = metricText && isNumber(metricText) ? metricText : '';
        commitInput(input);
        refreshLiveErrors();
      });
    });
    if ($('itemMetrics').classList.contains('th-item-error')) markMetrics();
  }

  function actionExtra(row) {
    if (row.type === 'feishu') {
      var text = '';
      if (row.receivers.length === 1) text = row.receivers[0];
      else if (row.receivers.length > 1) text = '已选 ' + row.receivers.length + ' 项';
      return selectBox('receivers', row.id, 'th-w168', text, {
        multi: true,
        placeholder: '请选择接收人',
        title: row.receivers.join('、')
      });
    }
    if (row.type === 'group' || row.type === 'bot') {
      var hook = row.webhook || '';
      return '<div class="input-clearable th-webhook' + (hook ? ' has-value' : '') + '">' +
        '<input class="input" data-webhook="' + escapeHtml(row.id) + '" type="text" placeholder="请输入Webhook地址" value="' + escapeHtml(hook) + '" autocomplete="off" />' +
        '<button class="select-clear" type="button" data-clear-input="1" aria-label="清除">' + CLOSE_ICON + '</button></div>';
    }
    if (row.type === 'status') {
      return '<span class="th-inline-label">设置为</span>' +
        selectBox('action-status', row.id, 'th-w168', row.status, { placeholder: '请选择' });
    }
    if (row.type === 'daily' || row.type === 'total') {
      var cap = '';
      var pct = isPercentMode(row.mode);
      if (row.mode === 'inc' || row.mode === 'incPct' || row.mode === 'dec' || row.mode === 'decPct') {
        cap = '<span class="th-inline-label">' + ((row.mode === 'inc' || row.mode === 'incPct') ? '预算上限' : '预算下限') + '</span>' +
          numBox('cap', row.id, row.cap, 'USD');
      }
      return selectBox('budget-mode', row.id, 'th-w168', MODE_LABEL[row.mode] || '调整至') +
        numBox('amount', row.id, row.amount, pct ? '%' : 'USD') + cap;
    }
    return '';
  }

  function renderActions() {
    if (!state.cfg) return;
    closeFloating();
    $('actionRows').innerHTML = state.cfg.actions.map(function (row) {
      var remove = state.cfg.actions.length > 1
        ? '<button class="th-icon-btn" type="button" data-remove-action="' + escapeHtml(row.id) + '" aria-label="删除">' + CLOSE_ICON + '</button>'
        : '';
      return '<div class="th-row">' +
        selectBox('action-type', row.id, 'th-w168', ACTION_LABEL[row.type] || '飞书消息推送') +
        actionExtra(row) +
        remove +
        '</div>';
    }).join('');
    if ($('itemActions').classList.contains('th-item-error')) markActions();
    syncAddButtons();
  }

  function addAction() {
    if (!state.cfg) return;
    var next = unusedActionType();
    if (!next) {
      syncAddButtons();
      return;
    }
    state.cfg.actions.push(emptyAction(next));
    renderActions();
  }

  var EFFECT_DATE_HTML =
    '<div class="th-date filter-item filter-item--date" id="effectDateWrap">' +
      '<button class="date-range-trigger" type="button" id="effectDateTrigger">' +
        '<span class="date-range-trigger__text" id="effectDateLabel"><span class="muted">开始时间 ~ 结束时间</span></span>' +
      '</button>' +
      '<button class="select-clear" type="button" id="effectDateClear" aria-label="清除">' + CLOSE_ICON + '</button>' +
      '<div class="date-panel" id="effectDatePanel">' +
        '<div class="date-panel__shortcuts" id="effectDateShortcuts">' +
          '<button class="date-shortcut" type="button" data-shortcut="today">今天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="yesterday">昨天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="last7">近7天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="last30">近30天</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="thisWeek">本周</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="lastWeek">上周</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="thisMonth">本月</button>' +
          '<button class="date-shortcut" type="button" data-shortcut="lastMonth">上月</button>' +
        '</div>' +
        '<div class="date-panel__calendars">' +
          '<div class="date-cal" id="effectDateCalLeft"></div>' +
          '<div class="date-cal" id="effectDateCalRight"></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  function mountEffectDate(start, end) {
    var old = $('effectDatePanel');
    if (old) unportal(old);
    $('effectDateHost').innerHTML = EFFECT_DATE_HTML;
    dateApi = UI.bindDateRange({
      wrapId: 'effectDateWrap',
      triggerId: 'effectDateTrigger',
      labelId: 'effectDateLabel',
      panelId: 'effectDatePanel',
      shortcutsId: 'effectDateShortcuts',
      calLeftId: 'effectDateCalLeft',
      calRightId: 'effectDateCalRight',
      prefix: '',
      placeholder: '开始时间 ~ 结束时间',
      onChange: function (startDate, endDate) {
        if (!state.cfg) return;
        state.cfg.effectStart = startDate ? ymd(startDate) : '';
        state.cfg.effectEnd = endDate ? ymd(endDate) : '';
        var wrap = $('effectDateWrap');
        if (wrap) wrap.classList.toggle('has-value', !!(startDate && endDate));
        refreshLiveErrors();
      }
    });
    var panel = $('effectDatePanel');
    if (panel && !panel.__thStop) {
      panel.__thStop = true;
      panel.addEventListener('click', function (e) { e.stopPropagation(); });
    }
    var clearBtn = $('effectDateClear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (dateApi) dateApi.clear();
      });
    }
    if (start && end && dateApi) {
      dateApi.setRange(parseYmd(start), parseYmd(end), '', true);
      $('effectDateWrap').classList.add('has-value');
    }
  }

  function paintForm() {
    syncStatic();
    renderFilters();
    renderMetrics();
    renderActions();
    mountEffectDate(state.cfg.effectStart, state.cfg.effectEnd);
    syncStatic();
  }

  function unportal(panel) {
    if (!panel) return;
    panel.classList.remove('is-open', 'th-panel-portal');
    panel.style.position = '';
    panel.style.left = '';
    panel.style.top = '';
    panel.style.right = '';
    panel.style.width = '';
    panel.style.margin = '';
    panel.style.zIndex = '';
    var host = panel.__host;
    if (host && panel.parentElement !== host) host.appendChild(panel);
    var trigger = host && host.querySelector('.select-trigger, .date-range-trigger');
    if (trigger) trigger.classList.remove('is-open');
  }

  function closeDatePortal(panelId, triggerId) {
    var datePanel = $(panelId);
    if (!datePanel || !datePanel.classList.contains('is-open')) return;
    datePanel.classList.remove('is-open');
    var trig = $(triggerId);
    if (trig) trig.classList.remove('is-open');
    unportal(datePanel);
  }

  function closeFloating() {
    document.querySelectorAll('.th-panel-portal').forEach(unportal);
    closeDatePortal('effectDatePanel', 'effectDateTrigger');
    closeDatePortal('filterDatePanel', 'filterDateTrigger');
    closeDatePortal('logDatePanel', 'logDateTrigger');
  }

  function portal(panel, trigger, portalOpts) {
    portalOpts = portalOpts || {};
    if (!panel.__host) panel.__host = panel.parentElement;
    if (panel.parentElement !== document.body) document.body.appendChild(panel);
    panel.classList.add('th-panel-portal');
    var rect = trigger.getBoundingClientRect();
    panel.style.position = 'fixed';
    panel.style.margin = '0';
    panel.style.bottom = 'auto';
    panel.style.zIndex = '1200';
    panel.style.right = 'auto';
    if (portalOpts.natural) panel.style.width = 'auto';
    else panel.style.width = (portalOpts.width || rect.width) + 'px';
    placeFloating(panel, trigger);
  }

  function placeFloating(panel, trigger) {
    var rect = trigger.getBoundingClientRect();
    var pw = panel.offsetWidth || rect.width || 160;
    var ph = panel.offsetHeight || 200;
    var left = rect.left;
    if (left + pw > window.innerWidth - 8) left = Math.max(8, window.innerWidth - pw - 8);
    var below = rect.bottom + 4;
    var above = rect.top - ph - 4;
    var top = below;
    if (below + ph > window.innerHeight - 8 && above > 8) top = above;
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
  }

  function bindPanelOnce(panel) {
    if (!panel || panel.__bound) return;
    panel.__bound = true;
    panel.__host = panel.parentElement;
    panel.addEventListener('click', onPanelClick);
    panel.addEventListener('input', onPanelInput);
    panel.addEventListener('change', onPanelChange);
  }

  function paintSingleList(panel) {
    var spec = specOf(panel.__host);
    if (!spec) return;
    var value = spec.get();
    var kw = (panel.__kw || '').trim().toLowerCase();
    var visible = spec.options().filter(function (opt) {
      return !kw || String(opt.label).toLowerCase().indexOf(kw) >= 0;
    });
    var html = visible.length ? visible.map(function (opt) {
      return '<button class="single-option' + (opt.value === value ? ' is-active' : '') + '" type="button" data-value="' +
        escapeHtml(opt.value) + '" title="' + escapeHtml(opt.label) + '">' + escapeHtml(opt.label) + '</button>';
    }).join('') : '<div class="single-panel__empty">暂无数据</div>';
    var list = panel.querySelector('.single-panel__list');
    if (list) list.innerHTML = html;
    else panel.innerHTML = html;
  }

  function fillSingle(panel) {
    var spec = specOf(panel.__host);
    var searchable = spec && spec.options().length > 7;
    panel.__kw = '';
    panel.classList.toggle('single-panel--search', !!searchable);
    if (searchable) {
      panel.innerHTML = '<div class="single-panel__search">' + SEARCH_ICON +
        '<input class="js-search" type="text" placeholder="搜索" autocomplete="off" /></div>' +
        '<div class="single-panel__list"></div>';
    }
    paintSingleList(panel);
  }

  function paintMultiLists(panel) {
    var spec = specOf(panel.__host);
    if (!spec) return;
    var options = spec.options();
    var selected = spec.getSelected();
    var kw = (panel.__kw || '').trim().toLowerCase();
    var visible = options.filter(function (opt) { return optionMatches(opt, kw); });
    var list = panel.querySelector('[data-list]');
    var selectedEl = panel.querySelector('[data-selected]');
    var countEl = panel.querySelector('[data-count]');
    if (list) {
      list.innerHTML = visible.length ? visible.map(function (opt) {
        var checked = selected.indexOf(opt.value) >= 0 ? ' checked' : '';
        return '<label class="multi-option"><input type="checkbox" value="' + escapeHtml(opt.value) + '"' + checked +
          ' /><span class="multi-option__label">' + optionMarkHtml(opt) + '</span></label>';
      }).join('') : '<div class="multi-panel__empty">暂无数据</div>';
    }
    if (selectedEl) {
      selectedEl.innerHTML = selected.length ? selected.map(function (value) {
        var opt = optionByValue(spec, value) || { label: optionLabel(spec, value), value: value };
        return '<div class="multi-selected"><span class="multi-selected__name">' + optionMarkHtml(opt) +
          '</span><button class="multi-selected__remove" type="button" data-action="remove" data-value="' +
          escapeHtml(value) + '" aria-label="移除">' + CLOSE_ICON + '</button></div>';
      }).join('') : '<div class="multi-panel__empty">暂无已选</div>';
    }
    if (countEl) countEl.textContent = '已选择 ' + selected.length + ' 项';
  }

  function fillMulti(panel) {
    var spec = specOf(panel.__host);
    var dual = spec && (spec.dual || spec.options().length > 7);
    panel.__kw = '';
    var open = panel.classList.contains('is-open');
    panel.className = 'multi-panel th-panel-portal' + (dual ? '' : ' multi-panel--simple') + (open ? ' is-open' : '');
    if (dual) {
      panel.innerHTML =
        '<div class="multi-panel__left">' +
          '<div class="multi-panel__search">' + SEARCH_ICON + '<input class="js-search" type="text" placeholder="搜索" autocomplete="off" /></div>' +
          '<div class="multi-panel__toolbar"><button class="multi-panel__link" type="button" data-action="all">全选</button></div>' +
          '<div class="multi-panel__list" data-list></div>' +
        '</div>' +
        '<div class="multi-panel__right">' +
          '<div class="multi-panel__toolbar multi-panel__toolbar--right"><span data-count>已选择 0 项</span>' +
          '<button class="multi-panel__link" type="button" data-action="clear">清空</button></div>' +
          '<div class="multi-panel__list" data-selected></div>' +
        '</div>';
    } else {
      panel.innerHTML = '<div class="multi-panel__list" data-list></div>';
    }
    paintMultiLists(panel);
  }

  function fillTime(panel) {
    var parts = (state.cfg.time || '09:30:00').split(':');
    while (parts.length < 3) parts.push('00');
    panel.innerHTML = ['h', 'm', 's'].map(function (part, idx) {
      var max = part === 'h' ? 24 : 60;
      var html = '<div class="th-time-col" data-part="' + part + '">';
      var i;
      for (i = 0; i < max; i += 1) {
        var val = pad2(i);
        html += '<button type="button" class="th-time-opt' + (val === parts[idx] ? ' is-active' : '') +
          '" data-part="' + part + '" data-value="' + val + '">' + val + '</button>';
      }
      return html + '</div>';
    }).join('');
  }

  function panelOf(box) {
    if (!box) return null;
    var inner = box.querySelector('.single-panel, .multi-panel, .th-time-panel');
    if (inner) return inner;
    var nodes = document.querySelectorAll('.single-panel, .multi-panel, .th-time-panel');
    var i;
    for (i = 0; i < nodes.length; i += 1) {
      if (nodes[i].__host === box) return nodes[i];
    }
    return null;
  }

  function toggleFromTrigger(trigger) {
    var box = trigger.closest('.th-select');
    if (!box) return;
    var panel = panelOf(box);
    var opening = !(panel && panel.classList.contains('is-open'));
    closeFloating();
    UI.closePanels();
    if (!opening) return;
    panel = box.querySelector('.single-panel, .multi-panel, .th-time-panel');
    if (!panel) return;
    bindPanelOnce(panel);
    var spec = specOf(box);
    if (!spec) return;
    if (spec.mode === 'multi') fillMulti(panel);
    else if (spec.mode === 'single') fillSingle(panel);
    else fillTime(panel);
    panel.classList.add('is-open');
    trigger.classList.add('is-open');
    var rect = trigger.getBoundingClientRect();
    var width = rect.width;
    if (spec.mode === 'time') width = 216;
    else if (spec.mode === 'multi' && (spec.dual || spec.options().length > 7)) width = 480;
    portal(panel, trigger, { width: width });
  }

  function afterSpecChange(box) {
    syncStatic();
    refreshLiveErrors();
    if (!box || !box.isConnected) return;
    var kind = box.getAttribute('data-kind');
    if (kind === 'filter-single' || kind === 'filter-multi') {
      syncFilterBox(box);
      return;
    }
    if (kind === 'metric' || kind === 'metric-op' || kind === 'metric-period' || kind === 'action-status') {
      var spec = specOf(box);
      var text = spec && spec.mode === 'single' ? optionLabel(spec, spec.get()) : '';
      var placeholder = kind === 'metric' ? '指标' : (kind === 'metric-period' ? '日期' : (kind === 'metric-op' ? '运算符' : '请选择'));
      setTriggerLabel(box, text, placeholder);
    }
  }

  function onPanelClick(e) {
    var panel = e.currentTarget;
    e.stopPropagation();
    var timeOpt = e.target.closest('.th-time-opt');
    if (timeOpt) {
      var part = timeOpt.getAttribute('data-part');
      var val = timeOpt.getAttribute('data-value');
      var parts = (state.cfg.time || '09:30:00').split(':');
      while (parts.length < 3) parts.push('00');
      var map = { h: 0, m: 1, s: 2 };
      parts[map[part]] = val;
      state.cfg.time = parts.join(':');
      timeOpt.parentElement.querySelectorAll('.th-time-opt').forEach(function (el) {
        el.classList.toggle('is-active', el === timeOpt);
      });
      setTriggerLabel($('timeBox'), state.cfg.time, '请选择');
      return;
    }
    var single = e.target.closest('.single-option');
    if (single && panel.classList.contains('single-panel')) {
      var spec = specOf(panel.__host);
      if (spec) spec.set(single.getAttribute('data-value') || '');
      var host = panel.__host;
      closeFloating();
      if (host && host.isConnected) afterSpecChange(host);
      else refreshLiveErrors();
      return;
    }
    var actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    var multi = specOf(panel.__host);
    if (!multi || !multi.getSelected) return;
    var action = actionEl.getAttribute('data-action');
    var selected = multi.getSelected().slice();
    if (action === 'clear') selected = [];
    else if (action === 'remove') {
      var removeValue = actionEl.getAttribute('data-value');
      selected = selected.filter(function (v) { return v !== removeValue; });
    } else if (action === 'all') {
      var kw = (panel.__kw || '').trim().toLowerCase();
      multi.options().forEach(function (opt) {
        if (kw && !optionMatches(opt, kw)) return;
        if (selected.indexOf(opt.value) < 0) selected.push(opt.value);
      });
    }
    multi.setSelected(selected);
    paintMultiLists(panel);
    syncMultiBox(panel.__host);
    syncStatic();
    refreshLiveErrors();
  }

  function syncMultiBox(box) {
    var spec = specOf(box);
    if (!spec || spec.mode !== 'multi') return;
    var values = spec.getSelected();
    var text = '';
    if (values.length === 1) text = optionLabel(spec, values[0]);
    else if (values.length > 1) text = '已选 ' + values.length + ' 项';
    var kind = box.getAttribute('data-kind');
    if (kind === 'filter-multi') {
      syncFilterBox(box);
      return;
    }
    var placeholder = kind === 'weekdays' ? '请选择星期' : (kind === 'receivers' ? '请选择接收人' : '请选择');
    setTriggerLabel(box, text, placeholder, values.map(function (v) { return optionLabel(spec, v); }).join('、'));
  }

  function onPanelInput(e) {
    if (!e.target.classList.contains('js-search')) return;
    var panel = e.currentTarget;
    panel.__kw = e.target.value || '';
    if (panel.classList.contains('multi-panel')) paintMultiLists(panel);
    else paintSingleList(panel);
  }

  function onPanelChange(e) {
    var input = e.target;
    if (!input || input.type !== 'checkbox') return;
    var panel = e.currentTarget;
    var spec = specOf(panel.__host);
    if (!spec) return;
    var selected = spec.getSelected().slice();
    var value = input.value;
    if (input.checked) {
      if (selected.indexOf(value) < 0) selected.push(value);
    } else {
      selected = selected.filter(function (v) { return v !== value; });
    }
    spec.setSelected(selected);
    paintMultiLists(panel);
    syncMultiBox(panel.__host);
    syncStatic();
    refreshLiveErrors();
  }

  function commitInput(input) {
    if (!state.cfg || !input) return;
    if (input.hasAttribute('data-metric-value')) {
      var metric = findCfgRow(state.cfg.metrics, input.getAttribute('data-metric-value'));
      if (metric) metric.value = input.value;
    } else if (input.hasAttribute('data-webhook')) {
      var hookRow = findCfgRow(state.cfg.actions, input.getAttribute('data-webhook'));
      if (hookRow) hookRow.webhook = input.value;
    } else if (input.hasAttribute('data-num')) {
      var numRow = findCfgRow(state.cfg.actions, input.getAttribute('data-row'));
      if (numRow) numRow[input.getAttribute('data-num')] = input.value;
    }
    refreshLiveErrors();
  }

  function clearCfgErrors() {
    ['itemFilters', 'itemMetrics', 'itemActions', 'itemEffect', 'itemFreq'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.classList.remove('th-item-error');
      el.querySelectorAll('.is-error').forEach(function (node) { node.classList.remove('is-error'); });
    });
  }

  function markFilterValue(row, missing) {
    var line = document.querySelector('[data-filter-row="' + row.id + '"]');
    if (!line) return;
    var trigger = line.querySelector('.th-filter-value .select-trigger, .th-filter-value .date-range-trigger, .th-filter-value .input');
    var miss = missing || [];
    var valueBad = !!row.field && !filterValueFilled(row.field, state.cfg.values, state.cfg.tab);
    if (trigger) trigger.classList.toggle('is-error', valueBad || miss.length > 0);
  }

  function markFilters(checkExist) {
    var structBad = false;
    var existMsg = '';
    var seen = {};
    (state.cfg.filters || []).forEach(function (row) {
      var fieldTrigger = document.querySelector('[data-kind="filter-field"][data-row="' + row.id + '"] .select-trigger');
      var fieldBad = !row.field;
      var dupBad = !!(row.field && seen[row.field]);
      var valueBad = !fieldBad && !filterValueFilled(row.field, state.cfg.values, state.cfg.tab);
      var missing = [];
      if (row.field) seen[row.field] = true;
      if (checkExist && !fieldBad && !dupBad && KEYWORD_PREFIX[row.field] && filterValueFilled(row.field, state.cfg.values, state.cfg.tab)) {
        missing = missingKwTokens(row.field, state.cfg.values[row.field]);
      }
      if (fieldTrigger) fieldTrigger.classList.toggle('is-error', fieldBad || dupBad);
      markFilterValue(row, missing);
      if (fieldBad || dupBad || valueBad) structBad = true;
      if (!existMsg && missing.length) existMsg = (KW_MISS_LABEL[row.field] || '对象不存在') + '：' + missing.join('、');
    });
    var err = $('itemFilters') && $('itemFilters').querySelector('.form-item__error');
    if (err) err.textContent = structBad ? '请完善筛选' : (existMsg || '请完善筛选');
    return structBad || !!existMsg;
  }

  function markMetrics() {
    var allowed = {};
    metricOptions().forEach(function (opt) { allowed[opt.value] = true; });
    var bad = !state.cfg.metrics.length;
    state.cfg.metrics.forEach(function (row) {
      var periodTrigger = document.querySelector('[data-kind="metric-period"][data-row="' + row.id + '"] .select-trigger');
      var trigger = document.querySelector('[data-kind="metric"][data-row="' + row.id + '"] .select-trigger');
      var opTrigger = document.querySelector('[data-kind="metric-op"][data-row="' + row.id + '"] .select-trigger');
      var input = document.querySelector('[data-metric-value="' + row.id + '"]');
      var periodBad = PERIODS.indexOf(row.period) < 0;
      var metricBad = !row.metric || !allowed[row.metric];
      var opBad = OPS.indexOf(row.op) < 0;
      var valueBad = !isNumber(row.value);
      if (periodTrigger) periodTrigger.classList.toggle('is-error', periodBad);
      if (trigger) trigger.classList.toggle('is-error', metricBad);
      if (opTrigger) opTrigger.classList.toggle('is-error', opBad);
      if (input) input.classList.toggle('is-error', valueBad);
      if (periodBad || metricBad || opBad || valueBad) bad = true;
    });
    return bad;
  }

  function setActionErrorText(budgetBad) {
    var el = $('actionError');
    if (el) el.textContent = budgetBad ? '预算金额输入范围：[20 - 10,000,000)' : '请完善执行动作';
  }

  function markActions() {
    var bad = !state.cfg.actions.length;
    var budgetBad = false;
    state.cfg.actions.forEach(function (row) {
      if (row.type === 'feishu') {
        var recv = document.querySelector('[data-kind="receivers"][data-row="' + row.id + '"] .select-trigger');
        var recvBad = !row.receivers.length;
        if (recv) recv.classList.toggle('is-error', recvBad);
        if (recvBad) bad = true;
      } else if (row.type === 'group' || row.type === 'bot') {
        var hook = document.querySelector('[data-webhook="' + row.id + '"]');
        var hookBad = !isWebhook(row.webhook);
        if (hook) hook.classList.toggle('is-error', hookBad);
        if (hookBad) bad = true;
      } else if (row.type === 'status') {
        var status = document.querySelector('[data-kind="action-status"][data-row="' + row.id + '"] .select-trigger');
        var statusBad = row.status !== '开启' && row.status !== '暂停';
        if (status) status.classList.toggle('is-error', statusBad);
        if (statusBad) bad = true;
      } else if (row.type === 'daily' || row.type === 'total') {
        var amount = document.querySelector('[data-num="amount"][data-row="' + row.id + '"]');
        var amountBad = !budgetAllowed(row, 'amount', row.amount);
        if (amount) amount.classList.toggle('is-error', amountBad);
        if (amountBad) bad = true;
        if (amountBad && row.mode === 'set') budgetBad = true;
        if (row.mode === 'inc' || row.mode === 'incPct' || row.mode === 'dec' || row.mode === 'decPct') {
          var cap = document.querySelector('[data-num="cap"][data-row="' + row.id + '"]');
          var capBad = !budgetAllowed(row, 'cap', row.cap);
          if (cap) cap.classList.toggle('is-error', capBad);
          if (capBad) bad = true;
          if (capBad) budgetBad = true;
        }
      }
    });
    setActionErrorText(budgetBad);
    return bad;
  }

  function markEffect() {
    var trigger = $('effectDateTrigger');
    var bad = state.cfg.effect === 'custom' && !(state.cfg.effectStart && state.cfg.effectEnd);
    if (trigger) trigger.classList.toggle('is-error', bad);
    return bad;
  }

  function markFreq() {
    var trigger = $('weekBox') && $('weekBox').querySelector('.select-trigger');
    var timeTrigger = $('timeBox') && $('timeBox').querySelector('.select-trigger');
    var weekBad = state.cfg.frequency === 'weekly' && !state.cfg.weekdays.length;
    var timeBad = (state.cfg.frequency === 'daily' || state.cfg.frequency === 'weekly') && !state.cfg.time;
    if (trigger) trigger.classList.toggle('is-error', weekBad);
    if (timeTrigger) timeTrigger.classList.toggle('is-error', timeBad);
    $('freqError').textContent = '请完善检查频次';
    return weekBad || timeBad;
  }

  function refreshLiveErrors() {
    if (!state.cfg) return;
    if ($('itemFilters').classList.contains('th-item-error') && !markFilters(false)) $('itemFilters').classList.remove('th-item-error');
    if ($('itemMetrics').classList.contains('th-item-error') && !markMetrics()) $('itemMetrics').classList.remove('th-item-error');
    if ($('itemActions').classList.contains('th-item-error') && !markActions()) $('itemActions').classList.remove('th-item-error');
    if ($('itemEffect').classList.contains('th-item-error') && !markEffect()) $('itemEffect').classList.remove('th-item-error');
    if ($('itemFreq').classList.contains('th-item-error') && !markFreq()) $('itemFreq').classList.remove('th-item-error');
  }

  function validateCfg() {
    var filterBad = markFilters(true);
    var metricBad = markMetrics();
    var actionBad = markActions();
    var effectBad = markEffect();
    var freqBad = markFreq();
    $('itemFilters').classList.toggle('th-item-error', filterBad);
    $('itemMetrics').classList.toggle('th-item-error', metricBad);
    $('itemActions').classList.toggle('th-item-error', actionBad);
    $('itemEffect').classList.toggle('th-item-error', effectBad);
    $('itemFreq').classList.toggle('th-item-error', freqBad);
    return !filterBad && !metricBad && !actionBad && !effectBad && !freqBad;
  }

  function clearSelect(box) {
    var spec = specOf(box);
    if (!spec) return;
    closeFloating();
    if (spec.mode === 'multi') spec.setSelected([]);
    else if (spec.set) spec.set('');
    syncStatic();
    refreshLiveErrors();
  }

  function bindCreatePage() {
    UI.bindInputClearable({ wrapId: 'createNameWrap' });
    $('createClose').addEventListener('click', closeCreate);
    $('createCancel').addEventListener('click', closeCreate);
    $('createSubmit').addEventListener('click', submitCreate);
    $('createName').addEventListener('input', function () {
      var value = $('createName').value.trim();
      $('createNameWrap').classList.toggle('has-value', !!value);
      if (!value) return;
      if ($('createNameError').textContent === '请输入托管名称') setCreateError('');
    });
    $('createDrawer').addEventListener('click', function (e) {
      var clearInput = e.target.closest('[data-clear-input]');
      if (clearInput) {
        e.stopPropagation();
        var wrap = clearInput.closest('.input-clearable');
        var input = wrap && wrap.querySelector('input');
        if (input) {
          input.value = '';
          wrap.classList.remove('has-value');
          commitInput(input);
          input.focus();
        }
        return;
      }
      var clearBtn = e.target.closest('.th-select [data-clear]');
      if (clearBtn) {
        e.stopPropagation();
        clearSelect(clearBtn.closest('.th-select'));
        return;
      }
      var trigger = e.target.closest('.th-select .select-trigger');
      if (trigger) {
        e.stopPropagation();
        toggleFromTrigger(trigger);
        return;
      }
      var kwClear = e.target.closest('[data-kw-clear]');
      if (kwClear && state.cfg) {
        e.stopPropagation();
        var kwKey = kwClear.getAttribute('data-kw-clear');
        state.cfg.values[kwKey] = '';
        var kwInput = kwClear.parentElement && kwClear.parentElement.querySelector('[data-filter-kw]');
        if (kwInput) kwInput.value = '';
        kwClear.parentElement.classList.remove('has-value');
        refreshLiveErrors();
        return;
      }
      if (!state.cfg) return;
      if (e.target.closest('#addFilterBtn')) {
        addFilter();
        return;
      }
      if (e.target.closest('#addMetricBtn')) {
        state.cfg.metrics.push(emptyMetric());
        renderMetrics();
        return;
      }
      if (e.target.closest('#addActionBtn')) {
        addAction();
        return;
      }
      var removeFilter = e.target.closest('[data-remove-filter]');
      if (removeFilter) {
        var filterId = removeFilter.getAttribute('data-remove-filter');
        var filterRow = findCfgRow(state.cfg.filters, filterId);
        if (filterRow) clearFilterValue(filterRow.field);
        state.cfg.filters = state.cfg.filters.filter(function (row) { return row.id !== filterId; });
        renderFilters();
        refreshLiveErrors();
        return;
      }
      var removeMetric = e.target.closest('[data-remove-metric]');
      if (removeMetric) {
        var metricId = removeMetric.getAttribute('data-remove-metric');
        state.cfg.metrics = state.cfg.metrics.filter(function (row) { return row.id !== metricId; });
        if (!state.cfg.metrics.length) state.cfg.metrics.push(emptyMetric());
        renderMetrics();
        refreshLiveErrors();
        return;
      }
      var removeAction = e.target.closest('[data-remove-action]');
      if (removeAction) {
        var actionId = removeAction.getAttribute('data-remove-action');
        state.cfg.actions = state.cfg.actions.filter(function (row) { return row.id !== actionId; });
        if (!state.cfg.actions.length) state.cfg.actions.push(emptyAction());
        renderActions();
        refreshLiveErrors();
        return;
      }
      var logicBtn = e.target.closest('[data-logic]');
      if (logicBtn) {
        state.cfg.logic = logicBtn.getAttribute('data-logic');
        syncSeg('logicSeg', 'data-logic', state.cfg.logic);
        return;
      }
      var effectBtn = e.target.closest('[data-effect]');
      if (effectBtn) {
        state.cfg.effect = effectBtn.getAttribute('data-effect');
        syncSeg('effectSeg', 'data-effect', state.cfg.effect);
        $('effectDateHost').hidden = state.cfg.effect !== 'custom';
        refreshLiveErrors();
        return;
      }
      var freqBtn = e.target.closest('[data-freq]');
      if (freqBtn) {
        state.cfg.frequency = freqBtn.getAttribute('data-freq');
        syncStatic();
        refreshLiveErrors();
      }
    });
    $('createDrawer').addEventListener('paste', function (e) {
      var input = e.target;
      if (!input.matches || !input.matches('[data-filter-kw]') || !state.cfg) return;
      var clip = e.clipboardData || window.clipboardData;
      if (!clip) return;
      var pasted = clip.getData('text');
      if (!/[\r\n]/.test(pasted)) return;
      e.preventDefault();
      var flat = flattenKwText(pasted);
      var start = input.selectionStart || 0;
      var end = input.selectionEnd || 0;
      var next = input.value.slice(0, start) + flat + input.value.slice(end);
      input.value = flattenKwText(next);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    $('createDrawer').addEventListener('input', function (e) {
      var input = e.target;
      if (input.matches && input.matches('[data-filter-kw]') && state.cfg) {
        var key = input.getAttribute('data-filter-kw');
        var flat = flattenKwText(input.value);
        if (flat !== input.value) input.value = flat;
        state.cfg.values[key] = input.value;
        var kwWrap = input.closest('.input-clearable, .filter-item');
        if (kwWrap) kwWrap.classList.toggle('has-value', !!input.value);
        refreshLiveErrors();
        return;
      }
      if (!input.matches || !input.matches('[data-metric-value], [data-webhook], [data-num]')) return;
      if (input.hasAttribute('data-num')) {
        var next = sanitizeMoney(input.value);
        if (next !== input.value) input.value = next;
      }
      var wrap = input.closest('.input-clearable');
      if (wrap) wrap.classList.toggle('has-value', !!String(input.value || '').trim());
      commitInput(input);
    });
    $('createDrawer').addEventListener('focusout', function (e) {
      var input = e.target;
      if (input.matches && input.matches('[data-metric-value]') && state.cfg) {
        var metricText = String(input.value || '').trim();
        input.value = metricText && isNumber(metricText) ? metricText : '';
        commitInput(input);
        refreshLiveErrors();
        return;
      }
      if (!input.matches || !input.matches('[data-num]') || !state.cfg) return;
      input.value = formatMoneyBlur(input.value);
      commitInput(input);
      refreshLiveErrors();
    });
    $('createDrawer').addEventListener('click', function (e) {
      if (!e.target.closest('#filterDateTrigger')) return;
      setTimeout(function () {
        var panel = $('filterDatePanel');
        var trigger = $('filterDateTrigger');
        if (!panel || !trigger) return;
        if (panel.classList.contains('is-open')) portal(panel, trigger, { natural: true });
        else unportal(panel);
      }, 0);
    }, true);
    $('effectDateHost').addEventListener('click', function (e) {
      if (!e.target.closest('#effectDateTrigger')) return;
      setTimeout(function () {
        var panel = $('effectDatePanel');
        var trigger = $('effectDateTrigger');
        if (!panel || !trigger) return;
        if (panel.classList.contains('is-open')) portal(panel, trigger, { natural: true });
        else unportal(panel);
      }, 0);
    }, true);
    $('createBody').addEventListener('scroll', function () {
      closeFloating();
      UI.closePanels();
    });
  }

  bindCreatePage();
  applyFilters();
  renderTable();
})();
