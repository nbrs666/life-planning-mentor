// ============================================================
// 人生规划导师 — 行动方案生成引擎 v2
// 支持学生身份 · 原则展开 · 方案存档
// ============================================================

function generatePlan(userProfile) {
  const { age, education, industry, salary, fatigue, priority, identity, major } = userProfile;

  // ---- 1. 领域匹配 ----
  const domainSet = new Set();

  function addDomains(arr) { if (arr) arr.forEach(d => domainSet.add(d)); }

  if (identity === "student") {
    // 学生专属映射
    addDomains(studentDomainMap[major] || studentDomainMap["其他"]);
    addDomains(educationDomainMap[education] || []);
    addDomains(["学习方法", "习惯养成", "职业规划", "认知科学"]); // 所有学生通用
  } else {
    addDomains(industryDomainMap[industry] || []);
    addDomains(educationDomainMap[education] || []);
    addDomains(salaryDomainMap[salary] || []);
  }
  addDomains(priorityWeights[priority] || []);

  // 按优先级排序
  const priorityList = priorityWeights[priority] || [];
  const sortedDomains = Array.from(domainSet).sort((a, b) => {
    const ai = priorityList.indexOf(a), bi = priorityList.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return 0;
  });

  // ---- 2. 提取蒸馏知识 ----
  const matchedWisdom = [];
  for (const domain of sortedDomains) {
    if (wisdom[domain]) {
      matchedWisdom.push({ domain, ...wisdom[domain] });
    }
  }

  // ---- 3. 核心原则（含完整actions供展开） ----
  const principles = matchedWisdom.slice(0, 6).map(w => ({
    domain: w.domain,
    text: w.principle,
    source: w.books,
    actions: w.actions,
    mistake: w.mistake
  }));

  // ---- 4. 行动时间线 ----
  const allActions = [];
  for (const w of matchedWisdom) {
    for (const action of w.actions) {
      allActions.push({ domain: w.domain, action, id: `act_${allActions.length}` });
    }
  }

  const timeline = [
    { label: "本周开始", marker: "now", period: "立即", items: allActions.slice(0, 5) },
    { label: "第1-3个月", marker: "m3", period: "短期", items: allActions.slice(5, 10) },
    { label: "第3-6个月", marker: "m6", period: "中期", items: allActions.slice(10, 15) },
    { label: "第1年", marker: "y1", period: "长期", items: allActions.slice(15, 20) },
    { label: "第1-3年", marker: "y3", period: "愿景", items: allActions.slice(20, 25) }
  ];

  // 确保每个阶段至少有内容
  const fallbackItems = [
    { domain: "习惯养成", action: "建立每日反思习惯：睡前5分钟写下今天最重要的一个收获和一个改进点", id: "fallback_0" },
    { domain: "学习方法", action: "用费曼技巧检验学习效果——能否用大白话给外行讲清楚一个概念", id: "fallback_1" },
    { domain: "时间管理", action: "每天早上列出今天最重要的3件事，先完成它们再做其他", id: "fallback_2" }
  ];
  timeline.forEach((t, i) => {
    if (!t.items.length) t.items = [fallbackItems[i % 3]];
  });

  // ---- 5. 风险预警 ----
  const fatigueInfo = fatigueModifier[fatigue] || fatigueModifier["适中"];
  const risks = buildRiskAssessment(userProfile, matchedWisdom, fatigueInfo);

  // ---- 6. 每日微习惯 ----
  const habits = buildDailyHabits(userProfile);

  // ---- 7. 执行摘要 ----
  const summary = buildSummary(userProfile, matchedWisdom.length);

  // 生成唯一ID用于存档
  const planId = Date.now().toString(36);

  return { planId, summary, principles, timeline, risks, habits, totalDomains: Object.keys(wisdom).length };
}

function buildSummary(user, wisdomCount) {
  const { age, education, industry, salary, priority, identity, major } = user;

  const ageLabels = { "18-22": "探索期", "23-26": "深耕期", "27-30": "杠杆期" };
  const priorityLabels = { "搞钱": "搞钱", "成长": "成长", "平衡": "平衡", "转行": "转行", "迷茫": "走出迷茫" };

  const titles = {
    "搞钱": ["财富加速器", "收入跃迁计划", "资产构建路线图"],
    "成长": ["能力复利引擎", "T型人才进化论", "认知升级路线图"],
    "平衡": ["可持续成长系统", "人生多维平衡术", "长期主义者的节奏"],
    "转行": ["跨界转型路线图", "第二曲线启动计划", "赛道切换作战图"],
    "迷茫": ["方向探索指南针", "迷雾导航图", "自我发现之旅"]
  };
  const titlePool = titles[priority] || titles["成长"];
  const titleIdx = (wisdomCount + Object.values(ageLabels).indexOf(ageLabels[age] || "深耕期")) % titlePool.length;

  const subtitle = identity === "student"
    ? `🎒 在校学生 · ${major || ""} · ${education}`
    : `${education} · ${industry} · ${salary}`;

  const stageVal = identity === "student"
    ? (major ? major.substring(0, 4) : "学生")
    : (ageLabels[age] || "成长期");

  return {
    avatar: identity === "student" ? "🎒" : ["🎯","🚀","🧠","⚡","🔮"][Object.keys(titles).indexOf(priority) % 5],
    title: identity === "student" ? "学业&职业双轨计划" : titlePool[titleIdx],
    subtitle,
    stats: [
      { value: wisdomCount, label: "匹配领域" },
      { value: stageVal, label: identity === "student" ? "专业方向" : "人生阶段" },
      { value: getIntensityLabel(user.fatigue), label: "强度模式" },
      { value: priorityLabels[priority] || "成长", label: "首要目标" }
    ]
  };
}

function buildRiskAssessment(user, matchedWisdom, fatigueInfo) {
  const risks = [];
  const { age, education, industry, salary, fatigue, identity, major } = user;

  // 学生专属风险
  if (identity === "student") {
    risks.push({ icon: "🎓", title: "学业与职业脱节", desc: "最大的风险不是学得不够，而是学的东西和市场需要的不匹配。每学期至少做一次「市场校准」——看看招聘JD要求什么技能。" });
    risks.push({ icon: "⏳", title: "拖延决策窗口", desc: "学生时期的试错成本最低——现在尝试3个方向比毕业后再试要安全得多。每个寒暑假做一件和专业不完全一样的事。" });
    if (major === "文社科" || major === "艺术" || major === "其他") {
      risks.push({ icon: "💡", title: "附加硬技能", desc: `${major || "非技术"}背景建议搭配一项硬技能（数据分析/编程基础/数字营销），文理结合是最大的差异化优势。` });
    }
  }

  // 劳累风险
  if (fatigue === "996" || fatigue === "燃烧生命") {
    risks.push({ icon: "🔥", title: "精力透支预警", desc: fatigueInfo.tips[0] || "身体在透支未来。所有规划暂停——先恢复健康底线。" });
  } else if (fatigue === "较累") {
    risks.push({ icon: "⚠️", title: "精力边际预警", desc: "你正处于能量赤字边缘。优先读睡眠和运动相关原则，规划聚焦1-2个最关键领域。" });
  }

  if (identity !== "student") {
    // 职场风险
    if (education === "高中及以下" || education === "大专") {
      risks.push({ icon: "🎓", title: "学历天花板风险", desc: "通过「作品集+认证+人脉推荐」三件套绕过学历门槛。实战成果 > 学历。" });
    }
    if (salary === "3k以下" || salary === "3k-8k") {
      risks.push({ icon: "💰", title: "收入陷阱", desc: "月薪低于8k时，提升主业收入是第一优先级——学一门硬技能，跳槽是最快的涨薪方式。" });
    }
    if (industry === "制造业" || industry === "服务业") {
      risks.push({ icon: "🏭", title: "行业转型风险", desc: "传统行业正在被数字化重塑。用「行业经验+数字技能」做差异化定位，不要彻底转行。" });
    }
  }

  if (age === "27-30") {
    risks.push({ icon: "⏳", title: "时间窗口收窄", desc: "27-30岁是职业杠杆的黄金窗口。如果还在执行层面的岗位，未来3年必须向管理/产品/技术专家方向转型。" });
  }

  risks.push({ icon: "🔄", title: identity === "student" ? "单一技能风险" : "单一收入风险", desc: identity === "student" ? "只精通一个方向在快速变化的时代是危险的——培养一项和主专业互补的副技能。" : "无论收入多高，只有工资一个收入来源就是风险。从今天开始构建第二收入流。" });

  return risks.slice(0, 6);
}

function buildDailyHabits(user) {
  const { fatigue, identity } = user;
  const base = [
    { emoji: "📖", title: "深度阅读", desc: "每天读20页非碎片内容，纸书优先" },
    { emoji: "🏃", title: "身体投资", desc: "每天动30分钟，散步也算" },
    { emoji: "✍️", title: "每日输出", desc: "写300字：收获/思考/问题" },
    { emoji: "🧘", title: "正念暂停", desc: "每天3次深呼吸暂停" }
  ];

  if (identity === "student") {
    base[0].desc = "每天读30页，教材之外的「闲书」往往更有长期价值";
    base.push({ emoji: "🔗", title: "每周链接", desc: "每周认识一个不同专业/行业的人" });
  }

  if (fatigue === "996" || fatigue === "燃烧生命") {
    base[0].desc = "碎片时间听书，周末集中读1小时";
    base[1].desc = "每天必须保证7小时睡眠";
  }

  if (fatigue === "轻松") {
    base.push({ emoji: "🚀", title: "超额学习", desc: "每天多投入1小时在核心技能上" });
  }

  return base;
}

function getIntensityLabel(fatigue) {
  const map = { "轻松": "进取", "适中": "稳健", "较累": "克制", "996": "求生", "燃烧生命": "紧急" };
  return map[fatigue] || "稳健";
}