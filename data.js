const TODAY_IDX = 2; 
const MOCK_EMPLOYEES = ['Employee A', 'Employee B', 'Employee C', 'Employee D', 'Employee E'];

function generateInitialOrders() {
    return [
        { id: 'ORD-014', name: 'Café A packaging box', customer: 'Café A', type: 'B2B', value: 18000000, assignee: 'Employee A', stage: 'Finishing', riskAlert: 'Critical late-risk', riskReason: 'Deadline today, bottleneck stage', deadlineIdx: 2, startIdx: 0, status: 'Active', managerNote: '' },
        { id: 'ORD-009', name: 'Hotel B brochure', customer: 'Hotel B', type: 'B2B', value: 8000000, assignee: 'Employee A', stage: 'Printing', riskAlert: 'Monitor', riskReason: 'Due tomorrow', deadlineIdx: 3, startIdx: 1, status: 'Active', managerNote: '' },
        { id: 'ORD-021', name: 'Shop C thank-you card', customer: 'Shop C', type: 'B2C', value: 2000000, assignee: 'Employee A', stage: 'Design', riskAlert: 'Normal', riskReason: '', deadlineIdx: 5, startIdx: 3, status: 'Active', managerNote: '' },
        { id: 'ORD-022', name: 'Local Cafe Menu', customer: 'Cafe D', type: 'B2B', value: 5000000, assignee: 'Employee A', stage: 'Design', riskAlert: 'High late-risk', riskReason: 'Stuck in design', deadlineIdx: 4, startIdx: 2, status: 'Active', managerNote: '' },
        { id: 'ORD-023', name: 'Corporate Folders', customer: 'Tech LLC', type: 'B2B', value: 12000000, assignee: 'Employee B', stage: 'Printing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 5, startIdx: 2, status: 'Active', managerNote: '' },
        { id: 'ORD-024', name: 'Event Banners', customer: 'Event Co', type: 'B2B', value: 15000000, assignee: 'Employee B', stage: 'Finishing', riskAlert: 'Monitor', riskReason: 'Close to deadline', deadlineIdx: 4, startIdx: 3, status: 'Active', managerNote: '' },
        { id: 'ORD-020', name: 'Hotel F signage', customer: 'Hotel F', type: 'B2B', value: 22000000, assignee: 'Employee C', stage: 'Delivery', riskAlert: 'Critical late-risk', riskReason: 'VIP client, past due', deadlineIdx: 1, startIdx: 0, status: 'Active', managerNote: 'Do not delay further' },
        { id: 'ORD-025', name: 'Retail Posters', customer: 'Shop E', type: 'B2C', value: 4000000, assignee: 'Employee C', stage: 'QC & Packing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 6, startIdx: 4, status: 'Active', managerNote: '' },
        { id: 'ORD-026', name: 'Business Cards', customer: 'Agent G', type: 'B2B', value: 1500000, assignee: 'Employee C', stage: 'Printing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 6, startIdx: 5, status: 'Active', managerNote: '' },
        { id: 'ORD-027', name: 'Annual Report', customer: 'Bank H', type: 'B2B', value: 45000000, assignee: 'Employee D', stage: 'Printing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 6, startIdx: 1, status: 'Active', managerNote: '' },
        { id: 'ORD-028', name: 'Wedding Invites', customer: 'Client I', type: 'B2C', value: 6000000, assignee: 'Employee E', stage: 'Design', riskAlert: 'Critical late-risk', riskReason: 'Deadline today', deadlineIdx: 2, startIdx: 0, status: 'Active', managerNote: '' },
        { id: 'ORD-029', name: 'Flyers', customer: 'Gym J', type: 'B2B', value: 3000000, assignee: 'Employee E', stage: 'Printing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 5, startIdx: 3, status: 'Active', managerNote: '' },
        { id: 'ORD-030', name: 'Vouchers', customer: 'Spa K', type: 'B2B', value: 2500000, assignee: 'Employee E', stage: 'QC & Packing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 6, startIdx: 5, status: 'Active', managerNote: '' },
        { id: 'ORD-031', name: 'Stickers', customer: 'Cafe L', type: 'B2C', value: 1000000, assignee: 'Employee E', stage: 'Finishing', riskAlert: 'Normal', riskReason: '', deadlineIdx: 6, startIdx: 4, status: 'Active', managerNote: '' },
        { id: 'ORD-010', name: 'Menu Reprint', customer: 'Restaurant M', type: 'B2B', value: 4000000, assignee: 'Employee B', stage: 'Waiting Delivery', riskAlert: 'Normal', riskReason: '', deadlineIdx: 1, startIdx: -1, status: 'Completed', managerNote: '' },
        { id: 'ORD-011', name: 'ID Badges', customer: 'School N', type: 'B2B', value: 2000000, assignee: 'Employee D', stage: 'Delivery', riskAlert: 'Normal', riskReason: '', deadlineIdx: 2, startIdx: 0, status: 'Completed', managerNote: '' },
        { id: 'ORD-012', name: 'Photo Book', customer: 'Client O', type: 'B2C', value: 1500000, assignee: 'Employee A', stage: 'Design', riskAlert: 'Normal', riskReason: '', deadlineIdx: 5, startIdx: 4, status: 'Active', managerNote: '' },
        { id: 'ORD-013', name: 'Promo Merch', customer: 'Agency P', type: 'B2B', value: 12000000, assignee: 'Employee C', stage: 'Finishing', riskAlert: 'Monitor', riskReason: 'Due in 2 days', deadlineIdx: 4, startIdx: 2, status: 'Active', managerNote: '' }
    ];
}

function calculatePriorityScore(order) {
    if (order.status === 'Completed') return { score: 0, level: 'Completed', breakdown: [] };
    if (order.manualPriority) return { score: 999, level: order.manualPriority, breakdown: [{ factor: 'Manager Override', pts: 999 }] };

    let score = 0;
    let breakdown = [];
    
    const daysUntilDue = order.deadlineIdx - TODAY_IDX;
    if (daysUntilDue <= 0) { score += 40; breakdown.push({ factor: 'Deadline Today/Past', pts: 40 }); }
    else if (daysUntilDue <= 2) { score += 25; breakdown.push({ factor: 'Deadline 1-2 Days', pts: 25 }); }
    else if (daysUntilDue === 3) { score += 15; breakdown.push({ factor: 'Deadline 3 Days', pts: 15 }); }

    if (order.type === 'B2B') { score += 25; breakdown.push({ factor: 'B2B Customer', pts: 25 }); }
    if (order.value > 10000000) { score += 20; breakdown.push({ factor: 'High Value', pts: 20 }); }
    
    if (order.stage === 'Finishing' || order.stage === 'Printing') { score += 10; breakdown.push({ factor: 'Bottleneck Stage', pts: 10 }); }
    if (order.riskAlert.includes('Critical')) { score += 30; breakdown.push({ factor: 'Cancellation Risk', pts: 30 }); }

    let level = 'D';
    if (score >= 80) level = 'A';
    else if (score >= 60) level = 'B';
    else if (score >= 40) level = 'C';

    return { score, level, breakdown };
}

function processOrders(orders) {
    orders.forEach(o => {
        const p = calculatePriorityScore(o);
        o.priorityScore = p.score;
        o.priorityLevel = p.level;
        o.priorityBreakdown = p.breakdown;

        
        // Re-calculate risk dynamically based on deadline
        if (o.status === 'Active' && !o.manualPriority) {
            const daysUntilDue = o.deadlineIdx - TODAY_IDX;
            if (daysUntilDue < 0) { o.riskAlert = 'Critical late-risk'; o.riskReason = 'Past due'; }
            else if (daysUntilDue === 0) { o.riskAlert = 'Critical late-risk'; o.riskReason = 'Deadline today'; }
            else if (daysUntilDue === 1) { o.riskAlert = 'Monitor'; o.riskReason = 'Due tomorrow'; }
            else { o.riskAlert = 'Normal'; o.riskReason = ''; }
        }
    });

    MOCK_EMPLOYEES.forEach(emp => {
        let empOrders = orders.filter(o => o.assignee === emp && o.status === 'Active');
        empOrders.sort((a, b) => b.priorityScore - a.priorityScore);
        empOrders.forEach((o, idx) => o.suggestedSequence = idx + 1);
    });
    return orders;
}

function getWorkloadStats(orders) {
    let stats = {};
    MOCK_EMPLOYEES.forEach(emp => {
        const empOrders = orders.filter(o => o.assignee === emp && o.status === 'Active');
        const highPrio = empOrders.filter(o => o.priorityLevel === 'A' || o.priorityLevel === 'B').length;
        const isCritical = empOrders.length > 2 && highPrio >= 2;
        const isOverload = empOrders.length > 2 && !isCritical;
        stats[emp] = { count: empOrders.length, highPrio, isCritical, isOverload, orders: empOrders };
    });
    return stats;
}
