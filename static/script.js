// Eco Guard UI Controller - Integrated with FastAPI REST API

// Global State
const state = {
    token: localStorage.getItem("eco_guard_token") || null,
    user: JSON.parse(localStorage.getItem("eco_guard_user")) || null,
    isSignupMode: false
};

// View Switcher Logic
window.switchView = function(viewId) {
    if (viewId === 'login') {
        window.location.href = '/login.html';
        return;
    }
    
    document.querySelectorAll('.app-view').forEach(view => {
        view.classList.remove('active');
    });
    const targetView = document.getElementById(`${viewId}-view`);
    if (targetView) {
        targetView.classList.add('active');
    }
    
    document.querySelectorAll('.top-nav .nav-item').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeBtn = document.getElementById(`nav-${viewId}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    const viewport = document.querySelector('.app-content');
    if (viewport) viewport.scrollTop = 0;
};

// UI Elements
const els = {
    toastContainer: document.getElementById("toast-container"),
    headerAuthSection: document.getElementById("header-auth-section"),
    
    // Hero Stats
    heroDevicesCount: document.getElementById("hero-devices-count"),
    heroAqiValue: document.getElementById("hero-aqi-value"),
    heroPointsValue: document.getElementById("hero-points-value"),
    liveAqiMetric: document.getElementById("live-aqi-metric"),
    liveAlertsMetric: document.getElementById("live-alerts-metric"),

    // Dashboard Metrics
    dashboardAqi: document.getElementById("dashboard-aqi"),
    dashboardPoints: document.getElementById("dashboard-points"),
    dashboardDevices: document.getElementById("dashboard-devices"),
    dashboardAlerts: document.getElementById("dashboard-alerts"),
    dashboardAlertsContainer: document.getElementById("dashboard-alerts-container"),
    dashboardQueueContainer: document.getElementById("dashboard-queue-container"),

    // Forms
    ewasteForm: document.getElementById("ewaste-form"),
    pollutionForm: document.getElementById("pollution-form"),

    // Dynamic Lists
    pickupsListContainer: document.getElementById("pickups-list-container"),
    rewardsCatalogList: document.getElementById("rewards-catalog-list"),
    rewardsPointsWallet: document.getElementById("rewards-points-wallet"),
    tipsContainer: document.getElementById("tips-container")
};

// Utility: Show Toast Notification
function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast ${type === "error" ? "error" : type === "info" ? "info" : ""}`;
    toast.innerHTML = `
        <div style="font-size: 1.25rem;">${type === "error" ? "❌" : type === "info" ? "ℹ️" : "✨"}</div>
        <div>${message}</div>
    `;
    els.toastContainer.appendChild(toast);
    
    // Auto-remove toast after 4.5s
    setTimeout(() => {
        toast.classList.add("fade-out");
        setTimeout(() => toast.remove(), 400);
    }, 4500);
}

// Check logged in state and update headers
function updateAuthStateUI() {
    if (state.token && state.user) {
        // User logged in
        els.headerAuthSection.innerHTML = `
            <div class="header-user-pill">
                👤 ${state.user.full_name.split(' ')[0]} 
                <strong style="margin-left: 8px;">${state.user.green_points} pts</strong>
                <a class="header-logout-btn" id="logout-btn" href="#logout" title="Log Out">✖</a>
            </div>
        `;
        document.getElementById("logout-btn").addEventListener("click", (e) => {
            e.preventDefault();
            logout();
        });
        
        // Hide login card if user is logged in
        els.authCard.innerHTML = `
            <div style="text-align: center; padding: 24px 0;">
                <div style="font-size: 3rem; margin-bottom: 12px;">🌱</div>
                <h3>Welcome back, ${state.user.full_name}!</h3>
                <p class="section-copy" style="margin-bottom: 24px;">Your wallet has <strong>${state.user.green_points} Green Points</strong>. Keep reporting pollution and scheduling pickups to earn more rewards!</p>
                <button class="button primary" onclick="logout()">Log Out of Account</button>
            </div>
        `;
    } else {
        // Guest mode
        els.headerAuthSection.innerHTML = `
            <a class="header-cta" id="header-login-btn" href="#login" onclick="switchView('login')">Login</a>
        `;
        resetAuthCardForm();
    }
}

// Reset auth card back to original form
function resetAuthCardForm() {
    els.authCard.innerHTML = `
        <h3 id="auth-title">Welcome Back</h3>
        <p class="section-copy" id="auth-subtitle">Log in with your email to continue tracking waste, monitoring alerts, and redeeming rewards.</p>
        <form id="auth-form" class="input-grid" style="gap: 12px;">
            <input type="email" id="auth-email" class="input-field" placeholder="Email Address (e.g. test@ecoguard.com)" required>
            <input type="text" id="auth-fullname" class="input-field" placeholder="Your Full Name" style="display: none;">
            <input type="password" id="auth-password" class="input-field" placeholder="Password (e.g. password123)" required>
            <div class="login-actions" style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center; width: 100%;">
                <a href="#auth" id="auth-toggle" class="text-link">Don't have an account? Sign Up</a>
                <button class="button primary" id="auth-submit-btn" type="submit">Login</button>
            </div>
        </form>
        <div class="divider"><span>or continue with</span></div>
        <div class="social-row">
            <span style="cursor: pointer;" onclick="alert('Social login simulated!')">Google</span>
            <span style="cursor: pointer;" onclick="alert('Social login simulated!')">Facebook</span>
            <span style="cursor: pointer;" onclick="alert('Social login simulated!')">Apple</span>
        </div>
    `;
    
    // Re-bind elements
    els.authForm = document.getElementById("auth-form");
    els.authTitle = document.getElementById("auth-title");
    els.authSubtitle = document.getElementById("auth-subtitle");
    els.authEmail = document.getElementById("auth-email");
    els.authFullname = document.getElementById("auth-fullname");
    els.authPassword = document.getElementById("auth-password");
    els.authToggle = document.getElementById("auth-toggle");
    els.authSubmitBtn = document.getElementById("auth-submit-btn");

    els.authToggle.addEventListener("click", toggleAuthMode);
    els.authForm.addEventListener("submit", handleAuthSubmit);
}

// Toggle between Login and Signup modes
function toggleAuthMode(e) {
    e.preventDefault();
    state.isSignupMode = !state.isSignupMode;
    if (state.isSignupMode) {
        els.authTitle.innerText = "Join Eco Guard";
        els.authSubtitle.innerText = "Create an account to start earning points for environment actions.";
        els.authFullname.style.display = "block";
        els.authFullname.required = true;
        els.authSubmitBtn.innerText = "Register";
        els.authToggle.innerText = "Already have an account? Log In";
    } else {
        els.authTitle.innerText = "Welcome Back";
        els.authSubtitle.innerText = "Log in with your email to continue tracking waste, monitoring alerts, and redeeming rewards.";
        els.authFullname.style.display = "none";
        els.authFullname.required = false;
        els.authSubmitBtn.innerText = "Login";
        els.authToggle.innerText = "Don't have an account? Sign Up";
    }
}

// Handle Login / Signup submit
async function handleAuthSubmit(e) {
    e.preventDefault();
    const email = els.authEmail.value;
    const password = els.authPassword.value;
    const fullName = els.authFullname.value;
    
    const endpoint = state.isSignupMode ? "/api/auth/signup" : "/api/auth/login";
    const body = state.isSignupMode 
        ? { email, password, full_name: fullName }
        : { email, password };
        
    try {
        const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        
        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.detail || "Authentication failed");
        }
        
        // Save auth data
        state.token = data.access_token;
        state.user = {
            email: data.email,
            full_name: data.full_name,
            green_points: data.green_points
        };
        
        localStorage.setItem("eco_guard_token", state.token);
        localStorage.setItem("eco_guard_user", JSON.stringify(state.user));
        
        showToast(`Successfully logged in as ${state.user.full_name}!`);
        
        updateAuthStateUI();
        loadDashboardStats();
        loadPickups();
        switchView('dashboard');
        
    } catch (err) {
        showToast(err.message, "error");
    }
}

// Logout function
function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem("eco_guard_token");
    localStorage.removeItem("eco_guard_user");
    
    showToast("Logged out successfully.", "info");
    updateAuthStateUI();
    loadDashboardStats();
    loadPickups();
    switchView('dashboard');
}

// Fetch and Render Dashboard Metrics
async function loadDashboardStats() {
    const headers = {};
    if (state.token) {
        headers["Authorization"] = `Bearer ${state.token}`;
    }
    
    try {
        const res = await fetch("/api/dashboard/stats", { headers });
        const data = await res.json();
        
        if (res.ok) {
            // Update Dashboard metrics
            els.dashboardAqi.innerText = data.aqi;
            els.dashboardPoints.innerText = data.green_points;
            els.dashboardDevices.innerText = data.tracked_devices.toLocaleString();
            els.dashboardAlerts.innerText = String(data.open_alerts).padStart(2, '0');
            
            // Also update hero card metrics
            els.liveAqiMetric.innerText = data.aqi;
            els.liveAlertsMetric.innerText = String(data.open_alerts).padStart(2, '0');
            
            if (els.heroDevicesCount) els.heroDevicesCount.innerText = data.tracked_devices.toLocaleString();
            if (els.heroPointsValue) els.heroPointsValue.innerText = `${data.green_points} pts`;
            if (els.rewardsPointsWallet) els.rewardsPointsWallet.innerText = data.green_points;

            // Render live queue
            els.dashboardQueueContainer.innerHTML = data.intake_queue.map(q => `
                <div class="queue-item">
                    <strong>${q.id}</strong>
                    <span>${q.desc}</span>
                    <em class="status ${q.risk.includes('High') ? 'danger' : q.risk.includes('Medium') ? 'warning' : 'success'}">${q.risk}</em>
                </div>
            `).join('');
        }
    } catch (err) {
        console.error("Failed to load dashboard stats:", err);
    }
}

// Fetch and Render Pickups List
async function loadPickups() {
    if (!state.token) {
        els.pickupsListContainer.innerHTML = `
            <article class="timeline-card" style="width: 100%;">
                <div class="pickup-id">Pickup ID: <strong>#EW-GUEST</strong></div>
                <div style="padding: 16px 0; color: var(--muted); text-align:center;">
                    <p style="margin-bottom:12px;">Log in to schedule and track your personal recycler pickup list!</p>
                    <button class="button primary" onclick="switchView('login')">Log In Now</button>
                </div>
            </article>
        `;
        return;
    }
    
    try {
        const res = await fetch("/api/pickups", {
            headers: { "Authorization": `Bearer ${state.token}` }
        });
        const pickups = await res.json();
        
        if (res.ok) {
            if (pickups.length === 0) {
                els.pickupsListContainer.innerHTML = `
                    <article class="timeline-card" style="width: 100%;">
                        <div class="pickup-id">Pickup Status</div>
                        <div style="padding: 20px; color: var(--muted); text-align: center;">
                            <p style="margin-bottom: 0;">You have no scheduled pickups yet. Use the E-waste form above to schedule your first pickup!</p>
                        </div>
                    </article>
                `;
            } else {
                els.pickupsListContainer.innerHTML = pickups.map(p => {
                    const step1 = "done";
                    const step2 = p.status === "scheduled" ? "active" : "done";
                    const step3 = p.status === "in transit" ? "active" : p.status === "completed" ? "done" : "pending";
                    const step4 = p.status === "completed" ? "done" : "pending";
                    
                    return `
                        <article class="timeline-card" style="width: 100%; margin-bottom: 16px;">
                            <div class="pickup-id">Pickup ID: <strong>#EW-${100 + p.id}</strong></div>
                            <div style="margin: 10px 0; font-weight:700; font-size:1.1rem; color:var(--green-900);">
                                📦 ${p.item_type} (${p.weight_estimate} kg)
                            </div>
                            <div class="timeline" style="margin-top: 14px;">
                                <div class="timeline-item ${step1}"><span>1</span><div><strong>Pickup Requested</strong><p>Date Scheduled: ${p.preferred_date}</p></div></div>
                                <div class="timeline-item ${step2}"><span>2</span><div><strong>Recycler Assigned</strong><p>Status: ${p.status.toUpperCase()}</p></div></div>
                                <div class="timeline-item ${step3}"><span>3</span><div><strong>Collection in Progress</strong><p>Recycler: Adam (Partner ID #342)</p></div></div>
                                <div class="timeline-item ${step4}"><span>4</span><div><strong>Disposal Completed</strong><p>Environment friendly recycling process</p></div></div>
                            </div>
                        </article>
                    `;
                }).join('');
            }
        }
    } catch (err) {
        console.error("Failed to load pickups:", err);
    }
}

// Fetch and Render Rewards Catalog
async function loadRewardsCatalog() {
    try {
        const res = await fetch("/api/rewards/catalog");
        const catalog = await res.json();
        
        if (res.ok) {
            els.rewardsCatalogList.innerHTML = catalog.map(item => `
                <article class="reward-item">
                    <div style="display: flex; justify-content: space-between; align-items: start; width:100%;">
                        <div>
                            <strong style="font-size: 1.15rem; margin-bottom:4px;">${item.title}</strong>
                            <p style="margin: 0; font-size:0.9rem; color:var(--muted);">${item.description}</p>
                            <span style="font-weight: 700; color:var(--green-900); font-size:0.95rem; margin-top:8px; display:inline-block;">Cost: ${item.points_cost} points</span>
                        </div>
                        <button class="button secondary" type="button" onclick="redeemReward(${item.id}, '${item.title}', ${item.points_cost})" style="padding: 10px 14px; border-radius:12px;">Redeem</button>
                    </div>
                </article>
            `).join('');
        }
    } catch (err) {
        console.error("Failed to load rewards:", err);
    }
}

// Redeem Reward action
window.redeemReward = async function(rewardId, title, pointsCost) {
    if (!state.token) {
        showToast("Please log in to redeem rewards!", "error");
        switchView('login');
        return;
    }
    
    if (state.user.green_points < pointsCost) {
        showToast(`Insufficient points! You need ${pointsCost} points but have only ${state.user.green_points}.`, "error");
        return;
    }
    
    if (!confirm(`Are you sure you want to redeem "${title}" for ${pointsCost} Green Points?`)) {
        return;
    }
    
    try {
        const res = await fetch("/api/rewards/redeem", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${state.token}`
            },
            body: JSON.stringify({ reward_id: rewardId })
        });
        
        const data = await res.json();
        
        if (res.ok) {
            // Update local user points
            state.user.green_points = data.new_green_points;
            localStorage.setItem("eco_guard_user", JSON.stringify(state.user));
            
            showToast(`Redeemed! Your Coupon Code: ${data.coupon_code}`, "success");
            
            updateAuthStateUI();
            loadDashboardStats();
        } else {
            throw new Error(data.detail || "Failed to redeem reward");
        }
    } catch (err) {
        showToast(err.message, "error");
    }
};

// Handle E-waste pickup scheduling submit
els.ewasteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.token) {
        showToast("Please log in to schedule pickups and earn Green Points!", "error");
        switchView('login');
        return;
    }
    
    const item = document.getElementById("ewaste-item").value;
    const weight = parseFloat(document.getElementById("ewaste-weight").value);
    const date = document.getElementById("ewaste-date").value;
    const address = document.getElementById("ewaste-address").value;
    
    try {
        const res = await fetch("/api/pickups", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${state.token}`
            },
            body: JSON.stringify({
                item_type: item,
                weight_estimate: weight,
                preferred_date: date,
                address: address
            })
        });
        
        const data = await res.json();
        
        if (res.ok) {
            showToast(`Pickup scheduled! ID: ${data.pickup_id}. Earned +30 Green Points!`);
            
            // Clear inputs
            els.ewasteForm.reset();
            
            // Refresh points
            state.user.green_points = data.new_green_points;
            localStorage.setItem("eco_guard_user", JSON.stringify(state.user));
            
            updateAuthStateUI();
            loadDashboardStats();
            loadPickups();
        } else {
            throw new Error(data.detail || "Failed to schedule pickup");
        }
    } catch (err) {
        showToast(err.message, "error");
    }
});

// Handle Pollution Report submit
els.pollutionForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.token) {
        showToast("Please log in to submit pollution reports and earn Green Points!", "error");
        switchView('login');
        return;
    }
    
    const title = document.getElementById("pollution-title").value;
    const desc = document.getElementById("pollution-desc").value;
    const category = document.getElementById("pollution-category").value;
    const severity = document.getElementById("pollution-severity").value;
    const address = document.getElementById("pollution-address").value;
    
    try {
        const res = await fetch("/api/reports", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${state.token}`
            },
            body: JSON.stringify({
                category,
                title,
                description: desc,
                address,
                severity
            })
        });
        
        const data = await res.json();
        
        if (res.ok) {
            showToast("Pollution report submitted! +20 Green Points added to your wallet.");
            
            els.pollutionForm.reset();
            
            state.user.green_points = data.new_green_points;
            localStorage.setItem("eco_guard_user", JSON.stringify(state.user));
            
            updateAuthStateUI();
            loadDashboardStats();
        } else {
            throw new Error(data.detail || "Failed to submit pollution report");
        }
    } catch (err) {
        showToast(err.message, "error");
    }
});

// Load Eco Tips Dynamically
async function loadEcoTips() {
    try {
        const res = await fetch("/api/tips");
        const tips = await res.json();
        
        if (res.ok) {
            els.tipsContainer.innerHTML = tips.map(tip => `
                <article class="tip-item">
                    <strong>${tip.title}</strong>
                    <p>${tip.desc}</p>
                </article>
            `).join('');
        }
    } catch (err) {
        console.error("Failed to load eco tips:", err);
    }
}

// Initial Setup
function init() {
    updateAuthStateUI();
    loadDashboardStats();
    loadPickups();
    loadRewardsCatalog();
    loadEcoTips();
    
    // Auto refresh metrics every 30 seconds
    setInterval(loadDashboardStats, 30000);
}

// Execute initial load
init();
