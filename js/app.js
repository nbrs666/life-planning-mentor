// ============================================================
// 人生规划导师 — 交互引擎 v2
// 身份切换 · localStorage · 进度追踪 · 原则展开 · 方案存档
// ============================================================

document.addEventListener("DOMContentLoaded", () => {

  initParticles();

  // ---- DOM refs ----
  const form = document.getElementById("planner-form");
  const btn = document.getElementById("generate-btn");
  const btnText = btn.querySelector(".btn-text");
  const btnLoading = btn.querySelector(".btn-loading");
  const resultSection = document.getElementById("result-section");
  const industryGroup = document.getElementById("industry-group");
  const majorGroup = document.getElementById("major-group");
  const salaryLabel = document.getElementById("salary-label");
  const fatigueLabel = document.getElementById("fatigue-label");
  const salarySelect = document.getElementById("salary");
  const industrySelect = document.getElementById("industry");
  const btnWorker = document.getElementById("btn-worker");
  const btnStudent = document.getElementById("btn-student");

  let currentIdentity = "worker";

  // ---- 身份切换 ----
  btnWorker.addEventListener("click", () => switchIdentity("worker"));
  btnStudent.addEventListener("click", () => switchIdentity("student"));

  function switchIdentity(identity) {
    currentIdentity = identity;
    btnWorker.classList.toggle("active", identity === "worker");
    btnStudent.classList.toggle("active", identity === "student");

    if (identity === "student") {
      industryGroup.style.display = "none";
      majorGroup.style.display = "";
      salaryLabel.textContent = "每月生活费";
      fatigueLabel.textContent = "学业强度";
      salarySelect.innerHTML = `
        <option value="" disabled selected>选择区间</option>
        <option value="1k以下">1k 以下</option>
        <option value="1k-2k">1k – 2k</option>
        <option value="2k-3k">2k – 3k</option>
        <option value="3k+">3k+</option>
      `;
      industrySelect.removeAttribute("required");
      document.getElementById("major").setAttribute("required", "");
    } else {
      industryGroup.style.display = "";
      majorGroup.style.display = "none";
      salaryLabel.textContent = "税前月薪";
      fatigueLabel.textContent = "工作强度";
      salarySelect.innerHTML = `
        <option value="" disabled selected>选择区间</option>
        <option value="3k以下">3k 以下</option>
        <option value="3k-8k">3k – 8k</option>
        <option value="8k-15k">8k – 15k</option>
        <option value="15k-30k">15k – 30k</option>
        <option value="30k+">30k+</option>
      `;
      industrySelect.setAttribute("required", "");
      document.getElementById("major").removeAttribute("required");
    }

    saveForm();
    restoreForm();
  }

  // ---- localStorage ----
  const STORAGE_KEY = "life_planner_v2";
  const PROGRESS_KEY = "life_planner_progress";
  const SAVED_KEY = "life_planner_saved";

  form.addEventListener("change", saveForm);

  function saveForm() {
    const data = { identity: currentIdentity };
    ["age","education","industry","major","salary","fatigue","priority"].forEach(id => {
      const el = document.getElementById(id);
      if (el) data[id] = el.value;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function restoreForm() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved) {
        if (saved.identity) switchIdentity(saved.identity);
        Object.keys(saved).forEach(id => {
          if (id === "identity") return;
          const el = document.getElementById(id);
          if (el && saved[id]) el.value = saved[id];
        });
      }
    } catch(e) {}
  }

  restoreForm();
  renderSavedPlans();

  // ---- 生成 ----
  form.addEventListener("submit", e => { e.preventDefault(); generate(); });
  btn.addEventListener("click", generate);

  function generate() {
    const profile = {
      age: document.getElementById("age").value,
      education: document.getElementById("education").value,
      industry: currentIdentity === "student" ? "学生" : document.getElementById("industry").value,
      major: currentIdentity === "student" ? document.getElementById("major").value : "",
      salary: document.getElementById("salary").value,
      fatigue: document.getElementById("fatigue").value,
      priority: document.getElementById("priority").value,
      identity: currentIdentity
    };

    const required = ["age","education","salary","fatigue","priority"];
    if (currentIdentity === "student") required.push("major");
    else required.push("industry");

    if (required.some(id => !profile[id])) {
      form.classList.add("shake");
      setTimeout(() => form.classList.remove("shake"), 600);
      toast("请填写完整后再生成 😊");
      return;
    }

    btn.classList.add("loading");
    btnText.style.display = "none";
    btnLoading.style.display = "flex";

    setTimeout(() => {
      const plan = generatePlan(profile);
      renderAll(plan, profile);

      btn.classList.remove("loading");
      btnText.style.display = "";
      btnLoading.style.display = "none";

      resultSection.classList.add("visible");
      resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 500);
  }

  // ---- 渲染 ----
  function renderAll(plan, profile) {
    renderSummary(plan.summary, plan);
    renderPrinciples(plan.principles);
    renderTimeline(plan.timeline, plan.planId);
    renderRisks(plan.risks);
    renderHabits(plan.habits);

    window._currentPlan = plan;
    window._currentProfile = profile;
  }

  function renderSummary(s, plan) {
    document.getElementById("summary-avatar").textContent = s.avatar;
    document.getElementById("summary-title").textContent = s.title;
    document.getElementById("summary-subtitle").textContent = s.subtitle;
    document.getElementById("summary-stats").innerHTML = s.stats.map(st =>
      `<div class="stat-item"><div class="stat-value">${st.value}</div><div class="stat-label">${st.label}</div></div>`
    ).join("");
    document.getElementById("save-plan-btn").onclick = () => savePlan(plan);
  }

  function renderPrinciples(principles) {
    document.getElementById("principles-grid").innerHTML = principles.map((p, i) =>
      `<div class="principle-card" style="animation-delay:${i*0.06}s" onclick="togglePrinciple(this)">
        <div class="principle-domain">${p.domain}</div>
        <div class="principle-text">${p.text}</div>
        <div class="principle-source">知识来源：${p.source}</div>
        <div class="principle-actions">
          <ul>${p.actions.map(a => `<li>${a}</li>`).join("")}</ul>
          ${p.mistake ? `<p style="margin-top:8px;font-size:0.8rem;color:var(--amber)">⚠️ 常见误区：${p.mistake}</p>` : ""}
        </div>
        <div class="principle-expand-hint">点击展开全部行动</div>
      </div>`
    ).join("");
  }

  function renderTimeline(timeline, planId) {
    // 从localStorage加载进度
    const progress = loadProgress(planId);
    let totalItems = 0, checkedItems = 0;
    timeline.forEach(t => { totalItems += t.items.length; });

    document.getElementById("timeline").innerHTML = timeline.map((t, i) => {
      const itemsHtml = t.items.map(item => {
        const isChecked = progress[item.id] || false;
        if (isChecked) checkedItems++;
        return `<li class="${isChecked ? 'checked' : ''}" data-item-id="${item.id}" data-plan-id="${planId}" onclick="toggleCheck(this)">
          <span class="timeline-check"></span>${item.action}
        </li>`;
      }).join("");

      return `<div class="timeline-item" style="animation-delay:${i*0.08}s">
        <div class="timeline-marker ${t.marker}">${["①","②","③","④","⑤"][i]}</div>
        <div class="timeline-content">
          <h4>${t.label}</h4>
          <ul>${itemsHtml}</ul>
          ${i === 0 ? `<div class="timeline-progress">
            <span>📊 总进度</span>
            <div class="progress-bar"><div class="progress-fill" style="width:${totalItems ? Math.round(checkedItems/totalItems*100) : 0}%"></div></div>
            <span>${checkedItems}/${totalItems}</span>
          </div>` : ""}
        </div>
      </div>`;
    }).join("");
  }

  function renderRisks(risks) {
    document.getElementById("risk-grid").innerHTML = risks.map(r =>
      `<div class="risk-card">
        <div class="risk-icon">${r.icon}</div>
        <div>
          <h4>${r.title}</h4>
          <p>${r.desc}</p>
        </div>
      </div>`
    ).join("");
  }

  function renderHabits(habits) {
    document.getElementById("habits-row").innerHTML = habits.map(h =>
      `<div class="habit-item">
        <div class="habit-emoji">${h.emoji}</div>
        <h4>${h.title}</h4>
        <p>${h.desc}</p>
      </div>`
    ).join("");
  }

  // ---- 原则卡片展开 ----
  window.togglePrinciple = function(el) {
    el.classList.toggle("expanded");
    const hint = el.querySelector(".principle-expand-hint");
    if (hint) hint.textContent = el.classList.contains("expanded") ? "点击收起" : "点击展开全部行动";
  };

  // ---- 时间线勾选 ----
  window.toggleCheck = function(el) {
    el.classList.toggle("checked");
    const itemId = el.dataset.itemId;
    const planId = el.dataset.planId;

    const progress = loadProgress(planId);
    progress[itemId] = el.classList.contains("checked");
    localStorage.setItem(PROGRESS_KEY + "_" + planId, JSON.stringify(progress));

    // 更新进度条
    updateProgressBar(planId);
  };

  function loadProgress(planId) {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY + "_" + planId)) || {}; }
    catch(e) { return {}; }
  }

  function updateProgressBar(planId) {
    const progress = loadProgress(planId);
    const allItems = document.querySelectorAll(`[data-plan-id="${planId}"]`);
    const total = allItems.length;
    const checked = Array.from(allItems).filter(el => el.classList.contains("checked")).length;
    const fill = document.querySelector(".progress-fill");
    const span = document.querySelector(".timeline-progress span:last-child");
    if (fill) fill.style.width = total ? Math.round(checked/total*100) + "%" : "0%";
    if (span) span.textContent = `${checked}/${total}`;
  }

  // ---- 方案保存 ----
  function savePlan(plan) {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(SAVED_KEY)) || []; }
    catch(e) {}

    // 去重（同标题不保存）
    if (saved.some(s => s.title === plan.summary.title && s.subtitle === plan.summary.subtitle)) {
      toast("这份方案已保存过了 📌");
      return;
    }

    if (saved.length >= 3) saved.shift(); // 最多3份

    saved.push({
      title: plan.summary.title,
      subtitle: plan.summary.subtitle,
      avatar: plan.summary.avatar,
      planId: plan.planId,
      profile: window._currentProfile,
      timestamp: new Date().toLocaleDateString("zh-CN")
    });

    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    renderSavedPlans();
    toast("✅ 方案已保存");
  }

  function renderSavedPlans() {
    const container = document.getElementById("saved-plans");
    const grid = document.getElementById("saved-grid");
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(SAVED_KEY)) || []; }
    catch(e) {}

    if (!saved.length) { container.style.display = "none"; return; }
    container.style.display = "";

    grid.innerHTML = saved.map((s, i) =>
      `<div class="saved-card" onclick="loadSavedPlan(${i})">
        <button class="saved-delete" onclick="event.stopPropagation();deleteSavedPlan(${i})">✕</button>
        <div style="font-size:1.4rem;margin-bottom:4px">${s.avatar}</div>
        <h4>${s.title}</h4>
        <div class="saved-meta">${s.subtitle}</div>
        <div class="saved-meta">${s.timestamp}</div>
      </div>`
    ).join("");
  }

  window.loadSavedPlan = function(index) {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(SAVED_KEY)) || []; }
    catch(e) {}
    if (!saved[index]) return;

    const s = saved[index];
    // 恢复表单
    if (s.profile) {
      switchIdentity(s.profile.identity || "worker");
      Object.keys(s.profile).forEach(id => {
        if (id === "identity" || id === "major") return;
        const el = document.getElementById(id);
        if (el && s.profile[id]) el.value = s.profile[id];
      });
      if (s.profile.major) {
        const mel = document.getElementById("major");
        if (mel) mel.value = s.profile.major;
      }
    }

    // 重新生成
    generate();
    toast("📂 已加载保存的方案");
  };

  window.deleteSavedPlan = function(index) {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(SAVED_KEY)) || []; }
    catch(e) {}
    saved.splice(index, 1);
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    renderSavedPlans();
    toast("🗑️ 方案已删除");
  };

  // ---- 按钮 ----
  document.getElementById("copy-btn").addEventListener("click", () => {
    const plan = window._currentPlan;
    const profile = window._currentProfile;
    if (!plan) return;

    let text = "🧭 人生规划导师 — 专属行动方案\n" + "═".repeat(42) + "\n\n";
    text += `📋 ${plan.summary.title}\n${plan.summary.subtitle}\n\n`;

    text += "🧬 核心原则\n" + "─".repeat(20) + "\n";
    plan.principles.forEach((p, i) => {
      text += `\n${i+1}. [${p.domain}] ${p.text}\n   来源：${p.source}\n`;
      text += `   行动：\n`;
      p.actions.forEach(a => text += `     → ${a}\n`);
    });

    text += "\n🗺️ 行动路线图\n" + "─".repeat(20);
    plan.timeline.forEach(t => {
      text += `\n\n${t.label}：`;
      t.items.forEach((item, i) => { text += `\n  ${i+1}. ${item.action}`; });
    });

    text += "\n\n⚡ 风险预警\n" + "─".repeat(20) + "\n";
    plan.risks.forEach(r => { text += `  ${r.icon} ${r.title}：${r.desc}\n`; });

    text += "\n🌱 每日微习惯\n" + "─".repeat(20) + "\n";
    plan.habits.forEach(h => { text += `  ${h.emoji} ${h.title}：${h.desc}\n`; });

    navigator.clipboard.writeText(text).then(
      () => toast("✅ 完整方案已复制"),
      () => toast("复制失败，请手动选择")
    );
  });

  document.getElementById("print-btn").addEventListener("click", () => window.print());
  document.getElementById("regenerate-btn").addEventListener("click", () => {
    resultSection.classList.remove("visible");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.addEventListener("keydown", e => {
    if (e.ctrlKey && e.key === "Enter") generate();
  });

  function initParticles() {
    const container = document.getElementById("bg-particles");
    if (!container) return;
    for (let i = 0; i < 20; i++) {
      const p = document.createElement("div");
      p.className = "bg-particle";
      const s = Math.random() * 200 + 60;
      p.style.cssText = `width:${s}px;height:${s}px;left:${Math.random()*100}%;animation-duration:${Math.random()*20+15}s;animation-delay:${Math.random()*15}s`;
      container.appendChild(p);
    }
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2500);
  }
});