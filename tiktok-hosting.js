/* 投放系统 · 工具 / 广告托管 / TikTok托管
 * 筛选：托管名称/ID、托管对象、创建人、状态。查询才刷表；重置立即重查。
 * 名称全局唯一。新建、复制默认启用，执行次数从 0 起。状态只在列表开关里改。
 */
(function () {
  'use strict';

  var UI = window.ProductUI;
  if (!UI) return;

  var $ = UI.$;
  var escapeHtml = UI.escapeHtml;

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

  function hostRow(id, name, object, trigger, action, count, creator, createdOffset, createdTime, lastOffset, lastTime, enabled) {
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
      enabled: enabled !== false
    };
  }

  var rows = [
    hostRow(1001, '账户余额提醒', '广告账户', '消耗昨天 > 300 且 余额今天 < 500', '飞书消息通知', 6, '用户A', 0, '10:06:14', 0, '10:18:26', true),
    hostRow(1002, '低ROAS系列关停', '推广系列', '消耗过去2天 > 0 且 累计总ROAS < 0.6', '飞书消息通知、状态设置为暂停', 4, '用户A', 1, '09:40:33', 0, '09:12:20', true),
    hostRow(1003, '低消耗系列关停', '推广系列', '消耗最近3天 ≤ 1', '飞书消息通知、状态设置为暂停', 2, '用户A', 2, '11:05:47', 1, '14:22:08', true),
    hostRow(1004, '高价值系列加预算', '推广系列', '消耗昨天 > 500 且 D0 广告ROAS > 0.8', '飞书消息通知、日预算增加500', 3, '用户A', 3, '16:08:41', 1, '09:36:15', true),
    hostRow(1005, 'ROAS出价上探', '广告组', '消耗昨天 > 200 且 D0 广告ROAS > 0.5', '飞书消息通知、出价设置为1.20', 1, '用户A', 4, '08:27:53', 2, '10:44:06', false)
  ];

  var logs = {};
  var nextId = 1006;

  function pushLog(id, type, content, operator, time) {
    if (!logs[id]) logs[id] = [];
    logs[id].push({
      time: time || nowText(),
      operator: operator || currentOperator(),
      type: type,
      content: content
    });
  }

  rows.forEach(function (row) {
    pushLog(row.id, '创建', '新建托管「' + row.name + '」', row.creator, row.createdAt);
  });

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
    cfg: null
  };

  function findRow(id) {
    var i;
    for (i = 0; i < rows.length; i += 1) {
      if (rows[i].id === String(id)) return rows[i];
    }
    return null;
  }

  function nameTaken(name, exceptId) {
    var key = String(name || '').trim();
    return rows.some(function (row) {
      return row.id !== String(exceptId || '') && row.name === key;
    });
  }

  function copyName(name) {
    var base = name + '-副本';
    if (!nameTaken(base)) return base;
    var n = 2;
    while (nameTaken(base + n)) n += 1;
    return base + n;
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

  function setItemError(id, on, msg) {
    var el = $(id);
    if (!el) return;
    el.classList.toggle('is-error', !!on);
    if (on && msg) {
      var err = el.querySelector('.form-item__error');
      if (err) err.textContent = msg;
    }
  }

  function clearFormErrors() {
    ['editNameItem', 'editObjectItem', 'editTriggerItem', 'editActionItem'].forEach(function (id) {
      setItemError(id, false);
    });
  }

  function syncForm() {
    $('editName').value = state.form.name || '';
    if (editNameClear) editNameClear.sync();
    if (objectForm) objectForm.syncLabel(state.form.object || '');
    var objectTrigger = $('editObjectTrigger');
    if (objectTrigger) objectTrigger.disabled = !!state.form.objectLocked;
    $('editTrigger').value = state.form.trigger || '';
    if (editTriggerClear) editTriggerClear.sync();
    $('editAction').value = state.form.action || '';
    if (editActionClear) editActionClear.sync();
  }

  function openForm(mode, row, presetObject) {
    var locked = mode === 'add' && !!presetObject;
    state.form.mode = mode;
    state.form.id = mode === 'edit' && row ? row.id : '';
    state.form.sourceName = mode === 'copy' && row ? row.name : '';
    state.form.name = mode === 'add' ? '' : (mode === 'copy' ? copyName(row.name) : row.name);
    state.form.object = locked ? presetObject : (row ? row.object : '');
    state.form.objectLocked = locked;
    state.form.trigger = row ? row.trigger : '';
    state.form.action = row ? row.action : '';
    clearFormErrors();
    syncForm();
    $('editModalTitle').textContent = locked
      ? ('添加规则 · ' + presetObject)
      : (mode === 'edit' ? '编辑托管' : (mode === 'copy' ? '复制托管' : '添加托管'));
    UI.openModal('editModal');
    $('editName').focus();
  }

  function changeParts(before, after) {
    var parts = [];
    if (before.name !== after.name) parts.push('托管名称：' + before.name + ' → ' + after.name);
    if (before.object !== after.object) parts.push('托管对象：' + before.object + ' → ' + after.object);
    if (before.trigger !== after.trigger) parts.push('触发条件：' + before.trigger + ' → ' + after.trigger);
    if (before.action !== after.action) parts.push('执行动作：' + before.action + ' → ' + after.action);
    return parts.join('；');
  }

  function submitForm() {
    var name = ($('editName').value || '').trim();
    var object = state.form.object || '';
    var trigger = ($('editTrigger').value || '').trim();
    var action = ($('editAction').value || '').trim();
    var ok = true;
    if (!name) {
      setItemError('editNameItem', true, '请输入托管名称');
      ok = false;
    } else if (nameTaken(name, state.form.mode === 'edit' ? state.form.id : '')) {
      setItemError('editNameItem', true, '托管名称已存在');
      ok = false;
    } else {
      setItemError('editNameItem', false);
    }
    if (!object) {
      setItemError('editObjectItem', true, '请选择托管对象');
      ok = false;
    }
    if (!trigger) {
      setItemError('editTriggerItem', true, '请输入触发条件');
      ok = false;
    } else {
      setItemError('editTriggerItem', false);
    }
    if (!action) {
      setItemError('editActionItem', true, '请输入执行动作');
      ok = false;
    } else {
      setItemError('editActionItem', false);
    }
    if (!ok) return;

    if (state.form.mode === 'edit') {
      var current = findRow(state.form.id);
      if (!current) return;
      var diff = changeParts(current, {
        name: name,
        object: object,
        trigger: trigger,
        action: action
      });
      if (!diff) {
        UI.closeModal('editModal');
        UI.showToast('未修改任何内容', 'info');
        return;
      }
      current.name = name;
      current.object = object;
      current.trigger = trigger;
      current.action = action;
      pushLog(current.id, '编辑', diff);
    } else {
      var created = {
        id: String(nextId),
        name: name,
        object: object,
        trigger: trigger,
        action: action,
        count: 0,
        creator: currentOperator(),
        createdAt: nowText(),
        lastExecAt: '',
        enabled: true
      };
      nextId += 1;
      rows.unshift(created);
      if (state.form.mode === 'copy') {
        pushLog(created.id, '复制', '复制自「' + (state.form.sourceName || '') + '」', created.creator, created.createdAt);
      } else {
        pushLog(created.id, '创建', '新建托管「' + created.name + '」', created.creator, created.createdAt);
      }
    }

    UI.closeModal('editModal');
    UI.showToast('提交成功', 'success');
    applyFilters();
    renderTable();
  }

  function openLog(row) {
    state.logId = row.id;
    var list = (logs[row.id] || []).slice().sort(function (a, b) {
      return String(b.time).localeCompare(String(a.time));
    });
    $('logDrawerTitle').textContent = '日志 · ' + row.name;
    var body = $('logDrawerBody');
    if (!list.length) {
      body.innerHTML = '<div class="log-table__empty">暂无日志</div>';
    } else {
      body.innerHTML =
        '<div class="log-table-shell"><table class="log-table">' +
          '<colgroup><col style="width:180px"/><col style="width:88px"/><col style="width:120px"/><col/></colgroup>' +
          '<thead><tr><th>操作时间</th><th>操作人</th><th>操作类型</th><th>变更内容</th></tr></thead>' +
          '<tbody>' +
          list.map(function (log) {
            return '<tr>' +
              '<td>' + escapeHtml(log.time) + '</td>' +
              '<td>' + escapeHtml(log.operator) + '</td>' +
              '<td>' + escapeHtml(log.type) + '</td>' +
              '<td class="log-table__value">' + escapeHtml(log.content) + '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>';
    }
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
    var from = row.enabled ? '启用' : '禁用';
    var to = enabled ? '启用' : '禁用';
    row.enabled = enabled;
    pushLog(row.id, '修改状态', '状态：' + from + ' → ' + to);
    renderTable();
    UI.showToast('提交成功', 'success');
  }

  function confirmDelete() {
    var id = state.deleteId;
    state.deleteId = '';
    UI.closeModal('deleteModal');
    if (!id) return;
    rows = rows.filter(function (row) { return row.id !== id; });
    delete logs[id];
    renderTable();
    UI.showToast('删除成功', 'success');
  }

  var nameClear = UI.bindInputClearable({ wrapId: 'nameWrap', inputId: 'filterName', clearId: 'nameClear' });
  var editNameClear = UI.bindInputClearable({ wrapId: 'editNameWrap', inputId: 'editName', clearId: 'editNameClear' });
  var editTriggerClear = UI.bindInputClearable({ wrapId: 'editTriggerWrap', inputId: 'editTrigger', clearId: 'editTriggerClear' });
  var editActionClear = UI.bindInputClearable({ wrapId: 'editActionWrap', inputId: 'editAction', clearId: 'editActionClear' });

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

  var objectForm = UI.bindSingleSelect({
    wrapId: 'editObjectWrap',
    triggerId: 'editObjectTrigger',
    panelId: 'editObjectPanel',
    labelId: 'editObjectLabel',
    getValue: function () { return state.form.object; },
    onChange: function (v) {
      state.form.object = v || '';
      if (v) setItemError('editObjectItem', false);
    }
  });

  $('editName').addEventListener('input', function () {
    state.form.name = this.value || '';
    if ((this.value || '').trim()) setItemError('editNameItem', false);
  });

  $('editTrigger').addEventListener('input', function () {
    state.form.trigger = this.value || '';
    if ((this.value || '').trim()) setItemError('editTriggerItem', false);
  });

  $('editAction').addEventListener('input', function () {
    state.form.action = this.value || '';
    if ((this.value || '').trim()) setItemError('editActionItem', false);
  });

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
    else if (act === 'edit') {
      if (row.pageForm) openCreate(row.object, row);
      else openForm('edit', row);
    } else if (act === 'copy') {
      if (row.pageForm) openCreate(row.object, row, true);
      else openForm('copy', row);
    }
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
      if (id === 'editModal') UI.closeModal('editModal');
      else UI.closeModal(id);
    });
  });

  $('editSubmit').addEventListener('click', submitForm);
  $('statusOk').addEventListener('click', confirmStatus);
  $('deleteOk').addEventListener('click', confirmDelete);
  $('logDrawerClose').addEventListener('click', function () {
    UI.closeDrawer('logDrawer');
    state.logId = '';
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
    { key: 'account', name: '广告账户', tabs: ALL_TABS, defByTab: { account: true, campaign: true, adgroup: false, ad: false } },
    { key: 'campaign', name: '推广系列', tabs: ['campaign', 'adgroup', 'ad'], defByTab: { campaign: true, adgroup: true, ad: false } },
    { key: 'adgroup', name: '广告组', tabs: ['adgroup', 'ad'], defByTab: { adgroup: true, ad: true } },
    { key: 'ad', name: '广告', tabs: ['ad'], defByTab: { ad: true } },
    { key: 'promo_type', name: '推广类型', tabs: ['campaign', 'adgroup'], defByTab: { campaign: true, adgroup: true } },
    { key: 'bid_strategy', name: '出价策略', tabs: ['adgroup'], defByTab: { adgroup: true } },
    { key: 'create_time', name: '创建时间', tabs: ['campaign', 'adgroup', 'ad'], def: false },
    { key: 'status', name: '状态', tabs: ALL_TABS, defByTab: { account: false, campaign: true, adgroup: true, ad: true } },
    { key: 'platform', name: '平台', tabs: ALL_TABS, defByTab: { account: true, campaign: false, adgroup: false, ad: false } },
    { key: 'product', name: '产品', tabs: ALL_TABS, defByTab: { account: true, campaign: false, adgroup: false, ad: false } },
    { key: 'optimizer', name: '优化师', tabs: ALL_TABS, defByTab: { account: true, campaign: false, adgroup: false, ad: false } }
  ];
  var KEYWORD_PREFIX = { account: '广告账户', campaign: '推广系列', adgroup: '广告组', ad: '广告' };
  var COHORT_DAYS = [0, 1, 2, 3, 4, 5, 6, 13, 20, 27, 29, 31];
  function metricDef(name, kind, tabs) {
    return { name: name, kind: kind, tabs: tabs || ALL_TABS };
  }
  function cohortMetrics(label, kind) {
    return COHORT_DAYS.map(function (day) { return metricDef('D' + day + ' ' + label, kind); });
  }
  var PROMO_METRICS = [
    metricDef('总消耗', 'money'),
    metricDef('净消耗', 'money', ['account']),
    metricDef('现金消耗', 'money', ['account']),
    metricDef('赠款消耗', 'money', ['account']),
    metricDef('累计总收入', 'money'),
    metricDef('累计ROAS', 'rate'),
    metricDef('展示量', 'int'),
    metricDef('点击量', 'int'),
    metricDef('点击率', 'rate'),
    metricDef('平均点击成本', 'money'),
    metricDef('千次展示成本', 'money'),
    metricDef('覆盖人数', 'int'),
    metricDef('覆盖千人成本', 'money'),
    metricDef('频次', 'int'),
    metricDef('转化量', 'int'),
    metricDef('平均转化成本', 'money'),
    metricDef('转化率', 'rate'),
    metricDef('活跃度', 'int'),
    metricDef('活跃平均成本', 'money'),
    metricDef('去重打开次数', 'int'),
    metricDef('去重打开成本', 'money'),
    metricDef('打开率', 'rate'),
    metricDef('总打开次数', 'int'),
    metricDef('单次打开成本', 'money'),
    metricDef('去重广告展示数', 'int'),
    metricDef('去重广告展示成本', 'money'),
    metricDef('广告展示率', 'rate'),
    metricDef('广告展示总数', 'int'),
    metricDef('广告展示成本', 'money'),
    metricDef('累计广告收入', 'money'),
    metricDef('单次广告收入', 'money'),
    metricDef('广告 ROAS', 'rate'),
    metricDef('D0 广告展示数', 'int')
  ].concat(cohortMetrics('广告收入', 'money'))
    .concat(cohortMetrics('广告ROAS', 'rate'))
    .concat([
      metricDef('去重付费量', 'int'),
      metricDef('去重付费成本', 'money'),
      metricDef('付费率', 'rate'),
      metricDef('付费数', 'int'),
      metricDef('平均付费成本', 'money'),
      metricDef('累计付费收入', 'money'),
      metricDef('单次付费收入', 'money'),
      metricDef('付费 ROAS', 'rate'),
      metricDef('D0 付费量', 'int')
    ])
    .concat(cohortMetrics('付费收入', 'money'))
    .concat(cohortMetrics('付费ROAS', 'rate'));
  var OPS = ['大于', '大于等于', '小于', '小于等于', '等于'];
  var OP_SIGN = { '大于': '>', '大于等于': '≥', '小于': '<', '小于等于': '≤', '等于': '=' };
  var PERIODS = ['今天', '昨天', '近2天(含今天)', '近3天(含今天)', '近7天(含今天)', '过去2天', '过去3天', '过去7天'];
  var ACTION_LABEL = { feishu: '飞书消息推送', bot: '飞书机器人推送', status: '修改状态', daily: '调整日预算', total: '调整总预算' };
  var ACTION_ORDER = ['feishu', 'bot', 'status', 'daily', 'total'];
  var MODE_LABEL = { set: '调整至', inc: '增加数值', dec: '减少数值' };
  var MODE_ORDER = ['set', 'inc', 'dec'];
  var FREQ_LABEL = { m30: '每30分钟', hour: '每小时', daily: '每天', weekly: '每周' };
  var FREQ_ORDER = ['m30', 'hour', 'daily', 'weekly'];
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
  var createDateApi = null;
  var filterDraft = [];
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
  var DAILY_MIN = 50;
  var DAILY_MAX = 9999999.99;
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

  function defaultVisibleFilters(tab) {
    return filtersForTab(tab).filter(function (item) {
      if (item.defByTab && Object.prototype.hasOwnProperty.call(item.defByTab, tab)) return !!item.defByTab[tab];
      return !!item.def;
    }).map(function (item) { return item.key; });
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

  function metricOptions() {
    var tab = state.cfg ? state.cfg.tab : 'campaign';
    return PROMO_METRICS.filter(function (item) {
      return item.tabs.indexOf(tab) >= 0 && (item.kind === 'money' || item.kind === 'int' || item.kind === 'rate');
    }).map(function (item) { return { value: item.name, label: item.name }; });
  }

  function emptyMetric() {
    return { id: UI.uid('m'), metric: '', period: '今天', op: '大于', value: '' };
  }

  function emptyAction() {
    return {
      id: UI.uid('a'),
      type: 'feishu',
      receivers: [currentOperator()],
      webhook: '',
      status: '',
      mode: 'set',
      amount: '',
      cap: ''
    };
  }

  function defaultCfg(tab) {
    tab = tab || 'campaign';
    return {
      tab: tab,
      visibleFilters: defaultVisibleFilters(tab),
      values: emptyFilterValues(),
      logic: 'any',
      metrics: [emptyMetric()],
      actions: [emptyAction()],
      timezone: 'UTC+0',
      effect: 'long',
      effectStart: '',
      effectEnd: '',
      frequency: 'daily',
      weekdays: [],
      time: '09:00:00'
    };
  }

  function cloneCfg(src, tab) {
    var base = defaultCfg(tab);
    if (!src) return base;
    var copy = JSON.parse(JSON.stringify(src));
    copy.tab = tab || copy.tab || base.tab;
    var allowed = {};
    filtersForTab(copy.tab).forEach(function (item) { allowed[item.key] = true; });
    if (!copy.visibleFilters) copy.visibleFilters = defaultVisibleFilters(copy.tab);
    copy.visibleFilters = copy.visibleFilters.filter(function (key) { return allowed[key]; });
    var values = emptyFilterValues();
    var incoming = copy.values || {};
    Object.keys(values).forEach(function (key) {
      if (Array.isArray(values[key])) values[key] = (incoming[key] || []).slice();
      else values[key] = incoming[key] || '';
    });
    copy.values = values;
    delete copy.filters;
    if (!copy.metrics || !copy.metrics.length) copy.metrics = [emptyMetric()];
    if (!copy.actions || !copy.actions.length) copy.actions = [emptyAction()];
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
    return row.metric + (row.period || '') + ' ' + (OP_SIGN[row.op] || row.op) + ' ' + String(row.value || '').trim();
  }

  function triggerText(cfg) {
    var joiner = cfg.logic === 'all' ? ' 且 ' : ' 或 ';
    return (cfg.metrics || []).map(metricPhrase).join(joiner) || '-';
  }

  function actionPhrase(row) {
    if (row.type === 'feishu') return '飞书消息推送';
    if (row.type === 'bot') return '飞书机器人推送';
    if (row.type === 'status') return '状态设置为' + (row.status || '');
    if (row.type === 'daily' || row.type === 'total') {
      var name = row.type === 'daily' ? '日预算' : '总预算';
      if (row.mode === 'inc') return name + '增加' + row.amount;
      if (row.mode === 'dec') return name + '减少' + row.amount;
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

  function budgetAllowed(row, field, value) {
    var n = moneyNumber(value);
    if (n == null) return false;
    if (row.type !== 'daily') return true;
    var bounded = field === 'cap' || (field === 'amount' && row.mode === 'set');
    if (!bounded) return true;
    var cents = Math.round(n * 100);
    return cents >= Math.round(DAILY_MIN * 100) && cents <= Math.round(DAILY_MAX * 100);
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
    $('createTitle').textContent = (copying ? '复制' : (editing ? '编辑' : '')) + target + '托管';
    $('createName').value = state.form.name;
    $('createNameWrap').classList.toggle('has-value', !!state.form.name);
    setCreateError('');
    clearCfgErrors();
    paintForm();
    $('listView').hidden = true;
    $('createView').hidden = false;
    $('createBody').scrollTop = 0;
  }

  function closeCreate() {
    closeFloating();
    $('createView').hidden = true;
    $('listView').hidden = false;
    setCreateError('');
    clearCfgErrors();
    state.cfg = null;
  }

  function submitCreate() {
    var name = $('createName').value.trim();
    var excludeId = state.form.mode === 'edit' ? state.form.id : '';
    var nameOk = true;
    if (!name) {
      setCreateError('请输入托管名称');
      nameOk = false;
    } else if (nameTaken(name, excludeId)) {
      setCreateError('托管名称已存在');
      nameOk = false;
    } else {
      setCreateError('');
    }
    var cfgOk = validateCfg();
    if (!nameOk || !cfgOk) {
      var first = document.querySelector('#createView .form-item.is-error, #createView .form-item.th-item-error');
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
      if (nameChanged) pushLog(current.id, '编辑', '托管名称：' + current.name + ' → ' + name);
      if (cfgChanged) pushLog(current.id, '编辑', '修改托管配置');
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
    if (state.form.mode === 'copy') {
      pushLog(created.id, '复制', '复制自「' + (state.form.sourceName || '') + '」', created.creator, created.createdAt);
    } else {
      pushLog(created.id, '创建', '新建托管「' + created.name + '」', created.creator, created.createdAt);
    }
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
    setTriggerLabel($('tzBox'), cfg.timezone || 'UTC+0', '请选择');
    setTriggerLabel($('freqBox'), FREQ_LABEL[cfg.frequency] || '', '请选择');
    var weekText = '';
    if (cfg.weekdays && cfg.weekdays.length === 1) weekText = cfg.weekdays[0];
    else if (cfg.weekdays && cfg.weekdays.length > 1) weekText = '已选 ' + cfg.weekdays.length + ' 项';
    setTriggerLabel($('weekBox'), weekText, '请选择星期', (cfg.weekdays || []).join('、'));
    setTriggerLabel($('timeBox'), cfg.time || '09:00:00', '请选择');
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
    if (kind === 'frequency') return singleSpec(function () {
      return FREQ_ORDER.map(function (key) { return { value: key, label: FREQ_LABEL[key] }; });
    }, function () { return cfg.frequency; }, function (v) { cfg.frequency = v; });
    if (kind === 'weekdays') return multiSpec(function () { return opts(WEEKDAYS); }, function () { return cfg.weekdays; }, function (arr) { cfg.weekdays = arr; });
    if (kind === 'time') return { mode: 'time' };
    if (kind === 'metric-period') {
      var periodRow = findCfgRow(cfg.metrics, rowId);
      return singleSpec(function () { return opts(PERIODS); }, function () { return periodRow ? periodRow.period : '今天'; }, function (v) { if (periodRow) periodRow.period = v; });
    }
    if (kind === 'metric') {
      var metricRow = findCfgRow(cfg.metrics, rowId);
      return singleSpec(function () { return metricOptions(); }, function () { return metricRow ? metricRow.metric : ''; }, function (v) { if (metricRow) metricRow.metric = v; });
    }
    if (kind === 'metric-op') {
      var opRow = findCfgRow(cfg.metrics, rowId);
      return singleSpec(function () { return opts(OPS); }, function () { return opRow ? opRow.op : '大于'; }, function (v) { if (opRow) opRow.op = v; });
    }
    if (kind === 'action-type') {
      var typeAction = findCfgRow(cfg.actions, rowId);
      return singleSpec(function () {
        return ACTION_ORDER.map(function (key) { return { value: key, label: ACTION_LABEL[key] }; });
      }, function () { return typeAction ? typeAction.type : 'feishu'; }, function (v) {
        if (!typeAction || typeAction.type === v) return;
        typeAction.type = v;
        renderActions();
      });
    }
    if (kind === 'receivers') {
      var recv = findCfgRow(cfg.actions, rowId);
      var recvSpec = multiSpec(function () { return opts(OPTIMIZERS); }, function () { return recv ? recv.receivers : []; }, function (arr) { if (recv) recv.receivers = arr; });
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

  function numBox(field, rowId, value) {
    return '<div class="th-num"><input class="input" data-num="' + field + '" data-row="' + escapeHtml(rowId) +
      '" type="text" inputmode="decimal" placeholder="请输入" value="' + escapeHtml(value || '') + '" autocomplete="off" />' +
      '<span class="th-num__unit">USD</span></div>';
  }

  function thresholdBox(row) {
    return '<div class="th-num th-num--plain">' +
      '<input class="input" data-metric-value="' + escapeHtml(row.id) + '" type="text" inputmode="decimal" placeholder="请输入" value="' +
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
    var allowed = {};
    filterOptions('product').forEach(function (opt) { allowed[opt.value] = true; });
    state.cfg.values.product = state.cfg.values.product.filter(function (name) { return allowed[name]; });
    var productBox = document.querySelector('#filterTiles [data-filter-key="product"]');
    if (productBox) syncFilterBox(productBox);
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
    var prefix = filterPrefix(key);
    var text = filterDisplay(key);
    if (!text) return escapeHtml(prefix) + '：<span class="muted">请选择</span>';
    var icon = '';
    if (key === 'product' && state.cfg.values.product.length === 1) {
      var src = PLATFORM_ICONS[productPlatform(state.cfg.values.product[0])];
      if (src) icon = '<span class="select-option-icon"><img src="' + src + '" alt="" /></span>';
    }
    return icon + escapeHtml(prefix) + '：' + escapeHtml(text);
  }

  function syncFilterBox(box) {
    if (!box) return;
    var key = box.getAttribute('data-filter-key');
    var text = filterDisplay(key);
    var el = box.querySelector('.select-trigger__text');
    var btn = box.querySelector('.select-trigger');
    if (el) el.innerHTML = filterTriggerHtml(key);
    if (text) {
      if (btn) btn.title = filterPrefix(key) + '：' + (filterTitle(key) || text);
      box.classList.add('has-value');
    } else {
      if (btn) btn.removeAttribute('title');
      box.classList.remove('has-value');
    }
  }

  function keywordControl(key) {
    var value = state.cfg.values[key] || '';
    return '<div class="filter-item' + (value ? ' has-value' : '') + '">' +
      '<label class="select-trigger select-trigger--input">' +
        '<span class="select-trigger__prefix">' + KEYWORD_PREFIX[key] + '：</span>' +
        '<input class="select-trigger__field" type="text" data-filter-kw="' + key + '" placeholder="名称/ID，可多行输入" value="' + escapeHtml(value) + '" autocomplete="off" />' +
      '</label>' +
      '<button class="select-clear" type="button" data-kw-clear="' + key + '" aria-label="清除">' + CLOSE_ICON + '</button>' +
    '</div>';
  }

  function createDateControl() {
    var start = state.cfg.values.createStart;
    var end = state.cfg.values.createEnd;
    var has = !!(start && end);
    var label = has ? ('创建时间：' + start + ' ~ ' + end) : '创建时间：<span class="muted">请选择</span>';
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

  function choiceControl(item) {
    var single = item.key === 'status' && state.cfg.tab === 'account';
    var text = filterDisplay(item.key);
    return '<div class="filter-item">' +
      selectBox(single ? 'filter-single' : 'filter-multi', '', '', text, {
        filterKey: item.key,
        multi: !single,
        clear: single,
        placeholder: '请选择',
        html: filterTriggerHtml(item.key),
        title: text ? (filterPrefix(item.key) + '：' + (filterTitle(item.key) || text)) : ''
      }) +
    '</div>';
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
      prefix: '创建时间：',
      onChange: function (start, end) {
        if (!state.cfg) return;
        state.cfg.values.createStart = start ? ymd(start) : '';
        state.cfg.values.createEnd = end ? ymd(end) : '';
        var wrap = $('filterDateWrap');
        if (wrap) wrap.classList.toggle('has-value', !!(start && end));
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
    var visible = {};
    (state.cfg.visibleFilters || []).forEach(function (key) { visible[key] = true; });
    var html = filtersForTab(state.cfg.tab).filter(function (item) { return visible[item.key]; }).map(function (item) {
      if (KEYWORD_PREFIX[item.key]) return keywordControl(item.key);
      if (item.key === 'create_time') return createDateControl();
      return choiceControl(item);
    }).join('');
    $('filterTiles').innerHTML = html || '<span class="th-filter-empty">未选择筛选项</span>';
    mountCreateDate();
  }

  function filterSettingName(item) {
    if (item.key === 'status' && state.cfg.tab === 'account') return '投放状态';
    return item.name;
  }

  function openFilterSettings() {
    if (!state.cfg) return;
    closeFloating();
    filterDraft = state.cfg.visibleFilters.slice();
    var defs = filtersForTab(state.cfg.tab);
    var rows = '';
    var i;
    for (i = 0; i < defs.length; i += 3) {
      rows += '<div class="th-fs-row">' + defs.slice(i, i + 3).map(function (item) {
        var checked = filterDraft.indexOf(item.key) >= 0 ? ' checked' : '';
        return '<label class="th-fs-item"><input type="checkbox" value="' + item.key + '"' + checked + ' /><span>' + escapeHtml(filterSettingName(item)) + '</span></label>';
      }).join('') + '</div>';
    }
    $('hostFilterGrid').innerHTML = rows;
    UI.openModal('hostFilterModal');
  }

  function applyFilterSettings() {
    if (!state.cfg) return;
    var allowed = {};
    filtersForTab(state.cfg.tab).forEach(function (item) { allowed[item.key] = true; });
    state.cfg.visibleFilters = filtersForTab(state.cfg.tab).map(function (item) { return item.key; }).filter(function (key) {
      return allowed[key] && filterDraft.indexOf(key) >= 0;
    });
    UI.closeModal('hostFilterModal');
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
        selectBox('metric', row.id, 'th-w168', row.metric, { placeholder: '请选择' }) +
        selectBox('metric-period', row.id, 'th-w168', row.period || '今天') +
        selectBox('metric-op', row.id, 'th-w168', row.op || '大于') +
        thresholdBox(row) +
        remove +
        '</div>';
    }).join('');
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
    if (row.type === 'bot') {
      var hook = row.webhook || '';
      return '<div class="input-clearable th-webhook' + (hook ? ' has-value' : '') + '">' +
        '<input class="input" data-webhook="' + escapeHtml(row.id) + '" type="text" placeholder="请输入 Webhook 地址" value="' + escapeHtml(hook) + '" autocomplete="off" />' +
        '<button class="select-clear" type="button" data-clear-input="1" aria-label="清除">' + CLOSE_ICON + '</button></div>';
    }
    if (row.type === 'status') {
      return '<span class="th-inline-label">设置为</span>' +
        selectBox('action-status', row.id, 'th-w168', row.status, { placeholder: '请选择' });
    }
    if (row.type === 'daily' || row.type === 'total') {
      var cap = '';
      if (row.mode === 'inc' || row.mode === 'dec') {
        cap = '<span class="th-inline-label">' + (row.mode === 'inc' ? '最高预算' : '最低预算') + '</span>' +
          numBox('cap', row.id, row.cap);
      }
      return selectBox('budget-mode', row.id, 'th-w168', MODE_LABEL[row.mode] || '调整至') +
        numBox('amount', row.id, row.amount) + cap;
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
  }

  var EFFECT_DATE_HTML =
    '<div class="th-date" id="effectDateWrap">' +
      '<button class="date-range-trigger" type="button" id="effectDateTrigger">' +
        '<span class="date-range-trigger__text" id="effectDateLabel"><span class="muted">请选择</span></span>' +
      '</button>' +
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
      prefix: '日期：',
      onChange: function (startDate, endDate) {
        if (!state.cfg) return;
        state.cfg.effectStart = startDate ? ymd(startDate) : '';
        state.cfg.effectEnd = endDate ? ymd(endDate) : '';
        refreshLiveErrors();
      }
    });
    var panel = $('effectDatePanel');
    if (panel && !panel.__thStop) {
      panel.__thStop = true;
      panel.addEventListener('click', function (e) { e.stopPropagation(); });
    }
    if (start && end && dateApi) dateApi.setRange(parseYmd(start), parseYmd(end), '', true);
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
    var parts = (state.cfg.time || '09:00:00').split(':');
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
      setTriggerLabel(box, text, '请选择');
    }
  }

  function onPanelClick(e) {
    var panel = e.currentTarget;
    e.stopPropagation();
    var timeOpt = e.target.closest('.th-time-opt');
    if (timeOpt) {
      var part = timeOpt.getAttribute('data-part');
      var val = timeOpt.getAttribute('data-value');
      var parts = (state.cfg.time || '09:00:00').split(':');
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

  function markMetrics() {
    var allowed = {};
    metricOptions().forEach(function (opt) { allowed[opt.value] = true; });
    var bad = !state.cfg.metrics.length;
    state.cfg.metrics.forEach(function (row) {
      var periodTrigger = document.querySelector('[data-kind="metric-period"][data-row="' + row.id + '"] .select-trigger');
      var trigger = document.querySelector('[data-kind="metric"][data-row="' + row.id + '"] .select-trigger');
      var input = document.querySelector('[data-metric-value="' + row.id + '"]');
      var periodBad = PERIODS.indexOf(row.period) < 0;
      var metricBad = !row.metric || !allowed[row.metric];
      var valueBad = !isNumber(row.value);
      if (periodTrigger) periodTrigger.classList.toggle('is-error', periodBad);
      if (trigger) trigger.classList.toggle('is-error', metricBad);
      if (input) input.classList.toggle('is-error', valueBad);
      if (periodBad || metricBad || valueBad) bad = true;
    });
    return bad;
  }

  function markActions() {
    var bad = !state.cfg.actions.length;
    state.cfg.actions.forEach(function (row) {
      if (row.type === 'feishu') {
        var recv = document.querySelector('[data-kind="receivers"][data-row="' + row.id + '"] .select-trigger');
        var recvBad = !row.receivers.length;
        if (recv) recv.classList.toggle('is-error', recvBad);
        if (recvBad) bad = true;
      } else if (row.type === 'bot') {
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
        if (row.mode === 'inc' || row.mode === 'dec') {
          var cap = document.querySelector('[data-num="cap"][data-row="' + row.id + '"]');
          var capBad = !budgetAllowed(row, 'cap', row.cap);
          if (cap) cap.classList.toggle('is-error', capBad);
          if (capBad) bad = true;
        }
      }
    });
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
    var bad = state.cfg.frequency === 'weekly' && !state.cfg.weekdays.length;
    if (trigger) trigger.classList.toggle('is-error', bad);
    $('freqError').textContent = '请选择星期';
    return bad;
  }

  function refreshLiveErrors() {
    if (!state.cfg) return;
    if ($('itemMetrics').classList.contains('th-item-error') && !markMetrics()) $('itemMetrics').classList.remove('th-item-error');
    if ($('itemActions').classList.contains('th-item-error') && !markActions()) $('itemActions').classList.remove('th-item-error');
    if ($('itemEffect').classList.contains('th-item-error') && !markEffect()) $('itemEffect').classList.remove('th-item-error');
    if ($('itemFreq').classList.contains('th-item-error') && !markFreq()) $('itemFreq').classList.remove('th-item-error');
  }

  function validateCfg() {
    var metricBad = markMetrics();
    var actionBad = markActions();
    var effectBad = markEffect();
    var freqBad = markFreq();
    $('itemMetrics').classList.toggle('th-item-error', metricBad);
    $('itemActions').classList.toggle('th-item-error', actionBad);
    $('itemEffect').classList.toggle('th-item-error', effectBad);
    $('itemFreq').classList.toggle('th-item-error', freqBad);
    return !metricBad && !actionBad && !effectBad && !freqBad;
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
    $('createBack').addEventListener('click', closeCreate);
    $('createCancel').addEventListener('click', closeCreate);
    $('createSubmit').addEventListener('click', submitCreate);
    $('createName').addEventListener('input', function () {
      var value = $('createName').value.trim();
      $('createNameWrap').classList.toggle('has-value', !!value);
      var excludeId = state.form.mode === 'edit' ? state.form.id : '';
      if (!value) return;
      if ($('createNameError').textContent === '请输入托管名称' || !nameTaken(value, excludeId)) setCreateError('');
    });
    $('createView').addEventListener('click', function (e) {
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
      if (e.target.closest('#filterSettingBtn')) {
        e.stopPropagation();
        openFilterSettings();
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
        return;
      }
      if (!state.cfg) return;
      if (e.target.closest('#addMetricBtn')) {
        state.cfg.metrics.push(emptyMetric());
        renderMetrics();
        return;
      }
      if (e.target.closest('#addActionBtn')) {
        state.cfg.actions.push(emptyAction());
        renderActions();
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
      }
    });
    $('createView').addEventListener('input', function (e) {
      var input = e.target;
      if (input.matches && input.matches('[data-filter-kw]') && state.cfg) {
        var key = input.getAttribute('data-filter-kw');
        state.cfg.values[key] = input.value;
        var kwWrap = input.closest('.filter-item');
        if (kwWrap) kwWrap.classList.toggle('has-value', !!input.value);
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
    $('createView').addEventListener('focusout', function (e) {
      var input = e.target;
      if (!input.matches || !input.matches('[data-num]') || !state.cfg) return;
      var row = findCfgRow(state.cfg.actions, input.getAttribute('data-row'));
      var field = input.getAttribute('data-num');
      if (!row) return;
      if (!input.value) {
        commitInput(input);
        return;
      }
      var text = String(input.value).trim();
      if (text.charAt(text.length - 1) === '.') text = text.slice(0, -1);
      var parts = text.split('.');
      if (parts.length) parts[0] = String(Number(parts[0] || '0'));
      if (parts[1]) parts[1] = parts[1].replace(/0+$/, '');
      text = parts[1] ? parts[0] + '.' + parts[1] : parts[0];
      input.value = budgetAllowed(row, field, text) ? text : '';
      commitInput(input);
    });
    $('hostFilterGrid').addEventListener('change', function (e) {
      var input = e.target;
      if (!input || input.type !== 'checkbox') return;
      var key = input.value;
      if (input.checked) {
        if (filterDraft.indexOf(key) < 0) filterDraft.push(key);
      } else {
        filterDraft = filterDraft.filter(function (item) { return item !== key; });
      }
    });
    $('hostFilterSubmit').addEventListener('click', applyFilterSettings);
    $('createView').addEventListener('click', function (e) {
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
