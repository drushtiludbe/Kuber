
/* =====================================================
   RECOVERIQ — FINTECH DEMO
   Local-first prototype
   Storage: localStorage
   All borrower data is fictional.
===================================================== */

const STORAGE_KEY = "recoveriq_demo_v1";

const agents = [
    { id: "A1", name: "Agent A", pin: "400019", city: "Mumbai" },
    { id: "A2", name: "Agent B", pin: "400050", city: "Mumbai" },
    { id: "A3", name: "Agent C", pin: "400076", city: "Mumbai" }
];

const seedCases = [
    {
        id: "RIQ-1001", account: "ACC-1001",
        name: "Aarav Mehta", city: "Mumbai", state: "Maharashtra",
        pin: "400019", amount: 18500, dpd: 18, missed: 1,
        status: "Pending", agent: "Agent A",
        notes: [], visits: [], nudges: [], promises: [],
        created: new Date().toISOString()
    },
    {
        id: "RIQ-1002", account: "ACC-1002",
        name: "Riya Shah", city: "Mumbai", state: "Maharashtra",
        pin: "400050", amount: 32000, dpd: 65, missed: 3,
        status: "In Progress", agent: "Agent B",
        notes: [], visits: [], nudges: [], promises: [],
        created: new Date().toISOString()
    },
    {
        id: "RIQ-1003", account: "ACC-1003",
        name: "Kabir Desai", city: "Pune", state: "Maharashtra",
        pin: "411001", amount: 12400, dpd: 7, missed: 1,
        status: "Pending", agent: "",
        notes: [], visits: [], nudges: [], promises: [],
        created: new Date().toISOString()
    },
    {
        id: "RIQ-1004", account: "ACC-1004",
        name: "Anaya Rao", city: "Nashik", state: "Maharashtra",
        pin: "422001", amount: 47500, dpd: 110, missed: 5,
        status: "In Progress", agent: "Agent C",
        notes: [], visits: [], nudges: [], promises: [],
        created: new Date().toISOString()
    },
    {
        id: "RIQ-1005", account: "ACC-1005",
        name: "Dev Kulkarni", city: "Mumbai", state: "Maharashtra",
        pin: "400019", amount: 21000, dpd: 32, missed: 2,
        status: "Promise to Pay", agent: "Agent A",
        notes: [], visits: [], nudges: [], promises: [],
        created: new Date().toISOString()
    },
    {
        id: "RIQ-1006", account: "ACC-1006",
        name: "Mira Patil", city: "Pune", state: "Maharashtra",
        pin: "411001", amount: 0, dpd: 0, missed: 0,
        status: "Recovered", agent: "Agent B",
        notes: [], visits: [], nudges: [], promises: [],
        created: new Date().toISOString()
    }
];

const seedPromises = [
    {
        id: "PTP-001",
        caseId: "RIQ-1005",
        amount: 21000,
        date: dateOffset(1),
        status: "Open",
        created: new Date().toISOString()
    }
];

let db = loadData();
let currentRole = localStorage.getItem("riq_role") || "executive";
let activeCaseId = null;

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
    } catch (error) {
        console.error("Storage error:", error);
    }

    return {
        cases: structuredClone(seedCases),
        payments: [],
        promises: structuredClone(seedPromises),
        audit: [],
        offlineQueue: [],
        agentCapacity: { "Agent A": 0, "Agent B": 0, "Agent C": 0 }
    };
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function dateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split("T")[0];
}

function money(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function now() {
    return new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function toast(message) {
    const element = document.getElementById("toast");
    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
        element.classList.remove("show");
    }, 3000);
}

function logAction(action, caseId = "-", details = "") {
    db.audit.unshift({
        id: "LOG-" + Date.now(),
        action,
        caseId,
        details,
        actor: roleName(),
        time: new Date().toISOString()
    });

    saveData();
}

function roleName() {
    return {
        executive: "Executive",
        manager1: "Level-1 Manager",
        manager2: "Level-2 Manager",
        agent: "Field Agent"
    }[currentRole];
}

/* =====================================================
   RISK SCORING
===================================================== */

function calculateRisk(item) {
    let score = 0;
    let reasons = [];

    // Days past due: maximum 40 points
    if (item.dpd >= 90) {
        score += 40;
        reasons.push("90+ days overdue");
    } else if (item.dpd >= 60) {
        score += 30;
        reasons.push("60–89 days overdue");
    } else if (item.dpd >= 30) {
        score += 20;
        reasons.push("30–59 days overdue");
    } else if (item.dpd > 0) {
        score += 10;
        reasons.push("Less than 30 days overdue");
    }

    // Missed EMIs: maximum 35 points
    score += Math.min(item.missed * 7, 35);

    if (item.missed > 0) {
        reasons.push(item.missed + " missed EMI(s)");
    }

    // Outstanding amount: maximum 25 points
    if (item.amount >= 40000) {
        score += 25;
        reasons.push("High outstanding amount");
    } else if (item.amount >= 20000) {
        score += 15;
        reasons.push("Moderate outstanding amount");
    } else if (item.amount > 0) {
        score += 5;
        reasons.push("Lower outstanding amount");
    }

    score = Math.min(score, 100);

    const level = score >= 65 ? "High" :
                  score >= 35 ? "Medium" : "Low";

    const channel = level === "High" ? "Field Agent" : "Digital";

    return { score, level, channel, reasons };
}

function getRisk(item) {
    return calculateRisk(item);
}

/* =====================================================
   CASE HELPERS
===================================================== */

function getCase(id) {
    return db.cases.find(item => item.id === id);
}

function assignAgent(item, requestedAgent = "") {
    if (requestedAgent) {
        return requestedAgent;
    }

    const risk = getRisk(item);

    if (risk.channel === "Digital") return "";

    const matching = agents.filter(agent =>
        agent.pin === item.pin
    );

    const available = matching.length ? matching : agents;

    return available.sort((a, b) => {
        const countA = db.cases.filter(c =>
            c.agent === a.name && c.status !== "Recovered"
        ).length;

        const countB = db.cases.filter(c =>
            c.agent === b.name && c.status !== "Recovered"
        ).length;

        return countA - countB;
    })[0].name;
}

function activeCases() {
    return db.cases.filter(item => item.status !== "Recovered");
}

/* =====================================================
   NAVIGATION AND ROLE ACCESS
===================================================== */

const restrictedViews = {
    agent: ["overview", "agents", "cases", "engagement", "payments", "promises"],
    manager2: ["overview", "cases", "risk", "agents", "engagement", "payments", "promises"],
    manager1: ["overview", "cases", "risk", "agents", "engagement", "payments", "promises", "analytics"],
    executive: ["overview", "cases", "risk", "agents", "engagement", "payments", "promises", "analytics", "audit"]
};

function navigate(view) {
    if (!restrictedViews[currentRole].includes(view)) {
        toast("This view is not available for the selected demo role.");
        return;
    }

    document.querySelectorAll(".view").forEach(section => {
        section.classList.remove("active");
    });

    document.getElementById(view)?.classList.add("active");

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle("active", button.dataset.view === view);
    });

    const labels = {
        overview: "Overview",
        cases: "Case Management",
        risk: "Risk Intelligence",
        agents: "Agent Operations",
        engagement: "Digital Engagement",
        payments: "Payments",
        promises: "Promise-to-Pay",
        analytics: "Analytics",
        audit: "Audit Trail"
    };

    document.getElementById("currentPage").textContent = labels[view];

    document.getElementById("sidebar").classList.remove("open");

    renderAll();
}

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.view));
});

document.querySelectorAll("[data-view-link]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.viewLink));
});

document.getElementById("menuButton").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("roleSwitcher").addEventListener("change", event => {
    currentRole = event.target.value;
    localStorage.setItem("riq_role", currentRole);

    document.getElementById("userAvatar").textContent =
        roleName().charAt(0);

    document.querySelectorAll(".nav-item").forEach(button => {
        const allowed = restrictedViews[currentRole].includes(button.dataset.view);
        button.style.display = allowed ? "" : "none";
    });

    logAction("Demo role changed", "-", "Switched to " + roleName());
    navigate("overview");
    toast("Demo role changed to " + roleName());
});

/* =====================================================
   CASE INTAKE
===================================================== */

function openModal(id) {
    document.getElementById(id).classList.add("open");
}

function closeModal(id) {
    document.getElementById(id).classList.remove("open");
}

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll("[data-action='new-case']").forEach(button => {
    button.addEventListener("click", () => openModal("caseModal"));
});

document.getElementById("caseForm").addEventListener("submit", event => {
    event.preventDefault();

    const account = document.getElementById("accountNumber").value.trim().toUpperCase();

    if (db.cases.some(item => item.account.toUpperCase() === account)) {
        toast("Duplicate account detected. No new case was created.");
        return;
    }

    const item = {
        id: "RIQ-" + (1001 + Math.max(0, ...db.cases.map(c =>
            Number(c.id.split("-")[1]) - 1001)) + 1),
        account,
        name: document.getElementById("borrowerName").value.trim(),
        city: document.getElementById("borrowerCity").value.trim(),
        state: document.getElementById("borrowerState").value.trim(),
        pin: document.getElementById("borrowerPin").value.trim(),
        amount: Number(document.getElementById("outstandingAmount").value),
        dpd: Number(document.getElementById("dpd").value),
        missed: Number(document.getElementById("missedEmis").value),
        status: "Pending",
        agent: "",
        notes: [],
        visits: [],
        nudges: [],
        promises: [],
        created: new Date().toISOString()
    };

    item.agent = assignAgent(item,
        document.getElementById("assignedAgent").value);

    db.cases.push(item);

    const risk = getRisk(item);

    logAction(
        "New case created",
        item.id,
        "Risk score " + risk.score + "; " + risk.channel + " channel recommended."
    );

    saveData();
    event.target.reset();
    closeModal("caseModal");
    renderAll();

    toast("Case " + item.id + " created successfully.");
});

/* =====================================================
   CASE TABLE
===================================================== */

function renderCases() {
    const search = (document.getElementById("caseSearch")?.value || "").toLowerCase();
    const status = document.getElementById("statusFilter")?.value || "all";
    const riskFilter = document.getElementById("riskFilter")?.value || "all";

    const filtered = db.cases.filter(item => {
        const risk = getRisk(item);

        const matchesSearch =
            [item.id, item.account, item.name].join(" ").toLowerCase().includes(search);

        return matchesSearch &&
            (status === "all" || item.status === status) &&
            (riskFilter === "all" || risk.level === riskFilter);
    });

    document.getElementById("caseTable").innerHTML =
        filtered.map(item => {
            const risk = getRisk(item);

            return `
                <tr>
                    <td><strong>${escapeHTML(item.id)}</strong></td>
                    <td>${escapeHTML(item.name)}</td>
                    <td>${money(item.amount)}</td>
                    <td>${item.dpd}</td>
                    <td><span class="risk-badge risk-${risk.level.toLowerCase()}">${risk.level} · ${risk.score}</span></td>
                    <td>${risk.channel}</td>
                    <td>${statusBadge(item.status)}</td>
                    <td><button class="table-action" onclick="openCaseDetails('${item.id}')">Open</button></td>
                </tr>
            `;
        }).join("") || `<tr><td colspan="8" class="empty-state">No matching cases found.</td></tr>`;
}

function statusBadge(status) {
    let css = "status-pending";

    if (status === "Recovered") css = "status-recovered";
    if (status === "In Progress") css = "status-progress";
    if (status === "Disputed") css = "status-disputed";
    if (status === "Payment Pending") css = "status-payment";

    return `<span class="status-badge ${css}">${escapeHTML(status)}</span>`;
}

["caseSearch", "statusFilter", "riskFilter"].forEach(id => {
    document.getElementById(id).addEventListener("input", renderCases);
});

/* =====================================================
   CASE DETAILS AND ACTIONS
===================================================== */

function openCaseDetails(id) {
    const item = getCase(id);
    if (!item) return;

    activeCaseId = id;

    const risk = getRisk(item);

    document.getElementById("caseDetails").innerHTML = `
        <p class="eyebrow">SHARED CASE RECORD · ${escapeHTML(item.id)}</p>
        <h2>${escapeHTML(item.name)}</h2>
        <p class="muted">${escapeHTML(item.account)} · ${escapeHTML(item.city)}, ${escapeHTML(item.state)}</p>

        <div class="detail-grid">
            <div class="detail-box"><small>Outstanding</small><strong>${money(item.amount)}</strong></div>
            <div class="detail-box"><small>Days overdue</small><strong>${item.dpd} days</strong></div>
            <div class="detail-box"><small>Missed EMIs</small><strong>${item.missed}</strong></div>
            <div class="detail-box"><small>Risk score</small><strong>${risk.score}/100</strong></div>
            <div class="detail-box"><small>Channel</small><strong>${risk.channel}</strong></div>
            <div class="detail-box"><small>Assigned agent</small><strong>${escapeHTML(item.agent || "Not assigned")}</strong></div>
        </div>

        <p class="eyebrow">RISK EXPLANATION</p>
        <p class="muted">${risk.reasons.map(escapeHTML).join(" · ")}</p>

        <div class="detail-actions">
            <button class="btn primary" onclick="openAction('visit','${id}')">Log visit</button>
            <button class="btn secondary" onclick="openAction('note','${id}')">Add note</button>
            <button class="btn secondary" onclick="openAction('assign','${id}')">Assign agent</button>
            <button class="btn secondary" onclick="openAction('promise','${id}')">Record promise</button>
            <button class="btn secondary" onclick="openAction('payment','${id}')">Payment</button>
            <button class="btn secondary" onclick="openAction('dispute','${id}')">Raise dispute</button>
        </div>

        <div class="panel">
            <h3>Borrower notes</h3>
            ${item.notes.length ? item.notes.map(n => `
                <div class="history-row">
                    <div><strong>${escapeHTML(n.text)}</strong><small>${escapeHTML(n.actor)} · ${escapeHTML(n.time)}</small></div>
                </div>`).join("") : '<p class="muted">No notes recorded.</p>'}
        </div>

        <div class="panel">
            <h3>Case activity</h3>
            ${item.visits.map(v => `
                <div class="history-row">
                    <div><strong>Field visit</strong><small>${escapeHTML(v.time)} · ${escapeHTML(v.location)}</small></div>
                </div>`).join("")}
            ${item.nudges.map(n => `
                <div class="history-row">
                    <div><strong>${escapeHTML(n.channel)} reminder</strong><small>${escapeHTML(n.time)}</small></div>
                </div>`).join("")}
            ${item.promises.map(p => `
                <div class="history-row">
                    <div><strong>Promise: ${money(p.amount)}</strong><small>${escapeHTML(p.date)} · ${escapeHTML(p.status)}</small></div>
                </div>`).join("")}
        </div>
    `;

    openModal("detailModal");
}

function openAction(type, id) {
    activeCaseId = id;

    const item = getCase(id);
    if (!item) return;

    const content = document.getElementById("actionContent");

    const forms = {
        visit: `
            <p class="eyebrow">FIELD OPERATIONS</p>
            <h2>Record field visit</h2>
            <p class="muted">This records browser time and a manually selected demo location. It does not verify GPS.</p>
            <form id="actionForm">
                <label>Visit outcome
                    <select id="visitOutcome">
                        <option>Contact established</option>
                        <option>Borrower unavailable</option>
                        <option>Requested callback</option>
                        <option>Address verification required</option>
                    </select>
                </label>
                <label>Location note
                    <input id="visitLocation" value="${escapeHTML(item.city + ", " + item.state)}" required>
                </label>
                <label>Borrower statement
                    <textarea id="visitNote" rows="3"></textarea>
                </label>
                <button class="btn primary" type="submit">Save visit record</button>
            </form>`,
        note: `
            <p class="eyebrow">BORROWER RECORD</p>
            <h2>Add borrower note</h2>
            <form id="actionForm">
                <label>Borrower's statement
                    <textarea id="noteText" rows="4" required></textarea>
                </label>
                <button class="btn primary" type="submit">Save note</button>
            </form>`,
        assign: `
            <p class="eyebrow">CASE ALLOCATION</p>
            <h2>Assign field agent</h2>
            <form id="actionForm">
                <label>Select agent
                    <select id="agentChoice">
                        ${agents.map(a => `<option ${item.agent === a.name ? "selected" : ""}>${a.name}</option>`).join("")}
                    </select>
                </label>
                <button class="btn primary" type="submit">Confirm allocation</button>
            </form>`,
        promise: `
            <p class="eyebrow">REPAYMENT COMMITMENT</p>
            <h2>Record promise-to-pay</h2>
            <form id="actionForm">
                <label>Amount
                    <input id="actionPromiseAmount" type="number" min="1" max="${item.amount}" value="${item.amount}" required>
                </label>
                <label>Promise date
                    <input id="actionPromiseDate" type="date" min="${dateOffset(0)}" required>
                </label>
                <button class="btn primary" type="submit">Save promise</button>
            </form>`,
        payment: `
            <p class="eyebrow">PAYMENT COLLECTION</p>
            <h2>Initiate payment</h2>
            <form id="actionForm">
                <label>Amount
                    <input id="actionPaymentAmount" type="number" min="1" max="${item.amount}" value="${item.amount}" required>
                </label>
                <button class="btn primary" type="submit">Generate simulated link</button>
            </form>`,
        dispute: `
            <p class="eyebrow">CASE REVIEW</p>
            <h2>Raise a dispute</h2>
            <form id="actionForm">
                <label>Dispute reason
                    <textarea id="disputeReason" rows="3" required></textarea>
                </label>
                <button class="btn primary" type="submit">Submit dispute</button>
            </form>`
    };

    content.innerHTML = forms[type];

    document.getElementById("actionForm").addEventListener("submit", event => {
        event.preventDefault();

        const current = getCase(id);
        if (!current) return;

        if (type === "visit") {
            current.visits.push({
                outcome: document.getElementById("visitOutcome").value,
                location: document.getElementById("visitLocation").value,
                time: now()
            });

            current.status = "In Progress";

            const statement = document.getElementById("visitNote").value.trim();

            if (statement) {
                current.notes.push({
                    text: statement,
                    actor: roleName(),
                    time: now()
                });
            }

            logAction("Field visit recorded", id, "Outcome: " + current.visits.at(-1).outcome);
        }

        if (type === "note") {
            current.notes.push({
                text: document.getElementById("noteText").value.trim(),
                actor: roleName(),
                time: now()
            });

            logAction("Borrower note added", id);
        }

        if (type === "assign") {
            current.agent = document.getElementById("agentChoice").value;
            current.status = "In Progress";
            logAction("Agent assigned", id, current.agent);
        }

        if (type === "promise") {
            addPromise(
                current,
                Number(document.getElementById("actionPromiseAmount").value),
                document.getElementById("actionPromiseDate").value
            );
        }

        if (type === "payment") {
            createPayment(
                current,
                Number(document.getElementById("actionPaymentAmount").value)
            );
        }

        if (type === "dispute") {
            current.status = "Disputed";
            current.notes.push({
                text: "DISPUTE: " + document.getElementById("disputeReason").value,
                actor: roleName(),
                time: now()
            });

            logAction("Dispute submitted for review", id);
        }

        saveData();
        closeModal("actionModal");
        closeModal("detailModal");
        renderAll();
        toast("Case record updated.");
    });

    closeModal("detailModal");
    openModal("actionModal");
}

/* =====================================================
   PROMISE TO PAY
===================================================== */

function addPromise(item, amount, date) {
    const promise = {
        id: "PTP-" + Date.now(),
        caseId: item.id,
        amount,
        date,
        status: "Open",
        created: new Date().toISOString()
    };

    db.promises.push(promise);
    item.promises.push(promise);
    item.status = "Promise to Pay";

    logAction("Promise-to-pay recorded", item.id, money(amount) + " by " + date);
}

/* =====================================================
   PAYMENTS
===================================================== */

function createPayment(item, amount) {
    if (amount > item.amount || amount <= 0) {
        toast("Payment amount must be within the outstanding balance.");
        return;
    }

    const payment = {
        id: "PAY-" + Date.now(),
        caseId: item.id,
        amount,
        status: "Awaiting confirmation",
        link: "DEMO-PAY-" + Math.random().toString(36).slice(2, 9).toUpperCase(),
        created: new Date().toISOString()
    };

    db.payments.push(payment);
    item.status = "Payment Pending";

    logAction("Payment link generated", item.id, payment.link);
}

function confirmPayment(id) {
    const payment = db.payments.find(p => p.id === id);
    if (!payment || payment.status !== "Awaiting confirmation") return;

    const item = getCase(payment.caseId);
    if (!item) return;

    if (payment.amount > item.amount) {
        toast("Outstanding balance has changed. Confirmation rejected.");
        return;
    }

    // Demonstration only: this button simulates gateway confirmation.
    payment.status = "Confirmed";
    payment.confirmedAt = new Date().toISOString();

    item.amount -= payment.amount;

    if (item.amount === 0) {
        item.status = "Recovered";
    } else {
        item.status = "In Progress";
    }

    logAction("Simulated gateway confirmation", item.id, money(payment.amount));
    saveData();
    renderAll();
    toast("Demo payment confirmed. Case balance updated.");
}

/* =====================================================
   DIGITAL ENGAGEMENT
===================================================== */

document.getElementById("nudgeForm").addEventListener("submit", event => {
    event.preventDefault();

    const item = getCase(document.getElementById("nudgeCase").value);
    if (!item) return;

    const channel = document.getElementById("nudgeChannel").value;
    const message = document.getElementById("nudgeMessage").value.trim();

    // Frequency cap: maximum 2 demo nudges per case in 24 hours.
    const lastDay = Date.now() - 86400000;

    const recent = item.nudges.filter(n =>
        new Date(n.created).getTime() > lastDay
    );

    if (recent.length >= 2) {
        toast("Contact frequency cap reached for this case.");
        return;
    }

    // Quiet hours: 9 PM to 9 AM.
    const hour = new Date().getHours();

    if (hour >= 21 || hour < 9) {
        toast("Quiet hours active. Reminder cannot be scheduled now.");
        return;
    }

    item.nudges.push({
        channel,
        message,
        time: now(),
        created: new Date().toISOString()
    });

    logAction("Simulated digital nudge", item.id, channel);

    saveData();
    event.target.reset();
    renderAll();
    toast("Reminder simulated successfully. No real message sent.");
});

/* =====================================================
   PAYMENT FORM
===================================================== */

document.getElementById("paymentForm").addEventListener("submit", event => {
    event.preventDefault();

    const item = getCase(document.getElementById("paymentCase").value);
    const amount = Number(document.getElementById("paymentAmount").value);

    if (!item || amount > item.amount || amount <= 0) {
        toast("Invalid payment amount.");
        return;
    }

    createPayment(item, amount);
    saveData();
    event.target.reset();
    renderAll();
    toast("Demo payment link generated.");
});

/* =====================================================
   PROMISE FORM
===================================================== */

document.getElementById("promiseForm").addEventListener("submit", event => {
    event.preventDefault();

    const item = getCase(document.getElementById("promiseCase").value);
    const amount = Number(document.getElementById("promiseAmount").value);
    const date = document.getElementById("promiseDate").value;

    if (!item || amount <= 0 || amount > item.amount) {
        toast("Invalid promise amount.");
        return;
    }

    if (date < dateOffset(0)) {
        toast("Select a valid promise date.");
        return;
    }

    addPromise(item, amount, date);
    saveData();
    event.target.reset();
    renderAll();
    toast("Promise recorded successfully.");
});

/* =====================================================
   PROMISE ESCALATION
===================================================== */

function checkPromises() {
    db.promises.forEach(promise => {
        if (promise.status !== "Open") return;

        if (promise.date < dateOffset(0)) {
            promise.status = "Broken";

            const item = getCase(promise.caseId);

            if (item) {
                item.status = "In Progress";
                item.notes.push({
                    text: "Promise-to-pay missed. Escalation required.",
                    actor: "System",
                    time: now()
                });
            }

            logAction("Broken promise escalated", promise.caseId,
                "Manager review required.");
        }
    });

    saveData();
}

/* =====================================================
   OFFLINE ACTION QUEUE
===================================================== */

function queueOfflineAction(action, payload) {
    db.offlineQueue.push({
        id: Date.now(),
        action,
        payload,
        time: new Date().toISOString()
    });

    saveData();
}

function syncOfflineQueue() {
    if (!navigator.onLine || !db.offlineQueue.length) return;

    const count = db.offlineQueue.length;

    db.offlineQueue = [];

    logAction("Offline queue synchronised", "-", count + " queued actions processed.");
    saveData();

    toast(count + " queued demo actions synchronised.");
}

window.addEventListener("online", syncOfflineQueue);

window.addEventListener("offline", () => {
    toast("Offline mode. Changes remain in local browser storage.");
});

/* =====================================================
   AGENT ALLOCATION
===================================================== */

function balanceWorkload() {
    const fieldCases = activeCases()
        .filter(item => getRisk(item).level === "High")
        .sort((a, b) => getRisk(b).score - getRisk(a).score);

    const loads = Object.fromEntries(agents.map(a => [a.name, 0]));

    fieldCases.forEach(item => {
        const matching = agents.filter(a => a.pin === item.pin);
        const pool = matching.length ? matching : agents;

        pool.sort((a, b) => loads[a.name] - loads[b.name]);

        item.agent = pool[0].name;
        loads[item.agent]++;
    });

    logAction("Agent workload balanced", "-", "Risk and PIN-code based demo allocation.");
    saveData();
    renderAll();
    toast("Agent workload recalculated.");
}

document.getElementById("balanceAgents").addEventListener("click", balanceWorkload);

/* =====================================================
   RENDER OVERVIEW
===================================================== */

function renderOverview() {
    const total = db.cases.reduce((sum, c) => sum + c.amount, 0);

    const recovered = db.payments
        .filter(p => p.status === "Confirmed")
        .reduce((sum, p) => sum + p.amount, 0);

    const original = total + recovered;

    document.getElementById("statTotal").textContent = db.cases.length;
    document.getElementById("statOutstanding").textContent = money(total);
    document.getElementById("statRecovered").textContent = money(recovered);

    document.getElementById("statRate").textContent =
        (original ? (recovered / original * 100) : 0).toFixed(1) + "%";

    const priority = activeCases()
        .sort((a, b) => getRisk(b).score - getRisk(a).score)
        .slice(0, 5);

    document.getElementById("priorityList").innerHTML = priority.map(item => {
        const risk = getRisk(item);

        return `
            <div class="priority-row">
                <div>
                    <strong>${escapeHTML(item.name)}</strong>
                    <small>${item.id} · ${money(item.amount)} · ${item.dpd} DPD</small>
                </div>
                <span class="risk-badge risk-${risk.level.toLowerCase()}">${risk.level}</span>
            </div>
        `;
    }).join("") || '<div class="empty-state">No pending cases.</div>';

    const levels = ["High", "Medium", "Low"];

    document.getElementById("riskDistribution").innerHTML =
        levels.map(level => {
            const count = activeCases().filter(c => getRisk(c).level === level).length;
            const percentage = activeCases().length ?
                count / activeCases().length * 100 : 0;

            return `
                <div class="risk-line">
                    <div class="risk-line-top">
                        <span>${level} risk</span><strong>${count}</strong>
                    </div>
                    <div class="risk-track">
                        <div class="risk-fill fill-${level.toLowerCase()}" style="width:${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join("");

    const steps = [
        ["Registered", db.cases.length],
        ["Field assigned", db.cases.filter(c => c.agent).length],
        ["Payment pending", db.cases.filter(c => c.status === "Payment Pending").length],
        ["Recovered", db.cases.filter(c => c.status === "Recovered").length]
    ];

    document.getElementById("pipelineSummary").innerHTML = steps.map(step => `
        <div class="pipeline-step">
            <strong>${step[1]}</strong>
            <small>${step[0]}</small>
        </div>
    `).join("");

    document.getElementById("recentActivity").innerHTML =
        db.audit.slice(0, 5).map(a => `
            <div class="history-row">
                <div><strong>${escapeHTML(a.action)}</strong>
                <small>${escapeHTML(a.caseId)} · ${escapeHTML(a.actor)}</small></div>
            </div>
        `).join("") || '<div class="empty-state">No recent activity.</div>';
}

/* =====================================================
   RENDER RISK
===================================================== */

function renderRisk() {
    document.getElementById("riskTable").innerHTML =
        [...activeCases()]
        .sort((a, b) => getRisk(b).score - getRisk(a).score)
        .map(item => {
            const risk = getRisk(item);

            return `
                <tr>
                    <td>${item.id}</td>
                    <td><strong>${risk.score}/100</strong></td>
                    <td><span class="risk-badge risk-${risk.level.toLowerCase()}">${risk.level}</span></td>
                    <td>${risk.reasons.map(escapeHTML).join(", ")}</td>
                    <td>${risk.channel}</td>
                </tr>
            `;
        }).join("") || '<tr><td colspan="5" class="empty-state">No active cases.</td></tr>';
}

document.getElementById("recalculateRisk").addEventListener("click", () => {
    logAction("Risk scores recalculated");
    renderAll();
    toast("Risk scores recalculated.");
});

/* =====================================================
   RENDER AGENTS
===================================================== */

function renderAgents() {
    document.getElementById("agentCards").innerHTML =
        agents.map(agent => {
            const assigned = activeCases().filter(c => c.agent === agent.name);
            const recovered = db.cases.filter(c =>
                c.agent === agent.name && c.status === "Recovered"
            ).length;

            return `
                <article class="agent-card">
                    <h3>${agent.name}</h3>
                    <p>${agent.city} · PIN ${agent.pin}</p>
                    <div class="agent-number">${assigned.length}</div>
                    <p>Active assigned cases</p>
                    <div class="progress-track" style="margin:14px 0">
                        <div class="progress-fill fill-low" style="width:${Math.min(assigned.length / 10 * 100, 100)}%"></div>
                    </div>
                    <p>${recovered} recovered cases in portfolio history</p>
                </article>
            `;
        }).join("");

    const work = db.cases.filter(c =>
        c.agent && (currentRole !== "agent" || c.agent === "Agent A")
    );

    document.getElementById("agentWorklist").innerHTML =
        work.map(item => `
            <div class="work-row">
                <div>
                    <strong>${item.id} · ${escapeHTML(item.name)}</strong>
                    <small>${escapeHTML(item.agent)} · ${money(item.amount)} · ${item.dpd} DPD</small>
                </div>
                <div class="detail-actions">
                    <button class="table-action" onclick="openCaseDetails('${item.id}')">Open</button>
                    <button class="table-action" onclick="openAction('visit','${item.id}')">Check-in</button>
                </div>
            </div>
        `).join("") || '<div class="empty-state">No assigned cases.</div>';

    const visits = db.cases.flatMap(c =>
        c.visits.map(v => ({...v, caseId: c.id, name: c.name}))
    );

    document.getElementById("visitHistory").innerHTML =
        visits.map(v => `
            <div class="history-row">
                <div><strong>${escapeHTML(v.caseId)} · ${escapeHTML(v.name)}</strong>
                <small>${escapeHTML(v.outcome)} · ${escapeHTML(v.location)}</small></div>
                <small>${escapeHTML(v.time)}</small>
            </div>
        `).join("") || '<div class="empty-state">No visits recorded yet.</div>';
}

/* =====================================================
   RENDER DIGITAL ENGAGEMENT
===================================================== */

function fillCaseSelect(id) {
    const select = document.getElementById(id);
    if (!select) return;

    const eligible = activeCases();

    select.innerHTML = eligible.map(item =>
        `<option value="${item.id}">${item.id} · ${escapeHTML(item.name)}</option>`
    ).join("");

    if (!eligible.length) {
        select.innerHTML = '<option value="">No active cases</option>';
    }
}

function renderEngagement() {
    document.getElementById("nudgeHistory").innerHTML =
        db.cases.flatMap(c =>
            c.nudges.map(n => ({...n, caseId: c.id, name: c.name}))
        ).map(n => `
            <div class="history-row">
                <div>
                    <strong>${escapeHTML(n.channel)} · ${escapeHTML(n.caseId)}</strong>
                    <small>${escapeHTML(n.message)}</small>
                </div>
                <small>${escapeHTML(n.time)}</small>
            </div>
        `).join("") || '<div class="empty-state">No reminders sent in demo mode.</div>';
}

/* =====================================================
   RENDER PAYMENTS
===================================================== */

function renderPayments() {
    document.getElementById("paymentHistory").innerHTML =
        db.payments.map(p => `
            <div class="history-row">
                <div>
                    <strong>${p.id} · ${escapeHTML(p.caseId)}</strong>
                    <small>${money(p.amount)} · ${escapeHTML(p.link)}</small>
                    <small>${escapeHTML(p.status)}</small>
                </div>
                ${p.status === "Awaiting confirmation"
                    ? `<button class="table-action" onclick="confirmPayment('${p.id}')">Simulate gateway confirmation</button>`
                    : '<span class="risk-badge risk-low">Confirmed</span>'}
            </div>
        `).join("") || '<div class="empty-state">No payment transactions.</div>';
}

/* =====================================================
   RENDER PROMISES
===================================================== */

function renderPromises() {
    document.getElementById("promiseHistory").innerHTML =
        db.promises.map(p => `
            <div class="history-row">
                <div>
                    <strong>${p.id} · ${escapeHTML(p.caseId)}</strong>
                    <small>${money(p.amount)} · Due ${escapeHTML(p.date)}</small>
                </div>
                <span class="risk-badge ${p.status === "Broken" ? "risk-high" : "risk-low"}">${escapeHTML(p.status)}</span>
            </div>
        `).join("") || '<div class="empty-state">No promises recorded.</div>';
}

/* =====================================================
   ANALYTICS
===================================================== */

function renderAnalytics() {
    const cases = db.cases;
    const total = cases.reduce((sum, c) => sum + c.amount, 0);
    const recovered = db.payments.filter(p => p.status === "Confirmed")
        .reduce((sum, p) => sum + p.amount, 0);

    const values = [
        ["Total accounts", cases.length],
        ["Outstanding", money(total)],
        ["Confirmed recovery", money(recovered)],
        ["Average DPD", cases.length ?
            (cases.reduce((sum, c) => sum + c.dpd, 0) / cases.length).toFixed(1) : 0]
    ];

    document.getElementById("analyticsStats").innerHTML =
        values.map(v => `
            <div class="analytics-stat">
                <small>${v[0]}</small>
                <strong>${v[1]}</strong>
            </div>
        `).join("");

    const groups = [
        ["0–30 days", c => c.dpd <= 30],
        ["31–60 days", c => c.dpd > 30 && c.dpd <= 60],
        ["61–90 days", c => c.dpd > 60 && c.dpd <= 90],
        ["90+ days", c => c.dpd > 90]
    ];

    document.getElementById("ageingChart").innerHTML =
        groups.map(([label, test]) => {
            const count = cases.filter(test).length;
            const percentage = cases.length ? count / cases.length * 100 : 0;

            return `
                <div class="bar-chart-row">
                    <div><span>${label}</span><strong>${count}</strong></div>
                    <div class="risk-track">
                        <div class="risk-fill fill-low" style="width:${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join("");

    const cities = [...new Set(cases.map(c => c.city))];

    document.getElementById("sentimentView").innerHTML =
        cities.map(city => {
            const group = cases.filter(c => c.city === city);
            const positive = group.filter(c =>
                c.status === "Recovered" || c.status === "Promise to Pay"
            ).length;

            const mood = positive >= group.length / 2 ? "Positive" : "Needs attention";

            return `
                <div class="sentiment-item">
                    <span>${escapeHTML(city)}</span>
                    <strong class="${mood === "Positive" ? "sentiment-positive" : "sentiment-negative"}">${mood}</strong>
                </div>
            `;
        }).join("") +
        '<p class="muted">Illustrative case-status proxy, not actual borrower sentiment.</p>';

    document.getElementById("agentPerformance").innerHTML =
        agents.map(agent => {
            const group = cases.filter(c => c.agent === agent.name);
            const closed = group.filter(c => c.status === "Recovered").length;

            return `
                <div class="history-row">
                    <div><strong>${agent.name}</strong>
                    <small>${group.length} assigned · ${closed} recovered</small></div>
                </div>
            `;
        }).join("");

    document.getElementById("borrowerNotes").innerHTML =
        cases.flatMap(c => c.notes.map(n => ({
            ...n,
            caseId: c.id,
            name: c.name
        }))).map(n => `
            <div class="history-row">
                <div><strong>${escapeHTML(n.caseId)} · ${escapeHTML(n.name)}</strong>
                <small>${escapeHTML(n.text)} · ${escapeHTML(n.actor)}</small></div>
                <small>${escapeHTML(n.time)}</small>
            </div>
        `).join("") || '<div class="empty-state">No borrower notes available.</div>';
}

/* =====================================================
   AUDIT TRAIL
===================================================== */

function renderAudit() {
    document.getElementById("auditHistory").innerHTML =
        db.audit.map(a => `
            <div class="audit-entry">
                <strong>${escapeHTML(a.action)}</strong>
                <p>${escapeHTML(a.caseId)} · ${escapeHTML(a.details)}</p>
                <time>${escapeHTML(new Date(a.time).toLocaleString("en-IN"))} · ${escapeHTML(a.actor)}</time>
            </div>
        `).join("") || '<div class="empty-state">No audit activity recorded.</div>';
}

document.getElementById("exportAudit").addEventListener("click", () => {
    const rows = [
        ["Action", "Case", "Details", "Actor", "Time"],
        ...db.audit.map(a => [a.action, a.caseId, a.details, a.actor, a.time])
    ];

    const csv = rows.map(row =>
        row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csv], {type: "text/csv"});
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "recoveriq-audit-demo.csv";
    link.click();

    URL.revokeObjectURL(url);
});

/* =====================================================
   RENDER ALL
===================================================== */

function renderAll() {
    renderOverview();
    renderCases();
    renderRisk();
    renderAgents();
    renderEngagement();
    renderPayments();
    renderPromises();
    renderAnalytics();
    renderAudit();

    fillCaseSelect("nudgeCase");
    fillCaseSelect("paymentCase");
    fillCaseSelect("promiseCase");
}

/* =====================================================
   INITIALISE
===================================================== */

document.getElementById("roleSwitcher").value = currentRole;

document.getElementById("userAvatar").textContent =
    roleName().charAt(0);

document.querySelectorAll(".nav-item").forEach(button => {
    button.style.display =
        restrictedViews[currentRole].includes(button.dataset.view) ? "" : "none";
});

checkPromises();
renderAll();

logAction("Demo session started", "-", roleName());

if (!navigator.onLine) {
    document.getElementById("connectionStatus").innerHTML =
        "<i></i> Offline mode";
}

window.addEventListener("online", () => {
    document.getElementById("connectionStatus").innerHTML =
        "<i></i> Local mode";
    syncOfflineQueue();
});

window.addEventListener("offline", () => {
    document.getElementById("connectionStatus").innerHTML =
        "<i></i> Offline mode";
});
