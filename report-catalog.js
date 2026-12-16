/* 投放系统 · 报表目录
 * 每张报表是一条路由。维度、筛选、指标按页面配置，框架在 report.js。
 */
(function (global) {
  'use strict';

  var DATE_DIMS = ['按日', '按周', '按月', '按年', '分时'];

  function col(group, key, name, kind, tip) {
    return { key: key, name: name, group: group, kind: kind, tip: tip || '' };
  }

  var COHORT_DAYS = [0, 1, 2, 3, 4, 5, 6, 13, 20, 27, 29, 31];
  var COHORT_HOURS = { 0: 24, 1: 48, 2: 72, 3: 96, 4: 120, 5: 144, 6: 168, 13: 336, 20: 504, 27: 672, 29: 720, 31: 768 };

  function cohortHourTip(day, tail) {
    return '点击后 ' + (COHORT_HOURS[day] || ((day + 1) * 24)) + ' 小时内' + tail;
  }

  function cohortCols(prefix, label, group, kind, tipFn) {
    return COHORT_DAYS.map(function (day) {
      return col(group, prefix + '_d' + day, 'D' + day + ' ' + label, kind, tipFn(day));
    });
  }

  /* 推广报表自定义列。默认勾选按字段表高亮行 */
  function promoColumns() {
    var core = '核心指标';
    var conv = '转化指标';
    var ad = '广告曝光';
    var pay = '付费价值';
    var comp = '预估赔付';
    return [
      col(core, 'spend', '消耗', 'money', '广告消耗总金额'),
      col(core, 'billed_cost', '净消耗', 'money', '广告消耗总金额，不包括使用的广告赠款或优惠券'),
      col(core, 'cash_spend', '现金消耗', 'money', '投放广告产生的现金消耗'),
      col(core, 'voucher_spend', '赠款消耗', 'money', '投放广告产生的赠款消耗'),
      col(core, 'total_revenue', '累计总收入', 'money', '计算公式：广告总价值+付费总价值'),
      col(core, 'total_roas', '累计总ROAS', 'rate', '计算公式：累计总收入/消耗'),
      col(core, 'impressions', '展示量', 'int', '广告展示的次数'),
      col(core, 'clicks', '点击量', 'int', '广告获得的跳转到指定目标页面的点击次数'),
      col(core, 'ctr', '点击率', 'rate', '计算公式：点击量/展示量'),
      col(core, 'cpc', '平均点击成本', 'money', '计算公式：消耗/点击量'),
      col(core, 'cpm', '千次展示成本', 'money', '计算公式：消耗/展示量*1000'),
      col(core, 'reach', '覆盖人数', 'int', '至少看过您的广告一次的去重用户数'),
      col(core, 'reach_cpm', '覆盖千人成本', 'money', '计算公式：消耗/覆盖人数*1000'),
      col(core, 'frequency', '频次', 'int', '计算公式：展示量/覆盖人数'),
      col(core, 'conversion', '转化量', 'int', '广告达成您选择的优化事件的次数'),
      col(core, 'cost_per_conversion', '平均转化成本', 'money', '计算公式：消耗/转化量'),
      col(core, 'conversion_rate', '转化率', 'rate', '计算公式：转化量/展示量'),
      col(conv, 'active', '活跃度', 'int', '归因于广告的首次打开次数'),
      col(conv, 'active_cost', '活跃平均成本', 'money', '计算公式：消耗/活跃度'),
      col(conv, 'unique_open', '去重打开次数', 'int', '归因于广告的去重非首次打开次数'),
      col(conv, 'unique_open_cost', '去重打开成本', 'money', '计算公式：消耗/去重打开次数'),
      col(conv, 'open_rate', '打开率', 'rate', '计算公式：去重打开次数/点击量'),
      col(conv, 'total_open', '总打开次数', 'int', '归因于广告的非首次打开操作次数'),
      col(conv, 'open_cost', '单次打开成本', 'money', '计算公式：消耗/总打开次数'),
      col(ad, 'unique_ad', '去重广告展示数', 'int', '去重广告展示事件次数'),
      col(ad, 'unique_ad_cost', '去重广告展示成本', 'money', '计算公式：消耗/去重广告展示数'),
      col(ad, 'ad_rate', '广告展示率', 'rate', '计算公式：去重广告展示数/点击量'),
      col(ad, 'ad_total', '广告展示总数', 'int', '广告展示事件次数'),
      col(ad, 'ad_cost', '广告展示成本', 'money', '计算公式：消耗/广告展示总数'),
      col(ad, 'ad_value', '广告总价值', 'money', '广告展示事件的总价值'),
      col(ad, 'ad_value_per', '单次广告价值', 'money', '计算公式：广告总价值/广告展示总数'),
      col(ad, 'ad_roas', '广告 ROAS', 'rate', '计算公式：广告总价值/消耗'),
      col(ad, 'ad_impr_d0', 'D0 广告展示数', 'int', '点击后 24 小时内发生的广告展示事件总数')
    ].concat(cohortCols('ad_revenue', '广告收入', ad, 'money', function (day) {
      return cohortHourTip(day, '的广告收入');
    })).concat(cohortCols('ad_roas', '广告ROAS', ad, 'rate', function (day) {
      return '计算公式：D' + day + ' 广告收入/消耗';
    })).concat([
      col(pay, 'unique_pay', '去重付费量', 'int', '去重付费操作的次数'),
      col(pay, 'unique_pay_cost', '去重付费成本', 'money', '计算公式：消耗/去重付费量'),
      col(pay, 'pay_rate', '付费率', 'rate', '计算公式：去重付费量/点击量'),
      col(pay, 'pay_count', '付费数', 'int', '付费操作的次数'),
      col(pay, 'pay_cost', '平均付费成本', 'money', '计算公式：消耗/付费数'),
      col(pay, 'pay_value', '付费总价值', 'money', '付费操作的总价值'),
      col(pay, 'pay_value_per', '单次付费价值', 'money', '计算公式：付费总价值/付费数'),
      col(pay, 'pay_roas', '付费 ROAS', 'rate', '计算公式：付费总价值/消耗'),
      col(pay, 'pay_count_d0', 'D0 付费量', 'int', '点击后 24 小时内发生的付费事件数量')
    ]).concat(cohortCols('pay_value', '付费价值', pay, 'money', function (day) {
      return cohortHourTip(day, '的付费价值');
    })).concat(cohortCols('pay_roas', '付费ROAS', pay, 'rate', function (day) {
      return '计算公式：D' + day + ' 付费价值/消耗';
    })).concat([
      col(comp, 'bid_strategy', '出价策略', 'text', '当前投放使用的出价策略'),
      col(comp, 'bid', '出价', 'decimal', '目标ROAS 的出价；最高价值不设置出价'),
      col(comp, 'expected_spend', '预期消耗', 'money', '按出价策略预计产生的消耗'),
      col(comp, 'billing_ratio', '计费比', 'decimal', '计算公式：消耗/预期消耗'),
      col(comp, 'incentive', '激励金', 'money', '平台发放的激励金额'),
      col(comp, 'compensation_spend', '赔付消耗', 'money', '预估可获得赔付对应的消耗'),
      col(comp, 'comp_roas_d0', 'D0 赔付ROAS', 'rate', '计算公式：D0 广告收入/(消耗-赔付消耗)'),
      col(comp, 'comp_roas', '累计赔付ROAS', 'rate', '计算公式：累计总收入/(消耗-赔付消耗)')
    ]);
  }

  /* 素材报表。核心 / 转化 / 广告曝光 / 付费价值与推广报表同口径，另加视频播放。 */
  function materialColumns() {
    var core = '核心指标';
    var video = '视频指标';
    var conv = '转化指标';
    var ad = '广告曝光';
    var pay = '付费价值';
    return [
      col(core, 'spend', '消耗', 'money', '广告消耗总金额'),
      col(core, 'total_revenue', '累计总收入', 'money', '计算公式：广告总价值+付费总价值'),
      col(core, 'total_roas', '累计总ROAS', 'rate', '计算公式：累计总收入/消耗'),
      col(core, 'impressions', '展示量', 'int', '广告展示的次数'),
      col(core, 'clicks', '点击量', 'int', '广告获得的跳转到指定目标页面的点击次数'),
      col(core, 'ctr', '点击率', 'rate', '计算公式：点击量/展示量'),
      col(core, 'cpc', '平均点击成本', 'money', '计算公式：消耗/点击量'),
      col(core, 'cpm', '千次展示成本', 'money', '计算公式：消耗/展示量*1000'),
      col(video, 'play_count', '播放数', 'int', '视频开始播放的次数'),
      col(video, 'play_2s', '2s播放数', 'int', '播放达到 2 秒的次数'),
      col(video, 'play_2s_rate', '2s播放率', 'rate', '计算公式：2s播放数/播放数'),
      col(video, 'play_6s', '6s播放数', 'int', '播放达到 6 秒的次数'),
      col(video, 'play_6s_rate', '6s播放率', 'rate', '计算公式：6s播放数/播放数'),
      col(video, 'play_p25', '25%播放数', 'int', '播放进度达到 25% 的次数'),
      col(video, 'play_p25_rate', '25%播放率', 'rate', '计算公式：25%播放数/播放数'),
      col(video, 'play_p50', '50%播放数', 'int', '播放进度达到 50% 的次数'),
      col(video, 'play_p50_rate', '50%播放率', 'rate', '计算公式：50%播放数/播放数'),
      col(video, 'play_p75', '75%播放数', 'int', '播放进度达到 75% 的次数'),
      col(video, 'play_p75_rate', '75%播放率', 'rate', '计算公式：75%播放数/播放数'),
      col(conv, 'active', '活跃度', 'int', '归因于广告的首次打开次数'),
      col(conv, 'active_cost', '活跃平均成本', 'money', '计算公式：消耗/活跃度'),
      col(conv, 'unique_open', '去重打开次数', 'int', '归因于广告的去重非首次打开次数'),
      col(conv, 'unique_open_cost', '去重打开成本', 'money', '计算公式：消耗/去重打开次数'),
      col(conv, 'open_rate', '打开率', 'rate', '计算公式：去重打开次数/点击量'),
      col(conv, 'total_open', '总打开次数', 'int', '归因于广告的非首次打开操作次数'),
      col(conv, 'open_cost', '单次打开成本', 'money', '计算公式：消耗/总打开次数'),
      col(ad, 'unique_ad', '去重广告展示数', 'int', '去重广告展示事件次数'),
      col(ad, 'unique_ad_cost', '去重广告展示成本', 'money', '计算公式：消耗/去重广告展示数'),
      col(ad, 'ad_rate', '广告展示率', 'rate', '计算公式：去重广告展示数/点击量'),
      col(ad, 'ad_total', '广告展示总数', 'int', '广告展示事件次数'),
      col(ad, 'ad_cost', '广告展示成本', 'money', '计算公式：消耗/广告展示总数'),
      col(ad, 'ad_value', '广告总价值', 'money', '广告展示事件的总价值'),
      col(ad, 'ad_value_per', '单次广告价值', 'money', '计算公式：广告总价值/广告展示总数'),
      col(ad, 'ad_roas', '广告 ROAS', 'rate', '计算公式：广告总价值/消耗'),
      col(ad, 'ad_impr_d0', 'D0 广告展示数', 'int', '点击后 24 小时内发生的广告展示事件总数')
    ].concat(cohortCols('ad_revenue', '广告收入', ad, 'money', function (day) {
      return cohortHourTip(day, '的广告收入');
    })).concat(cohortCols('ad_roas', '广告ROAS', ad, 'rate', function (day) {
      return '计算公式：D' + day + ' 广告收入/消耗';
    })).concat([
      col(pay, 'unique_pay', '去重付费量', 'int', '去重付费操作的次数'),
      col(pay, 'unique_pay_cost', '去重付费成本', 'money', '计算公式：消耗/去重付费量'),
      col(pay, 'pay_rate', '付费率', 'rate', '计算公式：去重付费量/点击量'),
      col(pay, 'pay_count', '付费数', 'int', '付费操作的次数'),
      col(pay, 'pay_cost', '平均付费成本', 'money', '计算公式：消耗/付费数'),
      col(pay, 'pay_value', '付费总价值', 'money', '付费操作的总价值'),
      col(pay, 'pay_value_per', '单次付费价值', 'money', '计算公式：付费总价值/付费数'),
      col(pay, 'pay_roas', '付费 ROAS', 'rate', '计算公式：付费总价值/消耗'),
      col(pay, 'pay_count_d0', 'D0 付费量', 'int', '点击后 24 小时内发生的付费事件数量')
    ]).concat(cohortCols('pay_value', '付费价值', pay, 'money', function (day) {
      return cohortHourTip(day, '的付费价值');
    })).concat(cohortCols('pay_roas', '付费ROAS', pay, 'rate', function (day) {
      return '计算公式：D' + day + ' 付费价值/消耗';
    }));
  }

  /* 人效报表。优化师是默认维度列，表内左侧冻结，不重复进指标。 */
  function efficiencyColumns() {
    var output = '产出指标';
    var effect = '效果指标';
    return [
      col(output, 'collect_material_cnt', '采集素材数', 'int', '统计周期内，通过采集工具成功存储到素材库的素材总数'),
      col(output, 'upload_material_cnt', '上传素材数', 'int', '统计周期内，通过本地上传成功存储到素材库的素材总数'),
      col(output, 'new_ad_cnt', '新建广告数', 'int', '广告创建时间落入统计周期内的广告总数'),
      col(output, 'spend_ad_cnt', '有消耗广告', 'int', '统计周期内创建且消耗 > 0 的广告总数'),
      col(output, 'no_spend_ad_cnt', '无消耗广告', 'int', '统计周期内创建且消耗 = 0 的广告总数'),
      col(output, 'product_cnt', '关联产品数', 'int', '统计周期内创建的广告，其账户关联的产品去重统计数'),
      col(output, 'active_account_cnt', '活跃账户数', 'int', '统计周期内，消耗 > 0 的广告账户数'),
      col(effect, 'spend', '消耗', 'money', '广告消耗总金额'),
      col(effect, 'ad_revenue_d0', 'D0 广告收入', 'money', '点击后 24 小时内的广告收入'),
      col(effect, 'ad_revenue_roas_d0', 'D0 广告ROAS', 'rate', '计算公式：D0 广告收入/消耗'),
      col(effect, 'purchase_value_d0', 'D0 付费价值', 'money', '点击后 24 小时内所有付费事件的总价值'),
      col(effect, 'purchase_roas_d0', 'D0 付费ROAS', 'rate', '计算公式：D0 付费价值/消耗'),
      col(effect, 'total_ad_impression_value', '广告总价值', 'money', '广告展示事件的总价值'),
      col(effect, 'total_purchase_value', '付费总价值', 'money', '付费操作的总价值'),
      col(effect, 'total_revenue', '累计总收入', 'money', '计算公式：广告总价值+付费总价值'),
      col(effect, 'total_roas', '累计总ROAS', 'rate', '计算公式：累计总收入/消耗'),
      col(effect, 'credit', '激励金', 'money', '当广告展示总数 >= 300 且计费比 > 1.2 时，激励金=消耗-预期消耗'),
      col(effect, 'credit_spend', '赔付消耗', 'money', '计算公式：消耗-激励金'),
      col(effect, 'credit_roas_d0', 'D0 赔付ROAS', 'rate', '计算公式：(D0 广告收入+D0 付费价值)/赔付消耗'),
      col(effect, 'credit_roas', '累计赔付ROAS', 'rate', '计算公式：(广告总价值+付费总价值)/赔付消耗')
    ];
  }

  function page(title, fileName, dims, defaultDims, filters, defaultFilters, columns, defaultKeys) {
    return {
      title: title,
      fileName: fileName,
      dimensions: DATE_DIMS.concat(dims),
      defaultDims: defaultDims,
      filters: [{ key: 'date', label: '日期', locked: true, type: 'date' }].concat(filters),
      defaultFilters: ['date'].concat(defaultFilters),
      columns: columns,
      defaultKeys: defaultKeys
    };
  }

  global.ReportCatalog = {
    'report-promo-tiktok': page(
      'TikTok推广报表',
      '推广报表_TikTok推广报表',
      ['平台', '产品', '产品组', '产品类型', '上线时间', '优化师', '广告账户', '推广系列', '广告组', '广告', '地区'],
      ['按日'],
      [
        { key: 'comparison', label: '对比', type: 'compare' },
        { key: 'platform', label: '平台', type: 'multi', field: '平台', source: '平台' },
        { key: 'product_name', label: '产品', type: 'multi', field: '产品', source: '产品' },
        { key: 'product_group', label: '产品组', type: 'multi', field: '产品组', source: '产品组' },
        { key: 'product_type', label: '产品类型', type: 'multi', field: '产品类型', source: '产品类型' },
        { key: 'release_date', label: '上线时间', type: 'daterange', field: '上线时间' },
        { key: 'optimizer_name', label: '优化师', type: 'multi', field: '优化师', source: '优化师' },
        { key: 'advertiser', label: '广告账户', type: 'keyword', field: '广告账户', multiline: true },
        { key: 'campaign', label: '推广系列', type: 'keyword', field: '推广系列', multiline: true },
        { key: 'adgroup', label: '广告组', type: 'keyword', field: '广告组', multiline: true },
        { key: 'ad', label: '广告', type: 'keyword', field: '广告', multiline: true },
        { key: 'country', label: '地区', type: 'multi', field: '地区', source: '地区' },
        { key: 'bid_strategy', label: '出价策略', type: 'multi', field: '出价策略', source: '出价策略' }
      ],
      ['platform', 'product_name', 'optimizer_name'],
      promoColumns(),
      ['spend', 'total_revenue', 'total_roas', 'impressions', 'clicks', 'ctr', 'cpc', 'cpm', 'ad_roas_d0', 'incentive', 'comp_roas_d0', 'comp_roas']
    ),
    'report-material-tiktok': page(
      'TikTok素材报表',
      '素材报表_TikTok素材报表',
      ['平台', '产品', '优化师', '广告账户', '推广系列', '广告组', '广告', '素材'],
      ['素材'],
      [
        { key: 'comparison', label: '对比', type: 'compare' },
        { key: 'platform', label: '平台', type: 'multi', field: '平台', source: '平台' },
        { key: 'product_name', label: '产品', type: 'multi', field: '产品', source: '产品' },
        { key: 'optimizer_name', label: '优化师', type: 'multi', field: '优化师', source: '优化师' },
        { key: 'advertiser', label: '广告账户', type: 'keyword', field: '广告账户', multiline: true },
        { key: 'campaign', label: '推广系列', type: 'keyword', field: '推广系列', multiline: true },
        { key: 'adgroup', label: '广告组', type: 'keyword', field: '广告组', multiline: true },
        { key: 'ad', label: '广告', type: 'keyword', field: '广告', multiline: true },
        { key: 'material', label: '素材', type: 'keyword', field: '素材', multiline: true }
      ],
      ['platform', 'product_name', 'material'],
      materialColumns(),
      ['spend', 'total_revenue', 'total_roas', 'impressions', 'clicks', 'ctr', 'cpc', 'cpm', 'play_count', 'play_2s_rate', 'play_6s_rate', 'ad_roas_d0']
    ),
    'report-efficiency-tiktok': page(
      'TikTok人效报表',
      '人效报表_TikTok人效报表',
      ['平台', '产品', '优化师'],
      ['优化师'],
      [
        { key: 'comparison', label: '对比', type: 'compare' },
        { key: 'platform', label: '平台', type: 'multi', field: '平台', source: '平台' },
        { key: 'product_name', label: '产品', type: 'multi', field: '产品', source: '产品' },
        { key: 'optimizer_name', label: '优化师', type: 'multi', field: '优化师', source: '优化师' }
      ],
      ['platform', 'product_name', 'optimizer_name'],
      efficiencyColumns(),
      ['collect_material_cnt', 'upload_material_cnt', 'new_ad_cnt', 'spend_ad_cnt', 'no_spend_ad_cnt', 'product_cnt', 'active_account_cnt', 'spend', 'ad_revenue_roas_d0', 'total_roas', 'credit_roas']
    ),
    'report-grant-tiktok': page(
      'TikTok赠款明细',
      '财务报表_TikTok赠款明细',
      ['广告账户', '优化师'],
      ['广告账户'],
      [
        { key: 'account', label: '广告账户', type: 'multi', field: '广告账户', source: '广告账户' },
        { key: 'optimizer', label: '优化师', type: 'multi', field: '优化师', source: '优化师' }
      ],
      ['account', 'optimizer'],
      [
        col('赠款余额', 'total', '累计赠款', 'money', '账户累计获得的赠款'),
        col('赠款余额', 'valid', '可用赠款', 'money', '当前仍可使用的赠款'),
        col('赠款余额', 'free', '免费赠款', 'money'),
        col('赠款余额', 'coupon', '附条件赠款', 'money'),
        col('赠款余额', 'frozen', '待分配赠款', 'money'),
        col('本期变动', 'issued', '本期发放', 'money'),
        col('本期变动', 'used', '本期消耗', 'money'),
        col('本期变动', 'expired', '本期过期', 'money')
      ],
      ['total', 'valid', 'free', 'coupon', 'frozen']
    ),
    'report-txn-tiktok': page(
      'TikTok交易明细',
      '财务报表_TikTok交易明细',
      ['广告账户', '交易类型', '账单类型'],
      ['按日', '交易类型'],
      [
        { key: 'account', label: '广告账户', type: 'multi', field: '广告账户', source: '广告账户' },
        { key: 'txn', label: '交易类型', type: 'multi', field: '交易类型', source: '交易类型' },
        { key: 'bill', label: '账单类型', type: 'multi', field: '账单类型', source: '账单类型' }
      ],
      ['account', 'txn'],
      [
        col('交易', 'amount', '交易金额', 'money', '过期、扣减类记为负数'),
        col('交易', 'count', '交易笔数', 'int'),
        col('交易', 'cash', '现金金额', 'money'),
        col('交易', 'grant', '赠款金额', 'money'),
        col('收支', 'income', '收入金额', 'money'),
        col('收支', 'expense', '支出金额', 'money', '支出记为负数')
      ],
      ['amount', 'count', 'cash', 'grant']
    )
  };
  var promo = global.ReportCatalog['report-promo-tiktok'];
  if (promo && promo.filters[0]) promo.filters[0].excludeToday = true;
  if (promo) {
    promo.dimensions = ['按日', '按周', '按月', '按年', '平台', '产品', '产品组', '产品类型', '上线时间', '优化师', '广告账户', '推广系列', '广告组', '广告', '地区'];
    promo.defaultDims = ['按日'];
  }
  var efficiency = global.ReportCatalog['report-efficiency-tiktok'];
  if (efficiency && efficiency.filters[0]) efficiency.filters[0].excludeToday = true;
  if (efficiency) {
    efficiency.dimensions = ['按日', '按周', '按月', '按年', '平台', '产品', '优化师'];
    efficiency.defaultDims = ['优化师'];
  }
  var material = global.ReportCatalog['report-material-tiktok'];
  if (material && material.filters[0]) material.filters[0].excludeToday = true;
  if (material) {
    material.dimensions = ['按日', '按周', '按月', '按年', '平台', '产品', '优化师', '广告账户', '推广系列', '广告组', '广告', '素材'];
    material.defaultDims = ['素材'];
  }
})(window);
