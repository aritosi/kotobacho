/* =========================================================================
   ことば帖 — 日语教学交付工作台（静态交互原型）
   无框架、无构建。数据写入 localStorage；刷新后保留。
   ========================================================================= */
(function () {
  'use strict';

  const { templates, status: STATUS, stages: STAGES } = window.KB;
  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const drawerRoot = document.getElementById('drawer-root');
  const toastRoot = document.getElementById('toast-root');
  const STORAGE_KEY = 'kotobacho.orders.v1';

  /* -----------------------------------------------------------------------
     Utilities
     ----------------------------------------------------------------------- */

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ESC[c]);
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function rich(value) {
    return esc(value).replace(/\{([^{}|]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
  }
  function stripRuby(value) {
    return String(value == null ? '' : value).replace(/\{([^{}|]+)\|[^{}]+\}/g, '$1');
  }
  function splitParagraphs(text) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    let blocks = raw.split(/\n\s*\n+/).map((s) => s.trim()).filter(Boolean);
    if (blocks.length <= 1) blocks = raw.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    return blocks;
  }
  function nowISO() { return new Date().toISOString(); }
  function atTime(dayOffset, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }
  function fmtDate(iso, withTime = true) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const date = `${d.getMonth() + 1}月${d.getDate()}日`;
    if (!withTime) return date;
    return `${date} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  function fmtTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }
  function shortTitle(title) {
    return String(title || '').replace(/^第\s*\d+\s*課\s*/, '').trim() || title;
  }
  function typeLabel(type) { return type === 'lesson' ? '备课包' : '形成性练习'; }
  function normalizeObjective(wizard) {
    let value = String(wizard.objective || '').trim();
    if (wizard.type === 'quiz') value = value.replace(/用\s*\d+\s*道/, `用 ${wizard.count} 道`);
    return value;
  }
  function languageLabel(value) {
    return { bilingual: '中日对照', ja: '日语为主', zh: '中文为主' }[value] || '中日对照';
  }
  function langClass(order) {
    return order.language === 'ja' ? 'lang-ja' : order.language === 'zh' ? 'lang-zh' : 'lang-bi';
  }
  function sumMinutes(activities) {
    return (activities || []).reduce((total, item) => total + (Number(item.minutes) || 0), 0);
  }
  function answerOf(q) {
    return q.type === 'choice' ? `${String.fromCharCode(65 + q.answerIndex)}. ${q.options[q.answerIndex]}` : q.answer;
  }
  function pctColor(active, bad) {
    if (bad) return 'var(--vermilion)';
    return active ? 'var(--moss)' : 'var(--gold)';
  }

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    alert: '<path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    printer: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    play: '<path d="m8 5 11 7-11 7Z"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
    stamp: '<path d="M5 21h14"/><path d="M7 18h10v-2a3 3 0 0 0-3-3h-4a3 3 0 0 0-3 3Z"/><path d="M10 10V7a2 2 0 0 1 4 0v3"/>',
    external: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 15h10l1-15"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7h.01"/>',
    sparkles: '<path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M4 4v15.5A2.5 2.5 0 0 1 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5Z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 3 3"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    fileCheck: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
    presentation: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4"/><path d="m8 20 4-4 4 4"/>',
    quote: '<path d="M10 11H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v7a4 4 0 0 1-4 4"/><path d="M20 11h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v7a4 4 0 0 1-4 4"/>',
    dot: '<circle cx="12" cy="12" r="3"/>'
  };
  function icon(name, size = 16, cls = '') {
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.dot}</svg>`;
  }

  /* -----------------------------------------------------------------------
     State and storage
     ----------------------------------------------------------------------- */

  const state = {
    orders: [],
    route: { name: 'dashboard' },
    wizard: null,
    ui: {
      file: {},
      modal: null,
      drawer: null,
      slideshow: null,
      locate: null,
      generatingId: null
    }
  };

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, orders: state.orders }));
    } catch (error) { /* in-memory only */ }
  }

  function readStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data && data.version === 1 && Array.isArray(data.orders) && data.orders.length) return data.orders;
    } catch (error) { /* ignore */ }
    return null;
  }

  function getOrder(id) {
    return state.orders.find((order) => order.id === id) || null;
  }

  function addEvent(order, title, detail, key = false, at = nowISO()) {
    order.events.unshift({ at, title, detail, key });
    order.updatedAt = at;
  }

  function statusMeta(order) {
    return STATUS[order.status] || { label: '草稿', tone: 'neutral' };
  }

  function statusChip(order) {
    const meta = statusMeta(order);
    return `<span class="status" data-tone="${meta.tone}">${meta.label}</span>`;
  }

  function gateInfo(order) {
    const critical = order.issues.filter((issue) => issue.sev === 'S0' || issue.sev === 'S1');
    const openCritical = critical.filter((issue) => issue.status === 'open');
    const openS0 = openCritical.filter((issue) => issue.sev === 'S0');
    const total = critical.length;
    const done = total - openCritical.length;
    return {
      critical,
      openCritical,
      openS0,
      total,
      done,
      pct: total ? Math.round((done / total) * 100) : 100,
      blocked: openCritical.length > 0,
      canConfirm: order.status === 'review' && openCritical.length === 0
    };
  }

  function nextAction(order) {
    if (order.status === 'generating') return '查看生成进度';
    if (order.status === 'review') {
      const gate = gateInfo(order);
      return gate.blocked ? `修复 ${gate.openCritical.length} 项阻断` : '教师确认并发起导出';
    }
    if (order.status === 'confirmed') return '导出可编辑交付件';
    if (order.status === 'exported') return '查看已交付版本';
    if (order.status === 'plan_ready') return '确认课时计划';
    if (order.status === 'source_ready') return '生成课时计划';
    return '继续填写工作单';
  }

  /* -----------------------------------------------------------------------
     Builders
     ----------------------------------------------------------------------- */

  const PII_RE = /(学生姓名|学生名单|学号|成绩单|成绩排名|身份证|护照号|手机号|监护人|家庭住址)/;

  function makeSource(wizard) {
    const text = String(wizard.sourceText || '').trim();
    if (!text) return null;
    const paragraphs = splitParagraphs(text).map((para, index) => ({ id: `p${index + 1}`, text: para }));
    if (!paragraphs.length) return null;
    return {
      id: uid('src'),
      title: wizard.sourceTitle || '教师粘贴课源',
      format: `粘贴文本 · ${paragraphs.length} 段`,
      chars: text.length,
      paragraphs,
      rights: {
        holder: wizard.rightsHolder || '未填写',
        scope: wizard.rightsScope || '内部备课与课堂使用',
        until: wizard.rightsUntil || '未填写',
        confirmed: !!wizard.rightsConfirmed
      },
      addedAt: nowISO()
    };
  }

  function scaleActivities(activities, totalMinutes) {
    const weightSum = activities.reduce((sum, item) => sum + item.weight, 0) || 1;
    const exact = activities.map((item) => (item.weight / weightSum) * totalMinutes);
    const minutes = exact.map((value) => Math.floor(value));
    let remainder = totalMinutes - minutes.reduce((sum, value) => sum + value, 0);
    const ranked = exact
      .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
      .sort((a, b) => b.fraction - a.fraction);
    let cursor = 0;
    while (remainder > 0) {
      minutes[ranked[cursor % ranked.length].index] += 1;
      cursor += 1;
      remainder -= 1;
    }
    return activities.map((item, index) => ({ ...clone(item), minutes: minutes[index] }));
  }

  function defaultDistribution(count) {
    let choice = Math.min(8, Math.round(count * 0.6));
    let fill = count - choice;
    if (fill > 4) {
      fill = 4;
      choice = count - fill;
    }
    if (choice < 1) {
      choice = 1;
      fill = Math.max(0, count - 1);
    }
    return { choice, fill };
  }

  function selectQuestions(level, choiceCount, fillCount) {
    const pool = templates.quiz[level].questions;
    const choice = pool.filter((q) => q.type === 'choice').slice(0, choiceCount);
    const fill = pool.filter((q) => q.type === 'fill').slice(0, fillCount);
    return [...choice, ...fill].map((q, index) => ({ ...clone(q), no: index + 1 }));
  }

  function buildWizardPlan(wizard) {
    const template = templates[wizard.type][wizard.level];
    if (wizard.type === 'lesson') {
      return {
        kind: 'lesson',
        duration: Number(wizard.duration) || 45,
        activities: scaleActivities(template.activities, Number(wizard.duration) || 45),
        confirmedAt: null
      };
    }
    const existing = wizard.plan && wizard.plan.kind === 'quiz' ? wizard.plan.blueprint : null;
    let dist = existing && existing.choice + existing.fill === Number(wizard.count)
      ? { choice: existing.choice, fill: existing.fill }
      : defaultDistribution(Number(wizard.count));
    return {
      kind: 'quiz',
      total: Number(wizard.count),
      blueprint: dist,
      questions: selectQuestions(wizard.level, dist.choice, dist.fill),
      confirmedAt: null
    };
  }

  function planSignature(wizard) {
    return [wizard.type, wizard.level, wizard.duration, wizard.count, wizard.title, wizard.objective, wizard.grammar, wizard.sourceText].join('||');
  }

  function buildLessonOutputs(template, source, wizard, plan) {
    const examples = template.examples.map((example) => {
      const mapped = example.type === 'source' && example.ref && source.paragraphs.some((para) => para.id === example.ref);
      return {
        ...clone(example),
        ref: mapped ? example.ref : null,
        unmapped: example.type === 'source' && !mapped
      };
    });
    const slides = clone(template.slides);
    if (slides[0]) {
      slides[0].title = shortTitle(wizard.title) || template.shortTitle;
      const lessonNumber = String(template.title).split(/\s+/)[0] || '';
      slides[0].subtitle = `${lessonNumber}　${wizard.grammar}`.trim();
    }
    return {
      lesson: {
        title: wizard.title,
        levelLabel: template.levelLabel,
        duration: Number(wizard.duration),
        grammar: wizard.grammar,
        language: wizard.language,
        objectives: clone(template.objectives),
        keyPoints: clone(template.keyPoints),
        examples,
        activities: clone(plan.activities),
        exitChecks: clone(template.exitChecks),
        source
      },
      slides,
      okurigana: null
    };
  }

  function buildQuizOutputs(template, source, wizard, plan) {
    const questions = plan.questions.map((q) => ({ ...clone(q) }));
    const answerKey = questions
      .map((q) => `${q.no}-${q.type === 'choice' ? String.fromCharCode(65 + q.answerIndex) : q.answer}`)
      .join('; ');
    return {
      quiz: {
        title: wizard.title,
        levelLabel: template.levelLabel,
        grammar: wizard.grammar,
        language: wizard.language,
        instructions: clone(template.instructions),
        questions,
        count: questions.length,
        source,
        meta: [
          { key: 'title', value: wizard.title },
          { key: 'author', value: '白鷺日本語教研组' },
          { key: 'generator', value: 'KOTOBA v0.1 原型' },
          { key: 'answer_key', value: answerKey, bad: true }
        ],
        metaPurged: false
      }
    };
  }

  function lessonIssues(level = 'N4') {
    const n4 = level === 'N4';
    const issues = [
      {
        id: 'lesson-style',
        sev: 'S1',
        title: n4 ? '课件第 4 页与教案例句的语体不一致' : '课件第 4 页与教案例句的书面表记不一致',
        detail: n4
          ? '课件写作「捨ててちゃいました」，教案与练习目标统一为「捨ててしまいました」。学生可能把口语缩约形误当书面标准形。'
          : '课件写作「忘れ物しないように」，教案例句为「忘れ物をしないように」。课堂板书与书面练习应统一补出助词「を」。',
        action: n4 ? '统一为「〜てしまいました」，口语形只留听辨注记' : '补出助词「を」，口语省略只留听辨注记',
        target: 'slides',
        ref: 'slide-4',
        status: 'open',
        resolvedAt: null
      }
    ];
    if (n4) {
      issues.push({
        id: 'lesson-okuri',
        sev: 'S2',
        title: '「引っ越し」的送假名表记建议统一',
        detail: '课源与课件均写作「引っ越し」。若机构模板采用「引越し」，需在导出前统一；不影响当前教学。',
        action: '按机构模板记录表记',
        target: 'lesson',
        ref: 'p1',
        status: 'open',
        resolvedAt: null
      });
    }
    return issues;
  }

  function quizIssues(level = 'N4') {
    const n4 = level === 'N4';
    return [
      {
        id: 'quiz-meta-answers',
        sev: 'S0',
        title: '学生题纸的文档属性中发现答案字段',
        detail: '学生版文件正文没有答案，但自定义属性里保留了 answer_key。学生可查看文件属性并据此作答，属于答案泄漏。',
        action: '移除答案属性并重新检查文件',
        target: 'meta',
        ref: null,
        status: 'open',
        resolvedAt: null
      },
      {
        id: 'quiz-q4',
        sev: 'S1',
        title: '第 4 题存在两个可接受答案',
        detail: n4
          ? '题干「窓が（　）。」下，「開けてあります」与「開いています」都能成立，答案不唯一。'
          : '题干「会議は来週の水曜日に変更される（　）。」没有语境时，「ことになりました」与「ことにしました」都能成立，答案不唯一。',
        action: n4 ? '补足换气语境并移除第二个正确答案' : '补足「会社の都合で」语境并移除第二个可接受答案',
        target: 'quiz',
        ref: 'm4',
        status: 'open',
        resolvedAt: null
      },
      {
        id: 'quiz-q2-tone',
        sev: 'S2',
        title: n4 ? '第 2 题解析的「遗憾」表述可更中性' : '第 2 题解析可补充主语性质说明',
        detail: n4
          ? '解析写「忘れたことを残念に述べる」。若班级尚未学习语感评价，可改为「完了＋不本意」。'
          : '解析写「工事の開始は自分で決めることではない」。可补一句「工事」并非说话人意志动作，帮助学生区分两种句型。',
        action: n4 ? '改写解析措辞' : '补充解析中的主语说明',
        target: 'quiz',
        ref: 'm2',
        status: 'open',
        resolvedAt: null
      }
    ];
  }

  function buildOrderFromWizard(wizard) {
    const template = templates[wizard.type][wizard.level];
    const source = wizard.sourceDraft || makeSource(wizard);
    const now = nowISO();
    const plan = clone(wizard.plan);
    plan.confirmedAt = now;
    const outputs = wizard.type === 'lesson'
      ? buildLessonOutputs(template, source, wizard, plan)
      : buildQuizOutputs(template, source, wizard, plan);
    const issues = wizard.type === 'lesson' ? lessonIssues(wizard.level) : quizIssues(wizard.level);
    const order = {
      id: uid('wo'),
      code: nextCode(),
      type: wizard.type,
      title: wizard.title.trim(),
      level: wizard.level,
      levelLabel: template.levelLabel,
      duration: wizard.type === 'lesson' ? Number(wizard.duration) : null,
      count: wizard.type === 'quiz' ? Number(wizard.count) : null,
      objective: normalizeObjective(wizard),
      grammar: wizard.grammar.trim(),
      banned: wizard.banned.trim(),
      language: wizard.language,
      status: 'generating',
      generationStage: 0,
      source,
      plan,
      outputs,
      issues,
      review: { status: 'pending', confirmedBy: null, confirmedAt: null, note: '' },
      versions: [{ v: 1, label: 'v1 · 生成草稿', at: now, by: 'ことば帖 Agent' }],
      events: [
        { at: now, title: '工作单已创建', detail: `${template.levelLabel} · ${wizard.type === 'lesson' ? `${wizard.duration} 分钟` : `${wizard.count} 题`}`, key: true },
        { at: now, title: '课源授权已确认', detail: `${source.paragraphs.length} 段 · ${source.chars} 字符`, key: true },
        { at: now, title: '计划已由教师确认', detail: wizard.type === 'lesson' ? `${plan.activities.length} 个活动 · ${plan.duration} 分钟` : `${plan.blueprint.choice} 道选择 · ${plan.blueprint.fill} 道填空`, key: true }
      ],
      exports: [],
      readOnly: false,
      createdAt: now,
      updatedAt: now
    };
    return order;
  }

  function nextCode() {
    const d = new Date();
    const prefix = `WO-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-`;
    let n = 16;
    const used = new Set(state.orders.map((order) => order.code));
    while (used.has(`${prefix}${String(n).padStart(3, '0')}`)) n += 1;
    return `${prefix}${String(n).padStart(3, '0')}`;
  }

  function seedOrders() {
    const baseWizard = (type, level, opts = {}) => {
      const template = templates[type][level];
      const wizard = {
        type,
        level,
        title: opts.title || template.title,
        objective: opts.objective || template.objective,
        grammar: template.grammar,
        banned: '',
        duration: opts.duration || 45,
        count: opts.count || 8,
        language: 'bilingual',
        sourceTitle: template.source.title,
        sourceText: template.source.paragraphs.map((para) => para.text).join('\n\n'),
        rightsHolder: '白鷺日本語教研组（自编）',
        rightsScope: '内部备课与课堂使用',
        rightsUntil: '2027-03-31',
        rightsConfirmed: true,
        planConfirmed: true
      };
      wizard.sourceDraft = makeSource(wizard);
      wizard.plan = buildWizardPlan(wizard);
      return wizard;
    };

    const a = buildOrderFromWizard(baseWizard('lesson', 'N4', { duration: 45 }));
    a.id = 'wo-2612-014';
    a.code = 'WO-2612-014';
    a.status = 'review';
    a.createdAt = atTime(0, 9, 12);
    a.updatedAt = atTime(0, 9, 24);
    a.plan.confirmedAt = atTime(0, 9, 20);
    a.generationStage = STAGES.length;
    a.events = [
      { at: atTime(0, 9, 12), title: '工作单已创建', detail: 'N4 参考 · 45 分钟', key: true },
      { at: atTime(0, 9, 14), title: '课源授权已确认', detail: '4 段 · 自编课源', key: true },
      { at: atTime(0, 9, 20), title: '计划已由教师确认', detail: '5 个活动 · 45 分钟', key: true },
      { at: atTime(0, 9, 24), title: '首版生成完成', detail: '自动检查发现 1 项 S1、1 项 S2', key: true }
    ];
    a.versions = [{ v: 1, label: 'v1 · 生成草稿', at: atTime(0, 9, 24), by: 'ことば帖 Agent' }];

    const b = buildOrderFromWizard(baseWizard('quiz', 'N4', { count: 8 }));
    b.id = 'wo-2612-015';
    b.code = 'WO-2612-015';
    b.status = 'review';
    b.createdAt = atTime(0, 10, 4);
    b.updatedAt = atTime(0, 10, 16);
    b.plan.confirmedAt = atTime(0, 10, 10);
    b.generationStage = STAGES.length;
    b.events = [
      { at: atTime(0, 10, 4), title: '工作单已创建', detail: 'N4 参考 · 8 题', key: true },
      { at: atTime(0, 10, 6), title: '课源授权已确认', detail: '4 段 · 自编课源', key: true },
      { at: atTime(0, 10, 10), title: '计划已由教师确认', detail: '5 道选择 · 3 道填空', key: true },
      { at: atTime(0, 10, 16), title: '首版生成完成', detail: '自动检查发现 1 项 S0、1 项 S1、1 项 S2', key: true }
    ];
    b.versions = [{ v: 1, label: 'v1 · 生成草稿', at: atTime(0, 10, 16), by: 'ことば帖 Agent' }];

    const c = buildOrderFromWizard(baseWizard('quiz', 'N4', { count: 6, title: '第7課 平行班チェック', objective: '用 6 道短题检查平行班对本课句型的掌握，作为上一课时的出口检查存档。' }));
    c.id = 'wo-2612-011';
    c.code = 'WO-2612-011';
    c.createdAt = atTime(-1, 8, 10);
    c.updatedAt = atTime(-1, 8, 30);
    c.plan.confirmedAt = atTime(-1, 8, 14);
    c.generationStage = STAGES.length;
    c.issues.forEach((issue) => {
      if (issue.id === 'quiz-meta-answers') { applyFixMutation(c, issue.id); issue.status = 'resolved'; issue.resolvedAt = atTime(-1, 8, 24); }
      if (issue.id === 'quiz-q4') { applyFixMutation(c, issue.id); issue.status = 'resolved'; issue.resolvedAt = atTime(-1, 8, 24); }
      if (issue.id === 'quiz-q2-tone') { issue.status = 'ignored'; issue.resolvedAt = atTime(-1, 8, 25); }
    });
    c.review = { status: 'confirmed', confirmedBy: '林 巳月', confirmedAt: atTime(-1, 8, 26), note: '平行班可先用，课后回收题面。' };
    c.status = 'exported';
    c.readOnly = true;
    c.versions = [
      { v: 1, label: 'v1 · 生成草稿', at: atTime(-1, 8, 18), by: 'ことば帖 Agent' },
      { v: 2, label: 'v2 · 教师确认', at: atTime(-1, 8, 26), by: '林 巳月' }
    ];
    c.events = [
      { at: atTime(-1, 8, 10), title: '工作单已创建', detail: 'N4 参考 · 6 题', key: true },
      { at: atTime(-1, 8, 12), title: '课源授权已确认', detail: '4 段 · 自编课源', key: true },
      { at: atTime(-1, 8, 14), title: '计划已由教师确认', detail: '4 道选择 · 2 道填空', key: true },
      { at: atTime(-1, 8, 18), title: '首版生成完成', detail: '自动检查发现 1 项 S0、1 项 S1', key: true },
      { at: atTime(-1, 8, 24), title: '修复 S0 / S1', detail: '清除答案属性；第 4 题补足语境', key: true },
      { at: atTime(-1, 8, 26), title: '教师确认当前版本', detail: '林 巳月 · v2', key: true },
      { at: atTime(-1, 8, 30), title: '已导出学生题纸与教师解析', detail: '演示导出 · Markdown', key: true }
    ];
    c.exports = [
      { kind: 'student', filename: 'WO-2612-011_student.md', at: atTime(-1, 8, 30) },
      { kind: 'teacher', filename: 'WO-2612-011_teacher.md', at: atTime(-1, 8, 30) }
    ];

    return [a, b, c];
  }

  /* -----------------------------------------------------------------------
     Issue mutations
     ----------------------------------------------------------------------- */

  function applyFixMutation(order, issueId) {
    if (issueId === 'lesson-style') {
      const slide = order.outputs.slides[3];
      if (slide) {
        const line = (slide.lines || []).find((item) => item.flag === 'style');
        if (line) {
          line.jp = order.level === 'N4'
            ? 'うっかり、古い{鍵|かぎ}を{捨てて|すてて}しまいました。'
            : '忘れ物をしないように、持ち物を{確認して|かくにんして}ください。';
          delete line.flag;
        }
        slide.note = order.level === 'N4'
          ? '口头缩约形「〜ちゃう」只作听辨；书面统一用「〜てしまいました」。'
          : '口语中可省略部分助词，但书面练习统一补出「を」。';
      }
    }
    if (issueId === 'lesson-okuri') {
      order.outputs.okurigana = '引っ越し（按机构模板保留）';
    }
    if (issueId === 'quiz-meta-answers') {
      const quiz = order.outputs.quiz;
      quiz.meta = quiz.meta.filter((item) => item.key !== 'answer_key');
      quiz.metaPurged = true;
    }
    if (issueId === 'quiz-q4') {
      const n4 = order.level === 'N4';
      const apply = (questions) => {
        const q = (questions || []).find((item) => item.id === 'm4');
        if (!q) return;
        if (n4) {
          q.stem = '（換気のために）窓が（　）。';
          q.options = q.options.filter((option) => option !== '開いています');
          q.answerIndex = 0;
          q.explanation = '換気のために誰かが開けた結果の状態なので「開けてあります」。文脈を補ったことで答えが一つに定まる。';
        } else {
          q.stem = '会社の都合で、会議は来週の水曜日に変更される（　）。';
          q.options = q.options.filter((option) => option !== 'ことにしました');
          q.answerIndex = 1;
          q.explanation = '会社の都合による決定なので、決定者を出さない「〜ことになる」。文脈を補ったことで答えが一つに定まる。';
        }
        q.flagged = null;
      };
      apply(order.plan.questions);
      apply(order.outputs.quiz.questions);
    }
    if (issueId === 'quiz-q2-tone') {
      const q = order.outputs.quiz.questions.find((item) => item.id === 'm2');
      if (q) {
        q.explanation = order.level === 'N4'
          ? '「〜てしまう」表示动作完成，并带有不本意或遗憾的语感；此处就事论事即可。'
          : '工事の開始は自分で決めることではないので「〜ことになる」。また「工事」は話し手の意志的な動作ではない点にも注意する。';
      }
    }
  }

  function fixIssue(order, issue) {
    applyFixMutation(order, issue.id);
    issue.status = 'resolved';
    issue.resolvedAt = nowISO();
    addEvent(order, `修复 ${issue.sev}`, issue.title, issue.sev === 'S0' || issue.sev === 'S1');
    save();
    render();
    toast(`${issue.sev} 已修复，检查项已重跑`, 'success');
  }

  function ignoreIssue(order, issue) {
    if (issue.sev !== 'S2') {
      toast('S0 / S1 不能忽略', 'error');
      return;
    }
    issue.status = 'ignored';
    issue.resolvedAt = nowISO();
    addEvent(order, '忽略 S2 建议', issue.title);
    save();
    render();
    toast('已记录为可保留建议');
  }

  /* -----------------------------------------------------------------------
     Seed / boot
     ----------------------------------------------------------------------- */

  function boot() {
    const stored = readStore();
    state.orders = stored || seedOrders();
    if (!stored) save();
    state.route = parseRoute();
    if (state.route.name === 'new' && !state.wizard) initWizard();
    render();
  }

  function resetDemo() {
    if (state.ui.modal) closeModal();
    state.orders = seedOrders();
    state.ui.file = {};
    state.ui.locate = null;
    save();
    go('#/');
    toast('演示数据已重置');
  }

  /* -----------------------------------------------------------------------
     Router
     ----------------------------------------------------------------------- */

  function parseRoute() {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    const parts = raw.split('/').filter(Boolean);
    if (parts[0] === 'new') return { name: 'new' };
    if (parts[0] === 'order' && parts[1]) return { name: 'order', id: parts[1], panel: parts[2] || 'outputs' };
    return { name: 'dashboard' };
  }

  function go(hash) {
    if (window.location.hash === hash) {
      state.route = parseRoute();
      window.scrollTo({ top: 0, behavior: 'instant' });
      render();
    } else {
      window.location.hash = hash;
    }
  }

  window.addEventListener('hashchange', () => {
    const previous = state.route;
    state.route = parseRoute();
    state.ui.modal = null;
    state.ui.drawer = null;
    state.ui.slideshow = null;
    const keepLocate = previous.name === 'order'
      && state.route.name === 'order'
      && previous.id === state.route.id
      && state.route.panel === 'outputs';
    if (!keepLocate) state.ui.locate = null;
    if (state.route.name === 'new' && !state.wizard) initWizard();
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  /* -----------------------------------------------------------------------
     Render: shell
     ----------------------------------------------------------------------- */

  function render() {
    state.route = parseRoute();
    app.innerHTML = shell(renderView());
    renderOverlays();
    if (state.route.name === 'order') {
      const order = getOrder(state.route.id);
      if (order && order.status === 'generating') runGeneration(order);
    }
  }

  function renderView() {
    if (state.route.name === 'new') return renderWizard();
    if (state.route.name === 'order') {
      const order = getOrder(state.route.id);
      if (!order) return renderNotFound();
      return renderOrder(order, state.route.panel || 'outputs');
    }
    return renderDashboard();
  }

  function shell(view) {
    return `
      <div class="shell ${state.route.name === 'order' ? 'shell--order' : ''}">
        ${renderRail()}
        <main class="main" id="main">${view}</main>
      </div>
    `;
  }

  function renderRail() {
    const activeId = state.route.name === 'order' ? state.route.id : null;
    const activeOrders = state.orders.filter((order) => order.status !== 'exported').slice(0, 6);
    const reviewCount = state.orders.filter((order) => order.status === 'review').length;
    return `
      <aside class="rail">
        <a class="brand" href="#/" aria-label="ことば帖 工作台">
          <span class="brand__mark">言</span>
          <span class="brand__text">
            <span class="brand__name">ことば帖</span>
            <span class="brand__sub">KOTOBA-CHŌ / ことばちょう</span>
          </span>
        </a>
        <div class="rail-label">Workspace</div>
        <nav class="nav" aria-label="主导航">
          <a class="nav__link ${state.route.name === 'dashboard' ? 'is-active' : ''}" href="#/" title="工作台">
            ${icon('home', 16)} <span class="nav__text">工作台</span>
          </a>
          <a class="nav__link ${state.route.name === 'new' ? 'is-active' : ''}" href="#/new" data-action="new-order" title="新建工作单">
            ${icon('plus', 16)} <span class="nav__text">新建工作单</span>
          </a>
          <a class="nav__link" href="#/" data-action="open-about" title="原型说明">
            ${icon('book', 16)} <span class="nav__text">原型说明</span>
          </a>
        </nav>
        <div class="rail-label">进行中的工作单 ${reviewCount ? `<span class="nav__badge">${reviewCount}</span>` : ''}</div>
        <div class="rail-orders">
          ${activeOrders.map((order) => {
            const meta = statusMeta(order);
            return `
              <a class="rail-order ${order.id === activeId ? 'is-active' : ''}" href="#/order/${order.id}/outputs">
                <span class="rail-order__title">
                  <span>${esc(order.title)}</span>
                  <span class="rail-order__dot" data-tone="${meta.tone}"></span>
                </span>
                <span class="rail-order__meta">
                  <span>${esc(order.code)}</span>
                  <span>${meta.label}</span>
                </span>
              </a>
            `;
          }).join('')}
          ${activeOrders.length === 0 ? '<div class="rail-order rail-order__meta">暂无进行中的工作单</div>' : ''}
        </div>
        <div class="rail-foot">
          <div class="seal seal--sm seal--ghost" aria-hidden="true">試</div>
          <strong>Prototype · v0.1</strong><br />
          静态交互原型。内容为自编样例，真实模型、文件解析与 DOCX/PPTX 导出尚未接入。<br /><br />
          <button class="btn btn--ghost btn--sm" data-action="reset-demo" style="color:#cfc7b9;padding-left:0;">${icon('refresh', 13)} 重置演示数据</button>
        </div>
      </aside>
    `;
  }

  function topbar(crumbs) {
    return `
      <div class="topbar">
        <div class="topbar__crumbs">
          ${crumbs.map((crumb, index) => `${index ? '<span class="topbar__sep">/</span>' : ''}${crumb.href ? `<a href="${crumb.href}">${esc(crumb.label)}</a>` : `<span>${esc(crumb.label)}</span>`}`).join('')}
        </div>
        <div class="topbar__right">
          <span class="prototype-chip">Prototype · Local</span>
          <div class="identity">
            <span class="avatar">林</span>
            <span class="identity__name">林 巳月<span class="identity__org">白鷺日本語 · 教研教师</span></span>
          </div>
        </div>
      </div>
    `;
  }

  function renderNotFound() {
    return `
      <div class="page">
        ${topbar([{ label: '工作台', href: '#/' }, { label: '未找到' }])}
        <div class="empty-state">
          <p class="serif" style="font-size:28px;color:var(--ink);margin-bottom:8px;">この仕事は見つかりません。</p>
          <p>这张工作单不存在，或已被删除。</p>
          <a class="btn btn--ink" href="#/" style="margin-top:18px;">${icon('arrowLeft', 15)} 返回工作台</a>
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Dashboard
     ----------------------------------------------------------------------- */

  function renderDashboard() {
    const orders = state.orders.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    const review = orders.filter((order) => order.status === 'review').length;
    const generating = orders.filter((order) => order.status === 'generating').length;
    const exported = orders.filter((order) => order.status === 'exported').length;
    const week = orders.filter((order) => Date.now() - new Date(order.createdAt).getTime() < 7 * 86400000).length;
    const featured = orders.find((order) => order.status === 'review') || orders[0];

    return `
      <div class="page">
        ${topbar([{ label: '工作台' }, { label: fmtDate(nowISO(), false) }])}
        <section class="hero reveal">
          <div class="hero__copy">
            <div class="kicker">Japanese teaching delivery / 日本語教师工作台</div>
            <h1>一课，从资料<br />到<span class="accent">能教能练</span>的件。</h1>
            <p class="hero__lede">工作单记录课时目标、授权课源、计划、检查与审核。教师确认当前版本后，才开放可编辑交付件的导出。</p>
            <div class="hero__actions">
              <a class="btn btn--red btn--lg" href="#/new" data-action="new-order">${icon('plus', 16)} 新建工作单</a>
              ${featured ? `<a class="btn btn--line btn--lg" href="#/order/${featured.id}/outputs">继续 ${esc(featured.code)} ${icon('arrowRight', 15)}</a>` : ''}
            </div>
            <div class="hero__meta">
              <span>${icon('shield', 12)} 授权课源</span>
              <span>${icon('checkCircle', 12)} 教师确认</span>
              <span>${icon('scan', 12)} 检查留痕</span>
              <span>${icon('download', 12)} 可编辑导出</span>
            </div>
          </div>
          <div class="hero__art" aria-hidden="true">
            <div class="vertical-jp">ことばを、しごとに。</div>
            <div class="paper-stack">
              <div class="paper-mini">
                <div class="paper-mini__head"><span>WORK ORDER</span><span>${featured ? esc(featured.code) : 'WO-2612-014'}</span></div>
                <div class="paper-mini__title">${featured ? esc(shortTitle(featured.title)) : '引っ越しの日'}</div>
                <div class="paper-mini__row"><b>01</b><span>${featured ? esc(featured.levelLabel) : 'N4 参考'} ／ ${featured && featured.type === 'lesson' ? `${featured.duration} 分` : featured ? `${featured.count} 题` : '45 分'}</span></div>
                <div class="paper-mini__row"><b>02</b><span>${featured ? esc(featured.grammar) : '〜てしまう / 〜てある'}</span></div>
                <div class="paper-mini__row"><b>03</b><span>${featured ? nextAction(featured) : '教师确认并发起导出'}</span></div>
                <div class="paper-mini__stamp"><span class="seal seal--sm">${featured && featured.status === 'review' ? '要審' : featured && featured.status === 'exported' ? '済' : '試'}</span></div>
              </div>
            </div>
            <span class="seal hero__seal">言</span>
          </div>
        </section>
        <section class="stats reveal" style="--i:1" aria-label="工作台统计">
          <div class="stat"><span class="stat__num">${review}</span><span class="stat__label">待复核<br /><span class="stat__unit">REVIEW</span></span></div>
          <div class="stat"><span class="stat__num">${generating}</span><span class="stat__label">生成中<br /><span class="stat__unit">GENERATING</span></span></div>
          <div class="stat"><span class="stat__num">${exported}</span><span class="stat__label">已交付<br /><span class="stat__unit">DELIVERED</span></span></div>
          <div class="stat"><span class="stat__num">${week}</span><span class="stat__label">本周工作单<br /><span class="stat__unit">LAST 7 DAYS</span></span></div>
        </section>

        <section class="dash-section">
          <div class="section-head">
            <div>
              <div class="eyebrow">Work orders</div>
              <h2>最近工作单</h2>
            </div>
            <span class="mono tiny muted">${orders.length} 张 · localStorage</span>
          </div>
          <div class="order-grid">
            ${orders.map((order, index) => renderOrderCard(order, index)).join('')}
          </div>
        </section>

        <section class="flow-notes reveal" style="--i:2">
          <div class="note-card">
            <div class="note-card__num">01 / SOURCE</div>
            <h3>先授权，再读取</h3>
            <p>粘贴文本或上传可抽取文件；每段保留锚点与权利范围。疑似学生个人信息先拦截。</p>
          </div>
          <div class="note-card">
            <div class="note-card__num">02 / PLAN</div>
            <h3>先确认，再生成</h3>
            <p>目标、活动时长、题型与题量由教师确认。改动课源或目标会生成新计划，旧计划失效。</p>
          </div>
          <div class="note-card">
            <div class="note-card__num">03 / RELEASE</div>
            <h3>先修复，再定稿</h3>
            <p>S0 硬阻断、S1 必须修复；教师确认后版本冻结，导出件带版本、日期与文件角色。</p>
          </div>
        </section>

        <div class="source-footnote" style="margin-top:36px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;">
          <span>ことば帖 prototype · 基于 Japanese-Agent Research / PRD v0.2 · 2026-12-02</span>
          <span class="hstack">
            <button class="btn btn--ghost btn--sm" data-action="open-about">${icon('info', 13)} 原型范围与限制</button>
            <button class="btn btn--ghost btn--sm" data-action="reset-demo">${icon('refresh', 13)} 重置演示数据</button>
          </span>
        </div>
      </div>
    `;
  }

  function renderOrderCard(order, index) {
    const meta = statusMeta(order);
    const dots = [
      !!order.source,
      !!order.plan && !!order.plan.confirmedAt,
      !!order.outputs,
      ['review', 'confirmed', 'exported'].includes(order.status),
      ['confirmed', 'exported'].includes(order.status)
    ];
    return `
      <a class="order-card reveal" href="#/order/${order.id}/outputs" style="--i:${index + 1}">
        <span class="order-card__tab">${typeLabel(order.type)}</span>
        <div class="order-card__head">
          <span class="order-card__code">${esc(order.code)}</span>
          <span class="status" data-tone="${meta.tone}">${meta.label}</span>
        </div>
        <div class="order-card__title">${esc(order.title)}</div>
        <div class="order-card__obj">${esc(order.objective)}</div>
        <div class="order-card__meta">
          <span class="chip chip--mono">${esc(order.levelLabel)}</span>
          <span class="chip chip--mono">${order.type === 'lesson' ? `${order.duration} 分` : `${order.count} 题`}</span>
          <span class="chip chip--mono">${esc(order.grammar)}</span>
        </div>
        <div class="order-card__foot">
          <span class="order-card__next">
            <span class="progress-dots" aria-hidden="true">${dots.map((done, i) => `<i class="${done ? 'done' : ''}${!done && i === dots.findIndex((d) => !d) ? ' active' : ''}"></i>`).join('')}</span>
            ${icon('arrowRight', 13)} ${esc(nextAction(order))}
          </span>
          <span class="order-card__date">${fmtDate(order.updatedAt)}</span>
        </div>
      </a>
    `;
  }

  /* -----------------------------------------------------------------------
     Wizard
     ----------------------------------------------------------------------- */

  function initWizard() {
    const template = templates.lesson.N4;
    state.wizard = {
      step: 1,
      type: 'lesson',
      level: 'N4',
      title: template.title,
      objective: template.objective,
      grammar: template.grammar,
      banned: '',
      duration: 45,
      count: 8,
      language: 'bilingual',
      sourceTitle: template.source.title,
      sourceText: template.source.paragraphs.map((para) => para.text).join('\n\n'),
      rightsHolder: '白鷺日本語教研组（自编）',
      rightsScope: '内部备课与课堂使用',
      rightsUntil: '2027-03-31',
      rightsConfirmed: false,
      planConfirmed: false,
      plan: null,
      signature: '',
      sourceDraft: null,
      errors: {}
    };
    state.ui.file = {};
  }

  function syncWizardTemplate() {
    const w = state.wizard;
    const template = templates[w.type][w.level];
    w.title = template.title;
    w.objective = template.objective;
    w.grammar = template.grammar;
    w.sourceTitle = template.source.title;
    w.sourceText = template.source.paragraphs.map((para) => para.text).join('\n\n');
    w.sourceDraft = null;
    w.plan = null;
    w.planConfirmed = false;
    w.rightsConfirmed = false;
    w.errors = {};
    if (w.type === 'quiz') w.count = 8;
    if (w.type === 'lesson') w.duration = 45;
  }

  function wizardSteps(active) {
    const labels = [
      ['1', '任务'],
      ['2', '课源与授权'],
      ['3', '计划确认'],
      ['4', '生成']
    ];
    return `
      <ol class="steps" aria-label="新建工作单步骤">
        ${labels.map(([num, label], index) => {
          const step = index + 1;
          const cls = step < active ? 'is-done' : step === active ? 'is-active' : '';
          return `<li class="step ${cls}"><span class="step__num">${step < active ? '✓' : num}</span><span class="step__label">${label}</span></li>`;
        }).join('')}
      </ol>
    `;
  }

  function renderWizard() {
    if (!state.wizard) initWizard();
    const w = state.wizard;
    return `
      <div class="page page--narrow">
        ${topbar([{ label: '工作台', href: '#/' }, { label: '新建工作单' }])}
        <div class="wizard">
          <div class="wizard-head">
            <div>
              <div class="kicker">New work order</div>
              <h1>新建工作单</h1>
              <p>先写清任务、确认课源和计划，再让 Agent 起草。任何一步都可以退回修改。</p>
            </div>
            <span class="seal seal--ghost">下書</span>
          </div>
          ${wizardSteps(w.step)}
          <div class="wizard-card">
            ${w.step === 1 ? renderWizardStep1(w) : w.step === 2 ? renderWizardStep2(w) : renderWizardStep3(w)}
          </div>
        </div>
      </div>
    `;
  }

  function fieldError(w, key) {
    return w.errors[key] ? `<span class="field__error">${esc(w.errors[key])}</span>` : '';
  }

  function renderWizardStep1(w) {
    return `
      <div class="wizard-panel">
        <div class="wizard-panel__head">
          <h2>要做什么件？</h2>
          <p>P0 只支持两条短任务：单课备课包，或本课形成性练习。</p>
        </div>
        <div class="type-grid">
          <button type="button" class="type-card ${w.type === 'lesson' ? 'is-selected' : ''}" data-action="wizard-type" data-type="lesson">
            <span class="type-card__icon">${icon('presentation', 19)}</span>
            <h3>备课包</h3>
            <p>从授权课源到教案 DOCX 与课件 PPTX。目标、活动、例句和引用保持同步。</p>
            <div class="type-card__tag"><span class="chip chip--mono">W-A</span><span class="chip chip--mono">教案 + 课件</span></div>
          </button>
          <button type="button" class="type-card ${w.type === 'quiz' ? 'is-selected' : ''}" data-action="wizard-type" data-type="quiz">
            <span class="type-card__icon">${icon('fileCheck', 19)}</span>
            <h3>形成性练习</h3>
            <p>从本课目标到学生题纸与教师解析。题号、答案、目标与来源一一对应。</p>
            <div class="type-card__tag"><span class="chip chip--mono">W-B</span><span class="chip chip--mono">学生件 + 教师件</span></div>
          </button>
        </div>

        <hr class="rule" />
        <div class="form-grid">
          <div class="field field--full">
            <label for="wizard-title">课时标题 <span class="field__hint">可改</span></label>
            <input class="input ${w.errors.title ? 'is-bad' : ''}" id="wizard-title" value="${esc(w.title)}" autocomplete="off" />
            ${fieldError(w, 'title')}
          </div>
          <div class="field field--full">
            <label for="wizard-objective">教学目标 <span class="field__hint">用可观察的行为写</span></label>
            <textarea class="textarea ${w.errors.objective ? 'is-bad' : ''}" id="wizard-objective" rows="3">${esc(w.objective)}</textarea>
            ${fieldError(w, 'objective')}
          </div>
          <div class="field">
            <span class="field__label">参考难度</span>
            <div class="seg" role="group" aria-label="参考难度">
              <button type="button" class="${w.level === 'N4' ? 'is-active' : ''}" data-action="wizard-level" data-level="N4">N4 参考</button>
              <button type="button" class="${w.level === 'N3' ? 'is-active' : ''}" data-action="wizard-level" data-level="N3">N3 参考</button>
            </div>
            <span class="field__hint">教学难度参考，不签发能力等级。</span>
          </div>
          <div class="field">
            <label for="wizard-duration">${w.type === 'lesson' ? '课时长度' : '题量'}</label>
            ${w.type === 'lesson' ? `
              <select class="select" id="wizard-duration">
                ${[45, 60, 90].map((value) => `<option value="${value}" ${Number(w.duration) === value ? 'selected' : ''}>${value} 分钟</option>`).join('')}
              </select>
            ` : `
              <select class="select" id="wizard-count">
                ${[5, 6, 8, 10, 12].map((value) => `<option value="${value}" ${Number(w.count) === value ? 'selected' : ''}>${value} 题</option>`).join('')}
              </select>
            `}
          </div>
          <div class="field">
            <label for="wizard-grammar">语法重点</label>
            <input class="input" id="wizard-grammar" value="${esc(w.grammar)}" autocomplete="off" />
          </div>
          <div class="field">
            <label for="wizard-banned">禁用语法 / 超纲项 <span class="field__hint">可空</span></label>
            <input class="input" id="wizard-banned" value="${esc(w.banned)}" placeholder="例：未学过的受身形" autocomplete="off" />
          </div>
          <div class="field field--full">
            <label for="wizard-language">输出语言 <span class="field__hint">「日语为主」会隐藏译文</span></label>
            <select class="select" id="wizard-language">
              <option value="bilingual" ${w.language === 'bilingual' ? 'selected' : ''}>中日对照（教师件）</option>
              <option value="ja" ${w.language === 'ja' ? 'selected' : ''}>日语为主</option>
              <option value="zh" ${w.language === 'zh' ? 'selected' : ''}>中文为主</option>
            </select>
          </div>
        </div>
      </div>
      <div class="wizard-foot">
        <span class="wizard-foot__note">草稿保存在当前浏览器；退出后可继续。</span>
        <div class="hstack">
          <a class="btn btn--ghost" href="#/">取消</a>
          <button class="btn btn--ink" data-action="wizard-next">下一步：课源 ${icon('arrowRight', 15)}</button>
        </div>
      </div>
    `;
  }

  function renderWizardStep2(w) {
    const paragraphs = splitParagraphs(w.sourceText);
    const chars = w.sourceText.length;
    return `
      <div class="wizard-panel">
        <div class="wizard-panel__head">
          <h2>课源与权利</h2>
          <p>粘贴文本，或载入演示文件。系统只读取已确认授权的材料，并保留段级锚点。</p>
        </div>
        <div class="source-toolbar">
          <button class="btn btn--line btn--sm" data-action="wizard-sample">${icon('refresh', 13)} 载入示例课源</button>
          <button class="btn btn--line btn--sm" data-action="wizard-upload">${icon('folder', 13)} 模拟上传文件</button>
          <button class="btn btn--ghost btn--sm" data-action="wizard-clear-source">${icon('x', 13)} 清空</button>
          <span class="char-count ${chars > 20000 ? 'is-bad' : ''}" id="source-count">${chars.toLocaleString()} / 20,000 字符</span>
        </div>
        <input type="file" id="source-file" class="sr-only" accept=".txt,.md,.docx,.pdf" />
        <textarea class="textarea textarea--source ${w.errors.source ? 'is-bad' : ''}" id="wizard-source-text" aria-label="课源文本" placeholder="粘贴授权的课源文本；段落之间空一行。">${esc(w.sourceText)}</textarea>
        ${w.errors.source ? `<div class="notice notice--red" style="margin-top:10px;">${icon('alert', 14)} ${esc(w.errors.source)}</div>` : ''}
        <div class="source-preview" id="source-preview" style="margin-top:12px;">
          ${renderSourcePreview(w.sourceText, w.sourceTitle)}
        </div>
        <div class="source-footnote">演示环境：真实 PDF / DOCX 解析与 OCR 未接入；TXT / MD 可直接读取，其他格式会载入示例文本。</div>

        <div class="rights-box">
          <div class="rights-box__head">${icon('shield', 15)} 权利与用途确认</div>
          <div class="rights-grid">
            <div class="field">
              <label for="rights-holder">权利人 / 来源</label>
              <input class="input" id="rights-holder" value="${esc(w.rightsHolder)}" />
            </div>
            <div class="field">
              <label for="rights-scope">允许用途</label>
              <input class="input" id="rights-scope" value="${esc(w.rightsScope)}" />
            </div>
            <div class="field">
              <label for="rights-until">有效期至</label>
              <input class="input" id="rights-until" type="date" value="${esc(w.rightsUntil)}" />
            </div>
          </div>
          <label class="checkline">
            <input type="checkbox" id="rights-confirm" ${w.rightsConfirmed ? 'checked' : ''} />
            <span><strong>我确认拥有本课源的使用授权</strong>，仅用于内部备课与课堂；已移除学生姓名、学号、成绩、联系方式等个人信息。</span>
          </label>
        </div>
      </div>
      <div class="wizard-foot">
        <span class="wizard-foot__note">课源、权利范围与版本会写入工作单记录。</span>
        <div class="hstack">
          <button class="btn btn--ghost" data-action="wizard-back">${icon('arrowLeft', 15)} 返回</button>
          <button class="btn btn--ink" data-action="wizard-next">下一步：确认计划 ${icon('arrowRight', 15)}</button>
        </div>
      </div>
    `;
  }

  function renderWizardStep3(w) {
    const plan = w.plan;
    const isLesson = w.type === 'lesson';
    const total = isLesson ? sumMinutes(plan.activities) : Number(w.count);
    const valid = isLesson ? total === Number(w.duration) : (plan.blueprint.choice + plan.blueprint.fill === Number(w.count));
    return `
      <div class="wizard-panel">
        <div class="wizard-panel__head">
          <h2>确认计划</h2>
          <p>生成前先对齐目标、活动或题目蓝图。确认后修改课源会生成新计划，旧计划不能触发当前生成。</p>
        </div>
        <div class="plan-summary">
          <div><dt>任务</dt><dd>${typeLabel(w.type)}</dd></div>
          <div><dt>参考难度</dt><dd>${w.level} 参考</dd></div>
          <div><dt>${isLesson ? '时长' : '题量'}</dt><dd>${isLesson ? `${w.duration} 分钟` : `${w.count} 题`}</dd></div>
          <div><dt>来源</dt><dd>${w.sourceDraft ? `${w.sourceDraft.paragraphs.length} 段` : '待确认'}</dd></div>
        </div>

        ${isLesson ? renderLessonPlanDraft(w) : renderQuizPlanDraft(w)}

        ${!valid ? `<div class="notice notice--red" style="margin-top:14px;">${icon('alert', 14)} 计划分配与目标总量不一致，请调整后再确认。</div>` : ''}

        <div class="section-gap">
          <label class="checkline">
            <input type="checkbox" id="plan-confirm" ${w.planConfirmed ? 'checked' : ''} ${valid ? '' : 'disabled'} />
            <span><strong>我已确认上述目标、分配与课源范围。</strong> 生成后的首版仍需逐项复核，不能直接交付。</span>
          </label>
        </div>
      </div>
      <div class="wizard-foot">
        <span class="wizard-foot__note">确认会在工作单中留下教师确认快照。</span>
        <div class="hstack">
          <button class="btn btn--ghost" data-action="wizard-back">${icon('arrowLeft', 15)} 返回</button>
          <button class="btn btn--red" id="wizard-generate" data-action="wizard-next" ${w.planConfirmed && valid ? '' : 'disabled'}>${icon('sparkles', 15)} 确认计划并生成</button>
        </div>
      </div>
    `;
  }

  function renderLessonPlanDraft(w) {
    const total = sumMinutes(w.plan.activities);
    const ok = total === Number(w.duration);
    return `
      <div class="hstack" style="justify-content:space-between;margin-bottom:8px;">
        <strong class="serif" style="font-size:16px;">教学活动与时长</strong>
        <button class="btn btn--ghost btn--sm" data-action="wizard-rebalance">${icon('refresh', 13)} 按目标时长重新配平</button>
      </div>
      <table class="plan-table">
        <thead><tr><th>#</th><th>活动</th><th>内容与产出</th><th>来源</th><th>分钟</th></tr></thead>
        <tbody>
          ${w.plan.activities.map((activity, index) => `
            <tr>
              <td>${String(index + 1).padStart(2, '0')}</td>
              <td><strong>${esc(activity.title)}</strong></td>
              <td class="desc">${esc(activity.desc)}<br /><span class="mono tiny" style="color:var(--vermilion);">产出：${esc(activity.output)}</span></td>
              <td><span class="chip chip--mono">${esc(activity.source)}</span></td>
              <td><input class="minutes-input" type="number" min="1" max="180" value="${activity.minutes}" data-action="plan-minute" data-index="${index}" aria-label="${esc(activity.title)} 分钟" /></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="total-bar ${ok ? 'is-ok' : 'is-bad'}" id="plan-total-bar">
        <span>活动合计</span>
        <span><strong id="plan-total">${total}</strong> / ${w.duration} 分钟</span>
      </div>
    `;
  }

  function renderQuizPlanDraft(w) {
    const blueprint = w.plan.blueprint;
    const total = blueprint.choice + blueprint.fill;
    const ok = total === Number(w.count);
    return `
      <div class="hstack" style="justify-content:space-between;margin-bottom:8px;">
        <strong class="serif" style="font-size:16px;">题型蓝图</strong>
        <span class="mono tiny muted">P0：单项选择 + 受控填空</span>
      </div>
      <div class="blueprint">
        <div class="blueprint__cell"><div class="num">${blueprint.choice}</div><div class="lbl">单项选择</div></div>
        <div class="blueprint__cell"><div class="num">${blueprint.fill}</div><div class="lbl">受控填空（唯一答案）</div></div>
        <div class="blueprint__cell"><div class="num">${total}</div><div class="lbl">合计 / 目标 ${w.count} 题</div></div>
      </div>
      <div class="blueprint__controls">
        <div class="field"><label for="bp-choice">选择题</label><input class="input" id="bp-choice" type="number" min="1" max="8" value="${blueprint.choice}" /></div>
        <div class="field"><label for="bp-fill">填空题</label><input class="input" id="bp-fill" type="number" min="0" max="4" value="${blueprint.fill}" /></div>
        <span class="mono tiny muted">池上限：8 选择 / 4 填空。调整后自动重排题目。</span>
      </div>
      <div class="total-bar ${ok ? 'is-ok' : 'is-bad'}">
        <span>题型合计</span><span><strong>${total}</strong> / ${w.count} 题</span>
      </div>
      <div class="section-gap">
        <table class="plan-table">
          <thead><tr><th>#</th><th>题型</th><th>题干</th><th>目标</th><th>答案</th></tr></thead>
          <tbody>
            ${w.plan.questions.map((q) => `
              <tr>
                <td>${String(q.no).padStart(2, '0')}</td>
                <td>${q.type === 'choice' ? '选择' : '填空'}</td>
                <td>${esc(stripRuby(q.stem))}</td>
                <td><span class="chip chip--mono">${esc(q.target)}</span></td>
                <td class="mono tiny">${esc(answerOf(q))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderSourcePreview(text, title) {
    const paragraphs = splitParagraphs(text);
    if (!paragraphs.length) return '<div class="empty-note" style="margin:14px;">粘贴文本后，这里显示段级提取预览。</div>';
    return `
      <div class="source-preview__head">
        <span>${esc(title || '未命名课源')} · ${paragraphs.length} 段</span>
        <span>段级锚点预览</span>
      </div>
      ${paragraphs.map((para, index) => `
        <div class="source-para">
          <span class="anchor">p${index + 1}</span>
          <span>${esc(para)}</span>
        </div>
      `).join('')}
    `;
  }

  function validateStep1() {
    const w = state.wizard;
    const errors = {};
    if (!w.title.trim()) errors.title = '请填写课时标题。';
    if (!w.objective.trim()) errors.objective = '请填写可观察的教学目标。';
    w.errors = errors;
    if (Object.keys(errors).length) {
      render();
      return false;
    }
    return true;
  }

  function prepareSource() {
    const w = state.wizard;
    const text = w.sourceText.trim();
    const errors = {};
    if (!text) errors.source = '请粘贴课源，或载入示例课源。';
    else if (text.length > 20000) errors.source = `超出单次限额：${text.length.toLocaleString()} / 20,000 字符。请删减或拆分工作单。`;
    else if (PII_RE.test(text)) errors.source = '检测到疑似学生个人信息（姓名、学号、成绩、联系方式等）。请在原处移除后再提交。';
    else if (!w.rightsConfirmed) errors.source = '请先勾选权利与用途确认。';
    w.errors = errors;
    if (Object.keys(errors).length) {
      render();
      return false;
    }
    w.sourceDraft = makeSource(w);
    return true;
  }

  function ensurePlan() {
    const w = state.wizard;
    const signature = planSignature(w);
    if (!w.plan || w.signature !== signature) {
      w.plan = buildWizardPlan(w);
      w.signature = signature;
      w.planConfirmed = false;
    }
  }

  function createFromWizard() {
    const w = state.wizard;
    if (!w.planConfirmed) {
      toast('请先确认计划', 'error');
      return;
    }
    if (w.type === 'lesson' && sumMinutes(w.plan.activities) !== Number(w.duration)) {
      toast('活动时长与课时总长不一致', 'error');
      return;
    }
    if (w.type === 'quiz' && w.plan.blueprint.choice + w.plan.blueprint.fill !== Number(w.count)) {
      toast('题型数量与目标题量不一致', 'error');
      return;
    }
    const order = buildOrderFromWizard(w);
    state.orders.unshift(order);
    save();
    state.wizard = null;
    go(`#/order/${order.id}`);
    toast('工作单已创建，正在生成首版');
  }

  /* -----------------------------------------------------------------------
     Order workspace
     ----------------------------------------------------------------------- */

  function renderOrder(order, panel) {
    const generating = order.status === 'generating';
    const activePanel = generating ? 'generating' : panel;
    return `
      <div class="page">
        ${topbar([{ label: '工作台', href: '#/' }, { label: order.code, href: `#/order/${order.id}/overview` }, { label: panelLabel(activePanel) }])}
        <div class="order-layout">
          ${renderOrderRail(order, activePanel)}
          <div class="order-main">
            ${renderOrderHead(order)}
            ${generating ? renderGenerating(order) : `${renderOrderTabs(order, activePanel)}${renderOrderPanel(order, activePanel)}`}
          </div>
        </div>
      </div>
    `;
  }

  function panelLabel(panel) {
    return {
      overview: '概览', sources: '课源', plan: '计划', outputs: '成果', review: '审核', history: '记录', generating: '生成进度'
    }[panel] || '成果';
  }

  function renderOrderRail(order, panel) {
    const gate = gateInfo(order);
    const items = [
      ['overview', '概览', icon('layers', 14), ''],
      ['sources', '课源', icon('folder', 14), order.source ? String(order.source.paragraphs.length) : ''],
      ['plan', '计划', icon('list', 14), ''],
      ['outputs', '成果', icon('fileText', 14), order.type === 'lesson' ? '2' : '2'],
      ['review', '审核', icon('shield', 14), gate.openCritical.length ? String(gate.openCritical.length) : ''],
      ['history', '记录', icon('history', 14), '']
    ];
    return `
      <aside class="order-rail">
        <div>
          <a class="order-rail__back" href="#/">${icon('arrowLeft', 13)} 工作台</a>
          <div class="order-rail__code">${esc(order.code)}</div>
          <div class="order-rail__title">${esc(order.title)}</div>
          <div class="order-rail__meta">
            <span><b>类型</b>${typeLabel(order.type)}</span>
            <span><b>参考难度</b>${esc(order.levelLabel)}</span>
            <span><b>${order.type === 'lesson' ? '时长' : '题量'}</b>${order.type === 'lesson' ? `${order.duration} 分钟` : `${order.count} 题`}</span>
            <span><b>版本</b>v${order.versions.length}</span>
          </div>
        </div>
        <div class="order-rail__nav-wrap">
          <nav class="order-nav" aria-label="工作单导航">
            ${items.map(([key, label, ico, count]) => `
              <a class="order-nav__item ${panel === key ? 'is-active' : ''}" href="#/order/${order.id}/${key}">
                ${ico} ${label}
                ${count ? `<span class="count ${key === 'review' ? 'red' : ''}">${count}</span>` : ''}
              </a>
            `).join('')}
          </nav>
        </div>
        <div class="order-rail__seal">
          <span class="seal seal--sm ${order.status === 'exported' ? '' : 'seal--ghost'}">${order.status === 'exported' ? '済' : order.status === 'confirmed' ? '認' : '審'}</span>
          <p>${order.review.confirmedAt ? `已由 ${esc(order.review.confirmedBy)} 于 ${fmtDate(order.review.confirmedAt)} 确认。` : '教师确认后版本冻结，导出才开放。'}</p>
        </div>
      </aside>
    `;
  }

  function renderOrderHead(order) {
    const canExport = order.status === 'confirmed' || order.status === 'exported';
    return `
      <div class="order-head">
        <div class="order-head__main">
          <div class="hstack" style="margin-bottom:8px;">
            ${statusChip(order)}
            <span class="chip chip--mono">${esc(order.code)}</span>
            <span class="chip chip--mono">v${order.versions.length}</span>
            <span class="chip chip--mono">${typeLabel(order.type)}</span>
            <span class="chip chip--mono">${esc(order.levelLabel)}</span>
            <span class="chip chip--mono">${order.type === 'lesson' ? `${order.duration} 分钟` : `${order.count} 题`}</span>
            ${order.readOnly ? `<span class="chip chip--green">${icon('lock', 11)} 只读</span>` : ''}
          </div>
          <h1>${esc(order.title)}</h1>
          <p class="order-head__obj">${esc(order.objective)}</p>
        </div>
        <div class="order-head__actions">
          ${order.status === 'review' ? `<a class="btn btn--ink" href="#/order/${order.id}/review">${icon('shield', 15)} 审核与放行</a>` : ''}
          ${canExport ? `<button class="btn btn--ink" data-action="export" data-kind="${order.type === 'lesson' ? 'lesson' : 'student'}" data-order="${order.id}">${icon('download', 15)} 导出</button>` : ''}
          ${canExport ? `<button class="btn btn--line" data-action="print" data-kind="${order.type === 'lesson' ? 'lesson' : 'student'}" data-order="${order.id}">${icon('printer', 15)} 打印</button>` : ''}
          ${order.status === 'exported' ? `<span class="chip chip--green">${icon('checkCircle', 12)} 已交付</span>` : ''}
        </div>
      </div>
    `;
  }

  function renderOrderTabs(order, panel) {
    const tabs = [
      ['overview', '概览'],
      ['sources', '课源'],
      ['plan', '计划'],
      ['outputs', order.type === 'lesson' ? '成果 · 教案/课件' : '成果 · 学生/教师'],
      ['review', '审核'],
      ['history', '记录']
    ];
    const gate = gateInfo(order);
    return `
      <nav class="tabs" aria-label="工作单内容">
        ${tabs.map(([key, label]) => `
          <a class="tab ${panel === key ? 'is-active' : ''}" href="#/order/${order.id}/${key}">
            ${esc(label)}
            ${key === 'review' && gate.openCritical.length ? `<span class="badge">${gate.openCritical.length}</span>` : ''}
          </a>
        `).join('')}
      </nav>
    `;
  }

  function renderOrderPanel(order, panel) {
    if (panel === 'overview') return renderOverview(order);
    if (panel === 'sources') return renderSources(order);
    if (panel === 'plan') return renderPlan(order);
    if (panel === 'review') return renderReviewPage(order);
    if (panel === 'history') return renderHistory(order);
    return renderOutputs(order);
  }

  /* -----------------------------------------------------------------------
     Overview
     ----------------------------------------------------------------------- */

  function renderOverview(order) {
    const gate = gateInfo(order);
    const action = nextAction(order);
    const recent = order.events.slice(0, 4);
    return `
      <div class="overview-grid">
        <div class="vstack" style="gap:18px;">
          <div class="next-action">
            <div class="kicker">Next action</div>
            <h3>${esc(action)}</h3>
            <p>${gate.blocked ? `当前有 ${gate.openCritical.length} 项 S0/S1 未解决，正式导出保持锁定。` : order.status === 'review' ? '检查项已通过，可以教师确认并冻结当前版本。' : order.status === 'confirmed' ? '版本已冻结，可导出带版本号与文件角色的交付件。' : '工作单记录从课源到交付的完整链路。'}</p>
            ${order.status === 'review' ? `<a class="btn btn--red" href="#/order/${order.id}/review">${icon('shield', 15)} 打开审核</a>` : order.status === 'confirmed' || order.status === 'exported' ? `<button class="btn btn--ink" data-action="export" data-kind="${order.type === 'lesson' ? 'lesson' : 'student'}" data-order="${order.id}">${icon('download', 15)} 导出交付件</button>` : ''}
          </div>
          <div class="panel panel--paper">
            <div class="panel__head"><h3>工作单参数</h3><span class="mono tiny muted">SNAPSHOT</span></div>
            <div class="panel__body">
              <div class="info-list">
                <div class="info-row"><span class="k">类型</span><span class="v">${typeLabel(order.type)}</span></div>
                <div class="info-row"><span class="k">参考难度</span><span class="v">${esc(order.levelLabel)}</span></div>
                <div class="info-row"><span class="k">${order.type === 'lesson' ? '课时长度' : '题量'}</span><span class="v">${order.type === 'lesson' ? `${order.duration} 分钟` : `${order.count} 题`}</span></div>
                <div class="info-row"><span class="k">语法重点</span><span class="v">${esc(order.grammar)}</span></div>
                <div class="info-row"><span class="k">禁用项</span><span class="v">${order.banned ? esc(order.banned) : '未填写'}</span></div>
                <div class="info-row"><span class="k">输出语言</span><span class="v">${languageLabel(order.language)}</span></div>
                <div class="info-row"><span class="k">当前版本</span><span class="v">v${order.versions.length} · ${statusMeta(order).label}</span></div>
              </div>
            </div>
          </div>
          <div class="panel panel--paper">
            <div class="panel__head"><h3>最近记录</h3><a class="mono tiny" href="#/order/${order.id}/history" style="color:var(--vermilion);">全部</a></div>
            <div class="panel__body">
              <div class="timeline">
                ${recent.map((event) => `
                  <div class="timeline__item ${event.key ? 'is-key' : ''}">
                    <div class="timeline__time">${fmtDate(event.at)}</div>
                    <div class="timeline__title">${esc(event.title)}</div>
                    <div class="timeline__detail">${esc(event.detail || '')}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
        <div class="doc-side__stack">
          <div class="panel panel--paper">
            <div class="panel__head"><h3>质量闸门</h3><span class="status" data-tone="${gate.blocked ? 'red' : 'green'}">${gate.blocked ? 'BLOCKED' : 'PASS'}</span></div>
            <div class="panel__body">
              ${renderQualityGrid(order)}
              <div class="review-foot" style="margin:14px -18px -18px;padding:12px 18px;">
                <div class="review-foot__hint">${gate.blocked ? 'S0 不可手动放行；S1 修复后需重新检查。' : '所有阻断项已处理，教师确认后写入审核人、版本与时间。'}</div>
              </div>
            </div>
          </div>
          <div class="panel panel--paper">
            <div class="panel__head"><h3>课源</h3><a class="mono tiny" href="#/order/${order.id}/sources" style="color:var(--vermilion);">查看</a></div>
            <div class="panel__body">
              <div class="source-card__title" style="font-size:12px;margin-bottom:6px;">${icon('folder', 14)} ${esc(order.source.title)}</div>
              <div class="source-footnote">${esc(order.source.format)} · ${order.source.chars.toLocaleString()} 字符</div>
              <div class="hstack" style="margin-top:10px;">
                <span class="chip chip--green">${icon('shield', 11)} 已授权</span>
                <span class="chip chip--mono">${esc(order.source.rights.until)}</span>
              </div>
            </div>
          </div>
          ${order.review.confirmedAt ? renderSignoffCard(order) : ''}
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Sources
     ----------------------------------------------------------------------- */

  function renderSources(order) {
    const source = order.source;
    return `
      <div class="doc-layout">
        <div class="vstack" style="gap:16px;">
          <div class="source-card">
            <div class="source-card__head">
              <div class="source-card__title">${icon('folder', 15)} ${esc(source.title)}</div>
              <span class="chip chip--green">${icon('shield', 11)} 已授权</span>
            </div>
            <div class="source-card__meta">
              <span>${esc(source.format)}</span><span>·</span><span>${source.chars.toLocaleString()} 字符</span><span>·</span><span>权利：${esc(source.rights.holder)}</span><span>·</span><span>用途：${esc(source.rights.scope)}</span><span>·</span><span>有效至 ${esc(source.rights.until)}</span>
            </div>
            <div class="source-card__paras">
              ${source.paragraphs.map((para) => `
                <div class="source-para" data-locate="${state.ui.locate && state.ui.locate.issueId || ''}">
                  <span class="anchor">${para.id}</span>
                  <span>${esc(para.text)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="notice">${icon('info', 14)} 原型只解析粘贴文本与 TXT/MD；PDF 页码与 DOCX 段落定位为演示展示。正式实现需接入文件解析与权利登记。</div>
        </div>
        <aside class="doc-side">
          <div class="panel panel--paper">
            <div class="panel__head"><h3>权利登记</h3><span class="seal seal--sm seal--ghost">権</span></div>
            <div class="panel__body">
              <div class="info-list">
                <div class="info-row"><span class="k">权利人 / 来源</span><span class="v">${esc(source.rights.holder)}</span></div>
                <div class="info-row"><span class="k">允许用途</span><span class="v">${esc(source.rights.scope)}</span></div>
                <div class="info-row"><span class="k">有效期至</span><span class="v">${esc(source.rights.until)}</span></div>
                <div class="info-row"><span class="k">确认状态</span><span class="v" style="color:var(--moss);">教师已确认</span></div>
              </div>
              <div class="source-footnote">撤权将停用受影响版本与下载链接；已下载文件需由用户撤下。</div>
            </div>
          </div>
          <div class="panel panel--paper">
            <div class="panel__head"><h3>来源检查</h3></div>
            <div class="panel__body">
              <div class="info-list">
                <div class="info-row"><span class="k">段落锚点</span><span class="v">${source.paragraphs.length} / ${source.paragraphs.length}</span></div>
                <div class="info-row"><span class="k">扫描件 / 加密</span><span class="v">未发现</span></div>
                <div class="info-row"><span class="k">疑似个人信息</span><span class="v" style="color:var(--moss);">未发现</span></div>
                <div class="info-row"><span class="k">来源版本</span><span class="v">v1</span></div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Plan
     ----------------------------------------------------------------------- */

  function renderPlan(order) {
    const plan = order.plan;
    const isLesson = order.type === 'lesson';
    return `
      <div class="doc-layout">
        <div class="vstack" style="gap:16px;">
          <div class="panel panel--paper">
            <div class="panel__head">
              <h3>${isLesson ? '教学活动与时长' : '题型蓝图与题目清单'}</h3>
              <span class="chip chip--green">${icon('checkCircle', 11)} 教师已确认</span>
            </div>
            <div class="panel__body">
              ${isLesson ? `
                <table class="plan-table">
                  <thead><tr><th>#</th><th>活动</th><th>内容与产出</th><th>来源</th><th>分钟</th></tr></thead>
                  <tbody>
                    ${plan.activities.map((activity, index) => `
                      <tr>
                        <td>${String(index + 1).padStart(2, '0')}</td>
                        <td><strong>${esc(activity.title)}</strong></td>
                        <td class="desc">${esc(activity.desc)}<br /><span class="mono tiny" style="color:var(--vermilion);">产出：${esc(activity.output)}</span></td>
                        <td><span class="chip chip--mono">${esc(activity.source)}</span></td>
                        <td class="mono">${activity.minutes}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
                <div class="total-bar is-ok"><span>活动合计</span><span><strong>${sumMinutes(plan.activities)}</strong> / ${order.duration} 分钟</span></div>
              ` : `
                <div class="blueprint">
                  <div class="blueprint__cell"><div class="num">${plan.blueprint.choice}</div><div class="lbl">单项选择</div></div>
                  <div class="blueprint__cell"><div class="num">${plan.blueprint.fill}</div><div class="lbl">受控填空</div></div>
                  <div class="blueprint__cell"><div class="num">${plan.questions.length}</div><div class="lbl">题目合计</div></div>
                </div>
                <div class="section-gap">
                  <table class="plan-table">
                    <thead><tr><th>#</th><th>题型</th><th>题干</th><th>目标</th><th>答案</th></tr></thead>
                    <tbody>
                      ${plan.questions.map((q) => `
                        <tr>
                          <td>${String(q.no).padStart(2, '0')}</td>
                          <td>${q.type === 'choice' ? '选择' : '填空'}</td>
                          <td>${esc(stripRuby(q.stem))}</td>
                          <td><span class="chip chip--mono">${esc(q.target)}</span></td>
                          <td class="mono tiny">${esc(answerOf(q))}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          </div>
          <div class="panel panel--paper">
            <div class="panel__head"><h3>${isLesson ? '教学目标与检查' : '题目目标覆盖'}</h3></div>
            <div class="panel__body">
              ${isLesson ? `
                <div class="goal-box" style="margin-bottom:14px;">${esc(order.objective)}</div>
                <ul style="font-size:12.5px;line-height:1.9;padding-left:1.3em;color:var(--ink-2);">
                  ${order.outputs.lesson.objectives.map((item) => `<li>${esc(item)}</li>`).join('')}
                </ul>
              ` : `
                ${renderTargetCoverage(order)}
              `}
            </div>
          </div>
        </div>
        <aside class="doc-side">
          <div class="panel panel--paper">
            <div class="panel__head"><h3>确认快照</h3><span class="seal seal--sm seal--ghost">認</span></div>
            <div class="panel__body">
              <div class="info-list">
                <div class="info-row"><span class="k">确认人</span><span class="v">林 巳月</span></div>
                <div class="info-row"><span class="k">确认时间</span><span class="v">${fmtDate(plan.confirmedAt)}</span></div>
                <div class="info-row"><span class="k">来源版本</span><span class="v">source-v1</span></div>
                <div class="info-row"><span class="k">规则版本</span><span class="v">rules-2026.12</span></div>
              </div>
              <div class="source-footnote">修改课源、目标或时长会生成新计划；旧计划不能触发当前任务生成。</div>
            </div>
          </div>
          <div class="notice">${icon('info', 14)} 计划是生成前的冻结快照。成果页的教案、课件/题目与这里的目标、时长和题量一一对应。</div>
        </aside>
      </div>
    `;
  }

  function renderTargetCoverage(order) {
    const map = {};
    order.plan.questions.forEach((q) => {
      map[q.target] = (map[q.target] || 0) + 1;
    });
    return `
      <div class="info-list">
        ${Object.entries(map).map(([target, count]) => `<div class="info-row"><span class="k">${esc(target)}</span><span class="v">${count} 题</span></div>`).join('')}
      </div>
      <div class="source-footnote">P0 只使用单项选择与唯一答案的受控填空；多解、无解、题干泄答会在检查阶段阻断。</div>
    `;
  }

  /* -----------------------------------------------------------------------
     Outputs
     ----------------------------------------------------------------------- */

  function defaultFile(order) {
    if (state.ui.file[order.id]) return state.ui.file[order.id];
    return order.type === 'lesson' ? 'lesson' : 'student';
  }

  function renderOutputs(order) {
    const file = defaultFile(order);
    const isLesson = order.type === 'lesson';
    const tabs = isLesson
      ? [['lesson', '教案', 'DOCX'], ['slides', '课件', 'PPTX'], ['checklist', '一致性清单', 'CHECK']]
      : [['student', '学生题纸', 'DOCX'], ['teacher', '教师解析', 'DOCX'], ['map', '题号与目标', 'MAP']];
    return `
      <div class="file-tabs">
        ${tabs.map(([key, label, ext]) => `
          <button class="file-tab ${file === key ? 'is-active' : ''}" data-action="file-tab" data-file="${key}" data-order="${order.id}">
            ${icon(key === 'slides' ? 'presentation' : key === 'map' || key === 'checklist' ? 'list' : 'fileText', 14)} ${label} <span class="ext">${ext}</span>
          </button>
        `).join('')}
      </div>
      <div class="doc-layout">
        <div>${isLesson ? renderLessonFile(order, file) : renderQuizFile(order, file)}</div>
        <aside class="doc-side">
          ${renderReviewPanel(order)}
          ${isLesson ? renderLessonSide(order) : renderQuizSide(order)}
        </aside>
      </div>
    `;
  }

  function renderLessonFile(order, file) {
    if (file === 'slides') return renderSlideDeck(order);
    if (file === 'checklist') return renderChecklist(order);
    return renderLessonDoc(order);
  }

  function renderQuizFile(order, file) {
    if (file === 'teacher') return renderTeacherKey(order);
    if (file === 'map') return renderQuestionMap(order);
    return renderStudentPaper(order);
  }

  function renderLessonDoc(order) {
    const lesson = order.outputs.lesson;
    const styleIssue = order.issues.find((issue) => issue.id === 'lesson-style');
    return `
      <article class="lesson-doc ${langClass(order)}" id="lesson-doc">
        <div class="doc-cover">
          <div class="doc-cover__kicker">TEACHING PLAN · ${esc(order.code)} · v${order.versions.length}</div>
          <h2>${esc(lesson.title)}</h2>
          <div class="doc-cover__sub">
            <span>${esc(lesson.levelLabel)}</span>
            <span>${lesson.duration} 分钟</span>
            <span>${esc(lesson.grammar)}</span>
            <span>${languageLabel(lesson.language)}</span>
          </div>
          <div class="doc-meta">
            <span>教师：林 巳月</span>
            <span>来源：${esc(lesson.source.title)} · ${lesson.source.paragraphs.length} 段</span>
            <span>${fmtDate(order.updatedAt)}</span>
          </div>
        </div>

        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">01</span><h3>教学目标</h3></div>
          <div class="goal-box">${esc(order.objective)}</div>
          <ul style="margin-top:10px;">
            ${lesson.objectives.map((item) => `<li>${esc(item)}</li>`).join('')}
          </ul>
        </section>

        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">02</span><h3>本课要点</h3></div>
          <div class="keypoints">
            ${lesson.keyPoints.map((item, index) => `<div class="keypoint"><span>${String(index + 1).padStart(2, '0')}</span><span>${esc(item)}</span></div>`).join('')}
          </div>
        </section>

        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">03</span><h3>教学流程</h3></div>
          <table class="activity-table">
            <thead><tr><th>#</th><th>活動</th><th>内容与产出</th><th>分</th><th>来源</th></tr></thead>
            <tbody>
              ${lesson.activities.map((activity, index) => `
                <tr>
                  <td>${String(index + 1).padStart(2, '0')}</td>
                  <td>${esc(activity.title)}</td>
                  <td>${esc(activity.desc)}<br /><span class="mono" style="font-size:8.5px;color:var(--vermilion);">产出：${esc(activity.output)}</span></td>
                  <td>${activity.minutes}</td>
                  <td><button class="cite" data-action="open-source" data-order="${order.id}" data-ref="${esc(activity.source)}">${esc(activity.source)}</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>

        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">04</span><h3>例句与用法</h3></div>
          <div class="examples">
            ${lesson.examples.map((example, index) => `
              <div class="example">
                <div class="example__num">${String(index + 1).padStart(2, '0')}</div>
                <div>
                  <div class="example__jp">${rich(example.jp)}</div>
                  <div class="example__zh">${esc(example.zh)}</div>
                </div>
                <div class="example__tag">
                  ${example.ref ? `<button class="cite" data-action="open-source" data-order="${order.id}" data-ref="${example.ref}" data-quote="${esc(example.quote || '')}">${esc(example.ref)}</button>` : `<span class="chip chip--amber">${example.unmapped ? '引用未映射' : '原创'}</span>`}
                  <span class="note">${esc(example.note)}</span>
                </div>
              </div>
            `).join('')}
          </div>
          ${styleIssue && styleIssue.status === 'open' ? `
            <div class="notice notice--red" style="margin-top:12px;" data-locate="lesson-style">
              ${icon('alert', 14)} ${esc(styleIssue.detail)}
              <button class="btn btn--line btn--sm" data-action="issue-fix" data-issue="lesson-style" data-order="${order.id}" style="margin-left:8px;">采纳修订</button>
            </div>
          ` : ''}
          ${order.outputs.okurigana ? `<div class="source-footnote">表记：${esc(order.outputs.okurigana)}</div>` : ''}
        </section>

        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">05</span><h3>出口检查</h3></div>
          <ul>${lesson.exitChecks.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </section>

        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">06</span><h3>来源附录</h3></div>
          ${lesson.source.paragraphs.map((para) => `
            <div class="source-para" style="padding-left:0;padding-right:0;">
              <span class="anchor">${para.id}</span>
              <span>${esc(para.text)}</span>
            </div>
          `).join('')}
          <div class="source-footnote">引用为段级定位；原创例句已在第 04 节单独标记。正式导出会带来源索引与版本号。</div>
        </section>
      </article>
    `;
  }

  function renderSlideDeck(order) {
    return `
      <div class="slides-grid ${langClass(order)}">
        ${order.outputs.slides.map((slide, index) => `
          <button class="slide-thumb reveal" data-action="open-slide" data-index="${index}" data-order="${order.id}" style="--i:${index}" ${slide.lines && slide.lines.some((line) => line.flag === 'style') ? 'data-locate="lesson-style"' : ''}>
            <div class="slide-thumb__frame">${renderSlide(slide, index, order.outputs.slides.length, true)}</div>
            <div class="slide-thumb__meta"><b>${esc(slide.title)}</b><span>${String(index + 1).padStart(2, '0')} / ${String(order.outputs.slides.length).padStart(2, '0')}</span></div>
          </button>
        `).join('')}
      </div>
      <div class="notice" style="margin-top:16px;">${icon('info', 14)} 点击任意页进入放映预览。课件页与教案例句共用编号；任何共用例句的修改都会进入待复核。</div>
    `;
  }

  function renderSlide(slide, index, total, thumb = false) {
    const cover = slide.kind === 'cover';
    return `
      <div class="slide ${cover ? 'slide--cover' : ''} ${thumb ? 'slide--thumb' : ''}">
        <div class="slide__eyebrow">${esc(slide.eyebrow || '')}</div>
        <div class="slide__title">${esc(slide.title)}</div>
        ${cover ? `
          ${slide.subtitle ? `<div class="slide__subtitle">${esc(slide.subtitle)}</div>` : ''}
          ${slide.lines && slide.lines[0] ? `<div class="slide__cover-line">${rich(slide.lines[0].jp)}</div>` : ''}
        ` : slide.columns ? `
          <div class="slide__columns">
            ${slide.columns.map((col) => `
              <div class="slide__col">
                <h4>${esc(col.head)}</h4>
                <div class="form">${esc(col.form)}</div>
                <ul>${col.points.map((point) => `<li>${esc(point)}</li>`).join('')}</ul>
                <div class="ex">${rich(col.example)}</div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="slide__lines">
            ${(slide.lines || []).map((line) => `
              <div class="slide__line">
                <div>
                  <div class="slide__jp">${line.flag === 'style' ? `<mark class="flag">${rich(line.jp)}</mark>` : rich(line.jp)}</div>
                  ${line.zh ? `<div class="slide__zh">${esc(line.zh)}</div>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
          ${slide.note ? `<div class="slide__note">${esc(slide.note)}</div>` : ''}
        `}
        <div class="slide__foot"><span>ことば帖 · ${esc(slide.eyebrow ? slide.eyebrow.split(' / ')[0] : 'LESSON')}</span><span>${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span></div>
      </div>
    `;
  }

  function consistencyRows(order) {
    const lesson = order.outputs.lesson;
    const styleIssue = order.issues.find((issue) => issue.id === 'lesson-style');
    const refCount = lesson.examples.filter((example) => !!example.ref).length;
    return [
      { k: '教学目标 ↔ 课件目标', v: '一致', note: `${lesson.objectives.length} 条目标均出现在第 2 页`, ok: true },
      { k: '例句来源定位', v: `${refCount} / ${lesson.examples.length}`, note: '原创例句已单独标记，不冒充来源', ok: true },
      {
        k: '教案 ↔ 课件语体',
        v: styleIssue && styleIssue.status === 'open' ? '1 处差异' : '一致',
        note: styleIssue && styleIssue.status === 'open'
          ? (order.level === 'N4' ? '第 4 页「〜ちゃいました」与教案不一致' : '第 4 页「忘れ物しないように」缺少助词「を」')
          : (order.level === 'N4' ? '已统一为「〜てしまいました」' : '已统一补出助词「を」'),
        ok: !(styleIssue && styleIssue.status === 'open')
      },
      { k: '活动时长', v: `${sumMinutes(lesson.activities)} / ${lesson.duration} 分`, note: '与已确认计划一致', ok: sumMinutes(lesson.activities) === lesson.duration },
      { k: '对象编号', v: `${lesson.activities.length} / ${lesson.examples.length}`, note: '活动、例句与目标可追溯', ok: true }
    ];
  }

  function renderChecklist(order) {
    const rows = consistencyRows(order);
    const lesson = order.outputs.lesson;
    return `
      <div class="panel panel--paper">
        <div class="panel__head"><h3>一致性清单</h3><span class="mono tiny muted">${rows.filter((row) => row.ok).length} / ${rows.length} PASS</span></div>
        <div class="panel__body">
          <table class="consistency-table">
            <thead><tr><th>检查项</th><th>结果</th><th>说明</th></tr></thead>
            <tbody>
              ${rows.map((row) => `
                <tr>
                  <td>${esc(row.k)}</td>
                  <td><span class="chip ${row.ok ? 'chip--green' : 'chip--red'}">${esc(row.v)}</span></td>
                  <td class="muted">${esc(row.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="panel panel--paper" style="margin-top:16px;">
        <div class="panel__head"><h3>引用覆盖</h3><span class="mono tiny muted">SOURCE MAP</span></div>
        <div class="panel__body">
          ${lesson.examples.map((example, index) => `
            <div class="info-row">
              <span class="k">例句 ${String(index + 1).padStart(2, '0')}${example.type === 'original' ? ' · 原创' : ''}</span>
              <span class="v">${example.ref ? `<button class="cite" data-action="open-source" data-order="${order.id}" data-ref="${example.ref}" data-quote="${esc(example.quote || '')}">${example.ref}</button>` : '无来源（已标记）'}</span>
            </div>
          `).join('')}
          <div class="source-footnote" style="margin-top:12px;">来源支撑的例句保留段落锚点；原创例句标为原创并关联用法与教学目标。正式交付前由教师逐条核对。</div>
        </div>
      </div>
    `;
  }

  function renderStudentPaper(order) {
    const quiz = order.outputs.quiz;
    const choice = quiz.questions.filter((q) => q.type === 'choice');
    const fill = quiz.questions.filter((q) => q.type === 'fill');
    return `
      <article class="lesson-doc" id="student-paper">
        <div class="doc-cover">
          <div class="doc-cover__kicker">STUDENT PAPER · ${esc(order.code)} · 学生用</div>
          <h2>${esc(quiz.title)}</h2>
          <div class="doc-cover__sub"><span>${esc(quiz.levelLabel)}</span><span>${quiz.count} 题</span><span>${esc(quiz.grammar)}</span></div>
          <div class="doc-meta">
            <span>姓名：________________</span>
            <span>班级：____________</span>
            <span>日期：____________</span>
          </div>
        </div>
        <div class="notice" style="margin-bottom:18px;">${icon('info', 14)} 本文件为课堂形成性练习，不含答案、解析或来源批注。</div>
        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">一</span><h3>单项选择</h3></div>
          <p class="quiz-instructions">${esc(quiz.instructions.choice)}</p>
          ${choice.map((q) => renderQuestion(q, order, false)).join('')}
        </section>
        <section class="doc-section">
          <div class="doc-section__head"><span class="doc-section__num">二</span><h3>受控填空</h3></div>
          <p class="quiz-instructions">${esc(quiz.instructions.fill)}</p>
          ${fill.map((q) => renderQuestion(q, order, false)).join('')}
        </section>
        <div class="source-footnote" style="border-top:1px solid var(--line);padding-top:10px;margin-top:24px;">学生用件 · 本文件不含答案与解析 · 教师确认版本 v${order.versions.length}</div>
      </article>
    `;
  }

  function renderQuestion(q, order, withAnswer) {
    const locate = state.ui.locate && state.ui.locate.orderId === order.id && state.ui.locate.issueId === 'quiz-q4' && q.id === 'm4';
    return `
      <div class="question ${locate ? 'is-located' : ''}" data-q="${q.id}" ${locate ? 'data-locate="quiz-q4"' : ''}>
        <div class="question__head">
          <span class="question__no">${String(q.no).padStart(2, '0')}</span>
          <span class="question__stem">${rich(q.stem)}</span>
          <span class="chip chip--mono">${q.type === 'choice' ? '選択' : '填空'}</span>
        </div>
        ${q.type === 'choice' ? `
          <div class="options">
            ${q.options.map((option, index) => `
              <div class="option ${withAnswer && index === q.answerIndex ? 'is-correct' : ''}">
                <span class="option__letter">${String.fromCharCode(65 + index)}</span>
                <span>${rich(option)}</span>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="answer-line">答案：<span class="fill-line"></span></div>
        `}
        ${withAnswer ? `
          <div class="answer-box">
            <div class="answer-box__row"><span class="k">答案</span><span class="v">${esc(answerOf(q))}</span></div>
            <div class="answer-box__row"><span class="k">解析</span><span class="v">${esc(q.explanation)}</span></div>
            <div class="answer-box__row"><span class="k">目标</span><span class="v">${esc(q.target)}</span></div>
            <div class="answer-box__row"><span class="k">来源</span><span class="v">${q.ref ? `<button class="cite" data-action="open-source" data-order="${order.id}" data-ref="${q.ref}" data-quote="${esc(q.sourceQuote || '')}">${q.ref}</button>` : '原创 / 规则型题目'}</span></div>
          </div>
        ` : ''}
        ${!withAnswer && q.flagged === 'ambiguous' ? '' : ''}
      </div>
    `;
  }

  function renderTeacherKey(order) {
    const quiz = order.outputs.quiz;
    const q4Issue = order.issues.find((issue) => issue.id === 'quiz-q4');
    return `
      <article class="lesson-doc" id="teacher-key">
        <div class="doc-cover">
          <div class="doc-cover__kicker">TEACHER KEY · ${esc(order.code)} · 教师用</div>
          <h2>${esc(quiz.title)}</h2>
          <div class="doc-cover__sub"><span>${esc(quiz.levelLabel)}</span><span>${quiz.count} 题</span><span>${esc(quiz.grammar)}</span></div>
          <div class="doc-meta"><span>教师：林 巳月</span><span>版本：v${order.versions.length}</span><span>${fmtDate(order.updatedAt)}</span></div>
        </div>
        <div class="notice" style="margin-bottom:18px;">${icon('key', 14)} 教师用件包含答案、解析与来源定位，不随学生题纸发放。</div>
        ${quiz.questions.map((q) => renderQuestion(q, order, true)).join('')}
        ${q4Issue && q4Issue.status === 'open' ? `<div class="notice notice--red" style="margin-top:14px;" data-locate="quiz-q4">${icon('alert', 14)} 第 4 题存在多解，尚未通过 S1 检查；确认前无法导出。</div>` : ''}
        <div class="source-footnote" style="border-top:1px solid var(--line);padding-top:10px;margin-top:24px;">每题保留目标、唯一答案、解析与来源/原创依据。教师确认后版本冻结。</div>
      </article>
    `;
  }

  function renderQuestionMap(order) {
    const quiz = order.outputs.quiz;
    const q4Issue = order.issues.find((issue) => issue.id === 'quiz-q4');
    return `
      <div class="panel panel--paper">
        <div class="panel__head"><h3>题号 · 目标 · 答案 · 来源</h3><span class="mono tiny muted">${quiz.questions.length} 题</span></div>
        <div class="panel__body">
          <table class="consistency-table">
            <thead><tr><th>#</th><th>题型</th><th>目标</th><th>答案</th><th>来源</th><th>状态</th></tr></thead>
            <tbody>
              ${quiz.questions.map((q) => {
                const bad = q.id === 'm4' && q4Issue && q4Issue.status === 'open';
                return `
                  <tr>
                    <td class="mono">${String(q.no).padStart(2, '0')}</td>
                    <td>${q.type === 'choice' ? '选择' : '填空'}</td>
                    <td>${esc(q.target)}</td>
                    <td class="mono tiny">${esc(answerOf(q))}</td>
                    <td>${q.ref ? `<button class="cite" data-action="open-source" data-order="${order.id}" data-ref="${q.ref}" data-quote="${esc(q.sourceQuote || '')}">${q.ref}</button>` : '原创'}</td>
                    <td>${bad ? '<span class="chip chip--red">S1 待修</span>' : '<span class="chip chip--green">OK</span>'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="panel panel--paper" style="margin-top:16px;">
        <div class="panel__head"><h3>答案隔离检查</h3><span class="chip ${order.outputs.quiz.meta.some((m) => m.key === 'answer_key') ? 'chip--red' : 'chip--green'}">${order.outputs.quiz.meta.some((m) => m.key === 'answer_key') ? '待修复' : '通过'}</span></div>
        <div class="panel__body">
          <div class="info-list">
            <div class="info-row"><span class="k">学生件正文</span><span class="v" style="color:var(--moss);">无答案</span></div>
            <div class="info-row"><span class="k">学生件批注 / 修订</span><span class="v" style="color:var(--moss);">无残留</span></div>
            <div class="info-row"><span class="k">学生件文档属性</span><span class="v" style="color:${order.outputs.quiz.meta.some((m) => m.key === 'answer_key') ? 'var(--vermilion)' : 'var(--moss)'};">${order.outputs.quiz.meta.some((m) => m.key === 'answer_key') ? 'answer_key 残留' : '已清除'}</span></div>
            <div class="info-row"><span class="k">教师件</span><span class="v">含答案与解析</span></div>
          </div>
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Side panels / quality
     ----------------------------------------------------------------------- */

  function renderLessonSide(order) {
    return `
      <div class="panel panel--paper">
        <div class="panel__head"><h3>来源卡</h3><span class="mono tiny muted">${order.source.paragraphs.length} 段</span></div>
        <div class="panel__body">
          <div class="source-card__title" style="font-size:12px;">${icon('folder', 14)} ${esc(order.source.title)}</div>
          <div class="source-footnote">${esc(order.source.format)} · ${order.source.chars.toLocaleString()} 字符 · 有效至 ${esc(order.source.rights.until)}</div>
          <div class="hstack" style="margin-top:10px;"><span class="chip chip--green">${icon('shield', 11)} 已授权</span><button class="btn btn--ghost btn--sm" data-action="go-sources" data-order="${order.id}">查看全文</button></div>
        </div>
      </div>
      <div class="panel panel--paper">
        <div class="panel__head"><h3>导出</h3><span class="mono tiny muted">DEMO</span></div>
        <div class="panel__body">
          <div class="vstack">
            <button class="btn btn--line btn--wide" data-action="export" data-kind="lesson" data-order="${order.id}" ${order.status === 'review' || order.status === 'generating' ? 'disabled' : ''}>${icon('download', 14)} 教案 .md</button>
            <button class="btn btn--line btn--wide" data-action="export" data-kind="slides" data-order="${order.id}" ${order.status === 'review' || order.status === 'generating' ? 'disabled' : ''}>${icon('presentation', 14)} 课件大纲 .md</button>
            <button class="btn btn--line btn--wide" data-action="print" data-kind="lesson" data-order="${order.id}">${icon('printer', 14)} 打印教案 / PDF</button>
            <button class="btn btn--ghost btn--wide" data-action="export-manifest" data-order="${order.id}">${icon('fileCheck', 14)} 导出交付清单</button>
          </div>
          <div class="source-footnote" style="margin-top:10px;">原型导出 Markdown；DOCX/PPTX 接口保留。打印可另存 PDF，用于核对版式。</div>
        </div>
      </div>
    `;
  }

  function renderQuizSide(order) {
    const quiz = order.outputs.quiz;
    const hasKey = quiz.meta.some((item) => item.key === 'answer_key');
    return `
      <div class="meta-inspector" data-locate="${state.ui.locate && state.ui.locate.issueId === 'quiz-meta-answers' ? 'quiz-meta-answers' : ''}">
        <div class="meta-inspector__head"><h4>学生件 · 文档属性</h4><span class="chip ${hasKey ? 'chip--red' : 'chip--green'}">${hasKey ? 'S0 残留' : '已检查'}</span></div>
        ${quiz.meta.map((item) => `<div class="meta-row ${item.bad ? 'is-bad' : ''}"><span>${esc(item.key)}</span><b>${esc(item.value)}</b></div>`).join('')}
      </div>
      <div class="panel panel--paper">
        <div class="panel__head"><h3>导出</h3><span class="mono tiny muted">DEMO</span></div>
        <div class="panel__body">
          <div class="vstack">
            <button class="btn btn--line btn--wide" data-action="export" data-kind="student" data-order="${order.id}" ${order.status === 'review' || order.status === 'generating' ? 'disabled' : ''}>${icon('download', 14)} 学生题纸 .md</button>
            <button class="btn btn--line btn--wide" data-action="export" data-kind="teacher" data-order="${order.id}" ${order.status === 'review' || order.status === 'generating' ? 'disabled' : ''}>${icon('key', 14)} 教师解析 .md</button>
            <button class="btn btn--line btn--wide" data-action="print" data-kind="student" data-order="${order.id}">${icon('printer', 14)} 打印学生题纸</button>
            <button class="btn btn--ghost btn--wide" data-action="export-manifest" data-order="${order.id}">${icon('fileCheck', 14)} 导出交付清单</button>
          </div>
          <div class="source-footnote" style="margin-top:10px;">导出前会再次检查学生件正文、批注与属性中的答案残留。</div>
        </div>
      </div>
    `;
  }

  function renderQualityGrid(order) {
    if (order.type === 'lesson') {
      const styleIssue = order.issues.find((issue) => issue.id === 'lesson-style');
      const refs = order.outputs.lesson.examples.filter((example) => example.ref).length;
      const gate = gateInfo(order);
      return `
        <div class="quality-grid">
          <div class="quality-item"><div class="k">来源定位</div><div class="v">${refs}<small> / ${order.outputs.lesson.examples.length}</small></div></div>
          <div class="quality-item"><div class="k">目标覆盖</div><div class="v">${order.outputs.lesson.objectives.length}<small> / ${order.outputs.lesson.objectives.length}</small></div></div>
          <div class="quality-item"><div class="k">语体一致</div><div class="v" style="color:${styleIssue && styleIssue.status === 'open' ? 'var(--vermilion)' : 'var(--moss)'};">${styleIssue && styleIssue.status === 'open' ? '待修' : '一致'}</div></div>
          <div class="quality-item"><div class="k">阻断项</div><div class="v" style="color:${gate.openCritical.length ? 'var(--vermilion)' : 'var(--moss)'};">${gate.openCritical.length}<small> 项</small></div></div>
        </div>
      `;
    }
    const gate = gateInfo(order);
    const hasKey = order.outputs.quiz.meta.some((item) => item.key === 'answer_key');
    const unique = order.issues.find((issue) => issue.id === 'quiz-q4');
    return `
      <div class="quality-grid">
        <div class="quality-item"><div class="k">题号—答案</div><div class="v">${order.outputs.quiz.questions.length}<small> / ${order.outputs.quiz.questions.length}</small></div></div>
        <div class="quality-item"><div class="k">答案唯一</div><div class="v" style="color:${unique && unique.status === 'open' ? 'var(--vermilion)' : 'var(--moss)'};">${unique && unique.status === 'open' ? '待修' : '通过'}</div></div>
        <div class="quality-item"><div class="k">学生件隔离</div><div class="v" style="color:${hasKey ? 'var(--vermilion)' : 'var(--moss)'};">${hasKey ? '属性残留' : '通过'}</div></div>
        <div class="quality-item"><div class="k">阻断项</div><div class="v" style="color:${gate.openCritical.length ? 'var(--vermilion)' : 'var(--moss)'};">${gate.openCritical.length}<small> 项</small></div></div>
      </div>
    `;
  }

  function renderReviewPanel(order) {
    const gate = gateInfo(order);
    return `
      <div class="review-panel">
        <div class="review-panel__head">
          <h3>检查与放行</h3>
          <span class="status" data-tone="${gate.blocked ? 'red' : order.review.confirmedAt ? 'green' : 'amber'}">${gate.blocked ? 'BLOCKED' : order.review.confirmedAt ? 'CONFIRMED' : 'READY'}</span>
        </div>
        <div class="gate ${gate.blocked ? 'is-blocked' : ''}">
          <div class="gate__row"><span>阻断项处理</span><b>${gate.done} / ${gate.total}</b></div>
          <div class="gate__bar"><i style="width:${gate.pct}%"></i></div>
          <div class="gate__hint">${gate.blocked ? `还有 ${gate.openCritical.length} 项 S0/S1 未解决；S0 不可手动放行。` : order.review.confirmedAt ? `已由 ${esc(order.review.confirmedBy)} 于 ${fmtDate(order.review.confirmedAt)} 确认。` : '无阻断项，可以教师确认当前版本。'}</div>
        </div>
        <div class="issues">
          ${order.issues.map((issue) => renderIssue(order, issue)).join('')}
        </div>
        <div class="review-foot">
          ${order.review.confirmedAt ? `
            <div class="hstack"><span class="seal seal--sm">認</span><div class="signoff-card__text"><strong>${esc(order.review.confirmedBy)}</strong>${fmtDate(order.review.confirmedAt)} 确认 v${order.versions.length}</div></div>
            <div class="review-foot__hint" style="margin-top:8px;">定稿后内容变化会使确认失效；当前版本只读。</div>
          ` : `
            <button class="btn btn--red btn--wide" data-action="confirm-order" data-order="${order.id}" ${gate.canConfirm ? '' : 'disabled'}>${icon('stamp', 15)} 教师确认当前版本</button>
            <div class="review-foot__hint" style="margin-top:8px;">${gate.canConfirm ? '确认后写入审核人、版本与时间。' : '修复全部 S0/S1 后才能确认。'}</div>
          `}
        </div>
      </div>
    `;
  }

  function renderIssue(order, issue) {
    const resolved = issue.status === 'resolved';
    const ignored = issue.status === 'ignored';
    return `
      <div class="issue issue--${issue.sev} ${resolved ? 'is-resolved' : ''} ${ignored ? 'is-ignored' : ''}">
        <div class="issue__top">
          <span class="issue__sev">${issue.sev}</span>
          <span class="issue__title">${esc(issue.title)}</span>
          ${resolved ? '<span class="issue__state">已修复</span>' : ignored ? '<span class="issue__state">已忽略</span>' : ''}
        </div>
        <div class="issue__detail">${esc(issue.detail)}</div>
        <div class="issue__actions">
          <button class="btn btn--ghost btn--sm" data-action="issue-locate" data-issue="${issue.id}" data-order="${order.id}">${icon('eye', 12)} 定位</button>
          ${!resolved && !ignored ? `<button class="btn btn--line btn--sm" data-action="issue-fix" data-issue="${issue.id}" data-order="${order.id}">${icon('check', 12)} ${issue.sev === 'S0' ? '清除并复验' : '采纳修订'}</button>` : ''}
          ${!resolved && !ignored && issue.sev === 'S2' ? `<button class="btn btn--ghost btn--sm" data-action="issue-ignore" data-issue="${issue.id}" data-order="${order.id}">忽略</button>` : ''}
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Review page / history
     ----------------------------------------------------------------------- */

  function renderReviewPage(order) {
    const gate = gateInfo(order);
    return `
      <div class="doc-layout">
        <div class="vstack" style="gap:16px;">
          <div class="panel panel--paper">
            <div class="panel__head"><h3>放行检查摘要</h3><span class="status" data-tone="${gate.blocked ? 'red' : 'green'}">${gate.blocked ? '待修复' : '可确认'}</span></div>
            <div class="panel__body">
              <div style="margin-bottom:14px;">
                ${renderQualityGrid(order)}
              </div>
              <div class="notice ${gate.blocked ? 'notice--red' : 'notice--green'}">
                ${icon(gate.blocked ? 'alert' : 'checkCircle', 14)}
                ${gate.blocked ? `S0/S1 未解决：${gate.openCritical.map((issue) => issue.sev).join(' / ')}。正式导出保持锁定。` : '所有 S0/S1 已处理。教师确认后会写入审核人、版本与时间；定稿后内容变化会使确认失效。'}
              </div>
            </div>
          </div>
          ${renderReviewPanel(order)}
          <div class="panel panel--paper">
            <div class="panel__head"><h3>检查口径</h3><span class="mono tiny muted">S0 / S1 / S2</span></div>
            <div class="panel__body">
              <div class="info-list">
                <div class="info-row"><span class="k"><span class="issue__sev" style="color:#fff;background:var(--vermilion-2);border:1px solid var(--vermilion-2);padding:1px 4px;font-family:var(--mono);font-size:8px;">S0</span> 严重</span><span class="v">答案泄漏、错误答案通过、伪造来源、个人信息外泄 · 不可放行</span></div>
                <div class="info-row"><span class="k"><span class="issue__sev" style="color:var(--vermilion-2);background:var(--vermilion-3);border:1px solid #e4bcb0;padding:1px 4px;font-family:var(--mono);font-size:8px;">S1</span> 实质</span><span class="v">多解、无解、语法错误、难度错配 · 修复后复检</span></div>
                <div class="info-row"><span class="k"><span class="issue__sev" style="color:#7f5b22;background:var(--gold-2);border:1px solid #e4d2ad;padding:1px 4px;font-family:var(--mono);font-size:8px;">S2</span> 建议</span><span class="v">表记、措辞、版式 · 可采纳或记录忽略</span></div>
              </div>
            </div>
          </div>
        </div>
        <aside class="doc-side">
          ${order.review.confirmedAt ? renderSignoffCard(order) : `
            <div class="panel panel--paper">
              <div class="panel__head"><h3>放行</h3><span class="seal seal--sm seal--ghost">認</span></div>
              <div class="panel__body">
                <p class="small muted" style="margin-bottom:12px;">教师确认需要核对来源定位、日语内容与学生件答案隔离。确认后当前版本只读。</p>
                <button class="btn btn--red btn--wide" data-action="confirm-order" data-order="${order.id}" ${gate.canConfirm ? '' : 'disabled'}>${icon('stamp', 15)} 教师确认当前版本</button>
                <div class="source-footnote" style="margin-top:10px;">${gate.canConfirm ? '确认操作会写入记录。' : '仍有阻断项，暂不可确认。'}</div>
              </div>
            </div>
          `}
          <div class="panel panel--paper">
            <div class="panel__head"><h3>版本</h3><span class="mono tiny muted">v${order.versions.length}</span></div>
            <div class="panel__body">
              <table class="version-table">
                <thead><tr><th>版本</th><th>说明</th><th>时间</th></tr></thead>
                <tbody>
                  ${order.versions.slice().reverse().map((version) => `
                    <tr><td class="mono">v${version.v}</td><td>${esc(version.label.replace(/^v\d+ · /, ''))}</td><td class="mono tiny muted">${fmtDate(version.at)}</td></tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  function renderSignoffCard(order) {
    return `
      <div class="signoff-card">
        <span class="seal seal--stamp">認</span>
        <div class="signoff-card__text">
          <strong>${esc(order.review.confirmedBy || '林 巳月')}</strong>
          ${fmtDate(order.review.confirmedAt)} 确认 v${order.versions.length}<br />
          ${esc(order.review.note || '已核对来源定位、日语内容与学生件答案隔离。')}
        </div>
      </div>
    `;
  }

  function renderHistory(order) {
    return `
      <div class="history">
        <div class="panel panel--paper">
          <div class="panel__head"><h3>操作与审核记录</h3><span class="mono tiny muted">${order.events.length} EVENTS</span></div>
          <div class="panel__body">
            <div class="timeline">
              ${order.events.map((event) => `
                <div class="timeline__item ${event.key ? 'is-key' : ''}">
                  <div class="timeline__time">${fmtDate(event.at)}</div>
                  <div class="timeline__title">${esc(event.title)}</div>
                  <div class="timeline__detail">${esc(event.detail || '')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="doc-layout">
          <div class="panel panel--paper">
            <div class="panel__head"><h3>版本</h3><span class="mono tiny muted">IMMUTABLE</span></div>
            <div class="panel__body">
              <table class="version-table">
                <thead><tr><th>版本</th><th>说明</th><th>操作人</th><th>时间</th></tr></thead>
                <tbody>
                  ${order.versions.slice().reverse().map((version) => `
                    <tr><td class="mono">v${version.v}</td><td>${esc(version.label.replace(/^v\d+ · /, ''))}</td><td>${esc(version.by)}</td><td class="mono tiny muted">${fmtDate(version.at)}</td></tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <aside class="doc-side">
            <div class="panel panel--paper">
              <div class="panel__head"><h3>交付</h3><span class="mono tiny muted">EXPORTS</span></div>
              <div class="panel__body">
                ${order.exports && order.exports.length ? order.exports.map((item) => `
                  <div class="info-row"><span class="k">${esc(item.kind === 'student' ? '学生题纸' : item.kind === 'teacher' ? '教师解析' : item.kind === 'lesson' ? '教案' : '课件大纲')}</span><span class="v mono tiny">${fmtDate(item.at)}</span></div>
                `).join('') : '<div class="empty-note">尚未导出。教师确认后开放。</div>'}
                <div class="source-footnote">下载到用户设备的文件由用户管理；撤权后在线链接失效，已下载文件需教师撤下。</div>
              </div>
            </div>
            <div class="panel panel--paper">
              <div class="panel__head"><h3>来源权利</h3><span class="seal seal--sm seal--ghost">権</span></div>
              <div class="panel__body">
                <div class="info-row"><span class="k">权利人</span><span class="v">${esc(order.source.rights.holder)}</span></div>
                <div class="info-row"><span class="k">用途</span><span class="v">${esc(order.source.rights.scope)}</span></div>
                <div class="info-row"><span class="k">有效期</span><span class="v">${esc(order.source.rights.until)}</span></div>
                <div class="info-row"><span class="k">版本</span><span class="v">source-v1</span></div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Generation
     ----------------------------------------------------------------------- */

  function renderGenerating(order) {
    const stage = Math.min(order.generationStage || 0, STAGES.length);
    const progress = Math.round((stage / STAGES.length) * 100);
    return `
      <div class="generating">
        <div class="generating__head">
          <div class="kicker">Agent run · ${esc(order.code)}</div>
          <h1>正在把课源整理成可复核的首版。</h1>
          <p>${dedent(order.type === 'lesson' ? '读取课源 → 对齐目标 → 起草教案与课件 → 建立引用 → 专业检查 → 整理交付件' : '读取课源 → 对齐目标 → 起草题面与解析 → 建立题号/答案映射 → 检查答案隔离 → 整理学生件与教师件')}</p>
        </div>
        <div class="generating__body">
          <div class="gen-timeline">
            ${STAGES.map((item, index) => {
              const done = index < stage;
              const active = index === stage;
              return `
                <div class="gen-stage ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}" data-gen-stage="${index}">
                  <span class="gen-stage__dot">${done ? '✓' : String(index + 1).padStart(2, '0')}</span>
                  <span>
                    <span class="gen-stage__title">${esc(item.label)}</span><br />
                    <span class="gen-stage__detail">${esc(item.detail)}</span>
                  </span>
                  <span class="gen-stage__state">${done ? 'DONE' : active ? 'WORKING' : 'WAIT'}</span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="gen-side">
            <div class="gen-progress">
              <div><div class="gen-progress__label">Progress</div><div class="gen-progress__num" id="gen-progress-num">${progress}<span style="font-size:15px;">%</span></div></div>
              <span class="seal seal--sm seal--ghost">生成</span>
            </div>
            <div class="gen-bar"><div class="gen-bar__fill" id="gen-bar-fill" style="width:${progress}%"></div></div>
            <div class="gen-log" id="gen-log">
              ${generationLog(order, stage)}
            </div>
            <div class="gen-note">生成过程可离开；回到工作单会继续。失败件保留已成功草稿，不把半成品当作正式交付。</div>
          </div>
        </div>
      </div>
    `;
  }

  function dedent(text) { return text; }

  function generationLog(order, stage) {
    const lines = [];
    lines.push(`<div><b>WO</b> ${esc(order.code)} · ${esc(order.title)}</div>`);
    lines.push(`<div><b>SOURCE</b> ${order.source.paragraphs.length} 段 · ${order.source.chars.toLocaleString()} 字符 · 已授权</div>`);
    for (let i = 0; i < stage; i += 1) {
      const item = STAGES[i];
      lines.push(`<div><b>OK</b> ${esc(item.label)} — ${esc(item.detail)}</div>`);
    }
    if (stage < STAGES.length) {
      lines.push(`<div><b>RUN</b> ${esc(STAGES[stage].label)} …</div>`);
    } else {
      lines.push(`<div><b>READY</b> 首版已生成，等待教师复核。</div>`);
    }
    return lines.join('');
  }

  function runGeneration(order) {
    if (state.ui.generatingId === order.id) return;
    state.ui.generatingId = order.id;
    const tick = () => {
      const current = getOrder(order.id);
      if (!current || current.status !== 'generating') {
        state.ui.generatingId = null;
        return;
      }
      if (current.generationStage >= STAGES.length) {
        completeGeneration(current);
        return;
      }
      current.generationStage += 1;
      save();
      updateGenerationDOM(current);
      if (current.generationStage >= STAGES.length) {
        setTimeout(() => completeGeneration(current), 450);
      } else {
        setTimeout(tick, 720);
      }
    };
    setTimeout(tick, 480);
  }

  function updateGenerationDOM(order) {
    const stage = Math.min(order.generationStage || 0, STAGES.length);
    const progress = Math.round((stage / STAGES.length) * 100);
    const num = document.getElementById('gen-progress-num');
    const fill = document.getElementById('gen-bar-fill');
    const log = document.getElementById('gen-log');
    if (num) num.innerHTML = `${progress}<span style="font-size:15px;">%</span>`;
    if (fill) fill.style.width = `${progress}%`;
    if (log) log.innerHTML = generationLog(order, stage);
    document.querySelectorAll('[data-gen-stage]').forEach((el) => {
      const index = Number(el.getAttribute('data-gen-stage'));
      el.classList.toggle('is-done', index < stage);
      el.classList.toggle('is-active', index === stage);
      const stateEl = el.querySelector('.gen-stage__state');
      if (stateEl) stateEl.textContent = index < stage ? 'DONE' : index === stage ? 'WORKING' : 'WAIT';
      const dot = el.querySelector('.gen-stage__dot');
      if (dot) dot.textContent = index < stage ? '✓' : String(index + 1).padStart(2, '0');
    });
  }

  function completeGeneration(order) {
    order.status = 'review';
    order.generationStage = STAGES.length;
    order.updatedAt = nowISO();
    const critical = order.issues.filter((issue) => issue.sev === 'S0' || issue.sev === 'S1').length;
    addEvent(order, '首版生成完成', critical ? `自动检查发现 ${critical} 项 S0/S1，等待教师复核` : '自动检查通过，等待教师复核', true);
    save();
    state.ui.generatingId = null;
    if (state.route.name === 'order' && state.route.id === order.id) {
      go(`#/order/${order.id}/outputs`);
    } else {
      render();
    }
    toast('首版已生成，等待复核', 'success');
  }

  /* -----------------------------------------------------------------------
     Overlays
     ----------------------------------------------------------------------- */

  function renderOverlays() {
    if (state.ui.slideshow) {
      modalRoot.innerHTML = renderSlideshow();
    } else if (state.ui.modal) {
      modalRoot.innerHTML = renderModal();
    } else {
      modalRoot.innerHTML = '';
    }
    drawerRoot.innerHTML = state.ui.drawer ? renderDrawer() : '';
    const focusTarget = modalRoot.querySelector('input:not([type="hidden"]), button:not([disabled])');
    if (state.ui.modal && focusTarget) setTimeout(() => focusTarget.focus(), 30);
  }

  function openModal(kind, data = {}) {
    state.ui.slideshow = null;
    state.ui.modal = { kind, data };
    renderOverlays();
  }
  function closeModal() {
    state.ui.modal = null;
    renderOverlays();
  }
  function openDrawer(data) {
    state.ui.drawer = data;
    renderOverlays();
  }
  function closeDrawer() {
    state.ui.drawer = null;
    renderOverlays();
  }

  function renderModal() {
    const { kind, data } = state.ui.modal;
    if (kind === 'about') return renderAboutModal();
    if (kind === 'signoff') return renderSignoffModal(data);
    if (kind === 'reset') return renderResetModal();
    return '';
  }

  function renderAboutModal() {
    return `
      <div class="overlay">
        <div class="modal modal--wide">
          <div class="modal__head">
            <div><h2>原型范围与限制</h2><p>ことば帖 · 日语专业工作 Agent / 静态交互原型 v0.1</p></div>
            <button class="btn btn--icon btn--ghost" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
          </div>
          <div class="modal__body">
            <div class="notice">${icon('info', 14)} 本原型根据 <strong>Japanese-Agent Research and PRD v0.2</strong> 与前端设计参考清单搭建，用于验证工作流、信息结构与视觉方向，不是可生产部署的软件。</div>
            <div class="section-gap">
              <h3 class="serif" style="font-size:18px;margin-bottom:8px;">已覆盖</h3>
              <div class="info-list">
                <div class="info-row"><span class="k">W-A 备课包</span><span class="v">授权课源 → 计划 → 教案/课件 → 一致性检查 → 教师确认 → 导出</span></div>
                <div class="info-row"><span class="k">W-B 形成性练习</span><span class="v">目标/题量 → 题型蓝图 → 学生题纸/教师解析 → 答案隔离 → 确认 → 导出</span></div>
                <div class="info-row"><span class="k">质量与状态</span><span class="v">S0 硬阻断、S1 修复复检、S2 可忽略；版本冻结与事件记录</span></div>
                <div class="info-row"><span class="k">数据</span><span class="v">全部自编样例；工作单保存在 localStorage</span></div>
              </div>
            </div>
            <div class="section-gap">
              <h3 class="serif" style="font-size:18px;margin-bottom:8px;">未接入（演示模拟）</h3>
              <ul style="font-size:12px;line-height:1.9;color:var(--ink-3);padding-left:1.3em;">
                <li>真实模型生成、文件解析（PDF/DOCX）、OCR、日语纠错与难度校准。</li>
                <li>DOCX/PPTX 文件生成；当前导出 Markdown，打印可另存 PDF。</li>
                <li>登录、租户隔离、机构权限、对象存储与审计后端。</li>
                <li>上传文件只读取 TXT/MD；PDF/DOCX 会载入示例文本，不解析真实内容。</li>
              </ul>
            </div>
            <div class="section-gap">
              <h3 class="serif" style="font-size:18px;margin-bottom:8px;">视觉方向</h3>
              <p class="small muted">和纸、墨、朱印与編集网格；参考 shadcn/ui 的组件结构、Motion 的高冲击微交互，以及 Magic UI / React Bits / Aceternity 的动效语言。未复制任何组件源码。</p>
            </div>
          </div>
          <div class="modal__foot">
            <span class="left">数据只存在此浏览器</span>
            <button class="btn btn--ink" data-action="close-modal">知道了</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSignoffModal(data) {
    const order = getOrder(data.orderId);
    if (!order) return '';
    const gate = gateInfo(order);
    const checked = !!data.checked;
    return `
      <div class="overlay">
        <div class="modal">
          <div class="modal__head">
            <div><h2>教师确认当前版本</h2><p>${esc(order.code)} · ${esc(order.title)}</p></div>
            <button class="btn btn--icon btn--ghost" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
          </div>
          <div class="modal__body">
            <div class="notice ${gate.blocked ? 'notice--red' : 'notice--green'}">
              ${icon(gate.blocked ? 'alert' : 'checkCircle', 14)}
              ${gate.blocked ? `仍有 ${gate.openCritical.length} 项 S0/S1 未解决，不能确认。` : 'S0 / S1 均已处理；确认后当前版本冻结，可导出交付件。'}
            </div>
            <div class="section-gap">
              <div class="info-list">
                <div class="info-row"><span class="k">任务</span><span class="v">${typeLabel(order.type)} · ${esc(order.levelLabel)}</span></div>
                <div class="info-row"><span class="k">课源</span><span class="v">${esc(order.source.title)} · ${order.source.paragraphs.length} 段</span></div>
                <div class="info-row"><span class="k">阻断项</span><span class="v">${gate.openCritical.length} 未解决 / ${gate.total} 总计</span></div>
                <div class="info-row"><span class="k">当前版本</span><span class="v">v${order.versions.length}</span></div>
              </div>
            </div>
            <div class="section-gap form-grid">
              <div class="field">
                <label for="signoff-name">确认人</label>
                <input class="input" id="signoff-name" value="${esc(data.name || '林 巳月')}" />
              </div>
              <div class="field">
                <label for="signoff-note">备注 <span class="field__hint">可空</span></label>
                <input class="input" id="signoff-note" value="${esc(data.note || '')}" placeholder="例：平行班可先用，课后回收题面。" />
              </div>
            </div>
            <div class="section-gap">
              <label class="checkline">
                <input type="checkbox" id="signoff-check" ${checked ? 'checked' : ''} />
                <span>我已核对<strong>来源定位、日语内容、目标与难度</strong>，并确认学生件不含答案或解析。</span>
              </label>
            </div>
          </div>
          <div class="modal__foot">
            <span class="left">确认会写入版本与记录</span>
            <button class="btn btn--ghost" data-action="close-modal">取消</button>
            <button class="btn btn--red" id="signoff-confirm" data-action="signoff-confirm" data-order="${order.id}" ${checked && !gate.blocked ? '' : 'disabled'}>${icon('stamp', 15)} 确认并冻结</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderResetModal() {
    return `
      <div class="overlay">
        <div class="modal">
          <div class="modal__head">
            <div><h2>重置演示数据？</h2><p>会删除当前浏览器内的所有工作单，恢复 3 张初始样例。</p></div>
            <button class="btn btn--icon btn--ghost" data-action="close-modal" aria-label="关闭">${icon('close', 16)}</button>
          </div>
          <div class="modal__body">
            <div class="notice notice--red">${icon('alert', 14)} 此操作不可撤销。仅影响 localStorage 中的演示数据。</div>
          </div>
          <div class="modal__foot">
            <button class="btn btn--ghost" data-action="close-modal">取消</button>
            <button class="btn btn--red" data-action="reset-confirm">${icon('refresh', 14)} 重置</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderDrawer() {
    const data = state.ui.drawer;
    const order = getOrder(data.orderId);
    if (!order) return '';
    const source = order.source;
    const para = source.paragraphs.find((item) => item.id === data.ref) || source.paragraphs[0];
    const quote = data.quote || '';
    return `
      <div class="drawer-backdrop" data-action="close-drawer"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-label="课源定位">
        <div class="drawer__head">
          <div><h2>${esc(source.title)}</h2><p>${esc(para.id)} · ${esc(source.format)}</p></div>
          <button class="btn btn--icon btn--ghost" data-action="close-drawer" aria-label="关闭">${icon('close', 16)}</button>
        </div>
        <div class="drawer__body">
          <div class="drawer__rights">
            <div><span>权利人</span><b>${esc(source.rights.holder)}</b></div>
            <div><span>用途</span><b>${esc(source.rights.scope)}</b></div>
            <div><span>有效期</span><b>${esc(source.rights.until)}</b></div>
            <div><span>状态</span><b style="color:var(--moss);">已授权</b></div>
          </div>
          <div class="quote-para">
            <span class="anchor">${para.id}</span><br />
            ${highlight(para.text, quote)}
          </div>
          ${quote ? `<div class="source-footnote">黄色高亮为当前引用句。定位为段级，正式实现需精确到句或页码。</div>` : ''}
          <div class="section-gap">
            <div class="mono tiny muted" style="margin-bottom:8px;">全部段落</div>
            ${source.paragraphs.map((item) => `
              <div class="source-para" style="padding-left:0;padding-right:0;">
                <span class="anchor">${item.id}</span>
                <span>${item.id === para.id ? highlight(item.text, quote) : esc(item.text)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </aside>
    `;
  }

  function highlight(text, quote) {
    let html = esc(text);
    if (quote) {
      const needle = esc(quote);
      if (html.includes(needle)) html = html.replace(needle, `<mark>${needle}</mark>`);
    }
    return html;
  }

  function renderSlideshow() {
    const { orderId, index } = state.ui.slideshow;
    const order = getOrder(orderId);
    if (!order || !order.outputs.slides) {
      state.ui.slideshow = null;
      return '';
    }
    const slides = order.outputs.slides;
    const safeIndex = Math.max(0, Math.min(index, slides.length - 1));
    return `
      <div class="slideshow-overlay ${langClass(order)}">
        <div class="slideshow-overlay__top">
          <span class="mono tiny">${esc(order.code)} · ${esc(order.title)}</span>
          <div class="hstack">
            <span class="mono tiny">${safeIndex + 1} / ${slides.length}</span>
            <button class="btn btn--icon btn--ghost" data-action="fullscreen-slide" aria-label="全屏">${icon('external', 16)}</button>
            <button class="btn btn--icon btn--ghost" data-action="close-slideshow" aria-label="关闭">${icon('close', 16)}</button>
          </div>
        </div>
        <div class="slideshow-overlay__stage">
          ${renderSlide(slides[safeIndex], safeIndex, slides.length)}
        </div>
        <div class="slideshow-overlay__bottom">
          <button class="btn btn--line" data-action="slide-prev" ${safeIndex === 0 ? 'disabled' : ''}>${icon('chevronLeft', 15)} 上一页</button>
          <button class="btn btn--line" data-action="slide-next" ${safeIndex === slides.length - 1 ? 'disabled' : ''}>下一页 ${icon('chevronRight', 15)}</button>
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
     Export / print
     ----------------------------------------------------------------------- */

  function downloadText(filename, text, mime = 'text/markdown;charset=utf-8') {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function lessonMarkdown(order) {
    const lesson = order.outputs.lesson;
    const lines = [];
    lines.push(`# ${lesson.title}`);
    lines.push('');
    lines.push(`> ${order.code} · ${lesson.levelLabel} · ${lesson.duration} 分钟 · v${order.versions.length}`);
    lines.push(`> 教师：林 巳月 · ${fmtDate(order.updatedAt)}`);
    lines.push('');
    lines.push('## 教学目标');
    lines.push('');
    lines.push(order.objective);
    lines.push('');
    lesson.objectives.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
    lines.push('## 教学流程');
    lines.push('');
    lines.push('| # | 活动 | 内容与产出 | 分钟 | 来源 |');
    lines.push('|---|---|---|---|---|');
    lesson.activities.forEach((activity, index) => {
      lines.push(`| ${index + 1} | ${activity.title} | ${activity.desc}（产出：${activity.output}） | ${activity.minutes} | ${activity.source} |`);
    });
    lines.push('');
    lines.push('## 例句');
    lines.push('');
    lesson.examples.forEach((example, index) => {
      lines.push(`${index + 1}. ${stripRuby(example.jp)} — ${example.zh}${example.ref ? `（来源 ${example.ref}）` : '（原创）'}`);
    });
    lines.push('');
    lines.push('## 出口检查');
    lines.push('');
    lesson.exitChecks.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
    lines.push('## 来源附录');
    lines.push('');
    lesson.source.paragraphs.forEach((para) => lines.push(`- [${para.id}] ${para.text}`));
    lines.push('');
    lines.push(`<!-- 导出：ことば帖原型 · ${fmtDate(nowISO())} -->`);
    return lines.join('\n');
  }

  function slidesMarkdown(order) {
    const lines = [`# ${order.title} · 课件大纲`, '', `> ${order.code} · v${order.versions.length}`, ''];
    order.outputs.slides.forEach((slide, index) => {
      lines.push(`## ${String(index + 1).padStart(2, '0')} ${slide.title}`);
      lines.push('');
      if (slide.subtitle) lines.push(slide.subtitle, '');
      if (slide.columns) {
        slide.columns.forEach((col) => {
          lines.push(`### ${col.head}`);
          lines.push(`形：${col.form}`);
          col.points.forEach((point) => lines.push(`- ${point}`));
          lines.push(`例：${stripRuby(col.example)}`, '');
        });
      }
      (slide.lines || []).forEach((line) => {
        lines.push(`- ${stripRuby(line.jp)}${line.zh ? ` — ${line.zh}` : ''}`);
      });
      if (slide.note) lines.push('', `注：${slide.note}`);
      lines.push('');
    });
    return lines.join('\n');
  }

  function studentMarkdown(order) {
    const quiz = order.outputs.quiz;
    const lines = [`# ${quiz.title}`, '', '姓名：________________　班级：____________　日期：____________', '', `> 学生用 · 不含答案 · ${order.code} · v${order.versions.length}`, ''];
    lines.push('## 一、单项选择', '', quiz.instructions.choice, '');
    quiz.questions.filter((q) => q.type === 'choice').forEach((q) => {
      lines.push(`${q.no}. ${stripRuby(q.stem)}`);
      q.options.forEach((option, index) => lines.push(`   ${String.fromCharCode(65 + index)}. ${stripRuby(option)}`));
      lines.push('');
    });
    lines.push('## 二、受控填空', '', quiz.instructions.fill, '');
    quiz.questions.filter((q) => q.type === 'fill').forEach((q) => {
      lines.push(`${q.no}. ${stripRuby(q.stem)}`);
      lines.push('');
    });
    lines.push('<!-- 学生用件，导出前已检查正文、批注与属性中的答案残留 -->');
    return lines.join('\n');
  }

  function teacherMarkdown(order) {
    const quiz = order.outputs.quiz;
    const lines = [`# ${quiz.title} · 教师解析`, '', `> 教师用 · ${order.code} · v${order.versions.length} · ${fmtDate(order.updatedAt)}`, ''];
    quiz.questions.forEach((q) => {
      lines.push(`## ${String(q.no).padStart(2, '0')} ${stripRuby(q.stem)}`);
      lines.push('');
      lines.push(`- 答案：${answerOf(q)}`);
      lines.push(`- 解析：${q.explanation}`);
      lines.push(`- 目标：${q.target}`);
      lines.push(`- 来源：${q.ref ? q.ref : '原创 / 规则型题目'}`);
      lines.push('');
    });
    lines.push('<!-- 教师用件，不随学生题纸发放 -->');
    return lines.join('\n');
  }

  function manifest(order) {
    return JSON.stringify({
      prototype: 'ことば帖 v0.1',
      workOrder: order.code,
      title: order.title,
      type: order.type,
      level: order.level,
      status: order.status,
      version: order.versions.length,
      source: {
        title: order.source.title,
        paragraphs: order.source.paragraphs.length,
        rights: order.source.rights
      },
      checks: order.issues.map((issue) => ({ id: issue.id, severity: issue.sev, status: issue.status, title: issue.title })),
      review: order.review,
      exports: order.exports,
      generatedAt: nowISO()
    }, null, 2);
  }

  function exportOrder(order, kind) {
    if (!['confirmed', 'exported'].includes(order.status)) {
      toast('需先完成教师确认', 'error');
      return;
    }
    let filename = '';
    if (kind === 'lesson') {
      filename = `${order.code}_lesson.md`;
      downloadText(filename, lessonMarkdown(order));
    } else if (kind === 'slides') {
      filename = `${order.code}_slides.md`;
      downloadText(filename, slidesMarkdown(order));
    } else if (kind === 'student') {
      filename = `${order.code}_student.md`;
      downloadText(filename, studentMarkdown(order));
    } else if (kind === 'teacher') {
      filename = `${order.code}_teacher.md`;
      downloadText(filename, teacherMarkdown(order));
    } else {
      return;
    }
    order.exports.push({ kind, filename, at: nowISO() });
    addEvent(order, `已导出${kind === 'student' ? '学生题纸' : kind === 'teacher' ? '教师解析' : kind === 'lesson' ? '教案' : '课件大纲'}`, filename, true);
    if (order.status === 'confirmed') order.status = 'exported';
    save();
    render();
    toast(`已导出 ${filename}`, 'success');
  }

  function exportManifest(order) {
    if (!['confirmed', 'exported'].includes(order.status)) {
      toast('需先完成教师确认', 'error');
      return;
    }
    const filename = `${order.code}_manifest.json`;
    downloadText(filename, manifest(order), 'application/json;charset=utf-8');
    order.exports.push({ kind: 'manifest', filename, at: nowISO() });
    addEvent(order, '已导出交付清单', filename);
    if (order.status === 'confirmed') order.status = 'exported';
    save();
    render();
    toast(`已导出 ${filename}`, 'success');
  }

  function printOrder(order, kind) {
    let content = '';
    let title = order.title;
    if (kind === 'lesson') content = renderLessonDoc(order);
    else if (kind === 'student') content = renderStudentPaper(order);
    else if (kind === 'teacher') content = renderTeacherKey(order);
    else if (kind === 'slides') {
      content = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">${order.outputs.slides.map((slide, index) => `<div style="border:1px solid #ccc;">${renderSlide(slide, index, order.outputs.slides.length)}</div>`).join('')}</div>`;
    }
    if (!content) return;
    const win = window.open('', '_blank');
    if (!win) {
      toast('浏览器阻止了打印窗口，请允许弹窗', 'error');
      return;
    }
    win.document.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${esc(title)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Zen+Old+Mincho:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>
        :root{--paper:#fff;--paper-3:#fff;--ink:#222;--ink-2:#333;--ink-3:#666;--ink-4:#999;--line:#ddd;--line-2:#eee;--vermilion:#b83a22;--moss:#4e6046;--gold:#a8803f;--vermilion-3:#f7ece8;--gold-2:#f7f0e2;}
        *{box-sizing:border-box}body{margin:0;padding:28px;background:#fff;color:#222;font-family:"Zen Kaku Gothic New","Noto Serif SC",serif;font-size:12px;line-height:1.7}
        .lesson-doc{max-width:820px;margin:0 auto;padding:0;border:0;box-shadow:none;background:#fff;font-family:"Zen Old Mincho","Noto Serif SC",serif}
        .doc-cover{border-bottom:2px solid #222;padding-bottom:16px;margin-bottom:22px}
        .doc-cover__kicker{font-family:monospace;font-size:8px;letter-spacing:.12em;color:#b83a22}
        .doc-cover h2{font-size:30px;line-height:1.25;margin:6px 0}
        .doc-cover__sub{font-size:11px;color:#666;display:flex;gap:14px;flex-wrap:wrap}
        .doc-meta{display:flex;justify-content:space-between;gap:10px;border-top:1px solid #ddd;margin-top:10px;padding-top:7px;font-family:monospace;font-size:8px;color:#999}
        .doc-section{margin-top:22px}.doc-section__head{display:flex;align-items:baseline;gap:8px;border-bottom:1px solid #bbb;padding-bottom:5px;margin-bottom:10px}
        .doc-section__num{font-family:monospace;font-size:8px;color:#b83a22}.doc-section h3{font-size:15px;margin:0}
        .goal-box{border:1px solid #ddd;border-left:3px solid #b83a22;background:#faf7f0;padding:10px 12px;font-size:12px}
        .keypoints{display:grid;gap:5px}.keypoint{display:grid;grid-template-columns:18px 1fr;gap:6px;font-size:11px}
        .keypoint span:first-child{font-family:monospace;font-size:8px;color:#b83a22}
        .activity-table,.consistency-table{width:100%;border-collapse:collapse;font-size:10px}
        .activity-table th,.consistency-table th{text-align:left;font-family:monospace;font-size:7px;color:#888;font-weight:400;border-bottom:1px solid #222;padding:5px}
        .activity-table td,.consistency-table td{border-bottom:1px dotted #ddd;padding:6px;vertical-align:top}
        .example{border:1px solid #eee;background:#fcfaf5;padding:8px 10px;margin-bottom:6px;display:grid;grid-template-columns:18px 1fr auto;gap:8px}
        .example__num{font-family:monospace;font-size:8px;color:#999}.example__jp{font-size:12px;line-height:1.7}.example__zh{font-size:10px;color:#666}
        .example__tag{font-size:8px;color:#b83a22;text-align:right}.example mark.flag{background:#f6dfb6}
        ruby rt{font-size:.5em;color:#666}
        .source-para{display:grid;grid-template-columns:28px 1fr;gap:8px;padding:7px 0;border-bottom:1px dotted #ddd;font-size:11px}
        .source-para .anchor{font-family:monospace;font-size:8px;color:#b83a22}
        .cite{border:0;background:none;color:#b83a22;font-family:monospace;font-size:8px;padding:0}
        .question{border-bottom:1px dotted #ddd;padding:8px 0;break-inside:avoid}
        .question__head{display:flex;gap:8px;align-items:flex-start;font-size:11px}.question__no{font-family:monospace;color:#b83a22;font-size:9px}
        .question__stem{flex:1}.options{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;margin:5px 0 0 22px;font-size:10px}
        .option{display:flex;gap:5px}.option__letter{font-family:monospace;color:#888}.option.is-correct{background:#f1f5ed;font-weight:500}
        .answer-line{margin:6px 0 0 22px;font-size:10px}.fill-line{display:inline-block;width:120px;border-bottom:1px solid #222}
        .answer-box{margin:6px 0 0 22px;border:1px solid #ddd;background:#faf7f0;padding:6px 8px;font-size:9px;display:grid;gap:2px}
        .answer-box__row{display:grid;grid-template-columns:42px 1fr;gap:6px}.answer-box .k{color:#888;font-family:monospace;font-size:8px}
        .notice{border:1px solid #ddd;border-left:3px solid #a8803f;background:#faf5e9;padding:8px 10px;font-size:10px}
        .notice--red{border-left-color:#b83a22;background:#fbf1ed}.notice--green{border-left-color:#4e6046;background:#f1f5ed}
        .chip{border:1px solid #ddd;padding:1px 5px;font-size:8px;font-family:monospace}
        .chip--green{border-color:#c8d2bf;background:#f1f5ed;color:#4e6046}.chip--red{border-color:#e2b8ac;background:#f7ece8;color:#8f2715}
        .quiz-instructions{font-size:10px;color:#666;margin-bottom:6px}
        .slide{width:100%;aspect-ratio:16/9;padding:6%;border:1px solid #ccc;background:#fff;position:relative;overflow:hidden}
        .slide--cover{background:#222;color:#f6efe2}.slide__eyebrow{font-family:monospace;font-size:8px;color:#b83a22;letter-spacing:.12em}
        .slide__title{font-size:24px;margin-top:6px;font-family:"Zen Old Mincho",serif}.slide__lines{margin-top:10px}.slide__line{margin-bottom:8px}
        .slide__jp{font-size:13px}.slide__zh{font-size:9px;color:#666}.slide__note{font-size:9px;color:#666;margin-top:8px}
        .slide__columns{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px}.slide__col h4{font-size:14px;margin:0}
        .slide__col .form{font-family:monospace;font-size:8px;color:#b83a22}.slide__col ul{font-size:9px;padding-left:14px}
        .slide__foot{position:absolute;bottom:4%;left:6%;right:6%;display:flex;justify-content:space-between;font-family:monospace;font-size:7px;color:#999}
        @page{size:A4;margin:16mm}
      </style></head><body>${content}</body></html>`);
    win.document.close();
    setTimeout(() => { win.focus(); win.print(); }, 450);
    addEvent(order, `打印/另存：${kind === 'student' ? '学生题纸' : kind === 'teacher' ? '教师解析' : kind === 'lesson' ? '教案' : '课件'}`, '浏览器打印对话框', false);
    save();
    toast('已打开打印窗口，可另存为 PDF');
  }

  /* -----------------------------------------------------------------------
     Actions
     ----------------------------------------------------------------------- */

  function toast(message, kind = 'default') {
    const ico = kind === 'error' ? icon('alert', 15) : kind === 'success' ? icon('checkCircle', 15) : icon('info', 15);
    toastRoot.innerHTML = `<div class="toast">${ico}<span>${esc(message)}</span></div>`;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { toastRoot.innerHTML = ''; }, 3400);
  }

  function orderFromTarget(target) {
    const id = target.getAttribute('data-order') || (state.route.name === 'order' ? state.route.id : null);
    return id ? getOrder(id) : null;
  }

  function locateIssue(order, issue) {
    let file = null;
    if (issue.id === 'lesson-style') file = 'slides';
    if (issue.id === 'quiz-meta-answers') file = 'student';
    if (issue.id === 'quiz-q4') file = 'teacher';
    if (issue.id === 'lesson-okuri') file = 'lesson';
    if (file) state.ui.file[order.id] = file;
    state.ui.locate = { orderId: order.id, issueId: issue.id, at: Date.now() };
    if (state.route.name !== 'order' || state.route.id !== order.id || state.route.panel !== 'outputs') {
      go(`#/order/${order.id}/outputs`);
    } else {
      render();
    }
    setTimeout(() => {
      const el = document.querySelector(`[data-locate="${issue.id}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('is-located');
        setTimeout(() => el.classList.remove('is-located'), 1800);
      }
    }, 120);
    toast(`已定位：${issue.title}`);
  }

  function handleAction(action, target) {
    const order = orderFromTarget(target);
    switch (action) {
      case 'new-order':
        initWizard();
        go('#/new');
        break;
      case 'open-about':
        openModal('about');
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'close-drawer':
        closeDrawer();
        break;
      case 'close-slideshow':
        state.ui.slideshow = null;
        renderOverlays();
        break;
      case 'reset-demo':
        openModal('reset');
        break;
      case 'reset-confirm':
        resetDemo();
        break;

      case 'wizard-type': {
        const w = state.wizard;
        if (!w) return;
        w.type = target.getAttribute('data-type');
        syncWizardTemplate();
        render();
        break;
      }
      case 'wizard-level': {
        const w = state.wizard;
        if (!w) return;
        w.level = target.getAttribute('data-level');
        syncWizardTemplate();
        render();
        break;
      }
      case 'wizard-next': {
        const w = state.wizard;
        if (!w) return;
        if (w.step === 1) {
          if (validateStep1()) { w.step = 2; render(); }
        } else if (w.step === 2) {
          if (prepareSource()) { w.step = 3; ensurePlan(); render(); }
        } else if (w.step === 3) {
          createFromWizard();
        }
        break;
      }
      case 'wizard-back': {
        const w = state.wizard;
        if (!w) return;
        w.step = Math.max(1, w.step - 1);
        render();
        break;
      }
      case 'wizard-sample': {
        const w = state.wizard;
        if (!w) return;
        const template = templates[w.type][w.level];
        w.sourceTitle = template.source.title;
        w.sourceText = template.source.paragraphs.map((para) => para.text).join('\n\n');
        w.errors = {};
        render();
        break;
      }
      case 'wizard-upload':
        document.getElementById('source-file')?.click();
        break;
      case 'wizard-clear-source': {
        const w = state.wizard;
        if (!w) return;
        w.sourceText = '';
        w.errors = {};
        render();
        break;
      }
      case 'wizard-rebalance': {
        const w = state.wizard;
        if (!w || !w.plan) return;
        const template = templates[w.type][w.level];
        w.plan.activities = scaleActivities(template.activities, Number(w.duration));
        render();
        toast('已按目标时长重新配平');
        break;
      }
      case 'plan-minute':
        break;

      case 'file-tab': {
        if (!order) return;
        state.ui.file[order.id] = target.getAttribute('data-file');
        state.ui.locate = null;
        render();
        break;
      }
      case 'go-sources':
        if (!order) return;
        go(`#/order/${order.id}/sources`);
        break;

      case 'issue-fix': {
        if (!order) return;
        const issue = order.issues.find((item) => item.id === target.getAttribute('data-issue'));
        if (issue) fixIssue(order, issue);
        break;
      }
      case 'issue-ignore': {
        if (!order) return;
        const issue = order.issues.find((item) => item.id === target.getAttribute('data-issue'));
        if (issue) ignoreIssue(order, issue);
        break;
      }
      case 'issue-locate': {
        if (!order) return;
        const issue = order.issues.find((item) => item.id === target.getAttribute('data-issue'));
        if (issue) locateIssue(order, issue);
        break;
      }
      case 'confirm-order': {
        if (!order) return;
        const gate = gateInfo(order);
        if (!gate.canConfirm) {
          toast('仍有 S0/S1 未解决', 'error');
          return;
        }
        openModal('signoff', { orderId: order.id, name: '林 巳月', note: '', checked: false });
        break;
      }
      case 'signoff-confirm': {
        if (!order) return;
        const modalData = state.ui.modal?.data || {};
        if (!modalData.checked) {
          toast('请先勾选确认项', 'error');
          return;
        }
        const gate = gateInfo(order);
        if (!gate.canConfirm) {
          toast('仍有 S0/S1 未解决', 'error');
          return;
        }
        const name = modalData.name || '林 巳月';
        const note = modalData.note || '已核对来源定位、日语内容与学生件答案隔离。';
        order.status = 'confirmed';
        order.readOnly = true;
        order.review = { status: 'confirmed', confirmedBy: name, confirmedAt: nowISO(), note };
        order.versions.push({ v: order.versions.length + 1, label: `v${order.versions.length + 1} · 教师确认`, at: nowISO(), by: name });
        addEvent(order, '教师确认当前版本', `${name} · v${order.versions.length}`, true);
        save();
        closeModal();
        render();
        toast('已确认并冻结当前版本，导出已解锁', 'success');
        break;
      }
      case 'export': {
        if (!order) return;
        exportOrder(order, target.getAttribute('data-kind'));
        break;
      }
      case 'export-manifest': {
        if (!order) return;
        exportManifest(order);
        break;
      }
      case 'print': {
        if (!order) return;
        printOrder(order, target.getAttribute('data-kind'));
        break;
      }
      case 'open-source': {
        if (!order) return;
        openDrawer({ orderId: order.id, ref: target.getAttribute('data-ref'), quote: target.getAttribute('data-quote') || '' });
        break;
      }
      case 'open-slide': {
        if (!order) return;
        state.ui.slideshow = { orderId: order.id, index: Number(target.getAttribute('data-index')) || 0 };
        renderOverlays();
        break;
      }
      case 'slide-prev': {
        if (!state.ui.slideshow) return;
        state.ui.slideshow.index = Math.max(0, state.ui.slideshow.index - 1);
        renderOverlays();
        break;
      }
      case 'slide-next': {
        if (!state.ui.slideshow) return;
        const slideshowOrder = getOrder(state.ui.slideshow.orderId);
        const max = slideshowOrder ? slideshowOrder.outputs.slides.length - 1 : 0;
        state.ui.slideshow.index = Math.min(max, state.ui.slideshow.index + 1);
        renderOverlays();
        break;
      }
      case 'fullscreen-slide': {
        const stage = document.querySelector('.slideshow-overlay__stage');
        if (stage && stage.requestFullscreen) stage.requestFullscreen();
        break;
      }
      default:
        break;
    }
  }

  document.addEventListener('click', (event) => {
    if (event.target.classList && event.target.classList.contains('overlay')) {
      closeModal();
      return;
    }
    if (event.target.classList && event.target.classList.contains('drawer-backdrop')) {
      closeDrawer();
      return;
    }
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    if (action === 'plan-minute') return;
    if (target.tagName === 'A' && target.getAttribute('href')) event.preventDefault();
    handleAction(action, target);
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    const w = state.wizard;
    if (w) {
      if (target.id === 'wizard-title') { w.title = target.value; delete w.errors.title; }
      if (target.id === 'wizard-objective') { w.objective = target.value; delete w.errors.objective; }
      if (target.id === 'wizard-grammar') w.grammar = target.value;
      if (target.id === 'wizard-banned') w.banned = target.value;
      if (target.id === 'wizard-source-text') {
        w.sourceText = target.value;
        const count = document.getElementById('source-count');
        if (count) {
          count.textContent = `${w.sourceText.length.toLocaleString()} / 20,000 字符`;
          count.classList.toggle('is-bad', w.sourceText.length > 20000);
        }
        const preview = document.getElementById('source-preview');
        if (preview) preview.innerHTML = renderSourcePreview(w.sourceText, w.sourceTitle);
      }
      if (target.id === 'rights-holder') w.rightsHolder = target.value;
      if (target.id === 'rights-scope') w.rightsScope = target.value;
      if (target.id === 'rights-until') w.rightsUntil = target.value;
      if (target.dataset.action === 'plan-minute') {
        const index = Number(target.getAttribute('data-index'));
        const value = Math.max(1, Number(target.value) || 1);
        if (w.plan && w.plan.activities[index]) {
          w.plan.activities[index].minutes = value;
          updatePlanTotalDOM();
        }
      }
    }
    if (target.id === 'signoff-name' && state.ui.modal) state.ui.modal.data.name = target.value;
    if (target.id === 'signoff-note' && state.ui.modal) state.ui.modal.data.note = target.value;
  });

  function updatePlanTotalDOM() {
    const w = state.wizard;
    if (!w || !w.plan || w.type !== 'lesson') return;
    const total = sumMinutes(w.plan.activities);
    const totalEl = document.getElementById('plan-total');
    const bar = document.getElementById('plan-total-bar');
    const btn = document.getElementById('wizard-generate');
    if (totalEl) totalEl.textContent = total;
    if (bar) {
      bar.classList.toggle('is-ok', total === Number(w.duration));
      bar.classList.toggle('is-bad', total !== Number(w.duration));
    }
    if (btn) btn.disabled = !(w.planConfirmed && total === Number(w.duration));
  }

  document.addEventListener('change', async (event) => {
    const target = event.target;
    const w = state.wizard;
    if (target.id === 'source-file' && w) {
      const file = target.files && target.files[0];
      if (!file) return;
      const name = file.name || 'uploaded';
      const isText = /\.(txt|md)$/i.test(name);
      if (isText) {
        const text = await file.text();
        const template = templates[w.type][w.level];
        w.sourceText = text.trim() || template.source.paragraphs.map((para) => para.text).join('\n\n');
        w.sourceTitle = name;
        toast(`已读取 ${name}`);
      } else {
        const template = templates[w.type][w.level];
        w.sourceText = template.source.paragraphs.map((para) => para.text).join('\n\n');
        w.sourceTitle = `${name}（演示文本）`;
        toast('原型不解析 PDF/DOCX，已载入示例文本');
      }
      target.value = '';
      render();
      return;
    }
    if (target.id === 'signoff-check' && state.ui.modal) {
      state.ui.modal.data.checked = target.checked;
      const btn = document.getElementById('signoff-confirm');
      if (btn) btn.disabled = !target.checked;
      return;
    }
    if (!w) return;
    if (target.id === 'wizard-duration') { w.duration = Number(target.value); w.plan = null; w.planConfirmed = false; ensurePlan(); render(); return; }
    if (target.id === 'wizard-count') { w.count = Number(target.value); w.plan = null; w.planConfirmed = false; ensurePlan(); render(); return; }
    if (target.id === 'wizard-language') { w.language = target.value; return; }
    if (target.id === 'rights-confirm') { w.rightsConfirmed = target.checked; return; }
    if (target.id === 'plan-confirm') {
      w.planConfirmed = target.checked;
      const btn = document.getElementById('wizard-generate');
      const valid = w.type === 'lesson'
        ? sumMinutes(w.plan.activities) === Number(w.duration)
        : w.plan.blueprint.choice + w.plan.blueprint.fill === Number(w.count);
      if (btn) btn.disabled = !(target.checked && valid);
      return;
    }
    if (target.id === 'bp-choice' || target.id === 'bp-fill') {
      const choice = Math.max(1, Math.min(8, Number(document.getElementById('bp-choice').value) || 1));
      const fill = Math.max(0, Math.min(4, Number(document.getElementById('bp-fill').value) || 0));
      w.plan.blueprint = { choice, fill };
      w.plan.questions = selectQuestions(w.level, choice, fill);
      w.planConfirmed = false;
      render();
      return;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (state.ui.slideshow) {
      if (event.key === 'Escape') { state.ui.slideshow = null; renderOverlays(); }
      if (event.key === 'ArrowRight') {
        const order = getOrder(state.ui.slideshow.orderId);
        const max = order ? order.outputs.slides.length - 1 : 0;
        state.ui.slideshow.index = Math.min(max, state.ui.slideshow.index + 1);
        renderOverlays();
      }
      if (event.key === 'ArrowLeft') {
        state.ui.slideshow.index = Math.max(0, state.ui.slideshow.index - 1);
        renderOverlays();
      }
      return;
    }
    if (event.key === 'Escape') {
      if (state.ui.modal) closeModal();
      else if (state.ui.drawer) closeDrawer();
    }
  });

  /* -----------------------------------------------------------------------
     Cross-tab sync (prototype only; a real app would use a server)
     ----------------------------------------------------------------------- */

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const data = JSON.parse(event.newValue);
      if (data && data.version === 1 && Array.isArray(data.orders)) {
        state.orders = data.orders;
        render();
      }
    } catch (error) { /* ignore malformed writes */ }
  });

  /* -----------------------------------------------------------------------
     Start
     ----------------------------------------------------------------------- */

  boot();
})();
