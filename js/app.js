// =========================================================================
// 5. إدارة الحالة والتخزين المحلي والتفاعل
// =========================================================================
const STORE_KEY = 'mechatronics_emerald_dash_v1';
let appState = {
  mastered: {},
  dailyGoal: 3,
  lightMode: false
};

try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved) {
    appState = { ...appState, ...saved };
  }
} catch (e) {}

const ALL_CONCEPTS_FLAT = [];
DOMAINS.forEach(d => {
  d.items.forEach(item => {
    ALL_CONCEPTS_FLAT.push({ ...item, domainId: d.id, domainAr: d.ar, domainEn: d.en });
  });
});

let selectedDomainId = DOMAINS[0].id;
let modalConceptIndex = -1;

function persistAppState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(appState));
  } catch (e) {}
}

function updateStatsUI() {
  const totalConcepts = ALL_CONCEPTS_FLAT.length;
  const masteredConceptsCount = ALL_CONCEPTS_FLAT.filter(c => appState.mastered[c.id]).length;
  const pct = totalConcepts > 0 ? Math.round((masteredConceptsCount / totalConcepts) * 100) : 0;

  document.getElementById('top-pct-badge').textContent = pct + '%';
  document.getElementById('total-concepts-label').textContent = `${totalConcepts} مفهوماً`;
}

function renderDomainSidebar() {
  const listEl = document.getElementById('domain-sidebar-list');
  const query = document.getElementById('global-search').value.trim().toLowerCase();

  listEl.innerHTML = DOMAINS.map(domain => {
    const isSelected = domain.id === selectedDomainId && !query;
    const doneCount = domain.items.filter(i => appState.mastered[i.id]).length;
    const iconSvg = DOMAIN_ICONS[domain.id] || DOMAIN_ICONS['embedded'];

    return `
      <button type="button" onclick="selectDomain('${domain.id}')" class="w-full px-3.5 py-2.5 rounded-xl border text-right flex items-center justify-between gap-2.5 transition-all ${isSelected ? 'domain-pill-active font-extrabold' : 'card-surface hover:border-emerald-400/60 font-bold'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <svg class="w-4 h-4 shrink-0 ${isSelected ? 'text-slate-950' : 'text-emerald-400'}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            ${iconSvg}
          </svg>
          <span class="text-xs sm:text-sm truncate">${domain.ar}</span>
        </div>
        <span class="text-[11px] px-2 py-0.5 rounded-md shrink-0 ${isSelected ? 'bg-slate-950/15 text-slate-950 font-extrabold' : 'bg-slate-900/60 text-slate-400'}">
          ${doneCount}/${domain.items.length}
        </span>
      </button>
    `;
  }).join('');
}

function renderConceptCards() {
  const gridEl = document.getElementById('concept-cards-grid');
  const query = document.getElementById('global-search').value.trim().toLowerCase();
  const showCore = document.getElementById('toggle-core').checked;
  const showAdv = document.getElementById('toggle-adv').checked;
  const masteredOnly = document.getElementById('toggle-mastered-only').checked;

  let sourceConcepts = [];
  if (query) {
    document.getElementById('active-domain-subtitle').textContent = 'نتائج البحث الشامل في جميع المجالات';
    document.getElementById('active-domain-title').textContent = `البحث عن: "${document.getElementById('global-search').value.trim()}"`;
    sourceConcepts = ALL_CONCEPTS_FLAT;
  } else {
    const activeDom = DOMAINS.find(d => d.id === selectedDomainId) || DOMAINS[0];
    document.getElementById('active-domain-subtitle').textContent = activeDom.en;
    document.getElementById('active-domain-title').textContent = activeDom.ar;
    sourceConcepts = activeDom.items.map(i => ({ ...i, domainId: activeDom.id, domainAr: activeDom.ar }));
  }

  const filtered = sourceConcepts.filter(c => {
    const isDone = !!appState.mastered[c.id];
    if (!showCore && c.tier === 'core') return false;
    if (!showAdv && c.tier === 'adv') return false;
    if (masteredOnly && !isDone) return false;
    if (query) {
      return c.en.toLowerCase().includes(query) ||
             c.ar.toLowerCase().includes(query) ||
             c.desc.toLowerCase().includes(query);
    }
    return true;
  });

  const doneInFiltered = filtered.filter(c => appState.mastered[c.id]).length;
  document.getElementById('active-domain-counter').textContent = `${doneInFiltered} / ${filtered.length} مُتقَن`;
  document.getElementById('visible-count-indicator').textContent = `${filtered.length} مفهوم`;
  document.getElementById('empty-search-state').classList.toggle('hidden', filtered.length > 0);

  gridEl.innerHTML = filtered.map(concept => {
    const isDone = !!appState.mastered[concept.id];
    const iconSvg = DOMAIN_ICONS[concept.domainId] || DOMAIN_ICONS['embedded'];

    return `
      <div onclick="openConceptModal('${concept.id}')" class="group cursor-pointer rounded-2xl border p-4 sm:p-5 flex flex-col items-center text-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 ${isDone ? 'card-surface active-emerald-glow' : 'card-surface hover:border-emerald-400/60'}">
        <div class="w-full flex items-center justify-between text-[11px]">
          <span class="px-2.5 py-0.5 rounded-full font-bold ${concept.tier === 'core' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-teal-500/15 text-teal-300'}">
            ${concept.tier === 'core' ? 'أساسي' : 'متقدم'}
          </span>
          <button type="button" onclick="event.stopPropagation(); toggleConceptQuick('${concept.id}')" class="w-7 h-7 rounded-lg border flex items-center justify-center transition ${isDone ? 'bg-emerald-400 border-emerald-400 text-slate-950' : 'border-slate-600/60 text-slate-400 hover:border-emerald-400 hover:text-emerald-400'}" title="تحديد كمُتقَن">
            ✓
          </button>
        </div>

        <div class="space-y-1.5 my-1">
          <div class="w-10 h-10 mx-auto rounded-xl flex items-center justify-center ${isDone ? 'text-emerald-400' : 'text-slate-400 group-hover:text-emerald-400'} transition">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              ${iconSvg}
            </svg>
          </div>
          <h3 dir="ltr" class="text-base sm:text-lg font-extrabold tracking-tight ${isDone ? 'text-emerald-400' : 'group-hover:text-emerald-300'}" style="${isDone ? '' : 'color: var(--text-main);'}">
            ${concept.en}
          </h3>
          <p class="text-xs font-bold" style="color: var(--text-sub);">${concept.ar}</p>
        </div>

        <div class="text-[11px] font-bold pt-1 ${isDone ? 'text-emerald-400' : 'text-slate-500 group-hover:text-emerald-400/80'}">
          ${isDone ? 'مُتقَن ✓ — اضغط للمراجعة' : 'اضغط للشرح التفصيلي'}
        </div>
      </div>
    `;
  }).join('');
}

function selectDomain(domainId) {
  selectedDomainId = domainId;
  document.getElementById('global-search').value = '';
  renderDomainSidebar();
  renderConceptCards();
}

function handleSearchInput() {
  renderDomainSidebar();
  renderConceptCards();
}

function resetAllFilters() {
  document.getElementById('global-search').value = '';
  document.getElementById('toggle-core').checked = true;
  document.getElementById('toggle-adv').checked = true;
  document.getElementById('toggle-mastered-only').checked = false;
  renderDomainSidebar();
  renderConceptCards();
}

function toggleConceptQuick(conceptId) {
  appState.mastered[conceptId] = !appState.mastered[conceptId];
  if (!appState.mastered[conceptId]) delete appState.mastered[conceptId];
  persistAppState();
  updateStatsUI();
  renderDomainSidebar();
  renderConceptCards();
  renderExtraSections();
}

function adjustDailyGoal(delta) {
  appState.dailyGoal = Math.max(1, Math.min(20, appState.dailyGoal + delta));
  persistAppState();
  updateStatsUI();
}

// =========================================================================
// 6. نافذة الشرح التفصيلي للمفهوم (4 مستويات)
// =========================================================================
function openConceptModal(conceptId) {
  const idx = ALL_CONCEPTS_FLAT.findIndex(c => c.id === conceptId);
  if (idx === -1) return;
  modalConceptIndex = idx;

  const concept = ALL_CONCEPTS_FLAT[idx];
  const domain = DOMAINS.find(d => d.id === concept.domainId);
  const details = getConceptDetails(concept, domain);

  document.getElementById('modal-domain-tag').textContent = concept.domainAr;
  const tierEl = document.getElementById('modal-tier-tag');
  tierEl.textContent = concept.tier === 'core' ? 'مفهوم أساسي (Core)' : 'مفهوم متقدم (Advanced)';
  tierEl.className = concept.tier === 'core'
    ? 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400'
    : 'px-3 py-1 rounded-full text-xs font-bold bg-teal-500/15 text-teal-300';

  document.getElementById('modal-title').textContent = `${concept.ar} (${concept.en})`;
  document.getElementById('modal-desc').textContent = concept.desc;
  document.getElementById('modal-l0').innerHTML = details.l0;
  document.getElementById('modal-analogy').innerHTML = details.analogy;
  document.getElementById('modal-l1').innerHTML = details.l1;
  document.getElementById('modal-l2').innerHTML = details.l2;
  document.getElementById('modal-l3').innerHTML = details.l3;
  document.getElementById('modal-exercise').textContent = details.exercise;

  document.getElementById('modal-index-label').textContent = `${idx + 1} / ${ALL_CONCEPTS_FLAT.length}`;
  document.getElementById('modal-prev-btn').disabled = idx === 0;
  document.getElementById('modal-next-btn').disabled = idx === ALL_CONCEPTS_FLAT.length - 1;

  updateModalMasterBtn(concept.id);

  const modal = document.getElementById('concept-modal');
  modal.classList.remove('hidden');
  modal.scrollTop = 0;
}

function updateModalMasterBtn(conceptId) {
  const btn = document.getElementById('modal-master-toggle');
  const isDone = !!appState.mastered[conceptId];
  if (isDone) {
    btn.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 transition';
    btn.textContent = 'مُتقَن ✓ (اضغط للإلغاء)';
  } else {
    btn.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border border-emerald-400 text-emerald-400 hover:bg-emerald-400 hover:text-slate-950 transition';
    btn.textContent = 'تحديد كمفهوم مُتقَن ✓';
  }
}

function toggleModalConceptMastered() {
  if (modalConceptIndex === -1) return;
  const id = ALL_CONCEPTS_FLAT[modalConceptIndex].id;
  toggleConceptQuick(id);
  updateModalMasterBtn(id);
}

function stepModalConcept(step) {
  const next = modalConceptIndex + step;
  if (next >= 0 && next < ALL_CONCEPTS_FLAT.length) {
    openConceptModal(ALL_CONCEPTS_FLAT[next].id);
  }
}

function closeConceptModal() {
  document.getElementById('concept-modal').classList.add('hidden');
  modalConceptIndex = -1;
}

function openRandomConcept() {
  const unmastered = ALL_CONCEPTS_FLAT.filter(c => !appState.mastered[c.id]);
  const pool = unmastered.length > 0 ? unmastered : ALL_CONCEPTS_FLAT;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  selectDomain(pick.domainId);
  openConceptModal(pick.id);
}

function jumpToConcept(conceptId) {
  const found = ALL_CONCEPTS_FLAT.find(c => c.id === conceptId);
  if (found) {
    selectDomain(found.domainId);
    openConceptModal(found.id);
  }
}

// =========================================================================
// 7. التنقل بين التبويبات وبناء الأقسام الإضافية (المنهجية، المكتبة، المشاريع)
// =========================================================================
function switchMainTab(tabName) {
  ['map', 'method', 'library', 'projects'].forEach(t => {
    document.getElementById('view-' + t).classList.toggle('hidden', t !== tabName);
    const btn = document.getElementById('rail-btn-' + t);
    if (t === tabName) {
      btn.className = 'rail-btn w-11 h-11 rounded-xl flex items-center justify-center transition bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20';
    } else {
      btn.className = 'rail-btn w-11 h-11 rounded-xl flex items-center justify-center transition text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10';
    }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderExtraSections() {
  // المنهجية السداسية
  document.getElementById('method-cards-grid').innerHTML = METHOD_STAGES.map(st => {
    const isDone = !!appState.mastered[st.id];
    return `
      <div class="panel-surface border rounded-2xl p-6 flex flex-col justify-between gap-4 ${isDone ? 'active-emerald-glow' : ''}">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="w-8 h-8 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-sm flex items-center justify-center">${st.num}</span>
            <label class="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer select-none text-emerald-400">
              <input type="checkbox" class="w-4 h-4 accent-emerald-400 cursor-pointer" ${isDone ? 'checked' : ''} onchange="toggleConceptQuick('${st.id}')">
              <span>مُتقَن</span>
            </label>
          </div>
          <h3 class="font-extrabold text-lg" style="color: var(--text-main);">${st.title}</h3>
          <p class="text-xs sm:text-sm leading-relaxed" style="color: var(--text-sub);">${st.desc}</p>
        </div>
        <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-bold">
          ${st.ok}
        </div>
      </div>
    `;
  }).join('');

  // مكتبة المصادر
  document.getElementById('library-cards-grid').innerHTML = LIBRARY_SECTIONS.map(sec => `
    <div class="panel-surface border rounded-2xl p-6 space-y-4">
      <span class="inline-block px-3 py-1 rounded-xl text-xs font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">${sec.title}</span>
      <ul class="space-y-3">
        ${sec.items.map(it => `
          <li class="card-surface p-3.5 rounded-xl border space-y-1">
            <div class="font-bold text-sm" style="color: var(--text-main);">${it.name}</div>
            <p class="text-xs leading-relaxed" style="color: var(--text-sub);">${it.desc}</p>
          </li>
        `).join('')}
      </ul>
    </div>
  `).join('');

  // تسلسل المشاريع الـ 10
  document.getElementById('projects-cards-list').innerHTML = PROJECTS_SEQUENCE.map((proj, idx) => {
    const isDone = !!appState.mastered[proj.id];
    return `
      <label class="panel-surface flex items-start gap-4 p-4 sm:p-5 rounded-2xl border cursor-pointer hover:border-emerald-400/60 transition select-none ${isDone ? 'active-emerald-glow' : ''}">
        <input type="checkbox" class="mt-1.5 w-5 h-5 accent-emerald-400 shrink-0 cursor-pointer" ${isDone ? 'checked' : ''} onchange="toggleConceptQuick('${proj.id}')">
        <div class="flex-grow space-y-1">
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="px-2.5 py-0.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-extrabold">المستوى ${idx + 1}</span>
            <h3 class="font-extrabold text-sm sm:text-base ${isDone ? 'line-through opacity-60' : ''}" style="color: var(--text-main);">${proj.title}</h3>
          </div>
          <p class="text-xs sm:text-sm text-emerald-400 font-semibold">${proj.criteria}</p>
        </div>
      </label>
    `;
  }).join('');
}

// =========================================================================
// 8. تبديل السمة وإعادة ضبط التقدم
// =========================================================================
function applySavedTheme() {
  document.documentElement.classList.toggle('light-theme', !!appState.lightMode);
}

function toggleColorTheme() {
  appState.lightMode = !appState.lightMode;
  persistAppState();
  applySavedTheme();
}

function openResetDialog() {
  document.getElementById('reset-dialog').classList.remove('hidden');
}

function closeResetDialog() {
  document.getElementById('reset-dialog').classList.add('hidden');
}

function confirmResetAll() {
  appState.mastered = {};
  persistAppState();
  updateStatsUI();
  renderDomainSidebar();
  renderConceptCards();
  renderExtraSections();
  closeResetDialog();
}

// إغلاق النافذة بزر Escape والتنقل بالأسهم
document.addEventListener('keydown', e => {
  if (document.getElementById('concept-modal').classList.contains('hidden')) return;
  if (e.key === 'Escape') closeConceptModal();
  if (e.key === 'ArrowLeft') stepModalConcept(1);
  if (e.key === 'ArrowRight') stepModalConcept(-1);
});

window.addEventListener('DOMContentLoaded', () => {
  applySavedTheme();
  updateStatsUI();
  renderDomainSidebar();
  renderConceptCards();
  renderExtraSections();
});
