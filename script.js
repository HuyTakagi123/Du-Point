// State Management
window.appState = {
    orders: processOrders(generateInitialOrders()),
    employees: MOCK_EMPLOYEES,
    currentPage: 'dashboard',
    filters: { search: '', priority: 'All' },
    history: [],
    simulationMode: false,
    simulatedState: null,
    lastUpdated: Date.now(),
    isUpdating: false
};

const PAGES = [
    { id: 'dashboard', icon: 'layout-dashboard', title: 'Dashboard' },
    { id: 'import', icon: 'download-cloud', title: 'Data Import' },
    { id: 'queue', icon: 'list-todo', title: 'Priority Queue' },
    { id: 'workload', icon: 'users', title: 'Workload Alert' },
    { id: 'risk', icon: 'alert-triangle', title: 'Late-risk Alert' },
    { id: 'review', icon: 'check-square', title: 'Manager Review' },
    { id: 'gantt', icon: 'gantt-chart', title: 'Gantt Chart' },
    { id: 'rules', icon: 'settings', title: 'Scoring Rules' }
];

// Utility functions
const formatCurrency = (val) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
const getPriorityColor = (level) => {
    const map = { 'A': 'bg-priority-a text-white', 'B': 'bg-priority-b text-white', 'C': 'bg-priority-c text-gray-900', 'D': 'bg-priority-d text-white', 'Completed': 'bg-priority-completed text-white' };
    return map[level] || map['D'];
};
const getRiskColor = (risk) => {
    const map = { 'Critical late-risk': 'bg-risk-criticalBg text-risk-criticalText border border-risk-criticalText', 'High late-risk': 'bg-risk-highBg text-risk-highText border border-risk-highText', 'Monitor': 'bg-risk-monitorBg text-risk-monitorText border border-risk-monitorText', 'Normal': 'bg-risk-normalBg text-risk-normalText border border-risk-normalText' };
    return map[risk] || map['Normal'];
};
const getStageColor = (stage) => {
    const map = { 'Design': 'bg-stage-designBg text-stage-designText', 'Printing': 'bg-stage-printingBg text-stage-printingText', 'Finishing': 'bg-stage-finishingBg text-stage-finishingText', 'QC & Packing': 'bg-stage-qcBg text-stage-qcText', 'Waiting Delivery': 'bg-stage-waitingBg text-stage-waitingText', 'Delivery': 'bg-stage-deliveryBg text-stage-deliveryText' };
    return map[stage] || 'bg-gray-100 text-gray-800';
};
const getDayLabel = (idx) => {
    if (idx === TODAY_IDX) return "Today";
    if (idx === TODAY_IDX - 1) return "Yesterday";
    if (idx === TODAY_IDX + 1) return "Tomorrow";
    const date = new Date(); date.setDate(date.getDate() + (idx - TODAY_IDX));
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

function getState() { return window.appState.simulationMode ? window.appState.simulatedState : window.appState; }

// Core Actions
function renderAll() {
    renderAppStructure();
    lucide.createIcons();
}

function updateView() {
    const p = getState().currentPage;
    const qvc = document.getElementById('manager-quick-view-container');
    if (qvc) qvc.innerHTML = renderManagerQuickView();

    if (p === 'gantt' && document.querySelector('.gantt-container')) {
        updateGanttInPlace();
    } else {
        const pc = document.getElementById('page-content');
        if (pc) {
            pc.innerHTML = renderPageContent();
            lucide.createIcons();
        }
    }
}

function updateGanttInPlace() {
    const state = getState();
    const orders = state.orders.filter(o => o.status === 'Active' && o.id.toLowerCase().includes(state.filters.search.toLowerCase()));
    
    MOCK_EMPLOYEES.forEach(emp => {
        const empOrders = orders.filter(o => o.assignee === emp).sort((a,b) => a.suggestedSequence - b.suggestedSequence);
        const stats = getWorkloadStats(orders)[emp];
        
        empOrders.forEach((o, idx) => {
            const bar = document.getElementById(`gantt-bar-${o.id}`);
            if (bar) {
                bar.style.top = `${idx * 40 + 8}px`;
                const start = Math.max(0, o.startIdx);
                const end = Math.min(6, o.deadlineIdx);
                const dur = end - start + 1;
                const leftPct = (start / 7) * 100;
                const widthPct = (dur / 7) * 100;
                bar.style.left = `calc(${leftPct}% + 4px)`;
                bar.style.width = `calc(${widthPct}% - 8px)`;
                
                const barBg = o.priorityLevel === 'A' ? 'bg-priority-a text-white' : o.priorityLevel === 'B' ? 'bg-priority-b text-white' : o.priorityLevel === 'C' ? 'bg-priority-c text-gray-900' : 'bg-priority-d text-white';
                bar.className = `gantt-bar transition-metric ${barBg} ${o.riskAlert.includes('Critical') ? 'border-l-4 border-risk-criticalText' : ''}`;
                
                const empContainer = document.getElementById(`gantt-timeline-${emp}`);
                if (empContainer && bar.parentElement !== empContainer) {
                    empContainer.appendChild(bar);
                }
            }
        });
        
        const empStats = document.getElementById(`gantt-emp-stats-${emp}`);
        if (empStats) empStats.innerHTML = `${empOrders.length} active orders`;
        
        const overloadBadgeContainer = document.getElementById(`gantt-overload-${emp}`);
        if (overloadBadgeContainer) {
            overloadBadgeContainer.innerHTML = stats.isCritical ? `<span class="bg-red-100 text-red-800 text-[10px] px-1 py-0.5 rounded border border-red-200 mt-1">Critical Overload</span>` : '';
        }
    });
}

function renderAppStructure() {
    const root = document.getElementById('app-root');
    const state = getState();
    const isSim = window.appState.simulationMode;
    
    root.innerHTML = `
        <aside class="w-64 bg-brand-sidebar text-white flex flex-col shrink-0 z-20 transition-colors duration-300">
            <div class="p-6 border-b border-gray-700">
                <h1 class="text-xl font-bold tracking-wider flex items-center gap-2">
                    <i data-lucide="layers" class="text-brand-gold"></i> PEAKPRIORITY
                </h1>
            </div>
            <nav class="flex-1 p-4 overflow-y-auto">${PAGES.map(p => `
                <div onclick="navigate('${p.id}')" class="sidebar-item ${state.currentPage === p.id ? 'active' : ''}">
                    <i data-lucide="${p.icon}" class="w-5 h-5 mr-3"></i> ${p.title}
                </div>`).join('')}
            </nav>
            <div class="p-4 border-t border-gray-700">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-brand-navy border border-gray-600 flex items-center justify-center font-bold text-sm">M</div>
                    <div><p class="text-sm font-medium">Prod. Manager</p><p class="text-xs text-brand-gold">Admin</p></div>
                </div>
            </div>
        </aside>
        <main class="flex-1 flex flex-col relative overflow-hidden ${isSim ? 'sim-mode-active' : ''}">
            <!-- Header -->
            <header class="h-16 bg-brand-card border-b border-brand-border flex items-center justify-between px-6 shrink-0 z-10 shadow-sm">
                <div class="flex items-center gap-4">
                    <div class="relative">
                        <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-textMuted"></i>
                        <input type="text" placeholder="Search orders..." value="${state.filters.search}" onkeyup="updateSearch(event)" class="pl-9 pr-3 py-1.5 bg-gray-50 border border-brand-border rounded-lg text-sm w-64 focus:border-brand-navy outline-none transition-colors" />
                    </div>
                </div>
                <div class="flex items-center gap-4">
                    ${isSim ? `<div class="bg-amber-100 text-amber-800 px-3 py-1.5 rounded font-bold text-xs flex items-center gap-2 shadow-sm"><i data-lucide="flask-conical" class="w-4 h-4"></i> SIMULATION MODE <button onclick="commitSimulation()" class="bg-amber-600 hover:bg-amber-700 text-white rounded ml-2 py-1 px-3 transition-colors">Commit</button><button onclick="toggleSimulation()" class="text-amber-800 hover:text-amber-900 underline ml-1 text-xs">Discard</button></div>` : 
                    `<button onclick="toggleSimulation()" class="btn-secondary text-xs"><i data-lucide="flask-conical" class="w-4 h-4"></i> Sim Mode</button>`}
                    
                    <button onclick="undoLastAction()" class="btn-secondary text-xs ${appState.history.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}"><i data-lucide="undo" class="w-4 h-4"></i> Undo</button>
                    <button onclick="syncData()" class="btn-primary text-xs"><i data-lucide="refresh-cw" class="w-4 h-4"></i> Sync 1Office</button>
                </div>
            </header>
            
            <div id="manager-quick-view-container" class="shrink-0 z-10 relative">
                ${renderManagerQuickView()}
            </div>

            <div id="page-content" class="flex-1 overflow-y-auto p-6 relative bg-brand-bg transition-colors duration-300">
                ${renderPageContent()}
            </div>
        </main>
    `;
}

function renderManagerQuickView() {
    const stats = getWorkloadStats(getState().orders);
    let critOverloads = 0;
    Object.values(stats).forEach(s => { if(s.isCritical) critOverloads++; });
    const lateRisks = getState().orders.filter(o => o.status === 'Active' && o.riskAlert.includes('Critical')).length;
    
    if (critOverloads === 0 && lateRisks === 0) return '';
    return `
        <div class="bg-risk-criticalBg border-b border-risk-criticalText px-6 py-2 flex items-center justify-between shrink-0 shadow-sm z-10 relative">
            <div class="flex items-center gap-4 text-sm font-bold text-risk-criticalText">
                <i data-lucide="alert-octagon" class="w-5 h-5"></i>
                ACTION REQUIRED: ${critOverloads} Critical Overloads, ${lateRisks} Late-risk Orders Detected
            </div>
            <button onclick="autoBalance()" class="btn-primary bg-red-700 hover:bg-red-800 text-xs py-1.5 px-4 shadow-sm">Auto-Balance Workload</button>
        </div>
    `;
}

function renderPageContent() {
    const p = getState().currentPage;
    if (p === 'dashboard') return renderDashboard();
    if (p === 'gantt') return renderGantt();
    if (p === 'queue') return renderQueue();
    if (p === 'workload') return renderWorkload();
    if (p === 'review') return renderReview();
    if (p === 'rules') return renderRules();
    if (p === 'risk') return renderRisk();
    if (p === 'import') return renderImport();
    return `<h2>Page under construction</h2>`;
}

// Sub-renders
function renderDashboard() {
    const orders = getState().orders.filter(o => o.status === 'Active');
    const critical = orders.filter(o => o.priorityLevel === 'A' || o.priorityLevel === 'B');
    const lateRisk = orders.filter(o => o.riskAlert.includes('Critical'));
    
    return `
        <div class="max-w-6xl mx-auto space-y-6">
            <div class="flex justify-between items-end mb-4">
                <div><h2 class="title-main text-brand-navy">Dashboard Overview</h2><p class="text-brand-textSecondary mt-1">Real-time view of peak period production operations.</p></div>
                <button onclick="navigate('gantt')" class="btn-secondary flex items-center gap-2">View Full Gantt <i data-lucide="arrow-right" class="w-4 h-4"></i></button>
            </div>
            <div class="grid grid-cols-4 gap-4">
                <div class="card bg-gradient-to-br from-brand-navy to-gray-800 text-white border-0 shadow-lg">
                    <p class="text-sm font-medium text-gray-300">Total Active Orders</p>
                    <p class="text-4xl font-bold mt-2">${orders.length}</p>
                </div>
                <div class="card border-l-4 border-l-priority-a">
                    <p class="text-sm font-medium text-brand-textSecondary">Priority A & B</p>
                    <p class="text-4xl font-bold mt-2 text-priority-a">${critical.length}</p>
                </div>
                <div class="card border-l-4 border-l-risk-criticalText bg-risk-criticalBg bg-opacity-20">
                    <p class="text-sm font-medium text-risk-criticalText">Late-risk Orders</p>
                    <p class="text-4xl font-bold mt-2 text-risk-criticalText">${lateRisk.length}</p>
                </div>
                <div class="card border-l-4 border-l-brand-gold">
                    <p class="text-sm font-medium text-brand-textSecondary">Overloaded Employees</p>
                    <p class="text-4xl font-bold mt-2 text-brand-gold">${Object.values(getWorkloadStats(orders)).filter(s => s.isOverload || s.isCritical).length}</p>
                </div>
            </div>
            
            <div class="grid grid-cols-3 gap-6 mt-6">
                <div class="card col-span-2">
                    <h3 class="title-section mb-4 flex items-center gap-2"><i data-lucide="alert-triangle" class="text-priority-a"></i> Top Risks Today</h3>
                    <div class="space-y-3">
                        ${lateRisk.slice(0,3).map(o => `
                            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:shadow-md cursor-pointer transition-shadow" onclick="openModal('${o.id}')">
                                <div class="flex items-center gap-3">
                                    <div class="w-2 h-10 rounded-full ${o.priorityLevel === 'A' ? 'bg-priority-a' : 'bg-priority-b'}"></div>
                                    <div><p class="font-bold text-brand-text">${o.id} | ${o.customer}</p><p class="text-xs text-brand-textSecondary">${o.assignee} • ${o.riskReason}</p></div>
                                </div>
                                <span class="text-badge px-2 py-1 rounded ${getRiskColor(o.riskAlert)}">${o.riskAlert}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="card">
                    <h3 class="title-section mb-4">Stage Distribution</h3>
                    <div class="space-y-4">
                        ${['Design', 'Printing', 'Finishing', 'QC & Packing'].map(stage => {
                            const count = orders.filter(o => o.stage === stage).length;
                            const pct = Math.max(10, Math.min(100, (count / orders.length) * 100));
                            return `
                            <div>
                                <div class="flex justify-between text-xs mb-1 font-semibold text-brand-textSecondary"><span>${stage}</span><span>${count}</span></div>
                                <div class="w-full bg-gray-100 rounded-full h-2"><div class="h-2 rounded-full ${stage === 'Printing' ? 'bg-priority-b' : 'bg-brand-navy'}" style="width: ${pct}%"></div></div>
                            </div>`}).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderGantt() {
    const state = getState();
    const orders = state.orders.filter(o => o.status === 'Active' && o.id.toLowerCase().includes(state.filters.search.toLowerCase()));
    
    let html = `
        <div class="flex flex-col h-full space-y-4">
            <div class="flex justify-between items-center shrink-0">
                <div><h2 class="title-main text-brand-navy">Production Gantt Chart</h2><p class="text-brand-textSecondary text-sm">Visualize overlapping workloads, drag to reassign or reprioritize.</p></div>
                <div class="flex gap-2">
                    <span class="text-xs font-semibold px-3 py-1.5 border border-priority-a text-priority-a rounded-full cursor-pointer hover:bg-red-50">Critical (A)</span>
                    <span class="text-xs font-semibold px-3 py-1.5 border border-risk-criticalText text-risk-criticalText bg-risk-criticalBg rounded-full">Late-risk</span>
                </div>
            </div>
            
            <div class="gantt-container flex-1">
                <div class="gantt-header">
                    <div class="gantt-col-emp">Employee</div>
                    ${Array.from({length: 7}).map((_, i) => `<div class="gantt-col-day ${i === TODAY_IDX ? 'bg-amber-50 text-brand-gold border-b-2 border-brand-gold' : ''}">${getDayLabel(i)}</div>`).join('')}
                </div>
                <div class="relative flex-1 flex flex-col min-w-[900px]">
                    <div class="gantt-today-line" style="left: calc(200px + ${TODAY_IDX} * ((100% - 200px) / 7) + ((100% - 200px) / 14));"><div class="absolute -top-4 -left-3 bg-brand-gold text-white text-[10px] px-1 rounded font-bold shadow-sm z-[25]">TODAY</div></div>
    `;

    MOCK_EMPLOYEES.forEach(emp => {
        const empOrders = orders.filter(o => o.assignee === emp).sort((a,b) => a.suggestedSequence - b.suggestedSequence);
        const stats = getWorkloadStats(orders)[emp];
        const overloadBadge = stats.isCritical ? `<span class="bg-red-100 text-red-800 text-[10px] px-1 py-0.5 rounded border border-red-200 mt-1">Critical Overload</span>` : '';
        
        html += `<div class="gantt-row group" ondragover="allowDrop(event)" ondrop="drop(event, '${emp}')">
            <div class="gantt-col-emp flex flex-col justify-center">
                ${emp} <span id="gantt-emp-stats-${emp}" class="text-xs font-normal text-gray-500 transition-metric">${empOrders.length} active orders</span>
                <div id="gantt-overload-${emp}">${overloadBadge}</div>
            </div>
            <div class="gantt-timeline relative" id="gantt-timeline-${emp}">`;
        
        empOrders.forEach((o, idx) => {
            const start = Math.max(0, o.startIdx);
            const end = Math.min(6, o.deadlineIdx);
            const dur = end - start + 1;
            const leftPct = (start / 7) * 100;
            const widthPct = (dur / 7) * 100;
            const barBg = o.priorityLevel === 'A' ? 'bg-priority-a text-white' : o.priorityLevel === 'B' ? 'bg-priority-b text-white' : o.priorityLevel === 'C' ? 'bg-priority-c text-gray-900' : 'bg-priority-d text-white';
            
            html += `<div draggable="true" ondragstart="drag(event, '${o.id}')"
                id="gantt-bar-${o.id}"
                class="gantt-bar transition-metric ${barBg} ${o.riskAlert.includes('Critical') ? 'border-l-4 border-risk-criticalText' : ''}" 
                style="left: calc(${leftPct}% + 4px); width: calc(${widthPct}% - 8px); top: ${idx * 40 + 8}px;"
                onclick="openModal('${o.id}')"
                onmouseover="showPriorityPopover(event, '${o.id}')" onmouseout="hidePopover()">
                ${o.riskAlert !== 'Normal' ? `<i data-lucide="alert-triangle" class="w-3 h-3 mr-1 inline"></i>` : ''} 
                ${o.id} | ${o.customer} | [${o.stage}]
                <i data-lucide="info" class="w-3 h-3 ml-2 opacity-70 hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2"></i>
            </div>`;
        });
        html += `</div></div>`;
    });
    html += `</div></div>
        <div class="mt-2 flex gap-6 text-xs text-brand-textSecondary shrink-0 justify-center">
            <div class="flex items-center gap-2"><div class="w-3 h-3 rounded bg-priority-a"></div> Critical (A)</div>
            <div class="flex items-center gap-2"><div class="w-3 h-3 rounded bg-priority-b"></div> High (B)</div>
            <div class="flex items-center gap-2"><div class="w-3 h-3 rounded bg-priority-c"></div> Medium (C)</div>
            <div class="flex items-center gap-2"><div class="w-3 h-3 rounded bg-priority-d"></div> Normal (D)</div>
            <div class="flex items-center gap-2"><i data-lucide="alert-triangle" class="w-3 h-3 text-risk-criticalText"></i> Late-risk</div>
        </div>
    </div>`;
    return html;
}

function renderReview() {
    const state = getState();
    const orders = state.orders.filter(o => o.status === 'Active' && o.id.toLowerCase().includes(state.filters.search.toLowerCase())).sort((a,b) => b.priorityScore - a.priorityScore);
    
    return `
        <div class="max-w-6xl mx-auto space-y-6">
            <div class="flex justify-between items-center mb-4">
                <h2 class="title-main text-brand-navy">Manager Review & Override</h2>
                <button onclick="autoBalance()" class="btn-primary"><i data-lucide="zap" class="w-4 h-4"></i> Approve System Suggestions</button>
            </div>
            <div class="card p-0 overflow-hidden shadow-sm">
                <table class="w-full text-left">
                    <thead class="bg-gray-50">
                        <tr class="text-table-header text-gray-500 border-b">
                            <th class="p-4">Order</th>
                            <th class="p-4">Sys Priority</th>
                            <th class="p-4">Assignee</th>
                            <th class="p-4">Override Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${orders.map(o => `
                            <tr id="review-row-${o.id}" class="border-b table-row-hover transition-metric">
                                <td class="p-4 font-bold text-brand-navy cursor-pointer hover:underline" onclick="openModal('${o.id}')">${o.id} | ${o.customer}</td>
                                <td class="p-4 relative">
                                    <span class="text-xs px-2 py-1 rounded font-bold ${getPriorityColor(o.priorityLevel)} cursor-pointer inline-flex items-center gap-1 shadow-sm transition-metric" onmouseover="showPriorityPopover(event, '${o.id}')" onmouseout="hidePopover()">${o.priorityLevel} (${o.priorityScore}) <i data-lucide="info" class="w-3 h-3"></i></span>
                                </td>
                                <td class="p-4">
                                    <select onchange="previewChange('${o.id}', 'assignee', this.value)" class="border border-gray-300 rounded p-1.5 text-sm outline-none w-full bg-white focus:ring-1 focus:ring-brand-navy transition-all">
                                        ${MOCK_EMPLOYEES.map(emp => `<option ${emp === o.assignee ? 'selected' : ''}>${emp}</option>`).join('')}
                                    </select>
                                </td>
                                <td class="p-4">
                                    <div class="flex gap-2">
                                        <select onchange="previewChange('${o.id}', 'priority', this.value)" class="border border-gray-300 rounded p-1.5 text-sm outline-none bg-white focus:ring-1 focus:ring-brand-navy">
                                            <option value="">Set Priority...</option>
                                            <option value="A" ${o.manualPriority==='A'?'selected':''}>Set A</option><option value="B" ${o.manualPriority==='B'?'selected':''}>Set B</option><option value="C" ${o.manualPriority==='C'?'selected':''}>Set C</option><option value="D" ${o.manualPriority==='D'?'selected':''}>Set D</option>
                                        </select>
                                        <button class="btn-secondary py-1.5 px-2 hover:bg-gray-100" onclick="undoLastAction()" title="Revert last change"><i data-lucide="rotate-ccw" class="w-4 h-4"></i></button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderQueue() { 
    const orders = getState().orders.filter(o => o.status === 'Active');
    return `
        <div class="max-w-6xl mx-auto space-y-6">
            <h2 class="title-main text-brand-navy mb-6">Priority Queue by Employee</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                ${MOCK_EMPLOYEES.map(emp => {
                    const empOrders = orders.filter(o => o.assignee === emp).sort((a,b) => a.suggestedSequence - b.suggestedSequence);
                    if(empOrders.length === 0) return '';
                    const isOverload = empOrders.length > 2;
                    return `
                        <div class="card flex flex-col ${isOverload ? 'border-brand-gold shadow-[0_0_0_1px_#C8912B]' : ''}">
                            <div class="flex justify-between items-center mb-4 border-b border-gray-100 pb-3">
                                <h3 class="title-section text-brand-navy flex items-center gap-2"><i data-lucide="user" class="w-5 h-5"></i> ${emp}</h3>
                                ${isOverload ? `<span class="text-xs font-bold text-brand-gold bg-amber-50 px-2 py-1 rounded border border-brand-gold">OVERLOAD</span>` : ''}
                            </div>
                            <div class="space-y-3 flex-1">
                                ${empOrders.map(o => `
                                    <div class="p-3 bg-gray-50 border border-brand-border rounded-lg flex gap-3 hover-scale cursor-pointer transition-shadow hover:shadow-md" onclick="openModal('${o.id}')">
                                        <div class="flex flex-col items-center justify-center bg-white border border-gray-200 rounded w-8 h-8 shrink-0 font-bold text-brand-navy shadow-sm">${o.suggestedSequence}</div>
                                        <div class="flex-1 overflow-hidden">
                                            <div class="flex justify-between items-start mb-1">
                                                <p class="font-bold text-sm text-brand-text truncate pr-2">${o.id} | ${o.customer}</p>
                                                ${o.riskAlert !== 'Normal' ? `<i data-lucide="alert-triangle" class="w-4 h-4 text-risk-criticalText shrink-0"></i>` : ''}
                                            </div>
                                            <div class="flex gap-2 flex-wrap">
                                                <span class="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${getPriorityColor(o.priorityLevel)}">${o.priorityLevel}</span>
                                                <span class="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${getStageColor(o.stage)}">${o.stage}</span>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                            ${isOverload ? `<button class="btn-secondary w-full mt-4 text-xs" onclick="previewChange('${empOrders[empOrders.length-1].id}', 'assignee', 'Employee D')">Reassign Lowest Priority</button>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

function renderWorkload() { 
    const stats = getWorkloadStats(getState().orders);
    return `
        <div class="max-w-6xl mx-auto space-y-6">
            <div class="flex justify-between items-center mb-4">
                <h2 class="title-main text-brand-navy">Workload Alert</h2>
                <button onclick="autoBalance()" class="btn-primary"><i data-lucide="scale" class="w-4 h-4"></i> Rebalance All</button>
            </div>
            <div class="card p-0 overflow-hidden shadow-sm">
                <table class="w-full text-left">
                    <thead class="bg-gray-50">
                        <tr class="text-table-header text-gray-500 border-b border-gray-200">
                            <th class="pb-3 pt-4 px-6">Employee</th>
                            <th class="pb-3 pt-4 px-6">Active Orders</th>
                            <th class="pb-3 pt-4 px-6">Priority A/B</th>
                            <th class="pb-3 pt-4 px-6">Status</th>
                            <th class="pb-3 pt-4 px-6 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody class="text-sm">
                        ${MOCK_EMPLOYEES.map(emp => {
                            const s = stats[emp];
                            let statusHtml = `<span class="px-2 py-1 bg-green-100 text-green-800 rounded font-bold text-xs">Normal</span>`;
                            if(s.isCritical) statusHtml = `<span class="px-2 py-1 bg-red-100 text-red-800 rounded font-bold text-xs border border-red-200 shadow-sm"><i data-lucide="alert-octagon" class="w-3 h-3 inline mr-1"></i>Critical Overload</span>`;
                            else if(s.isOverload) statusHtml = `<span class="px-2 py-1 bg-amber-100 text-amber-800 rounded font-bold text-xs border border-amber-200 shadow-sm">Overload</span>`;
                            return `
                            <tr class="border-b border-gray-100 table-row-hover">
                                <td class="py-4 px-6 font-bold text-brand-navy">${emp}</td>
                                <td class="py-4 px-6">${s.count}</td>
                                <td class="py-4 px-6 font-semibold ${s.highPrio > 0 ? 'text-brand-gold' : ''}">${s.highPrio}</td>
                                <td class="py-4 px-6">${statusHtml}</td>
                                <td class="py-4 px-6 text-right">
                                    ${s.isCritical || s.isOverload ? `<button class="btn-secondary text-xs" onclick="navigate('review')">Review Load</button>` : `<button class="btn-secondary text-xs opacity-50 cursor-not-allowed">No Action</button>`}
                                </td>
                            </tr>
                            `
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderRisk() { 
    const risks = getState().orders.filter(o => o.status === 'Active' && o.riskAlert !== 'Normal').sort((a,b) => b.priorityScore - a.priorityScore);
    return `
        <div class="max-w-6xl mx-auto space-y-6">
            <h2 class="title-main text-brand-navy mb-6">Late-risk Alerts</h2>
            <div class="card overflow-hidden p-0 shadow-sm">
                <table class="w-full text-left">
                    <thead class="bg-gray-50">
                        <tr class="text-table-header text-gray-500 border-b border-gray-200">
                            <th class="py-3 px-6">Order</th>
                            <th class="py-3 px-6">Assignee</th>
                            <th class="py-3 px-6">Risk Status</th>
                            <th class="py-3 px-6 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody class="text-sm">
                        ${risks.map(o => `
                            <tr class="border-b border-gray-100 table-row-hover cursor-pointer" onclick="openModal('${o.id}')">
                                <td class="py-4 px-6">
                                    <p class="font-bold text-brand-navy hover:underline">${o.id} | ${o.customer}</p>
                                    <p class="text-xs text-brand-textSecondary mt-0.5">Due: ${getDayLabel(o.deadlineIdx)}</p>
                                </td>
                                <td class="py-4 px-6">${o.assignee}</td>
                                <td class="py-4 px-6">
                                    <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-bold text-xs ${getRiskColor(o.riskAlert)} shadow-sm"><i data-lucide="alert-triangle" class="w-3 h-3"></i> ${o.riskAlert}</div>
                                    <p class="text-xs text-gray-500 mt-1">${o.riskReason}</p>
                                </td>
                                <td class="py-4 px-6 text-right"><button class="btn-secondary text-xs" onclick="event.stopPropagation(); navigate('review')">Review</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderRules() { 
    return `
        <div class="max-w-4xl mx-auto space-y-6">
            <h2 class="title-main text-brand-navy mb-6">Scoring Rules Engine</h2>
            <div class="grid grid-cols-2 gap-6">
                <div class="card shadow-sm border-t-4 border-t-brand-navy">
                    <h3 class="title-section mb-4 text-brand-navy">Base Weightings</h3>
                    <ul class="space-y-3 text-sm text-gray-700">
                        <li class="flex justify-between items-center pb-2 border-b"><span>Deadline Today</span> <span class="text-brand-gold font-bold">+40 pts</span></li>
                        <li class="flex justify-between items-center pb-2 border-b"><span>Deadline in 1-2 Days</span> <span class="text-brand-gold font-bold">+25 pts</span></li>
                        <li class="flex justify-between items-center pb-2 border-b"><span>Deadline in 3 Days</span> <span class="text-brand-gold font-bold">+15 pts</span></li>
                        <li class="flex justify-between items-center pb-2 border-b"><span>B2B Customer</span> <span class="text-brand-gold font-bold">+25 pts</span></li>
                        <li class="flex justify-between items-center pb-2 border-b"><span>High Value Order</span> <span class="text-brand-gold font-bold">+20 pts</span></li>
                        <li class="flex justify-between items-center pb-2 border-b"><span>Bottleneck Stage</span> <span class="text-brand-gold font-bold">+10 pts</span></li>
                        <li class="flex justify-between items-center pb-2 border-b"><span>Stuck > 1 Day</span> <span class="text-brand-gold font-bold">+15 pts</span></li>
                        <li class="flex justify-between items-center text-risk-criticalText"><span>Cancellation Risk</span> <span class="font-bold">+30 pts</span></li>
                    </ul>
                </div>
                <div class="card bg-gray-50 border-0 shadow-sm">
                    <h3 class="title-section mb-4 text-brand-navy">Level Mapping</h3>
                    <div class="space-y-4">
                        <div class="bg-white p-3 rounded shadow-sm border-l-4 border-l-priority-a flex justify-between"><span class="font-bold text-priority-a">A - Critical</span><span class="text-sm font-semibold text-gray-500">80+ pts</span></div>
                        <div class="bg-white p-3 rounded shadow-sm border-l-4 border-l-priority-b flex justify-between"><span class="font-bold text-priority-b">B - High</span><span class="text-sm font-semibold text-gray-500">60 - 79 pts</span></div>
                        <div class="bg-white p-3 rounded shadow-sm border-l-4 border-l-priority-c flex justify-between"><span class="font-bold text-priority-c">C - Medium</span><span class="text-sm font-semibold text-gray-500">40 - 59 pts</span></div>
                        <div class="bg-white p-3 rounded shadow-sm border-l-4 border-l-priority-d flex justify-between"><span class="font-bold text-priority-d">D - Normal</span><span class="text-sm font-semibold text-gray-500">< 40 pts</span></div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderImport() { return `<div class="max-w-4xl mx-auto space-y-6"><h2 class="title-main text-brand-navy mb-6">Data Import Source</h2><div class="card border-t-4 border-t-brand-navy shadow-sm"><div class="flex items-start gap-4 mb-6"><div class="p-3 bg-blue-50 text-blue-600 rounded-lg"><i data-lucide="database" class="w-6 h-6"></i></div><div><h3 class="title-section text-brand-navy">1Office Integration (Simulation)</h3><p class="text-sm text-brand-textSecondary mt-1">This prototype simulates importing order data from 1Office.</p></div></div><div class="bg-gray-900 rounded-lg p-4 mb-6 text-green-400 font-mono text-sm shadow-inner"><p class="text-gray-500 mb-2">// Fake API Endpoint</p><p>GET /api/v1/tasks?source=1office&status=open</p><p class="mt-2 text-gray-400">Response: 200 OK (${getState().orders.length} records fetched)</p></div></div></div>`; }

// Interactions
function navigate(page) { getState().currentPage = page; updateView(); }

let searchTimeout;
function updateSearch(e) { 
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        getState().filters.search = e.target.value; 
        updateView(); 
    }, 120);
}

function showToast(title, msg) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'bg-white border-l-4 border-brand-gold shadow-lg p-3 rounded flex gap-3 transform translate-x-full transition-transform duration-300';
    toast.innerHTML = `<i data-lucide="check-circle" class="text-green-600"></i><div><h4 class="font-bold text-sm text-brand-navy">${title}</h4><p class="text-xs text-gray-500">${msg}</p></div>`;
    container.appendChild(toast);
    lucide.createIcons();
    setTimeout(() => toast.classList.remove('translate-x-full'), 10);
    setTimeout(() => { toast.classList.add('translate-x-full'); setTimeout(() => toast.remove(), 300); }, 3000);
}

function previewChange(orderId, field, value) {
    if (!value) return;
    commitChange(orderId, field, value);
}

function applyOptimisticHighlight(orderId) {
    const ganttBar = document.getElementById(`gantt-bar-${orderId}`);
    if (ganttBar) {
        ganttBar.classList.add('optimistic-highlight');
        setTimeout(() => ganttBar.classList.remove('optimistic-highlight'), 400);
    }
    const reviewRow = document.getElementById(`review-row-${orderId}`);
    if (reviewRow) {
        reviewRow.classList.add('optimistic-highlight');
        setTimeout(() => reviewRow.classList.remove('optimistic-highlight'), 400);
    }
}

function commitChange(orderId, field, value) {
    if (window.appState.isUpdating) return;
    window.appState.isUpdating = true;

    saveHistory();
    const state = getState();
    const order = state.orders.find(o => o.id === orderId);
    
    if (field === 'assignee') order.assignee = value;
    if (field === 'priority') {
        order.manualPriority = value;
    }
    
    state.orders = processOrders(state.orders);
    state.lastUpdated = Date.now();
    
    applyOptimisticHighlight(orderId);
    
    requestAnimationFrame(() => {
        updateView();
        window.appState.isUpdating = false;
        showToast("Updated", `Order ${orderId} updated successfully.`);
    });
}

function saveHistory() {
    appState.history.push(JSON.stringify(appState.orders));
    if (appState.history.length > 5) appState.history.shift();
}

function undoLastAction() {
    if (appState.history.length === 0) return;
    const last = appState.history.pop();
    appState.orders = JSON.parse(last);
    if(appState.simulatedState) {
         appState.simulatedState.orders = JSON.parse(last);
    }
    appState.lastUpdated = Date.now();
    updateView();
    showToast("Undo Successful", "Reverted to previous state.");
}

function toggleSimulation() {
    appState.simulationMode = !appState.simulationMode;
    if (appState.simulationMode) {
        appState.simulatedState = JSON.parse(JSON.stringify(appState));
        appState.simulatedState.simulationMode = true; 
        showToast("Simulation Mode Started", "All changes are temporary and highlighted in yellow.");
    } else {
        appState.simulatedState = null;
        showToast("Simulation Ended", "Discarded temporary changes.");
    }
    updateView();
}

function commitSimulation() {
    appState.orders = appState.simulatedState.orders;
    appState.simulationMode = false;
    appState.simulatedState = null;
    appState.lastUpdated = Date.now();
    saveHistory();
    updateView();
    showToast("Simulation Committed", "Changes applied to live system.");
}

function syncData() {
    saveHistory();
    const spinner = document.getElementById('page-content');
    spinner.classList.add('opacity-50');
    setTimeout(() => {
        appState.orders = processOrders(generateInitialOrders());
        appState.lastUpdated = Date.now();
        updateView();
        showToast("Sync Complete", "Fetched latest data from 1Office.");
        spinner.classList.remove('opacity-50');
    }, 600);
}

function autoBalance() {
    if (window.appState.isUpdating) return;
    window.appState.isUpdating = true;
    saveHistory();
    const state = getState();
    let orders = state.orders;
    let stats = getWorkloadStats(orders);
    
    MOCK_EMPLOYEES.forEach(emp => {
        if (stats[emp].isCritical) {
            const empOrders = orders.filter(o => o.assignee === emp && o.status === 'Active').sort((a,b) => a.priorityScore - b.priorityScore);
            const toMove = empOrders[0]; 
            let leastBusy = MOCK_EMPLOYEES[0];
            MOCK_EMPLOYEES.forEach(e => { if (stats[e].count < stats[leastBusy].count) leastBusy = e; });
            if (leastBusy !== emp && toMove) {
                toMove.assignee = leastBusy;
                applyOptimisticHighlight(toMove.id);
            }
        }
    });
    
    state.orders = processOrders(orders);
    state.lastUpdated = Date.now();
    
    requestAnimationFrame(() => {
        updateView();
        window.appState.isUpdating = false;
        showToast("Auto-Balance Applied", "Redistributed workload automatically.");
    });
}

// Hover effects and Popovers
function showPriorityPopover(e, orderId) {
    const popover = document.getElementById('popover-panel');
    const order = getState().orders.find(o => o.id === orderId);
    if (!order) return;
    
    let breakdownHtml = order.priorityBreakdown.map(b => `<div class="flex justify-between border-b border-gray-100 py-1.5"><span>${b.factor}</span><span class="font-bold text-brand-gold">+${b.pts}</span></div>`).join('');
    
    popover.innerHTML = `<h4 class="font-bold text-brand-navy border-b border-gray-200 pb-2 mb-2 flex items-center gap-2"><i data-lucide="calculator" class="w-4 h-4"></i> Priority Score Logic</h4>${breakdownHtml}<div class="flex justify-between pt-2 mt-2 font-bold text-lg text-brand-navy"><span>Total</span><span class="${order.priorityLevel === 'A' ? 'text-priority-a' : 'text-brand-gold'}">${order.priorityScore} pts</span></div>`;
    popover.style.left = (e.pageX + 15) + 'px';
    popover.style.top = (e.pageY + 15) + 'px';
    popover.classList.remove('hidden');
    lucide.createIcons();
}
function hidePopover() { document.getElementById('popover-panel').classList.add('hidden'); }

// Drag and Drop for Gantt
let draggedOrderId = null;
function drag(ev, id) { draggedOrderId = id; }
function allowDrop(ev) { ev.preventDefault(); }
function drop(ev, emp) {
    ev.preventDefault();
    if (draggedOrderId) {
        previewChange(draggedOrderId, 'assignee', emp);
        draggedOrderId = null;
    }
}

// Modals
function openModal(orderId) {
    const modal = document.getElementById('modal-overlay');
    const panel = document.getElementById('modal-panel');
    const order = getState().orders.find(o => o.id === orderId);
    
    panel.innerHTML = `
        <div class="flex justify-between items-center mb-6">
            <h3 class="title-section text-brand-navy">Order Detail: ${order.id}</h3>
            <button onclick="closeModal(event)" class="text-gray-400 hover:text-gray-900 transition-colors"><i data-lucide="x" class="w-6 h-6"></i></button>
        </div>
        <div class="space-y-6">
            <div class="flex justify-between items-start">
                <div><h4 class="text-lg font-bold text-brand-navy">${order.customer}</h4><p class="text-sm text-brand-textSecondary">${order.name}</p></div>
                <span class="text-badge px-3 py-1.5 rounded-md shadow-sm ${getPriorityColor(order.priorityLevel)}">Priority ${order.priorityLevel}</span>
            </div>
            
            <div class="grid grid-cols-2 gap-4">
                <div class="p-3 bg-gray-50 rounded-lg border border-gray-100 shadow-sm">
                    <p class="text-xs text-brand-textMuted uppercase mb-1">Value</p>
                    <p class="font-semibold">${formatCurrency(order.value)}</p>
                </div>
                <div class="p-3 bg-gray-50 rounded-lg border border-gray-100 shadow-sm">
                    <p class="text-xs text-brand-textMuted uppercase mb-1">Stage</p>
                    <span class="text-xs font-semibold px-2 py-1 rounded-md ${getStageColor(order.stage)}">${order.stage}</span>
                </div>
            </div>

            <div class="p-4 rounded-lg shadow-sm ${order.riskAlert !== 'Normal' ? getRiskColor(order.riskAlert) : 'bg-gray-50 border border-gray-100'}">
                <div class="flex items-center gap-2 mb-2"><i data-lucide="alert-triangle" class="w-5 h-5"></i><p class="text-sm font-bold">Risk Status: ${order.riskAlert}</p></div>
                <p class="text-sm">${order.riskReason || 'Operating normally.'}</p>
            </div>
            
            <div class="mt-8 flex gap-3 pt-6 border-t border-gray-100">
                <button class="btn-primary flex-1 py-2" onclick="closeModal(event)">Close</button>
                <button class="btn-secondary flex-1 py-2" onclick="navigate('review'); closeModal(event)">Manager Override</button>
            </div>
        </div>
    `;
    
    modal.classList.remove('hidden');
    setTimeout(() => { modal.classList.remove('opacity-0'); panel.classList.remove('translate-x-full'); }, 10);
    lucide.createIcons();
}

function closeModal(e) {
    if (e) e.preventDefault();
    const modal = document.getElementById('modal-overlay');
    const panel = document.getElementById('modal-panel');
    modal.classList.add('opacity-0');
    panel.classList.add('translate-x-full');
    setTimeout(() => modal.classList.add('hidden'), 300);
}

document.addEventListener('DOMContentLoaded', () => { renderAll(); });
