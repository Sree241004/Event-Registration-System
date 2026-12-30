"use strict";
const STORAGE_USERS = "skillora_users";
const STORAGE_WORKSHOPS = "skillora_workshops";
const STORAGE_REGISTRATIONS = "skillora_registrations";
const STORAGE_TICKETS = "skillora_tickets";
const STORAGE_ATTENDANCE = "skillora_attendance";
const SESSION_USER = "skillora_session_user";
const SESSION_REGISTRATION_COUNTS = "skillora_session_registration_counts";
function getNextSaturday(offsetWeeks) {
    const today = new Date();
    const saturday = new Date(today);
    const delta = (6 - today.getDay() + 7) % 7;
    saturday.setDate(today.getDate() + delta + offsetWeeks * 7);
    return saturday;
}
function isoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}
function displayDate(date) {
    return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
        .format(new Date(`${date}T12:00:00`));
}
function safeParse(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        if (value === null)
            return fallback;
        return JSON.parse(value);
    }
    catch {
        return fallback;
    }
}
function saveValue(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}
const demoUsers = [
    { id: 1, fullName: "Aarav Mehta", email: "user@skillora.demo", phone: "9876543210", password: "User@123", role: "user", experienceLevel: "Beginner", createdAt: "2026-01-01T10:00:00.000Z" },
    { id: 2, fullName: "Nisha Kapoor", email: "nisha@skillora.demo", phone: "9876501234", password: "User@123", role: "user", experienceLevel: "Intermediate", createdAt: "2026-01-02T10:00:00.000Z" },
    { id: 3, fullName: "Skillora Admin", email: "admin@skillora.demo", phone: "9000000000", password: "Admin@123", role: "admin", experienceLevel: "Advanced", createdAt: "2026-01-01T10:00:00.000Z" }
];
const seedWorkshops = [
    { id: 1, title: "Java Programming", date: isoDate(getNextSaturday(0)), startTime: "10:00", endTime: "16:00", duration: "6 Hours", mode: "Live Online", fee: 999, maximumSeats: 40, description: "Build strong programming fundamentals and create a practical Java application.", technology: "Java", icon: "bi-cup-hot", artClass: "art-java", difficulty: "Beginner", status: "available" },
    { id: 2, title: "Angular Development", date: isoDate(getNextSaturday(1)), startTime: "09:00", endTime: "17:00", duration: "8 Hours", mode: "Live Online", fee: 1499, maximumSeats: 30, description: "Create reusable components and a polished single-page application.", technology: "Angular", icon: "bi-shield-shaded", artClass: "art-angular", difficulty: "Intermediate", status: "available" },
    { id: 3, title: "Python Programming", date: isoDate(getNextSaturday(0)), startTime: "10:30", endTime: "16:30", duration: "6 Hours", mode: "Live Online", fee: 999, maximumSeats: 35, description: "Learn Python essentials through hands-on scripts and mini automation projects.", technology: "Python", icon: "bi-braces", artClass: "art-python", difficulty: "Beginner", badge: "Most Popular", status: "available" },
    { id: 4, title: "Data Analytics", date: isoDate(getNextSaturday(1)), startTime: "09:30", endTime: "17:30", duration: "8 Hours", mode: "Live Online", fee: 1999, maximumSeats: 25, description: "Clean, visualize and interpret real datasets to tell useful data stories.", technology: "Data", icon: "bi-bar-chart-line-fill", artClass: "art-data", difficulty: "Beginner", status: "available" }
];
let users = safeParse(STORAGE_USERS, []);
if (users.length === 0) {
    users = demoUsers;
    saveValue(STORAGE_USERS, users);
}
let workshops = safeParse(STORAGE_WORKSHOPS, []);
if (workshops.length === 0) {
    workshops = seedWorkshops;
    saveValue(STORAGE_WORKSHOPS, workshops);
}
let registrations = safeParse(STORAGE_REGISTRATIONS, []);
let tickets = safeParse(STORAGE_TICKETS, []);
let attendance = safeParse(STORAGE_ATTENDANCE, []);
function getSessionUser() {
    const id = sessionStorage.getItem(SESSION_USER);
    if (id === null)
        return null;
    return users.find((user) => user.id === Number(id)) ?? null;
}
function setSessionUser(user) {
    sessionStorage.setItem(SESSION_USER, String(user.id));
}
function logout() {
    const role = getSessionUser()?.role ?? "user";
    sessionStorage.removeItem(SESSION_USER);
    openAuth("login", role);
    updateAuthNavigation();
    showToast("Signed out successfully.", "success");
}
function getWorkshopById(id) {
    return workshops.find((workshop) => workshop.id === id);
}
function activeRegistrations(workshopId) {
    return registrations.filter((registration) => registration.workshopId === workshopId && registration.status !== "cancelled");
}
function availableSeats(workshop) {
    return Math.max(0, workshop.maximumSeats - activeRegistrations(workshop.id).length);
}
function validateName(value) {
    const name = value.trim();
    if (name === "")
        return "Enter your full name.";
    if (name.length < 3 || name.length > 60)
        return "Name must contain 3–60 characters.";
    return /^[A-Za-z][A-Za-z\s'-]+$/.test(name) ? "" : "Use only letters, spaces, apostrophes and hyphens.";
}
function validateEmail(value) {
    if (value.trim() === "")
        return "Enter your email address.";
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) ? "" : "Enter a valid email address.";
}
function validatePhone(value) {
    return /^[0-9]{10}$/.test(value.trim()) ? "" : "Enter exactly 10 numeric digits.";
}
function validateWorkshop(workshopId) {
    const workshop = getWorkshopById(workshopId);
    if (workshop === undefined || workshop.status !== "available")
        return "Select an available workshop.";
    if (availableSeats(workshop) === 0)
        return "This workshop is fully booked.";
    return "";
}
function validateExperience(value) {
    return ["Beginner", "Intermediate", "Advanced"].includes(value) ? "" : "Select an experience level.";
}
function normalizeEmail(value) {
    return value.trim().toLowerCase();
}
// Match normalized email and workshop. A cancelled registration releases its seat
// and may be replaced, without creating two active registrations.
function isDuplicateRegistration(email, workshopId, userId) {
    return registrations.filter(registration => registration.workshopId === workshopId &&
        registration.status !== "cancelled" &&
        (normalizeEmail(registration.email) === normalizeEmail(email) || registration.userId === userId)).length > 0;
}
function validateRegistration(input, user) {
    const errors = {};
    const nameError = validateName(input.fullName);
    const emailError = validateEmail(input.email);
    const phoneError = validatePhone(input.phone);
    const workshopError = validateWorkshop(input.workshopId);
    const levelError = validateExperience(input.experienceLevel);
    if (nameError)
        errors.fullName = nameError;
    if (emailError)
        errors.email = emailError;
    else if (normalizeEmail(input.email) !== normalizeEmail(user.email))
        errors.email = "Use the email address of your signed-in account.";
    if (phoneError)
        errors.phone = phoneError;
    if (workshopError)
        errors.workshopSelect = workshopError;
    else if (isDuplicateRegistration(input.email, input.workshopId, user.id))
        errors.workshopSelect = "You have already registered for this workshop.";
    if (levelError)
        errors.experienceLevel = levelError;
    return errors;
}
function readSessionRegistrationCounts() {
    try {
        const value = JSON.parse(sessionStorage.getItem(SESSION_REGISTRATION_COUNTS) ?? "{}");
        return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
    }
    catch {
        return {};
    }
}
function getSessionRegistrationCount(user = getSessionUser()) {
    if (user === null)
        return 0;
    const count = readSessionRegistrationCounts()[String(user.id)];
    return typeof count === "number" && Number.isFinite(count) && count >= 0 ? count : 0;
}
function incrementSessionRegistrationCount(user) {
    const counts = readSessionRegistrationCounts();
    counts[String(user.id)] = getSessionRegistrationCount(user) + 1;
    sessionStorage.setItem(SESSION_REGISTRATION_COUNTS, JSON.stringify(counts));
}
function getInitials(name) {
    return name.split(/\s+/).filter((part) => part.length > 0).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");
}
function escapeCsv(value) {
    const text = String(value).replace(/"/g, "\"\"");
    return `"${text}"`;
}
function showToast(message, tone = "success") {
    const container = document.querySelector("#toastContainer");
    if (container === null)
        return;
    const toneClass = tone === "error" ? "text-bg-danger" : tone === "info" ? "text-bg-primary" : "text-bg-success";
    const toast = document.createElement("div");
    toast.className = `toast align-items-center ${toneClass} border-0`;
    toast.setAttribute("role", "alert");
    toast.innerHTML = `<div class="d-flex"><div class="toast-body"></div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
    const body = toast.querySelector(".toast-body");
    if (body !== null)
        body.textContent = message;
    container.appendChild(toast);
    const bootstrapToast = window.bootstrap;
    bootstrapToast?.Toast.getOrCreateInstance(toast).show();
    window.setTimeout(() => toast.remove(), 4200);
}
// Public homepage workshop cards remain dynamically rendered from typed workshop data.
function renderPublicWorkshops() {
    const grid = document.querySelector("#workshopGrid");
    if (grid === null)
        return;
    grid.innerHTML = "";
    workshops.filter((workshop) => workshop.status === "available").forEach((workshop) => {
        const column = document.createElement("div");
        column.className = "col-12 col-md-6 col-lg-3";
        column.innerHTML = `
      <article class="workshop-card">
        <div class="workshop-art ${workshop.artClass}">
          ${workshop.badge ? `<span class="popular-badge"><i class="bi bi-stars"></i>${workshop.badge}</span>` : ""}
          <div class="tech-logo"><i class="bi ${workshop.icon}"></i></div>
        </div>
        <div class="workshop-body">
          <div class="workshop-meta-top"><span class="level-badge">${workshop.difficulty}</span><small>${availableSeats(workshop)} seats</small></div>
          <h3></h3><p class="workshop-description"></p>
          <div class="workshop-details">
            <span><i class="bi bi-calendar3"></i><span class="public-date"></span></span>
            <span><i class="bi bi-clock"></i>${workshop.duration}</span>
            <span><i class="bi bi-camera-video"></i>${workshop.mode}</span>
          </div>
          <div class="workshop-footer"><span class="workshop-price"><small>Workshop fee</small><strong>₹${workshop.fee.toLocaleString("en-IN")}</strong></span>
          <button type="button" class="workshop-register" data-workshop-id="${workshop.id}" ${availableSeats(workshop) === 0 ? "disabled" : ""}>Register Now <i class="bi bi-arrow-right"></i></button></div>
        </div>
      </article>`;
        const title = column.querySelector("h3");
        const description = column.querySelector(".workshop-description");
        const date = column.querySelector(".public-date");
        if (title !== null)
            title.textContent = workshop.title;
        if (description !== null)
            description.textContent = workshop.description;
        if (date !== null)
            date.textContent = displayDate(workshop.date);
        column.querySelector(".workshop-register")?.addEventListener("click", () => {
            selectWebsiteWorkshop(workshop.id);
        });
        grid.appendChild(column);
    });
}
function populatePublicDropdown() {
    const select = document.querySelector("#workshopSelect");
    if (select === null)
        return;
    Array.from(select.querySelectorAll("option:not([value=\"\"])")).forEach((option) => option.remove());
    workshops.filter((workshop) => workshop.status === "available").forEach((workshop) => {
        const option = document.createElement("option");
        option.value = String(workshop.id);
        option.textContent = `${workshop.title} — ${displayDate(workshop.date)}`;
        select.appendChild(option);
    });
}
function openPortal(role, view) {
    const root = document.querySelector("#portalRoot");
    if (root === null)
        return;
    root.classList.add("open");
    document.body.classList.add("portal-open");
    if (role === "user")
        renderUserPortal(view);
    else
        renderAdminPortal(view);
    root.scrollTop = 0;
    updateAuthNavigation();
}
function openWorkshopWebsite(section = "home") {
    const user = getSessionUser();
    const root = document.querySelector("#portalRoot");
    if (user === null || user.role !== "user" || root === null) {
        openAuth("login", "user");
        return;
    }
    root.classList.remove("open");
    root.innerHTML = "";
    document.body.classList.remove("portal-open");
    renderPublicWorkshops();
    populatePublicDropdown();
    resetRegistrationForm();
    fillRegistrationProfile(user);
    updatePublicRegistrationCount();
    updateAuthNavigation();
    // Reveal the homepage immediately when returning from the dashboard.
    document.querySelectorAll(".reveal").forEach(element => element.classList.add("visible"));
    window.requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView({ behavior: "instant" }));
}
function selectWebsiteWorkshop(workshopId) {
    if (getSessionUser()?.role !== "user") {
        openAuth("login", "user");
        return;
    }
    const select = document.querySelector("#workshopSelect");
    if (select === null)
        return;
    select.value = String(workshopId);
    select.dispatchEvent(new Event("change"));
    document.querySelector("#register")?.scrollIntoView({ behavior: "smooth" });
}
function openAuth(mode, tab = "user") {
    const root = document.querySelector("#portalRoot");
    if (root === null)
        return;
    root.classList.add("open");
    document.body.classList.add("portal-open");
    const adminSignup = mode === "signup" && tab === "admin";
    root.innerHTML = `
    <section class="auth-screen ${adminSignup ? "admin-signup-screen" : ""}">
      <div class="auth-visual">
        <div class="auth-brand"><span class="brand-mark"><i class="bi bi-stars"></i></span><span>Skillora</span></div>
        <div class="auth-copy"><h1>Learn today.<br>Lead tomorrow.</h1><p>Join practical weekend workshops led by industry experts and build skills you can use immediately.</p></div>
        <div class="auth-icons"><span><i class="bi bi-cup-hot"></i></span><span><i class="bi bi-braces"></i></span><span><i class="bi bi-shield-shaded"></i></span><span><i class="bi bi-bar-chart-line-fill"></i></span></div>
      </div>
      <div class="auth-panel">
        <div class="auth-card">
          <span class="section-label">${mode === "login" ? "WELCOME BACK" : adminSignup ? "ADMINISTRATION" : "CREATE ACCOUNT"}</span>
          <h2>${mode === "login" ? "Sign in to Skillora" : adminSignup ? "Create administrator account" : "Start learning today"}</h2>
          <p>${mode === "login" ? "Choose a portal and continue to your workspace." : adminSignup ? "Create a demo administrator account to manage workshops and participants." : "Create your user account to explore workshops and register."}</p>
          ${mode === "login" ? `<div class="auth-tabs"><button type="button" data-auth-tab="user" class="${tab === "user" ? "active" : ""}">User Login</button><button type="button" data-auth-tab="admin" class="${tab === "admin" ? "active" : ""}">Admin Login</button></div>` : ""}
          <form class="auth-form" id="authForm" novalidate>
            ${mode === "signup" ? `<div class="mb-3"><label class="form-label" for="signupName">Full Name</label><input id="signupName" class="form-control" maxlength="60" autocomplete="name"></div>` : ""}
            <div class="mb-3"><label class="form-label" for="authEmail">Email address</label><input id="authEmail" class="form-control" type="email" autocomplete="email" placeholder="you@example.com"></div>
            ${mode === "signup" ? `<div class="mb-3"><label class="form-label" for="signupPhone">Phone Number</label><input id="signupPhone" class="form-control" inputmode="numeric" maxlength="10" autocomplete="tel"></div>` : ""}
            <div class="mb-1"><label for="authPassword" class="form-label">Password</label><div class="password-wrap"><input id="authPassword" class="form-control" type="password" autocomplete="${mode === "login" ? "current-password" : "new-password"}" placeholder="Enter password"><button type="button" class="password-toggle" aria-label="Show password"><i class="bi bi-eye"></i></button></div></div>
            ${mode === "signup" && !adminSignup ? `<div class="mb-3"><label class="form-label" for="signupLevel">Experience level</label><select id="signupLevel" class="form-select"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>` : ""}
            ${adminSignup ? `<fieldset class="admin-approval"><legend><i class="bi bi-shield-check"></i> Administrator approval</legend><p>An existing administrator must approve a new admin account in this demo.</p><button type="button" id="demoAdminApproval">Use demo administrator</button><div class="mb-2"><label for="approvalEmail" class="form-label">Existing admin email</label><input id="approvalEmail" type="email" class="form-control" autocomplete="off"></div><div><label for="approvalPassword" class="form-label">Existing admin password</label><input id="approvalPassword" type="password" class="form-control" autocomplete="off"></div></fieldset>` : ""}
            <div id="authError" class="field-error" role="alert"></div>
            ${mode === "login" ? `<div class="auth-options"><label><input type="checkbox"> Remember this session</label><button type="button" id="demoFill">Use demo</button></div>` : ""}
            <button type="submit" class="auth-submit">${mode === "login" ? "Login" : adminSignup ? "Create Admin Account" : "Create Account"} <i class="bi bi-arrow-right"></i></button>
          </form>
          <div class="auth-switch">${mode === "login" ? `<span id="signupPrompt">${tab === "admin" ? "Need administrator access?" : "New to Skillora?"}</span> <button type="button" id="switchSignup">${tab === "admin" ? "Create admin account" : "Create an account"}</button>` : `Already registered? <button type="button" id="switchLogin">${adminSignup ? "Admin Login" : "Sign in"}</button>`}</div>
          ${mode === "login" ? `<div class="demo-box"><strong>Demo accounts</strong><br>User: user@skillora.demo / User@123<br>Admin: admin@skillora.demo / Admin@123</div>` : ""}
        </div>
      </div>
    </section>`;
    let authMode = tab;
    root.scrollTop = 0;
    root.querySelectorAll("[data-auth-tab]").forEach((button) => {
        button.addEventListener("click", () => {
            authMode = button.dataset.authTab === "admin" ? "admin" : "user";
            root.querySelectorAll("[data-auth-tab]").forEach((item) => item.classList.remove("active"));
            button.classList.add("active");
            const prompt = root.querySelector("#signupPrompt");
            const signupButton = root.querySelector("#switchSignup");
            if (prompt !== null)
                prompt.textContent = authMode === "admin" ? "Need administrator access?" : "New to Skillora?";
            if (signupButton !== null)
                signupButton.textContent = authMode === "admin" ? "Create admin account" : "Create an account";
        });
    });
    root.querySelector(".password-toggle")?.addEventListener("click", () => {
        const password = root.querySelector("#authPassword");
        const icon = root.querySelector(".password-toggle i");
        if (password === null)
            return;
        password.type = password.type === "password" ? "text" : "password";
        if (icon !== null)
            icon.className = password.type === "password" ? "bi bi-eye" : "bi bi-eye-slash";
    });
    root.querySelector("#demoFill")?.addEventListener("click", () => {
        const email = root.querySelector("#authEmail");
        const password = root.querySelector("#authPassword");
        if (email !== null)
            email.value = authMode === "admin" ? "admin@skillora.demo" : "user@skillora.demo";
        if (password !== null)
            password.value = authMode === "admin" ? "Admin@123" : "User@123";
    });
    root.querySelector("#demoAdminApproval")?.addEventListener("click", () => {
        const email = root.querySelector("#approvalEmail");
        const password = root.querySelector("#approvalPassword");
        if (email !== null)
            email.value = "admin@skillora.demo";
        if (password !== null)
            password.value = "Admin@123";
    });
    root.querySelector("#switchSignup")?.addEventListener("click", () => openAuth("signup", authMode));
    root.querySelector("#switchLogin")?.addEventListener("click", () => openAuth("login", authMode));
    root.querySelector("#authForm")?.addEventListener("submit", (event) => {
        event.preventDefault();
        const error = root.querySelector("#authError");
        const email = root.querySelector("#authEmail")?.value.trim().toLowerCase() ?? "";
        const password = root.querySelector("#authPassword")?.value ?? "";
        if (mode === "signup") {
            const name = root.querySelector("#signupName")?.value.trim() ?? "";
            const phone = root.querySelector("#signupPhone")?.value.trim() ?? "";
            const validationError = validateName(name) || validateEmail(email) || validatePhone(phone);
            if (validationError) {
                if (error !== null)
                    error.textContent = validationError;
                return;
            }
            if (password.length < 6) {
                if (error !== null)
                    error.textContent = "Password must be at least 6 characters.";
                return;
            }
            const existingUser = users.find(candidate => candidate.email.toLowerCase() === email);
            // Admin creation requires role-specific sign-up and approval from an existing
            // admin. Local storage is only a frontend demo, not server-side authorization.
            if (authMode === "admin") {
                const approvalEmail = root.querySelector("#approvalEmail")?.value.trim().toLowerCase() ?? "";
                const approvalPassword = root.querySelector("#approvalPassword")?.value ?? "";
                const approver = users.find(candidate => candidate.role === "admin" && candidate.email.toLowerCase() === approvalEmail && candidate.password === approvalPassword);
                if (approver === undefined) {
                    if (error !== null)
                        error.textContent = "Enter valid existing administrator credentials to approve this account.";
                    return;
                }
            }
            if (existingUser !== undefined) {
                // Repair an account accidentally created by the old user-only sign-up.
                // Do not change an existing learner with workshop/ticket history.
                if (authMode !== "admin" || existingUser.role !== "user") {
                    if (error !== null)
                        error.textContent = "An account already exists with this email. Please sign in.";
                    return;
                }
                if (existingUser.password !== password) {
                    if (error !== null)
                        error.textContent = "This email is already a user account. Enter its current password to convert it.";
                    return;
                }
                if (registrations.some(item => item.userId === existingUser.id)) {
                    if (error !== null)
                        error.textContent = "This email has workshop history. Use a different email to keep the user account and its tickets.";
                    return;
                }
                if (!confirmAction("This email was previously registered as a user. Convert that account to an administrator account?"))
                    return;
                existingUser.role = "admin";
                existingUser.fullName = name;
                existingUser.phone = phone;
                saveValue(STORAGE_USERS, users);
                setSessionUser(existingUser);
                showToast("Administrator account updated successfully.", "success");
                openPortal("admin", "overview");
                return;
            }
            const level = root.querySelector("#signupLevel")?.value ?? (authMode === "admin" ? "Advanced" : "Beginner");
            const newUser = { id: users.length === 0 ? 1 : Math.max(...users.map((user) => user.id)) + 1, fullName: name, email, phone, password, role: authMode, experienceLevel: level, createdAt: new Date().toISOString() };
            users.push(newUser);
            saveValue(STORAGE_USERS, users);
            setSessionUser(newUser);
            showToast(authMode === "admin" ? "Your administrator account was created." : "Your user account was created.", "success");
            openPortal(newUser.role, "overview");
            return;
        }
        if (email === "" || password === "") {
            if (error !== null)
                error.textContent = "Enter both email and password.";
            return;
        }
        const user = users.find((candidate) => candidate.email.toLowerCase() === email && candidate.password === password);
        if (user === undefined) {
            if (error !== null)
                error.textContent = "Invalid email or password.";
            return;
        }
        if (authMode === "admin" && user.role !== "admin") {
            if (error !== null)
                error.textContent = "This account is not an administrator.";
            return;
        }
        if (authMode === "user" && user.role === "admin") {
            if (error !== null)
                error.textContent = "Use the Admin Login tab for this account.";
            return;
        }
        setSessionUser(user);
        openPortal(user.role, "overview");
    });
}
function updateAuthNavigation() {
    const button = document.querySelector("#openAuthButton");
    const user = getSessionUser();
    if (button === null)
        return;
    if (user !== null) {
        button.innerHTML = `${user.role === "admin" ? "Admin Portal" : "My Portal"} <i class="bi bi-grid"></i>`;
    }
    else {
        button.innerHTML = `Login <i class="bi bi-box-arrow-in-right"></i>`;
    }
}
function confirmAction(message) {
    return window.confirm(message);
}
function statusBadge(status) {
    return `<span class="status-badge status-${status.toLowerCase()}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>`;
}
function generateRegistrationId() {
    return registrations.length === 0 ? 1 : Math.max(...registrations.map((registration) => registration.id)) + 1;
}
function generateTicketId(workshop) {
    const prefix = workshop.technology.slice(0, 2).toUpperCase();
    let number = registrations.length + tickets.length + 124;
    let candidate = `SKL-${prefix}-${String(number).padStart(6, "0")}`;
    while (tickets.some((ticket) => ticket.id === candidate)) {
        number += 1;
        candidate = `SKL-${prefix}-${String(number).padStart(6, "0")}`;
    }
    return candidate;
}
function createOpaqueToken(ticketId, registrationId) {
    const random = Math.random().toString(36).slice(2, 10);
    return `SKV-${ticketId}-${registrationId}-${random}`.toUpperCase();
}
// Keep dynamically created modals outside the fixed portal stacking context.
function mountModal(modal, onHidden) {
    const previousFocus = document.activeElement;
    modal.tabIndex = -1;
    document.body.appendChild(modal);
    const instance = bootstrap.Modal.getOrCreateInstance(modal);
    modal.addEventListener("hidden.bs.modal", () => {
        instance.dispose();
        modal.remove();
        if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
            previousFocus.focus();
        onHidden?.();
    }, { once: true });
    return instance;
}
function registerForWorkshop(workshopId, details) {
    const user = getSessionUser();
    if (user === null || user.role !== "user") {
        openAuth("login", "user");
        return null;
    }
    const input = details ?? {
        fullName: user.fullName, email: user.email, phone: user.phone,
        workshopId, experienceLevel: user.experienceLevel
    };
    const errors = validateRegistration(input, user);
    const firstError = Object.values(errors)[0];
    if (firstError !== undefined) {
        showToast(firstError, "error");
        return null;
    }
    const workshop = getWorkshopById(workshopId);
    if (workshop === undefined || input.workshopId !== workshopId)
        return null;
    const id = generateRegistrationId();
    const ticketId = generateTicketId(workshop);
    const token = createOpaqueToken(ticketId, id);
    const registration = {
        id,
        userId: user.id,
        fullName: input.fullName.trim(),
        email: normalizeEmail(input.email),
        phone: input.phone.trim(),
        workshopId,
        experienceLevel: input.experienceLevel,
        status: "confirmed",
        registrationDate: new Date().toISOString(),
        ticketId
    };
    const ticket = { id: ticketId, registrationId: id, verificationToken: token, status: "valid", qrValue: token, createdAt: new Date().toISOString() };
    registrations.push(registration);
    tickets.push(ticket);
    saveValue(STORAGE_REGISTRATIONS, registrations);
    saveValue(STORAGE_TICKETS, tickets);
    incrementSessionRegistrationCount(user);
    showToast("Registration confirmed. Your ticket is ready.", "success");
    renderPublicWorkshops();
    updatePublicRegistrationCount();
    return registration;
}
function updatePublicRegistrationCount() {
    const element = document.querySelector("#registrationCount");
    if (element !== null)
        element.textContent = String(getSessionRegistrationCount());
}
function readRegistrationForm() {
    return {
        fullName: document.querySelector("#fullName")?.value.trim() ?? "",
        email: document.querySelector("#email")?.value.trim() ?? "",
        phone: document.querySelector("#phone")?.value.trim() ?? "",
        workshopId: Number(document.querySelector("#workshopSelect")?.value ?? ""),
        experienceLevel: document.querySelector("#experienceLevel")?.value ?? ""
    };
}
const registrationFields = ["fullName", "email", "phone", "workshopSelect", "experienceLevel"];
function renderFieldError(field, message) {
    const control = document.getElementById(field);
    const feedback = document.getElementById(field === "workshopSelect" ? "workshopError" : `${field}Error`);
    if (feedback !== null)
        feedback.textContent = message;
    if (control !== null) {
        control.classList.toggle("is-invalid", message !== "");
        if (message)
            control.setAttribute("aria-invalid", "true");
        else
            control.removeAttribute("aria-invalid");
    }
}
function clearRegistrationFeedback() {
    registrationFields.forEach(field => renderFieldError(field, ""));
    const feedback = document.querySelector("#formFeedback");
    if (feedback !== null) {
        feedback.textContent = "";
        feedback.classList.remove("success");
    }
    const confirmation = document.querySelector("#pageConfirmation");
    if (confirmation !== null)
        confirmation.textContent = "";
}
function updateWorkshopSummary() {
    const summary = document.querySelector("#summaryContent");
    if (summary === null)
        return;
    const input = readRegistrationForm();
    const workshop = getWorkshopById(input.workshopId);
    if (workshop === undefined) {
        summary.innerHTML = '<div class="summary-empty"><div class="summary-empty-icon"><i class="bi bi-journal-plus"></i></div><p>Select a workshop to see your registration details.</p></div>';
        return;
    }
    summary.innerHTML = `<div class="summary-workshop"><span class="summary-icon ${workshop.artClass}"><i class="bi ${workshop.icon}"></i></span><div><small>SELECTED WORKSHOP</small><strong>${escapeHtml(workshop.title)}</strong></div></div>
    <div class="summary-lines"><div class="summary-line"><span>Date</span><strong>${displayDate(workshop.date)}</strong></div><div class="summary-line"><span>Duration</span><strong>${escapeHtml(workshop.duration)}</strong></div><div class="summary-line"><span>Mode</span><strong>${escapeHtml(workshop.mode)}</strong></div><div class="summary-line"><span>Experience</span><strong>${escapeHtml(input.experienceLevel)}</strong></div></div>
    <div class="summary-total"><span>Total amount</span><strong>₹${workshop.fee.toLocaleString("en-IN")}</strong></div>`;
}
function resetRegistrationForm() {
    const form = document.querySelector("#registrationForm");
    if (form !== null) {
        // Set values explicitly so Reset also works when our handler prevents the native reset.
        registrationFields.forEach(field => {
            const control = document.querySelector(`#${field}`);
            if (control !== null)
                control.value = field === "experienceLevel" ? "Beginner" : "";
        });
    }
    clearRegistrationFeedback();
    updateWorkshopSummary();
}
function fillRegistrationProfile(user) {
    const values = {
        fullName: user.fullName, email: user.email, phone: user.phone, experienceLevel: user.experienceLevel
    };
    Object.entries(values).forEach(([id, value]) => {
        const control = document.querySelector(`#${id}`);
        if (control !== null && value !== undefined)
            control.value = value;
    });
    clearRegistrationFeedback();
    updateWorkshopSummary();
}
function showRegistrationConfirmation(registration) {
    const feedback = document.querySelector("#formFeedback");
    const confirmation = document.querySelector("#pageConfirmation");
    if (feedback !== null) {
        feedback.textContent = "Registration successful! Your ticket is ready.";
        feedback.classList.add("success");
    }
    if (confirmation !== null)
        confirmation.textContent = `Confirmed · Ticket ${registration.ticketId}`;
    updatePublicRegistrationCount();
    showTicketModal(registration.ticketId);
}
function setupPublicRegistration() {
    const form = document.querySelector("#registrationForm");
    if (form === null)
        return;
    registrationFields.forEach(field => {
        const element = document.getElementById(field);
        element?.addEventListener(field === "workshopSelect" || field === "experienceLevel" ? "change" : "input", () => {
            renderFieldError(field, "");
            const feedback = document.querySelector("#formFeedback");
            if (feedback !== null) {
                feedback.textContent = "";
                feedback.classList.remove("success");
            }
            const confirmation = document.querySelector("#pageConfirmation");
            if (confirmation !== null)
                confirmation.textContent = "";
            if (field === "workshopSelect" || field === "experienceLevel")
                updateWorkshopSummary();
        });
    });
    form.addEventListener("reset", (event) => {
        event.preventDefault();
        resetRegistrationForm();
    });
    document.querySelector("#useProfileDetails")?.addEventListener("click", () => {
        const user = getSessionUser();
        if (user?.role === "user")
            fillRegistrationProfile(user);
    });
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const user = getSessionUser();
        if (user === null || user.role !== "user") {
            openAuth("login", "user");
            return;
        }
        clearRegistrationFeedback();
        const input = readRegistrationForm();
        const errors = validateRegistration(input, user);
        registrationFields.forEach(field => renderFieldError(field, errors[field] ?? ""));
        if (Object.keys(errors).length > 0) {
            const feedback = document.querySelector("#formFeedback");
            if (feedback !== null)
                feedback.textContent = "Please correct the highlighted fields.";
            const firstField = registrationFields.find(field => Boolean(errors[field]));
            if (firstField !== undefined)
                document.getElementById(firstField)?.focus();
            return;
        }
        const registration = registerForWorkshop(input.workshopId, input);
        if (registration !== null)
            showRegistrationConfirmation(registration);
    });
    updateWorkshopSummary();
    updatePublicRegistrationCount();
}
function openRegistrationModal(workshopId) {
    const user = getSessionUser();
    const workshop = getWorkshopById(workshopId);
    if (user === null || workshop === undefined)
        return;
    const root = document.querySelector("#portalRoot");
    if (root === null)
        return;
    const modal = document.createElement("div");
    modal.className = "modal fade";
    modal.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content" style="border:0;border-radius:18px"><div class="modal-header"><h3 class="modal-title fs-5">Reserve your spot</h3><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body"><div class="summary-workshop"><span class="summary-icon ${workshop.artClass}"><i class="bi ${workshop.icon}"></i></span><div><small>WORKSHOP</small><strong>${workshop.title}</strong></div></div><div class="summary-lines"><div class="summary-line"><span>Participant</span><strong>${user.fullName}</strong></div><div class="summary-line"><span>Date</span><strong>${displayDate(workshop.date)}</strong></div><div class="summary-line"><span>Time</span><strong>${workshop.startTime} - ${workshop.endTime}</strong></div><div class="summary-line"><span>Available seats</span><strong>${availableSeats(workshop)}</strong></div></div><div class="summary-total"><span>Total</span><strong>₹${workshop.fee.toLocaleString("en-IN")}</strong></div></div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="button" class="primary-small confirm-registration">Complete Registration</button></div></div></div>`;
    modal.setAttribute("aria-label", "Reserve your spot");
    let registration = null;
    const confirmButton = modal.querySelector(".confirm-registration");
    const instance = mountModal(modal, () => {
        if (registration === null)
            return;
        // Bootstrap has removed the old backdrop and released its focus trap.
        openPortal("user", "tickets");
        showTicketModal(registration.ticketId);
    });
    if (confirmButton !== null) {
        confirmButton.disabled = true;
        modal.addEventListener("shown.bs.modal", () => {
            confirmButton.disabled = false;
        }, { once: true });
        confirmButton.addEventListener("click", () => {
            confirmButton.disabled = true;
            try {
                registration = registerForWorkshop(workshopId);
                if (registration !== null)
                    instance.hide();
                else
                    confirmButton.disabled = false;
            }
            catch (error) {
                console.error("Registration failed:", error);
                showToast("Registration could not be completed. Please try again.", "error");
                confirmButton.disabled = false;
            }
        });
    }
    instance.show();
}
function dashboardSidebar(user, active) {
    const items = [
        ["overview", "grid-1x2-fill", "Overview"],
        ["explore", "compass", "Explore Workshops"],
        ["workshops", "journal-bookmark", "My Workshops"],
        ["tickets", "ticket-perforated", "My Tickets"],
        ["profile", "person", "My Profile"]
    ];
    return `<aside class="dashboard-sidebar"><div class="dash-brand"><span class="brand-mark"><i class="bi bi-stars"></i></span><span>Skillora</span></div><nav class="dash-nav">${items.map((item) => `<button type="button" data-view="${item[0]}" aria-label="${item[2]}" class="${active === item[0] ? "active" : ""}"><i class="bi bi-${item[1]}"></i><span>${item[2]}</span></button>`).join("")}</nav><div class="dash-sidebar-bottom"><div class="dash-profile"><div class="dash-avatar">${getInitials(user.fullName)}</div><div><strong>${user.fullName}</strong><small>User account</small></div></div><div class="dash-nav"><button type="button" data-logout><i class="bi bi-box-arrow-right"></i><span>Logout</span></button></div></div></aside>`;
}
function renderUserPortal(view) {
    const user = getSessionUser();
    const root = document.querySelector("#portalRoot");
    if (user === null || user.role !== "user" || root === null) {
        openAuth("login", "user");
        return;
    }
    root.innerHTML = `<div class="dashboard-shell">${dashboardSidebar(user, view)}<main class="dashboard-main" id="userView"></main></div>`;
    root.querySelectorAll("[data-view]").forEach((button) => {
        button.addEventListener("click", () => renderUserPortal(button.dataset.view ?? "overview"));
    });
    root.querySelector("[data-logout]")?.addEventListener("click", logout);
    if (view === "explore")
        renderUserExplore();
    else if (view === "workshops")
        renderUserWorkshops("All");
    else if (view === "tickets")
        renderUserTickets();
    else if (view === "profile")
        renderUserProfile();
    else
        renderUserOverview();
}
function renderUserOverview() {
    const user = getSessionUser();
    const view = document.querySelector("#userView");
    if (user === null || view === null)
        return;
    const mine = registrations.filter((registration) => registration.userId === user.id);
    const active = mine.filter((registration) => registration.status !== "cancelled");
    const completed = active.filter(registration => registration.attendedAt !== undefined).length;
    const mineTickets = tickets.filter((ticket) => mine.some((registration) => registration.ticketId === ticket.id));
    const upcoming = active.filter((registration) => {
        const workshop = getWorkshopById(registration.workshopId);
        return workshop !== undefined && new Date(`${workshop.date}T23:59:00`).getTime() >= Date.now();
    });
    view.innerHTML = `<div class="dash-topbar"><div><h1>Welcome back, ${user.fullName}!</h1></div><div class="dash-actions"><div class="dash-search-wrap"><i class="bi bi-search"></i><input class="dash-search" id="overviewSearch" placeholder="Search workshops"></div><button class="icon-btn" type="button" aria-label="Notifications"><i class="bi bi-bell"></i></button></div></div>
    <div class="user-website-entry"><div><strong>Skillora website</strong><span>Explore the homepage, workshop details and registration form.</span></div><button type="button" class="primary-small" id="visitWorkshopWebsite"><i class="bi bi-globe"></i> Visit website</button></div>
    <div class="stat-grid">
      ${statCard("journal-check", String(active.length), "Registered Workshops")}
      ${statCard("calendar-event", String(upcoming.length), "Upcoming Workshops")}
      ${statCard("patch-check", String(completed), "Completed Workshops")}
      ${statCard("ticket-perforated", String(mineTickets.filter((ticket) => ticket.status === "valid").length), "Available Tickets")}
    </div>
    <div class="content-grid"><section class="dash-card"><div class="dash-card-head"><h2>Upcoming workshops</h2><button type="button" class="text-primary border-0 bg-transparent" data-go-explore>View all</button></div><div class="dash-card-body" id="upcomingCards"></div></section><section class="dash-card"><div class="dash-card-head"><h2>Quick access</h2></div><div class="dash-card-body"><button class="primary-small w-100 mb-2" type="button" data-go-tickets><i class="bi bi-ticket-perforated"></i> View My Tickets</button><button class="btn btn-light w-100" type="button" data-go-workshops>Manage Registrations</button></div></section></div>`;
    view.querySelector("#visitWorkshopWebsite")?.addEventListener("click", () => openWorkshopWebsite("home"));
    view.querySelector("[data-go-explore]")?.addEventListener("click", () => renderUserPortal("explore"));
    view.querySelector("[data-go-tickets]")?.addEventListener("click", () => renderUserPortal("tickets"));
    view.querySelector("[data-go-workshops]")?.addEventListener("click", () => renderUserPortal("workshops"));
    const upcomingCards = view.querySelector("#upcomingCards");
    if (upcomingCards === null)
        return;
    if (upcoming.length === 0) {
        upcomingCards.innerHTML = `<div class="empty-state"><div><i class="bi bi-calendar2-x"></i>No upcoming workshops yet.</div></div>`;
    }
    else {
        upcomingCards.innerHTML = `<div class="dashboard-workshop-grid">${upcoming.slice(0, 3).map((registration) => {
            const workshop = getWorkshopById(registration.workshopId);
            return workshop === undefined ? "" : `<article class="mini-workshop"><div class="mini-art ${workshop.artClass}"><i class="bi ${workshop.icon}"></i></div><div class="mini-body"><h3>${workshop.title}</h3><p>${displayDate(workshop.date)} • ${workshop.startTime}</p><div class="mini-meta">${statusBadge(registration.status)}<button type="button" class="border-0 bg-transparent text-primary" data-ticket="${registration.ticketId}">Ticket</button></div></div></article>`;
        }).join("")}</div>`;
    }
    view.querySelectorAll("[data-ticket]").forEach((button) => button.addEventListener("click", () => showTicketModal(button.dataset.ticket ?? "")));
}
function statCard(icon, value, label) {
    return `<article class="stat-card"><div class="stat-card-head"><div class="stat-icon"><i class="bi bi-${icon}"></i></div></div><strong>${value}</strong><span>${label}</span></article>`;
}
function renderUserExplore() {
    const user = getSessionUser();
    const view = document.querySelector("#userView");
    if (user === null || view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><h1>Explore Workshops</h1><button type="button" class="primary-small" id="openRegistrationForm">Registration form</button></div><div class="filter-bar"><input id="workshopSearch" class="form-control filter-search" placeholder="Search workshops"><select id="workshopFilter" class="form-select"><option value="">All levels</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div><div id="userWorkshopGrid" class="user-workshop-grid"></div>`;
    const render = () => {
        const search = (view.querySelector("#workshopSearch")?.value ?? "").trim().toLowerCase();
        const level = view.querySelector("#workshopFilter")?.value ?? "";
        const grid = view.querySelector("#userWorkshopGrid");
        if (grid === null)
            return;
        const filtered = workshops.filter((workshop) => workshop.status === "available" &&
            (level === "" || workshop.difficulty === level) &&
            (`${workshop.title} ${workshop.description} ${workshop.technology}`).toLowerCase().includes(search));
        grid.innerHTML = filtered.map((workshop) => {
            const registered = registrations.some((registration) => registration.userId === user.id && registration.workshopId === workshop.id && registration.status !== "cancelled");
            return `<article class="user-workshop-card"><div class="mini-art ${workshop.artClass}"><i class="bi ${workshop.icon}"></i></div><div class="mini-body"><span class="level-badge">${workshop.difficulty}</span><h3>${workshop.title}</h3><p>${workshop.description}</p><div class="workshop-detail"><span><i class="bi bi-calendar3"></i> ${displayDate(workshop.date)}</span><span><i class="bi bi-clock"></i> ${workshop.duration}</span></div><div class="workshop-detail"><span><i class="bi bi-camera-video"></i> ${workshop.mode}</span><span><i class="bi bi-person"></i> ${availableSeats(workshop)} seats</span></div><div class="card-actions"><strong>₹${workshop.fee.toLocaleString("en-IN")}</strong>${registered ? `<span class="status-badge registered-badge">Registered</span>` : `<button type="button" class="primary-small" data-register="${workshop.id}" ${availableSeats(workshop) === 0 ? "disabled" : ""}>Register Now</button>`}</div></div></article>`;
        }).join("") || `<div class="empty-state w-100"><div><i class="bi bi-search"></i>No workshops match your filters.</div></div>`;
        grid.querySelectorAll("[data-register]").forEach((button) => button.addEventListener("click", () => openRegistrationModal(Number(button.dataset.register))));
    };
    view.querySelector("#openRegistrationForm")?.addEventListener("click", () => openWorkshopWebsite("register"));
    view.querySelector("#workshopSearch")?.addEventListener("input", render);
    view.querySelector("#workshopFilter")?.addEventListener("change", render);
    render();
}
function renderUserWorkshops(tab) {
    const user = getSessionUser();
    const view = document.querySelector("#userView");
    if (user === null || view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><h1>My Workshops</h1></div><div class="tabs"><button type="button" data-tab="All">All</button><button type="button" data-tab="Upcoming">Upcoming</button><button type="button" data-tab="Completed">Completed</button><button type="button" data-tab="Cancelled">Cancelled</button></div><div id="registrationList" class="registration-list"></div>`;
    view.querySelectorAll("[data-tab]").forEach((button) => {
        button.classList.toggle("active", button.dataset.tab === tab);
        button.addEventListener("click", () => renderUserWorkshops(button.dataset.tab));
    });
    const list = view.querySelector("#registrationList");
    if (list === null)
        return;
    let mine = registrations.filter((registration) => registration.userId === user.id);
    if (tab === "Cancelled")
        mine = mine.filter((registration) => registration.status === "cancelled");
    if (tab === "Upcoming")
        mine = mine.filter((registration) => {
            const workshop = getWorkshopById(registration.workshopId);
            return registration.status !== "cancelled" && workshop !== undefined && new Date(`${workshop.date}T23:59:00`).getTime() >= Date.now();
        });
    if (tab === "Completed")
        mine = mine.filter((registration) => registration.attendedAt !== undefined);
    if (mine.length === 0) {
        list.innerHTML = `<div class="empty-state"><div><i class="bi bi-journal-x"></i>No registrations in this category.</div></div>`;
        return;
    }
    list.innerHTML = mine.map((registration) => {
        const workshop = getWorkshopById(registration.workshopId);
        if (workshop === undefined)
            return "";
        return `<article class="registration-row"><div><strong>${workshop.title}</strong><small>${displayDate(workshop.date)} • ${workshop.startTime}</small></div><div><strong>${registration.id.toString().padStart(5, "0")}</strong><small>Registration ID</small></div><div>${statusBadge(registration.status)}<small>${registration.ticketId}</small></div><div class="row-actions"><button type="button" data-view-ticket="${registration.ticketId}">View Ticket</button>${registration.status !== "cancelled" ? `<button type="button" class="danger" data-cancel="${registration.id}">Cancel</button>` : ""}</div></article>`;
    }).join("");
    list.querySelectorAll("[data-view-ticket]").forEach((button) => button.addEventListener("click", () => showTicketModal(button.dataset.viewTicket ?? "")));
    list.querySelectorAll("[data-cancel]").forEach((button) => button.addEventListener("click", () => {
        const id = Number(button.dataset.cancel);
        if (!confirmAction("Cancel this registration? The seat will be returned to availability."))
            return;
        cancelRegistration(id);
        renderUserWorkshops("All");
    }));
}
function cancelRegistration(registrationId) {
    const registration = registrations.find((item) => item.id === registrationId);
    if (registration === undefined)
        return;
    const currentUser = getSessionUser();
    if (currentUser !== null && currentUser.role === "user" && registration.userId !== currentUser.id)
        return;
    registration.status = "cancelled";
    const ticket = tickets.find((item) => item.registrationId === registrationId);
    if (ticket !== undefined)
        ticket.status = "cancelled";
    saveValue(STORAGE_REGISTRATIONS, registrations);
    saveValue(STORAGE_TICKETS, tickets);
    renderPublicWorkshops();
    showToast("Registration cancelled. The seat is available again.", "info");
}
function renderUserTickets() {
    const user = getSessionUser();
    const view = document.querySelector("#userView");
    if (user === null || view === null)
        return;
    const mine = registrations.filter((registration) => registration.userId === user.id);
    view.innerHTML = `<div class="dash-topbar"><h1>My Tickets</h1></div><div class="registration-list" id="ticketList"></div>`;
    const list = view.querySelector("#ticketList");
    if (list === null)
        return;
    if (mine.length === 0) {
        list.innerHTML = `<div class="empty-state"><div><i class="bi bi-ticket-perforated"></i>You do not have any tickets yet.</div></div>`;
        return;
    }
    list.innerHTML = mine.map((registration) => {
        const workshop = getWorkshopById(registration.workshopId);
        return workshop === undefined ? "" : `<article class="registration-row"><div><strong>${workshop.title}</strong><small>${displayDate(workshop.date)}</small></div><div><strong>${registration.ticketId}</strong><small>Ticket ID</small></div><div>${statusBadge(registration.status)}</div><div class="row-actions"><button type="button" data-ticket="${registration.ticketId}">View Ticket</button></div></article>`;
    }).join("");
    list.querySelectorAll("[data-ticket]").forEach((button) => button.addEventListener("click", () => showTicketModal(button.dataset.ticket ?? "")));
}
function renderUserProfile() {
    const user = getSessionUser();
    const view = document.querySelector("#userView");
    if (user === null || view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><h1>My Profile</h1></div><section class="dash-card profile-card"><div class="profile-head"><div class="profile-avatar">${getInitials(user.fullName)}</div><div><h2 class="fs-5 mb-1">${user.fullName}</h2><span class="text-secondary fs-12">${user.email}</span></div></div><form class="profile-form" id="profileForm"><div class="profile-form-grid"><div><label class="form-label" for="profileName">Full Name</label><input id="profileName" class="form-control" value="${user.fullName}" maxlength="60"></div><div><label class="form-label">Email</label><input class="form-control" value="${user.email}" disabled></div><div><label class="form-label" for="profilePhone">Phone</label><input id="profilePhone" class="form-control" value="${user.phone}" maxlength="10"></div><div><label class="form-label" for="profileLevel">Experience Level</label><select id="profileLevel" class="form-select"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div></div><div id="profileError" class="field-error"></div><div class="d-flex flex-wrap gap-2 mt-3"><button type="submit" class="primary-small">Save Changes</button><button type="button" class="btn btn-outline-danger" id="profileLogout"><i class="bi bi-box-arrow-right"></i> Logout</button></div></form></section>`;
    view.querySelector("#profileLogout")?.addEventListener("click", logout);
    const level = view.querySelector("#profileLevel");
    if (level !== null)
        level.value = user.experienceLevel;
    view.querySelector("#profileForm")?.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = view.querySelector("#profileName")?.value.trim() ?? "";
        const phone = view.querySelector("#profilePhone")?.value.trim() ?? "";
        const profileLevel = view.querySelector("#profileLevel")?.value ?? "Beginner";
        const error = view.querySelector("#profileError");
        const validationError = validateName(name) || validatePhone(phone) || validateExperience(profileLevel);
        if (validationError) {
            if (error !== null)
                error.textContent = validationError;
            return;
        }
        user.fullName = name;
        user.phone = phone;
        user.experienceLevel = profileLevel;
        users = users.map((item) => item.id === user.id ? user : item);
        saveValue(STORAGE_USERS, users);
        registrations.filter((registration) => registration.userId === user.id).forEach((registration) => {
            registration.fullName = user.fullName;
            registration.phone = user.phone;
            registration.experienceLevel = user.experienceLevel;
        });
        saveValue(STORAGE_REGISTRATIONS, registrations);
        showToast("Profile updated.", "success");
        renderUserProfile();
    });
}
function showTicketModal(ticketId) {
    const ticket = tickets.find((item) => item.id === ticketId);
    const registration = ticket === undefined ? undefined : registrations.find((item) => item.id === ticket.registrationId);
    if (ticket === undefined || registration === undefined)
        return;
    const workshop = getWorkshopById(registration.workshopId);
    if (workshop === undefined)
        return;
    const modal = document.createElement("div");
    modal.className = "modal fade";
    modal.innerHTML = `<div class="modal-dialog modal-dialog-centered ticket-modal-dialog"><div class="modal-content ticket-modal"><div class="modal-body p-3"><div id="printTicket" class="ticket ${ticket.status === "cancelled" ? "cancelled" : ""}"><div class="cancelled-watermark">CANCELLED</div><div class="ticket-main"><div class="ticket-brand"><span class="brand-mark"><i class="bi bi-stars"></i></span>Skillora</div><div class="ticket-title-row"><span class="ticket-tech"><i class="bi ${workshop.icon}"></i></span><div><small class="text-secondary">WORKSHOP TICKET</small><h2>${workshop.title}</h2></div></div><div class="ticket-details"><div class="ticket-detail"><small>Participant</small><strong>${registration.fullName}</strong></div><div class="ticket-detail"><small>Date</small><strong>${displayDate(workshop.date)}</strong></div><div class="ticket-detail"><small>Time</small><strong>${workshop.startTime} - ${workshop.endTime}</strong></div><div class="ticket-detail"><small>Mode</small><strong>${workshop.mode}</strong></div><div class="ticket-detail"><small>Fee</small><strong>₹${workshop.fee.toLocaleString("en-IN")}</strong></div><div class="ticket-detail"><small>Registration</small><strong>${registration.ticketId}</strong></div></div></div><div class="ticket-stub"><div id="ticketQr"></div><small>${ticket.status === "cancelled" ? "Cancelled ticket" : "Unique ticket ID"}</small><strong>${ticket.id}</strong></div></div><div class="d-flex justify-content-end gap-2 mt-3"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Close</button><button type="button" class="btn btn-outline-primary" id="printTicketButton"><i class="bi bi-printer"></i> Print</button><button type="button" class="btn btn-primary-brand" id="downloadTicketButton"><i class="bi bi-download"></i> Download PDF</button></div></div></div></div>`;
    modal.setAttribute("aria-label", "Workshop ticket");
    const instance = mountModal(modal);
    const qrElement = modal.querySelector("#ticketQr");
    if (qrElement !== null) {
        try {
            new QRCode(qrElement, { text: ticket.qrValue, width: 145, height: 145, colorDark: "#241f57", colorLight: "#ffffff", correctLevel: 2 });
        }
        catch (error) {
            console.error("QR generation failed:", error);
            qrElement.textContent = "QR unavailable. Use the ticket ID below.";
        }
    }
    modal.querySelector("#printTicketButton")?.addEventListener("click", () => {
        const ticketElement = modal.querySelector("#printTicket");
        if (ticketElement !== null)
            window.print();
    });
    modal.querySelector("#downloadTicketButton")?.addEventListener("click", () => {
        const ticketElement = modal.querySelector("#printTicket");
        if (ticketElement === null)
            return;
        void html2pdf().from(ticketElement).set({ margin: 8, filename: `${ticket.id}.pdf`, image: { type: "jpeg", quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: "mm", format: "a4", orientation: "landscape" } }).save();
    });
    instance.show();
}
// Administrative views operate on all workshops and registrations in the local demo.
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[character] ?? character));
}
function workshopPhase(workshop) {
    if (workshop.status === "archived")
        return "archived";
    const now = Date.now();
    if (now >= new Date(`${workshop.date}T${workshop.endTime}`).getTime())
        return "completed";
    if (now >= new Date(`${workshop.date}T${workshop.startTime}`).getTime())
        return "live";
    return "upcoming";
}
function phaseBadge(workshop) {
    const phase = workshopPhase(workshop);
    const label = { live: "Live now", upcoming: "Upcoming", completed: "Completed", archived: "Archived" }[phase];
    return `<span class="admin-phase ${phase}"><span></span>${label}</span>`;
}
function workshopStats(workshop) {
    const roster = registrations.filter(item => item.workshopId === workshop.id);
    const active = roster.filter(item => item.status !== "cancelled");
    return {
        active: active.length,
        confirmed: active.filter(item => item.status === "confirmed").length,
        pending: active.filter(item => item.status === "pending").length,
        cancelled: roster.length - active.length,
        attended: active.filter(item => item.attendedAt !== undefined).length,
        seats: availableSeats(workshop),
        occupancy: workshop.maximumSeats > 0 ? Math.min(100, Math.round(active.length / workshop.maximumSeats * 100)) : 0
    };
}
function adminSidebar(user, active) {
    const items = [
        ["overview", "grid-1x2-fill", "Dashboard", "Home"],
        ["workshops", "journal-bookmark", "Manage Workshops", "Events"],
        ["registrations", "clipboard-check", "Registrations", "Members"],
        ["users", "people", "Users", "Users"],
        ["verify", "qr-code-scan", "Ticket Verification", "Verify"],
        ["reports", "graph-up", "Reports", "Stats"],
        ["settings", "gear", "Settings", "Settings"]
    ];
    return `<aside class="dashboard-sidebar admin-sidebar"><div class="dash-brand"><span class="brand-mark"><i class="bi bi-stars"></i></span><span>Skillora</span></div><p class="admin-sidebar-caption">Administration</p><nav class="dash-nav admin-dash-nav">${items.map(item => `<button type="button" data-admin-view="${item[0]}" aria-label="${item[2]}" ${active === item[0] ? 'class="active" aria-current="page"' : ""}><i class="bi bi-${item[1]}"></i><span class="admin-nav-long">${item[2]}</span><span class="admin-nav-short">${item[3]}</span></button>`).join("")}</nav><div class="dash-sidebar-bottom"><div class="dash-profile"><div class="dash-avatar">${escapeHtml(getInitials(user.fullName))}</div><div><strong>${escapeHtml(user.fullName)}</strong><small>Administrator</small></div></div><div class="dash-nav"><button type="button" data-admin-logout><i class="bi bi-box-arrow-right"></i><span>Logout</span></button></div></div></aside>`;
}
function renderAdminPortal(view, workshopId) {
    const user = getSessionUser();
    const root = document.querySelector("#portalRoot");
    if (user === null || user.role !== "admin" || root === null) {
        openAuth("login", "admin");
        return;
    }
    root.innerHTML = `<div class="dashboard-shell admin-shell">${adminSidebar(user, view)}<main class="dashboard-main admin-main"><header class="admin-identity"><span><i class="bi bi-shield-check"></i> Administrator workspace <small class="admin-account-name">${escapeHtml(user.fullName)}</small></span><button type="button" id="adminTopLogout"><i class="bi bi-box-arrow-right"></i> Logout</button></header><div id="adminView"></div></main></div>`;
    root.querySelectorAll("[data-admin-view]").forEach(button => button.addEventListener("click", () => renderAdminPortal(button.dataset.adminView ?? "overview")));
    root.querySelector("[data-admin-logout]")?.addEventListener("click", logout);
    root.querySelector("#adminTopLogout")?.addEventListener("click", logout);
    if (view === "workshops")
        renderAdminWorkshops();
    else if (view === "registrations")
        renderAdminRegistrations(workshopId);
    else if (view === "users")
        renderAdminUsers();
    else if (view === "verify")
        renderTicketVerification();
    else if (view === "reports")
        renderAdminReports();
    else if (view === "settings")
        renderAdminSettings();
    else
        renderAdminOverview();
    root.scrollTop = 0;
    root.querySelector(".admin-main")?.scrollTo(0, 0);
}
function bindWorkshopParticipants(container) {
    container.querySelectorAll("[data-workshop-participants]").forEach(button => {
        button.addEventListener("click", () => renderAdminPortal("registrations", Number(button.dataset.workshopParticipants)));
    });
}
function renderAdminOverview() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    const active = registrations.filter(item => item.status !== "cancelled");
    const activeWorkshops = workshops.filter(workshop => ["live", "upcoming"].includes(workshopPhase(workshop)));
    const live = activeWorkshops.filter(workshop => workshopPhase(workshop) === "live").length;
    const confirmed = active.filter(item => item.status === "confirmed").length;
    const pending = active.length - confirmed;
    const cancelled = registrations.length - active.length;
    const attended = active.filter(item => item.attendedAt !== undefined).length;
    const totalSeats = activeWorkshops.reduce((sum, workshop) => sum + availableSeats(workshop), 0);
    const registrationValue = active.filter(item => item.status === "confirmed").reduce((sum, item) => sum + (getWorkshopById(item.workshopId)?.fee ?? 0), 0);
    view.innerHTML = `<div class="admin-heading"><div><h1>Admin Dashboard</h1><p>Manage workshops, participants and attendance.</p></div><button type="button" class="primary-small" id="overviewManage"><i class="bi bi-journal-bookmark"></i> Manage workshops</button></div>
    <div class="stat-grid admin-overview-stats">
      ${statCard("broadcast", String(activeWorkshops.length), "Live & upcoming workshops")}
      ${statCard("clipboard-check", String(active.length), "Active registrations")}
      ${statCard("people", String(new Set(active.map(item => item.userId)).size), "Registered members")}
      ${statCard("person-check", String(totalSeats), "Seats remaining")}
    </div>
    <section class="dash-card admin-section">
      <div class="dash-card-head admin-section-head"><div><h2>Live & upcoming workshops</h2><p>${live} currently live · ${activeWorkshops.length - live} upcoming</p></div><button type="button" class="admin-text-button" id="overviewAllWorkshops">All workshops <i class="bi bi-arrow-right"></i></button></div>
      <div class="admin-workshop-tools"><input id="adminWorkshopSearch" class="form-control" type="search" placeholder="Search workshops" aria-label="Search workshops"><select id="adminWorkshopPhase" class="form-select" aria-label="Filter workshop status"><option value="">Live & upcoming</option><option value="live">Live now</option><option value="upcoming">Upcoming</option><option value="all">All published</option></select></div>
      <div class="admin-workshop-grid" id="adminWorkshopCards"></div>
    </section>
    <div class="admin-insights-grid admin-section">
      <section class="dash-card"><div class="dash-card-head"><h2>Registration breakdown</h2></div><div class="dash-card-body admin-status-list">
      ${[["Confirmed", confirmed, "status-confirmed"], ["Pending", pending, "status-pending"], ["Cancelled", cancelled, "status-cancelled"], ["Attended", attended, "status-attended"]].map(([label, count, tone]) => `<div><span class="status-badge ${tone}">${label}</span><strong>${count}</strong></div>`).join("")}
      <button type="button" class="admin-text-button" id="overviewRegistrations">View all registrations <i class="bi bi-arrow-right"></i></button></div></section>
      <section class="dash-card"><div class="dash-card-head"><h2>Workshop insights</h2></div><div class="dash-card-body admin-status-list"><div><span>Total registrations</span><strong>${registrations.length}</strong></div><div><span>Total user accounts</span><strong>${users.filter(item => item.role === "user").length}</strong></div><div><span>Confirmed registration value</span><strong>₹${registrationValue.toLocaleString("en-IN")}</strong></div><button type="button" class="admin-text-button" id="overviewReports">View reports <i class="bi bi-arrow-right"></i></button></div></section>
    </div>`;
    const renderCards = () => {
        const query = view.querySelector("#adminWorkshopSearch")?.value.trim().toLowerCase() ?? "";
        const phase = view.querySelector("#adminWorkshopPhase")?.value ?? "";
        const container = view.querySelector("#adminWorkshopCards");
        if (container === null)
            return;
        const visible = workshops.filter(workshop => {
            const status = workshopPhase(workshop);
            return status !== "archived" &&
                (phase === "all" || (phase === "" ? status === "live" || status === "upcoming" : status === phase)) &&
                (`${workshop.title} ${workshop.technology}`.toLowerCase().includes(query));
        }).sort((a, b) => (`${a.date}T${a.startTime}`).localeCompare(`${b.date}T${b.startTime}`));
        container.innerHTML = visible.map(workshop => {
            const counts = workshopStats(workshop);
            return `<article class="admin-workshop-card">
        <div class="admin-workshop-title"><div class="admin-workshop-icon"><i class="bi bi-calendar-event"></i></div>${phaseBadge(workshop)}</div>
        <h3>${escapeHtml(workshop.title)}</h3><p>${displayDate(workshop.date)} · ${escapeHtml(workshop.startTime)}–${escapeHtml(workshop.endTime)}</p><p>${escapeHtml(workshop.mode)} · ₹${workshop.fee.toLocaleString("en-IN")}</p>
        <div class="admin-seat-label"><strong>${counts.active} / ${workshop.maximumSeats} registered</strong><span>${counts.seats} seats left</span></div>
        <div class="admin-seat-track" role="progressbar" aria-label="Seat occupancy" aria-valuenow="${counts.occupancy}" aria-valuemin="0" aria-valuemax="100"><span style="width:${counts.occupancy}%"></span></div>
        <div class="admin-workshop-counts"><div><strong>${counts.confirmed}</strong><span>Confirmed</span></div><div><strong>${counts.pending}</strong><span>Pending</span></div><div><strong>${counts.attended}</strong><span>Attended</span></div></div>
        <button class="admin-roster-button" type="button" data-workshop-participants="${workshop.id}"><i class="bi bi-people"></i> View participants <i class="bi bi-arrow-right"></i></button>
      </article>`;
        }).join("") || '<div class="admin-empty">No workshops match this selection.</div>';
        bindWorkshopParticipants(container);
    };
    view.querySelector("#adminWorkshopSearch")?.addEventListener("input", renderCards);
    view.querySelector("#adminWorkshopPhase")?.addEventListener("change", renderCards);
    view.querySelector("#overviewManage")?.addEventListener("click", () => renderAdminPortal("workshops"));
    view.querySelector("#overviewAllWorkshops")?.addEventListener("click", () => renderAdminPortal("workshops"));
    view.querySelector("#overviewRegistrations")?.addEventListener("click", () => renderAdminPortal("registrations"));
    view.querySelector("#overviewReports")?.addEventListener("click", () => renderAdminPortal("reports"));
    renderCards();
}
function renderAdminWorkshops() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><h1>Manage Workshops</h1><button type="button" class="primary-small" id="addWorkshopButton"><i class="bi bi-plus-lg"></i> Add Workshop</button></div><div class="dash-card"><div class="table-wrap"><table class="admin-table admin-workshop-table"><thead><tr><th>Workshop</th><th>Date / Time</th><th>Fee</th><th>Registered / Capacity</th><th>Workshop status</th><th>Participants</th><th>Actions</th></tr></thead><tbody id="adminWorkshopRows"></tbody></table></div></div>`;
    const rows = view.querySelector("#adminWorkshopRows");
    if (rows === null)
        return;
    const renderRows = () => {
        rows.innerHTML = workshops.map((workshop) => `<tr><td><strong>${escapeHtml(workshop.title)}</strong><br><small>${escapeHtml(workshop.difficulty)} • ${escapeHtml(workshop.mode)}</small></td><td>${displayDate(workshop.date)}<br><small>${workshop.startTime} - ${workshop.endTime}</small></td><td>₹${workshop.fee.toLocaleString("en-IN")}</td><td><strong>${activeRegistrations(workshop.id).length} / ${workshop.maximumSeats}</strong><br><small>${availableSeats(workshop)} seats left</small></td><td>${phaseBadge(workshop)}</td><td><button class="admin-roster-button compact" type="button" data-workshop-participants="${workshop.id}">View participants</button></td><td><div class="table-actions"><button type="button" title="Edit" data-edit-workshop="${workshop.id}"><i class="bi bi-pencil"></i></button><button type="button" title="Archive" data-archive-workshop="${workshop.id}"><i class="bi bi-box-arrow-in-down"></i></button><button type="button" title="Delete" data-delete-workshop="${workshop.id}"><i class="bi bi-trash"></i></button></div></td></tr>`).join("");
        bindWorkshopParticipants(rows);
        rows.querySelectorAll("[data-edit-workshop]").forEach((button) => button.addEventListener("click", () => openWorkshopEditor(Number(button.dataset.editWorkshop))));
        rows.querySelectorAll("[data-archive-workshop]").forEach((button) => button.addEventListener("click", () => {
            const workshop = getWorkshopById(Number(button.dataset.archiveWorkshop));
            if (workshop === undefined)
                return;
            workshop.status = workshop.status === "available" ? "archived" : "available";
            saveValue(STORAGE_WORKSHOPS, workshops);
            renderPublicWorkshops();
            renderAdminWorkshops();
            showToast(workshop.status === "archived" ? "Workshop archived." : "Workshop restored.", "info");
        }));
        rows.querySelectorAll("[data-delete-workshop]").forEach((button) => button.addEventListener("click", () => {
            const id = Number(button.dataset.deleteWorkshop);
            if (registrations.some((registration) => registration.workshopId === id)) {
                showToast("Workshops with registrations cannot be deleted.", "error");
                return;
            }
            if (!confirmAction("Delete this workshop permanently?"))
                return;
            workshops = workshops.filter((workshop) => workshop.id !== id);
            saveValue(STORAGE_WORKSHOPS, workshops);
            renderPublicWorkshops();
            renderAdminWorkshops();
        }));
    };
    view.querySelector("#addWorkshopButton")?.addEventListener("click", () => openWorkshopEditor(null));
    renderRows();
}
function openWorkshopEditor(id) {
    const workshop = id === null ? undefined : getWorkshopById(id);
    const root = document.querySelector("#portalRoot");
    if (root === null)
        return;
    const modal = document.createElement("div");
    modal.className = "modal fade";
    modal.innerHTML = `<div class="modal-dialog modal-lg modal-dialog-centered"><div class="modal-content" style="border:0;border-radius:18px"><div class="modal-header"><h3 class="modal-title fs-5">${workshop === undefined ? "Add Workshop" : "Edit Workshop"}</h3><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><form id="workshopEditor"><div class="modal-body"><div class="row g-3"><div class="col-md-6"><label class="form-label" for="editTitle">Workshop title</label><input id="editTitle" class="form-control" value="${workshop?.title ?? ""}" required></div><div class="col-md-6"><label class="form-label" for="editTechnology">Technology</label><input id="editTechnology" class="form-control" value="${workshop?.technology ?? ""}" required></div><div class="col-12"><label class="form-label">Description</label><textarea id="editDescription" class="form-control" rows="3">${workshop?.description ?? ""}</textarea></div><div class="col-md-4"><label class="form-label" for="editDate">Date</label><input id="editDate" type="date" class="form-control" value="${workshop?.date ?? isoDate(getNextSaturday(0))}"></div><div class="col-md-4"><label class="form-label" for="editStart">Start time</label><input id="editStart" type="time" class="form-control" value="${workshop?.startTime ?? "10:00"}"></div><div class="col-md-4"><label class="form-label" for="editEnd">End time</label><input id="editEnd" type="time" class="form-control" value="${workshop?.endTime ?? "16:00"}"></div><div class="col-md-3"><label class="form-label" for="editFee">Fee</label><input id="editFee" type="number" min="0" class="form-control" value="${workshop?.fee ?? 999}"></div><div class="col-md-3"><label class="form-label" for="editSeats">Maximum seats</label><input id="editSeats" type="number" min="1" class="form-control" value="${workshop?.maximumSeats ?? 30}"></div><div class="col-md-3"><label class="form-label" for="editMode">Mode</label><select id="editMode" class="form-select"><option>Live Online</option><option>On Campus</option><option>Hybrid</option></select></div><div class="col-md-3"><label class="form-label" for="editLevel">Experience</label><select id="editLevel" class="form-select"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div><div class="col-md-6"><label class="form-label" for="editDuration">Duration</label><input id="editDuration" class="form-control" value="${workshop?.duration ?? "6 Hours"}"></div><div class="col-md-6"><label class="form-label" for="editStatus">Status</label><select id="editStatus" class="form-select"><option value="available">Available</option><option value="archived">Archived</option></select></div></div><div id="workshopEditorError" class="field-error"></div></div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="submit" class="primary-small">Save Workshop</button></div></form></div></div>`;
    modal.setAttribute("aria-label", workshop === undefined ? "Add Workshop" : "Edit Workshop");
    const instance = mountModal(modal);
    const mode = modal.querySelector("#editMode");
    const level = modal.querySelector("#editLevel");
    const status = modal.querySelector("#editStatus");
    if (mode !== null && workshop !== undefined)
        mode.value = workshop.mode;
    if (level !== null && workshop !== undefined)
        level.value = workshop.difficulty;
    if (status !== null && workshop !== undefined)
        status.value = workshop.status;
    modal.querySelector("#workshopEditor")?.addEventListener("submit", (event) => {
        event.preventDefault();
        const title = modal.querySelector("#editTitle")?.value.trim() ?? "";
        const technology = modal.querySelector("#editTechnology")?.value.trim() ?? "";
        const description = modal.querySelector("#editDescription")?.value.trim() ?? "";
        const date = modal.querySelector("#editDate")?.value ?? "";
        const startTime = modal.querySelector("#editStart")?.value ?? "";
        const endTime = modal.querySelector("#editEnd")?.value ?? "";
        const fee = Number(modal.querySelector("#editFee")?.value ?? 0);
        const seats = Number(modal.querySelector("#editSeats")?.value ?? 0);
        const duration = modal.querySelector("#editDuration")?.value.trim() ?? "";
        const modeValue = mode?.value ?? "Live Online";
        const levelValue = level?.value ?? "Beginner";
        const statusValue = status?.value === "archived" ? "archived" : "available";
        const error = modal.querySelector("#workshopEditorError");
        if (title === "" || technology === "" || date === "" || startTime === "" || endTime === "" || duration === "") {
            if (error !== null)
                error.textContent = "Complete all required workshop fields.";
            return;
        }
        if (endTime <= startTime) {
            if (error !== null)
                error.textContent = "End time must be later than start time.";
            return;
        }
        if (workshop !== undefined) {
            const activeCount = activeRegistrations(workshop.id).length;
            if (seats < activeCount) {
                if (error !== null)
                    error.textContent = `Capacity cannot be below ${activeCount} active registrations.`;
                return;
            }
        }
        if (workshop === undefined) {
            const nextId = workshops.length === 0 ? 1 : Math.max(...workshops.map((item) => item.id)) + 1;
            workshops.push({ id: nextId, title, description, technology, date, startTime, endTime, duration, fee, maximumSeats: seats, mode: modeValue, difficulty: levelValue, status: statusValue, icon: "bi-code-square", artClass: "art-python" });
        }
        else {
            workshop.title = title;
            workshop.description = description;
            workshop.technology = technology;
            workshop.date = date;
            workshop.startTime = startTime;
            workshop.endTime = endTime;
            workshop.duration = duration;
            workshop.fee = fee;
            workshop.maximumSeats = seats;
            workshop.mode = modeValue;
            workshop.difficulty = levelValue;
            workshop.status = statusValue;
        }
        saveValue(STORAGE_WORKSHOPS, workshops);
        renderPublicWorkshops();
        populatePublicDropdown();
        renderAdminWorkshops();
        instance.hide();
        showToast("Workshop saved.", "success");
    });
    instance.show();
}
function renderAdminRegistrations(selectedWorkshop) {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><div><h1>Registrations &amp; participants</h1></div></div><div id="registrationSummary"></div><div class="admin-tools"><div class="filter-bar"><input id="registrationSearch" class="form-control filter-search" aria-label="Search participants" placeholder="Search name, email or ticket"><select id="registrationWorkshop" class="form-select" aria-label="Filter by workshop"><option value="">All workshops</option></select><select id="registrationStatus" class="form-select" aria-label="Filter by registration status"><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="pending">Pending</option><option value="cancelled">Cancelled</option><option value="attended">Attended</option></select></div><button type="button" class="primary-small" id="exportCsv">Export CSV</button></div><div class="dash-card"><div class="table-wrap"><table class="admin-table admin-roster-table"><thead><tr><th>Registration ID</th><th>Participant</th><th>Email</th><th>Phone</th><th>Workshop</th><th>Level</th><th>Date</th><th>Ticket</th><th>Status</th><th>Actions</th></tr></thead><tbody id="registrationRows"></tbody></table></div></div>`;
    const workshopSelect = view.querySelector("#registrationWorkshop");
    workshops.forEach((workshop) => {
        if (workshopSelect === null)
            return;
        const option = document.createElement("option");
        option.value = String(workshop.id);
        option.textContent = workshop.title;
        workshopSelect.appendChild(option);
    });
    if (workshopSelect !== null && selectedWorkshop !== undefined)
        workshopSelect.value = String(selectedWorkshop);
    let filtered = [];
    const renderRows = () => {
        const search = (view.querySelector("#registrationSearch")?.value ?? "").trim().toLowerCase();
        const workshopId = view.querySelector("#registrationWorkshop")?.value ?? "";
        const statusFilter = view.querySelector("#registrationStatus")?.value ?? "";
        filtered = registrations.filter((registration) => {
            const workshop = getWorkshopById(registration.workshopId);
            const text = `${registration.fullName} ${registration.email} ${registration.ticketId}`.toLowerCase();
            return text.includes(search) &&
                (workshopId === "" || registration.workshopId === Number(workshopId)) &&
                (statusFilter === "" || registration.status === statusFilter || (statusFilter === "attended" && registration.status !== "cancelled" && registration.attendedAt !== undefined)) &&
                workshop !== undefined;
        });
        const selected = getWorkshopById(Number(workshopId));
        const scoped = selected === undefined ? registrations : registrations.filter(item => item.workshopId === selected.id);
        const active = scoped.filter(item => item.status !== "cancelled");
        const summary = view.querySelector("#registrationSummary");
        if (summary !== null)
            summary.innerHTML = `<section class="dash-card admin-roster-summary"><div class="admin-roster-summary-heading"><div><h2>${selected ? escapeHtml(selected.title) : "All workshops"}</h2><p>${selected ? displayDate(selected.date) + " · " + escapeHtml(selected.mode) : "Participant records across all workshops"}</p></div>${selected ? phaseBadge(selected) : ""}</div><div class="admin-roster-stats"><div><strong>${active.length}</strong><span>Registered</span></div><div><strong>${active.filter(item => item.status === "confirmed").length}</strong><span>Confirmed</span></div><div><strong>${active.filter(item => item.status === "pending").length}</strong><span>Pending</span></div><div><strong>${active.filter(item => item.attendedAt !== undefined).length}</strong><span>Attended</span></div><div><strong>${scoped.length - active.length}</strong><span>Cancelled</span></div>${selected ? `<div><strong>${availableSeats(selected)}</strong><span>Seats left</span></div>` : ""}</div><p class="admin-match-count">${filtered.length} matching participant record${filtered.length === 1 ? "" : "s"}</p></section>`;
        const rows = view.querySelector("#registrationRows");
        if (rows === null)
            return;
        rows.innerHTML = filtered.map((registration) => {
            const workshop = getWorkshopById(registration.workshopId);
            const displayStatus = registration.status === "cancelled" ? "cancelled" : registration.attendedAt !== undefined ? "attended" : registration.status;
            return `<tr><td>REG-${String(registration.id).padStart(5, "0")}</td><td>${escapeHtml(registration.fullName)}</td><td>${escapeHtml(registration.email)}</td><td>${escapeHtml(registration.phone)}</td><td>${escapeHtml(workshop?.title ?? "Unknown")}</td><td>${escapeHtml(registration.experienceLevel)}</td><td>${new Date(registration.registrationDate).toLocaleDateString("en-IN")}</td><td>${escapeHtml(registration.ticketId)}</td><td>${statusBadge(displayStatus)}</td><td><div class="table-actions"><button type="button" title="View" data-view-registration="${registration.id}"><i class="bi bi-eye"></i></button><button type="button" title="Confirm" data-confirm-registration="${registration.id}" ${registration.status !== "pending" ? "disabled" : ""}><i class="bi bi-check-lg"></i></button><button type="button" title="Cancel" data-admin-cancel="${registration.id}" ${registration.status === "cancelled" || registration.attendedAt !== undefined ? "disabled" : ""}><i class="bi bi-x-lg"></i></button></div></td></tr>`;
        }).join("") || `<tr><td colspan="10"><div class="empty-state">No registrations match the filters.</div></td></tr>`;
        rows.querySelectorAll("[data-view-registration]").forEach((button) => button.addEventListener("click", () => showRegistrationDetails(Number(button.dataset.viewRegistration))));
        rows.querySelectorAll("[data-confirm-registration]").forEach((button) => button.addEventListener("click", () => {
            const registration = registrations.find((item) => item.id === Number(button.dataset.confirmRegistration));
            if (registration === undefined || registration.status !== "pending")
                return;
            registration.status = "confirmed";
            const ticket = tickets.find((item) => item.registrationId === registration.id);
            if (ticket !== undefined)
                ticket.status = "valid";
            saveValue(STORAGE_REGISTRATIONS, registrations);
            saveValue(STORAGE_TICKETS, tickets);
            renderRows();
            showToast("Registration confirmed.", "success");
        }));
        rows.querySelectorAll("[data-admin-cancel]").forEach((button) => button.addEventListener("click", () => {
            if (!confirmAction("Cancel this registration?"))
                return;
            cancelRegistration(Number(button.dataset.adminCancel));
            renderRows();
        }));
    };
    view.querySelector("#registrationSearch")?.addEventListener("input", renderRows);
    view.querySelector("#registrationWorkshop")?.addEventListener("change", renderRows);
    view.querySelector("#registrationStatus")?.addEventListener("change", renderRows);
    view.querySelector("#exportCsv")?.addEventListener("click", () => exportRegistrationsCsv(filtered));
    renderRows();
}
function showRegistrationDetails(registrationId) {
    const registration = registrations.find((item) => item.id === registrationId);
    if (registration === undefined)
        return;
    const workshop = getWorkshopById(registration.workshopId);
    showToast(`${registration.fullName} • ${workshop?.title ?? "Workshop"} • ${registration.ticketId}`, "info");
}
function exportRegistrationsCsv(records = registrations) {
    const header = ["Registration ID", "Participant", "Email", "Phone", "Workshop", "Experience", "Registration Date", "Ticket ID", "Status"];
    const lines = [header.map(escapeCsv).join(",")];
    records.forEach((registration) => {
        const workshop = getWorkshopById(registration.workshopId);
        lines.push([
            `REG-${String(registration.id).padStart(5, "0")}`, registration.fullName, registration.email, registration.phone,
            workshop?.title ?? "", registration.experienceLevel, new Date(registration.registrationDate).toLocaleDateString("en-IN"),
            registration.ticketId, registration.status !== "cancelled" && registration.attendedAt !== undefined ? "attended" : registration.status
        ].map(escapeCsv).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "skillora-registrations.csv";
    link.click();
    URL.revokeObjectURL(url);
}
function renderAdminUsers() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    const regularUsers = users.filter((user) => user.role === "user");
    view.innerHTML = `<div class="dash-topbar"><h1>Users</h1></div><div class="dash-card"><div class="table-wrap"><table class="admin-table"><thead><tr><th>User</th><th>Email</th><th>Phone</th><th>Experience</th><th>Registrations</th></tr></thead><tbody>${regularUsers.map((user) => `<tr><td><strong>${user.fullName}</strong></td><td>${user.email}</td><td>${user.phone}</td><td>${user.experienceLevel}</td><td>${registrations.filter((registration) => registration.userId === user.id).length}</td></tr>`).join("")}</tbody></table></div></div>`;
}
function renderTicketVerification() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><h1>Ticket Verification</h1></div><section class="dash-card verification-box"><div class="dash-card-body"><div class="verification-input"><input id="ticketVerificationInput" class="form-control" placeholder="Enter ticket ID"><button type="button" class="primary-small" id="verifyTicketButton">Verify Ticket</button></div><div id="verifyResult" class="verify-result"></div></div></section>`;
    view.querySelector("#verifyTicketButton")?.addEventListener("click", verifyTicketByInput);
    view.querySelector("#ticketVerificationInput")?.addEventListener("keydown", (event) => {
        if (event.key === "Enter")
            verifyTicketByInput();
    });
}
function verifyTicketByInput() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    const input = view.querySelector("#ticketVerificationInput");
    const result = view.querySelector("#verifyResult");
    if (input === null || result === null)
        return;
    const ticketId = input.value.trim().toUpperCase();
    const ticket = tickets.find((item) => item.id.toUpperCase() === ticketId);
    if (ticket === undefined) {
        result.className = "verify-result invalid";
        result.innerHTML = "<strong>Invalid Ticket</strong><br>Entry not allowed.";
        return;
    }
    const registration = registrations.find((item) => item.id === ticket.registrationId);
    if (registration === undefined) {
        result.className = "verify-result invalid";
        result.innerHTML = "<strong>Invalid Ticket</strong>";
        return;
    }
    const workshop = getWorkshopById(registration.workshopId);
    if (ticket.status === "cancelled" || registration.status === "cancelled") {
        result.className = "verify-result cancelled";
        result.innerHTML = `<strong>Registration Cancelled</strong><br>${registration.fullName} • ${workshop?.title ?? ""}`;
        return;
    }
    if (ticket.status === "used" || registration.attendedAt !== undefined) {
        result.className = "verify-result used";
        result.innerHTML = `<strong>Ticket Already Used</strong><br>${registration.attendedAt ?? "Attendance already recorded"}`;
        return;
    }
    result.className = "verify-result valid";
    result.innerHTML = `<strong>Valid Ticket — Entry Allowed</strong><br>${registration.fullName} • ${workshop?.title ?? ""}<br><button type="button" class="primary-small mt-3" id="markAttendanceButton">Mark Attendance</button>`;
    result.querySelector("#markAttendanceButton")?.addEventListener("click", () => {
        const attendedAt = new Date().toISOString();
        registration.attendedAt = attendedAt;
        ticket.status = "used";
        attendance.push({ ticketId: ticket.id, registrationId: registration.id, attendedAt });
        saveValue(STORAGE_REGISTRATIONS, registrations);
        saveValue(STORAGE_TICKETS, tickets);
        saveValue(STORAGE_ATTENDANCE, attendance);
        showToast("Attendance recorded.", "success");
        verifyTicketByInput();
    });
}
function renderAdminReports() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    const registrationValue = registrations.filter((registration) => registration.status !== "cancelled").reduce((total, registration) => total + (getWorkshopById(registration.workshopId)?.fee ?? 0), 0);
    const attendanceCount = attendance.length;
    view.innerHTML = `<div class="dash-topbar"><h1>Reports</h1></div><div class="stat-grid">${statCard("clipboard-data", String(registrations.length), "Total Registrations")}${statCard("person-check", String(attendanceCount), "Attendees")}${statCard("currency-rupee", `₹${registrationValue.toLocaleString("en-IN")}`, "Calculated Registration Value")}${statCard("ticket-perforated", String(tickets.length), "Tickets Generated")}</div><section class="dash-card mt-3"><div class="dash-card-head"><h2>Seat occupancy</h2></div><div class="dash-card-body">${workshops.map((workshop) => {
        const occupied = activeRegistrations(workshop.id).length;
        const percent = workshop.maximumSeats === 0 ? 0 : Math.round((occupied / workshop.maximumSeats) * 100);
        return `<div class="mb-3"><div class="d-flex justify-content-between"><strong>${workshop.title}</strong><small>${occupied} / ${workshop.maximumSeats}</small></div><div class="progress mt-2" style="height:8px"><div class="progress-bar" style="width:${percent}%"></div></div></div>`;
    }).join("")}</div></section>`;
}
function renderAdminSettings() {
    const view = document.querySelector("#adminView");
    if (view === null)
        return;
    view.innerHTML = `<div class="dash-topbar"><h1>Settings</h1></div><section class="dash-card profile-card"><div class="dash-card-body"><h2 class="fs-5">Storage & demonstration settings</h2><p class="text-secondary fs-12">Registration and workshop data is stored in browser localStorage. The active login is stored in sessionStorage. This frontend demonstration cannot provide production-grade privacy or authentication.</p><div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-outline-danger" id="clearDemoData">Reset Demo Data</button><button type="button" class="btn btn-outline-danger" id="adminSettingsLogout"><i class="bi bi-box-arrow-right"></i> Logout</button></div></div></section>`;
    view.querySelector("#adminSettingsLogout")?.addEventListener("click", logout);
    view.querySelector("#clearDemoData")?.addEventListener("click", () => {
        if (!confirmAction("Reset all registrations, tickets, attendance and workshop changes?"))
            return;
        localStorage.removeItem(STORAGE_USERS);
        localStorage.removeItem(STORAGE_WORKSHOPS);
        localStorage.removeItem(STORAGE_REGISTRATIONS);
        localStorage.removeItem(STORAGE_TICKETS);
        localStorage.removeItem(STORAGE_ATTENDANCE);
        sessionStorage.removeItem(SESSION_REGISTRATION_COUNTS);
        window.location.reload();
    });
}
function setupPublicNavigation() {
    document.querySelector("#openAuthButton")?.addEventListener("click", () => {
        const user = getSessionUser();
        if (user !== null)
            openPortal(user.role, "overview");
        else
            openAuth("login", "user");
    });
    const navbar = document.querySelector("#mainNavbar");
    window.addEventListener("scroll", () => {
        if (navbar !== null)
            navbar.classList.toggle("scrolled", window.scrollY > 12);
    }, { passive: true });
    document.querySelectorAll(".nav-link").forEach((link) => {
        link.addEventListener("click", () => {
            document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
            link.classList.add("active");
            const toggler = document.querySelector("#mainNavbar .navbar-toggler");
            if (toggler?.getAttribute("aria-expanded") === "true")
                toggler.click();
        });
    });
    document.querySelectorAll("[data-footer-workshop]").forEach(link => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            selectWebsiteWorkshop(Number(link.dataset.footerWorkshop));
        });
    });
    const year = document.querySelector("#copyrightYear");
    if (year !== null)
        year.textContent = String(new Date().getFullYear());
    const heroDate = document.querySelector("#heroWeekendDate");
    if (heroDate !== null) {
        const date = getNextSaturday(0);
        heroDate.textContent = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(date);
    }
}
function setupRevealAnimations() {
    const elements = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting)
                entry.target.classList.add("visible");
        });
    }, { threshold: 0.12 });
    elements.forEach((element) => observer.observe(element));
}
function initialize() {
    saveValue(STORAGE_USERS, users);
    renderPublicWorkshops();
    populatePublicDropdown();
    setupPublicRegistration();
    setupPublicNavigation();
    setupRevealAnimations();
    updateAuthNavigation();
    window.addEventListener("storage", (event) => {
        if (![STORAGE_USERS, STORAGE_WORKSHOPS, STORAGE_REGISTRATIONS, STORAGE_TICKETS, STORAGE_ATTENDANCE].includes(event.key ?? ""))
            return;
        users = safeParse(STORAGE_USERS, users);
        workshops = safeParse(STORAGE_WORKSHOPS, workshops);
        registrations = safeParse(STORAGE_REGISTRATIONS, registrations);
        tickets = safeParse(STORAGE_TICKETS, tickets);
        attendance = safeParse(STORAGE_ATTENDANCE, attendance);
        if (!document.body.classList.contains("portal-open") && getSessionUser()?.role === "user") {
            const selected = document.querySelector("#workshopSelect")?.value ?? "";
            renderPublicWorkshops();
            populatePublicDropdown();
            const select = document.querySelector("#workshopSelect");
            if (select !== null)
                select.value = selected;
            updateWorkshopSummary();
        }
        if (getSessionUser()?.role !== "admin" || document.querySelector(".modal.show"))
            return;
        const activeView = document.querySelector("[data-admin-view].active")?.dataset.adminView;
        if (activeView === "overview")
            renderAdminOverview();
        else if (activeView === "workshops")
            renderAdminWorkshops();
        else if (activeView === "registrations")
            document.querySelector("#registrationWorkshop")?.dispatchEvent(new Event("change"));
        else if (activeView === "users")
            renderAdminUsers();
        else if (activeView === "reports")
            renderAdminReports();
    });
    const sessionUser = getSessionUser();
    if (sessionUser !== null) {
        openPortal(sessionUser.role, "overview");
    }
    else {
        openAuth("login");
    }
}
document.addEventListener("DOMContentLoaded", initialize);
