/* 投放系统 · 工具 / 广告托管
 * 查询才刷表；重置立即重查。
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

  function hostRow(id, name, channel, object, trigger, count, creator, createdOffset, createdTime, lastOffset, lastTime, enabled) {
    return {
      id: String(id),
      name: name,
      channel: channel,
      object: object,
      trigger: trigger,
      count: count,
      creator: creator,
      createdAt: at(createdOffset, createdTime),
      lastExecAt: count ? at(lastOffset, lastTime) : '',
      enabled: enabled !== false
    };
  }

  var rows = [
    hostRow(1001, 'TT账户充值提醒', 'TikTok', '广告账户', '总消耗昨天大于300 且 账户余额今天小于500', 6, '用户A', 1, '09:18:26', 0, '10:06:14', true),
    hostRow(1002, '低ROAS系列关停', 'TikTok', '推广系列', '总消耗近2天大于10 且 累计ROAS今天小于0.6', 4, '用户A', 3, '14:22:08', 0, '09:40:33', true),
    hostRow(1003, '历史空耗系列关停', 'TikTok', '推广系列', '总消耗近2天小于10', 2, '用户A', 5, '11:05:47', 1, '09:12:20', true)
  ];

  var logs = {};
  var nextId = 1004;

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
    draft: { name: '', channel: '', object: '', creator: '', status: '' },
    applied: null,
    page: 1,
    pageSize: UI.cachedPageSize(),
    paginationBound: false,
    form: { mode: 'add', id: '', name: '', channel: '', object: '', trigger: '' },
    statusId: '',
    statusEnabled: false,
    deleteId: '',
    logId: ''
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
      channel: state.draft.channel || '',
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
      if (kw && row.name.toLowerCase().indexOf(kw) === -1) return false;
      if (applied.channel && row.channel !== applied.channel) return false;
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
        var checked = row.enabled ? 'true' : 'false';
        return '<tr data-id="' + escapeHtml(row.id) + '">' +
          '<td><button class="switch' + on + '" type="button" role="switch" aria-checked="' + checked + '" aria-label="状态" data-switch="' + escapeHtml(row.id) + '"></button></td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(row.name) + '">' + escapeHtml(row.name) + '</td>' +
          '<td>' + escapeHtml(row.channel) + '</td>' +
          '<td>' + escapeHtml(row.object) + '</td>' +
          '<td class="cell-ellipsis" title="' + escapeHtml(row.trigger) + '">' + escapeHtml(row.trigger) + '</td>' +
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
    ['editNameItem', 'editChannelItem', 'editObjectItem', 'editTriggerItem'].forEach(function (id) {
      setItemError(id, false);
    });
  }

  function syncForm() {
    $('editName').value = state.form.name || '';
    if (editNameClear) editNameClear.sync();
    if (channelForm) channelForm.syncLabel(state.form.channel || '');
    if (objectForm) objectForm.syncLabel(state.form.object || '');
    $('editTrigger').value = state.form.trigger || '';
    if (editTriggerClear) editTriggerClear.sync();
  }

  function openForm(mode, row) {
    state.form.mode = mode;
    state.form.id = mode === 'edit' && row ? row.id : '';
    state.form.sourceName = mode === 'copy' && row ? row.name : '';
    state.form.name = mode === 'add' ? '' : (mode === 'copy' ? copyName(row.name) : row.name);
    state.form.channel = row ? row.channel : '';
    state.form.object = row ? row.object : '';
    state.form.trigger = row ? row.trigger : '';
    clearFormErrors();
    syncForm();
    $('editModalTitle').textContent = mode === 'edit' ? '编辑托管' : (mode === 'copy' ? '复制托管' : '添加托管');
    UI.openModal('editModal');
    $('editName').focus();
  }

  function changeParts(before, after) {
    var parts = [];
    if (before.name !== after.name) parts.push('托管名称：' + before.name + ' → ' + after.name);
    if (before.channel !== after.channel) parts.push('渠道：' + before.channel + ' → ' + after.channel);
    if (before.object !== after.object) parts.push('托管对象：' + before.object + ' → ' + after.object);
    if (before.trigger !== after.trigger) parts.push('触发条件：' + before.trigger + ' → ' + after.trigger);
    return parts.join('；');
  }

  function submitForm() {
    var name = ($('editName').value || '').trim();
    var channel = state.form.channel || '';
    var object = state.form.object || '';
    var trigger = ($('editTrigger').value || '').trim();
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
    if (!channel) {
      setItemError('editChannelItem', true, '请选择渠道');
      ok = false;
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
    if (!ok) return;

    if (state.form.mode === 'edit') {
      var current = findRow(state.form.id);
      if (!current) return;
      var diff = changeParts(current, {
        name: name,
        channel: channel,
        object: object,
        trigger: trigger
      });
      if (!diff) {
        UI.closeModal('editModal');
        UI.showToast('未修改任何内容', 'info');
        return;
      }
      current.name = name;
      current.channel = channel;
      current.object = object;
      current.trigger = trigger;
      pushLog(current.id, '编辑', diff);
    } else {
      var created = {
        id: String(nextId),
        name: name,
        channel: channel,
        object: object,
        trigger: trigger,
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

  $('filterName').addEventListener('input', function () {
    state.draft.name = this.value || '';
  });
  $('filterName').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('queryBtn').click();
    }
  });

  var channelFilter = UI.bindSingleSelect({
    wrapId: 'channelWrap',
    triggerId: 'channelTrigger',
    panelId: 'channelPanel',
    labelId: 'channelLabel',
    clearId: 'channelClear',
    prefix: '渠道：',
    getValue: function () { return state.draft.channel; },
    onChange: function (v) { state.draft.channel = v || ''; }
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

  var channelForm = UI.bindSingleSelect({
    wrapId: 'editChannelWrap',
    triggerId: 'editChannelTrigger',
    panelId: 'editChannelPanel',
    labelId: 'editChannelLabel',
    getValue: function () { return state.form.channel; },
    onChange: function (v) {
      state.form.channel = v || '';
      if (v) setItemError('editChannelItem', false);
    }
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

  $('queryBtn').addEventListener('click', function () {
    applyFilters();
    renderTable();
  });

  $('resetBtn').addEventListener('click', function () {
    state.draft = { name: '', channel: '', object: '', creator: '', status: '' };
    $('filterName').value = '';
    if (nameClear && nameClear.sync) nameClear.sync();
    if (channelFilter) channelFilter.syncLabel('');
    if (objectFilter) objectFilter.syncLabel('');
    if (creatorFilter) creatorFilter.syncLabel('');
    if (statusFilter) statusFilter.syncLabel('');
    applyFilters();
    renderTable();
  });

  $('addBtn').addEventListener('click', function () { openForm('add'); });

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
    else if (act === 'edit') openForm('edit', row);
    else if (act === 'copy') openForm('copy', row);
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

  applyFilters();
  renderTable();
})();
