(function () {
    "use strict";

    var main = document.getElementById("main-content");
    var toast = document.getElementById("toast");
    var ui = window.CitizensUI;
    var api = window.CitizensAPI;
    var tokenKey = "citizensReportingToken";
    var state = {
        page: "home", filter: "All reports", query: "", reportId: null, authMode: "login", authNext: "home",
        photoBlob: null, photoData: "", reports: [], myReports: [], categories: [], notices: [], user: null,
        online: false, apiError: "", unread: 0, toastTimer: null, searchTimer: null, lastReportIds: []
    };
    var token = window.localStorage.getItem(tokenKey) || "";

    function esc(value) { return ui.escapeHTML(value == null ? "" : value); }
    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("is-visible");
        window.clearTimeout(state.toastTimer);
        state.toastTimer = window.setTimeout(function () { toast.classList.remove("is-visible"); }, 3600);
    }
    function heading(kicker, title, subtitle, backPage) {
        var back = backPage ? '<button class="back-link" type="button" data-page="' + esc(backPage) + '">' + ui.icon("arrow") + '<span>Back</span></button>' : "";
        return '<div class="page-heading">' + back + '<p class="eyebrow">' + esc(kicker) + '</p><h1>' + title + '</h1>' +
            (subtitle ? '<p class="page-subtitle">' + subtitle + '</p>' : "") + '</div>';
    }
    function emptyState(title, message, buttonText, page) {
        return '<div class="empty-state"><span class="empty-icon">' + ui.icon("image") + '</span><h2>' + title + '</h2><p>' + message + '</p>' +
            (buttonText ? '<button class="button button-primary" type="button" data-page="' + esc(page) + '">' + buttonText + '</button>' : "") + '</div>';
    }
    function formatDate(value) {
        if (!value) return "Just now";
        var date = new Date(value);
        return isNaN(date.getTime()) ? value : date.toLocaleString();
    }
    function relativeTime(value) {
        if (!value) return "Just now";
        var seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
        if (!isFinite(seconds)) return formatDate(value);
        if (seconds < 60) return "Just now";
        if (seconds < 3600) return Math.floor(seconds / 60) + " min ago";
        if (seconds < 86400) return Math.floor(seconds / 3600) + " hr ago";
        return Math.floor(seconds / 86400) + " days ago";
    }
    function normalizeReport(item) {
        var image = item.image || "";
        if (image && image.charAt(0) === "/") image = api.mediaUrl(image);
        var categoryName = item.category_name || item.category || "Other";
        var coords = item.latitude != null && item.longitude != null ? Number(item.latitude).toFixed(5) + ", " + Number(item.longitude).toFixed(5) : "Not provided";
        return {
            id: String(item.id), rawId: item.id, title: item.title, category: categoryName, categorySlug: item.category_slug || item.category,
            description: item.description, location: item.location_name || "Location not added", coordinates: coords,
            time: relativeTime(item.created_at || item.incident_at), date: formatDate(item.incident_at), tone: "blue",
            imageUrl: image, reporter: item.reporter || "Community member", status: item.status
        };
    }
    function requestError(error) {
        if (error && error.message) return error.message;
        return "The request could not be completed. Check the API server and try again.";
    }
    function responseList(body) { return Array.isArray(body) ? body : (body && Array.isArray(body.results) ? body.results : []); }

    async function loadCategories() {
        try { state.categories = responseList(await api.request("/categories/")); }
        catch (error) { state.categories = []; }
    }
    async function loadFeed(showNewAlert) {
        var params = [];
        if (state.filter !== "All reports") {
            var category = state.categories.filter(function (item) { return item.name === state.filter; })[0];
            if (category) params.push("category=" + encodeURIComponent(category.slug));
        }
        if (state.query.trim()) params.push("q=" + encodeURIComponent(state.query.trim()));
        try {
            var body = await api.request("/incidents/" + (params.length ? "?" + params.join("&") : ""));
            var reports = responseList(body).map(normalizeReport);
            if (showNewAlert && state.lastReportIds.length) {
                var newer = reports.filter(function (item) { return state.lastReportIds.indexOf(item.id) === -1; });
                if (newer.length) showToast("New community report: " + newer[0].title);
            }
            state.lastReportIds = reports.map(function (item) { return item.id; });
            state.reports = reports;
            state.online = true;
            state.apiError = "";
            return true;
        } catch (error) {
            state.online = false;
            state.apiError = requestError(error);
            if (!state.reports.length) state.reports = [];
            return false;
        }
    }
    async function loadMine() {
        if (!token) { state.myReports = []; return; }
        try { state.myReports = responseList(await api.request("/incidents/mine/", { token: token })).map(normalizeReport); }
        catch (error) { state.myReports = []; showToast(requestError(error)); }
    }
    async function loadNotices() {
        if (!token) { state.notices = []; state.unread = 0; updateNotificationBadge(); return; }
        try {
            state.notices = responseList(await api.request("/notifications/", { token: token }));
            state.unread = state.notices.filter(function (item) { return !item.is_read; }).length;
        } catch (error) { state.notices = []; state.unread = 0; }
        updateNotificationBadge();
    }
    function updateNotificationBadge() {
        Array.prototype.forEach.call(document.querySelectorAll(".notification-dot"), function (dot) { dot.hidden = state.unread < 1; });
    }
    function reportList(reports, owned) {
        if (!reports.length) return emptyState("No incidents yet", "When a community member publishes an incident, it will appear here.", token ? "Report an incident" : "Sign in to report", token ? "report" : "profile");
        return reports.map(function (report) { return ui.reportCard(report, !!owned); }).join("");
    }
    function renderHome() {
        var filters = [{ name: "All reports" }].concat(state.categories).map(function (item) {
            var name = item.name, active = name === state.filter;
            return '<button class="filter-chip' + (active ? " is-selected" : "") + '" type="button" data-filter="' + esc(name) + '" aria-pressed="' + active + '">' + esc(name) + '</button>';
        }).join("");
        var serverNote = state.online ? "Live server feed · reports are shared with other users." : (state.apiError ? state.apiError : "API server is offline. Start the backend, then tap Retry.");
        main.innerHTML = '<section class="home-hero"><div class="hero-copy"><span class="hero-eyebrow"><span class="live-dot"></span> COMMUNITY INCIDENTS</span>' +
            '<h1>Your community.<br><span>Your voice.</span></h1><p>Share incidents and help people in your community stay aware.</p>' +
            '<button class="button button-light" type="button" data-page="report">Create a report ' + ui.icon("arrow") + '</button></div>' +
            '<div class="hero-visual" aria-hidden="true"><span class="hero-orbit orbit-one"></span><span class="hero-orbit orbit-two"></span>' +
            '<span class="hero-map-pin">' + ui.icon("pin") + '</span><span class="hero-map-label label-one">YOUR AREA</span><span class="hero-map-label label-two">STAY AWARE</span></div></section>' +
            '<section class="feed-section"><div class="section-heading"><div><p class="eyebrow">COMMUNITY FEED</p><h2>Latest reports</h2></div>' +
            '<span class="feed-count">' + state.reports.length + ' reports</span></div>' +
            '<div class="feed-tools"><label class="search-field">' + ui.icon("search") + '<input id="report-search" type="search" placeholder="Search incidents or locations" value="' + esc(state.query) + '" aria-label="Search reports"></label>' +
            '<div class="filter-row" role="group" aria-label="Filter reports by category">' + filters + '</div></div>' +
            '<p class="local-storage-note">' + ui.icon("shield") + '<span>' + esc(serverNote) + '</span> <button class="button button-outline" type="button" data-retry>Retry</button></p>' +
            '<div id="report-results" class="incident-list">' + reportList(state.reports, false) + '</div></section>';
    }
    function localDateTime() {
        var date = new Date(); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 16);
    }
    function renderReport() {
        if (!token) { renderAuth("login", "report"); return; }
        var categoryOptions = state.categories.map(function (category) { return '<option value="' + esc(category.slug) + '">' + esc(category.name) + '</option>'; }).join("");
        main.innerHTML = '<div class="form-page">' + heading("NEW REPORT", "Tell us what happened", "Your report will be published to the community feed.", "home") +
            '<form id="incident-form" class="form-card" novalidate><div class="form-section-title"><span class="step-number">01</span><div><h2>Incident details</h2><p>Required fields are marked with an asterisk.</p></div></div>' +
            '<label class="field-label" for="incident-title">Report title <span>*</span></label><input class="text-input" id="incident-title" name="title" maxlength="120" required placeholder="For example, road accident near the market">' +
            '<div class="form-grid"><div><label class="field-label" for="incident-category">Category <span>*</span></label><select class="text-input" id="incident-category" name="category" required><option value="">Choose a category</option>' + categoryOptions + '</select></div>' +
            '<div><label class="field-label" for="incident-time">Date and time <span>*</span></label><input class="text-input" id="incident-time" name="incidentTime" type="datetime-local" value="' + localDateTime() + '" required></div></div>' +
            '<label class="field-label" for="incident-description">What happened? <span>*</span></label><textarea class="text-input text-area" id="incident-description" name="description" maxlength="3000" required placeholder="Describe what you saw."></textarea>' +
            '<div class="form-section-title section-spaced"><span class="step-number">02</span><div><h2>Where did it happen?</h2><p>Add a nearby address or capture the GPS coordinates.</p></div></div>' +
            '<label class="field-label" for="incident-location">Location or address</label><input class="text-input" id="incident-location" name="location" maxlength="180" placeholder="Street, landmark or neighbourhood">' +
            '<div class="form-grid coordinate-fields"><div><label class="field-label" for="incident-latitude">Latitude</label><input class="text-input" id="incident-latitude" name="latitude" type="number" step="any" min="-90" max="90" placeholder="e.g. 6.5244"></div><div><label class="field-label" for="incident-longitude">Longitude</label><input class="text-input" id="incident-longitude" name="longitude" type="number" step="any" min="-180" max="180" placeholder="e.g. 3.3792"></div></div>' +
            '<div class="location-row"><button class="button button-outline" type="button" data-geolocate>' + ui.icon("pin") + 'Use my location</button><span class="field-hint">Allow location access when prompted.</span></div>' +
            '<div class="form-section-title section-spaced"><span class="step-number">03</span><div><h2>Add a photo</h2><p>Optional. Choose a JPG, PNG or WebP image up to 8 MB.</p></div></div>' +
            '<label class="upload-box" for="incident-photo"><span class="upload-icon">' + ui.icon("image") + '</span><strong>Choose a photo</strong><span>JPG, PNG or WebP</span><input id="incident-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp" capture="environment"></label><div id="photo-preview" class="photo-preview" hidden></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>Publishing shares this incident with other registered app users.</p></div>' +
            '<div class="form-actions"><button class="button button-outline" type="button" data-page="home">Cancel</button><button class="button button-primary" type="submit">Publish report ' + ui.icon("arrow") + '</button></div></form></div>';
    }
    function renderMyReports() {
        if (!token) { renderAuth("login", "my-reports"); return; }
        main.innerHTML = '<section class="standard-page">' + heading("YOUR SUBMISSIONS", "My reports", "Incidents published by your account.", null) +
            '<div class="local-storage-note">' + ui.icon("shield") + '<span>Synced from the shared server.</span></div><div class="incident-list">' +
            (state.myReports.length ? state.myReports.map(function (report) { return ui.reportCard(report, true); }).join("") : emptyState("No reports yet", "Your published reports will appear here.", "Create a report", "report")) + '</div></section>';
    }
    function renderNotifications() {
        if (!token) { renderAuth("login", "notifications"); return; }
        var notices = state.notices.length ? state.notices.map(function (notice) {
            return '<article class="notification-card' + (notice.is_read ? "" : " is-unread") + '"><span class="notification-icon">' + ui.icon("shield") + '</span><div><div class="notification-title-row"><h2>' + esc(notice.incident_title || "New incident") + '</h2>' + (notice.is_read ? "" : '<span class="unread-dot"></span>') + '</div><p>' + esc(notice.message) + '</p><time>' + esc(formatDate(notice.created_at)) + '</time>' +
                '<button class="button button-outline" type="button" data-notification="' + esc(notice.id) + '" data-incident="' + esc(notice.incident) + '">' + (notice.is_read ? "View report" : "Mark read and view") + '</button></div></article>';
        }).join("") : emptyState("No alerts yet", "You will see other users’ new reports here.", null, null);
        main.innerHTML = '<section class="standard-page">' + heading("COMMUNITY UPDATES", "Alerts", "New reports submitted by other users.", null) + '<div class="notification-list">' + notices + '</div></section>';
    }
    function initials(name) { return String(name || "CR").split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join("").toUpperCase(); }
    function renderProfile() {
        if (!token || !state.user) {
            main.innerHTML = '<section class="standard-page">' + heading("ACCOUNT", "Welcome", "Sign in to publish reports and see the incidents you submitted.", null) +
                '<div class="account-actions"><button class="account-action" type="button" data-auth-mode="login"><span class="action-icon">' + ui.icon("check") + '</span><span><strong>Sign in</strong><small>Continue with your account</small></span>' + ui.icon("chevron") + '</button>' +
                '<button class="account-action" type="button" data-auth-mode="register"><span class="action-icon">' + ui.icon("check") + '</span><span><strong>Create account</strong><small>Register to submit a report</small></span>' + ui.icon("chevron") + '</button></div></section>';
            return;
        }
        main.innerHTML = '<section class="standard-page">' + heading("ACCOUNT", "Profile", "Your Citizens Reporting account.", null) +
            '<div class="profile-card"><span class="profile-avatar">' + esc(initials(state.user.full_name)) + '</span><div><h2>' + esc(state.user.full_name) + '</h2><p>' + esc(state.user.email) + '</p></div></div>' +
            '<div class="account-actions"><button class="account-action" type="button" data-page="my-reports"><span class="action-icon">' + ui.icon("image") + '</span><span><strong>My reports</strong><small>See reports published from your account</small></span>' + ui.icon("chevron") + '</button>' +
            '<button class="account-action" type="button" data-logout><span class="action-icon">' + ui.icon("shield") + '</span><span><strong>Sign out</strong><small>End this session on this device</small></span>' + ui.icon("chevron") + '</button></div></section>';
    }
    function renderAuth(mode, nextPage) {
        state.authMode = mode || "login"; state.authNext = nextPage || "home";
        var registering = state.authMode === "register";
        var fields = registering ? '<label class="field-label" for="auth-name">Full name</label><input class="text-input" id="auth-name" name="name" maxlength="150" placeholder="Your name"><label class="field-label" for="auth-username">Username <span>*</span></label><input class="text-input" id="auth-username" name="username" maxlength="150" autocomplete="username" required placeholder="Choose a username">' : '<label class="field-label" for="auth-identifier">Email or username <span>*</span></label><input class="text-input" id="auth-identifier" name="identifier" autocomplete="username" required placeholder="you@example.com">';
        if (registering) fields += '<label class="field-label" for="auth-email">Email <span>*</span></label><input class="text-input" id="auth-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">';
        fields += '<label class="field-label" for="auth-password">Password <span>*</span></label><input class="text-input" id="auth-password" name="password" type="password" minlength="8" autocomplete="' + (registering ? "new-password" : "current-password") + '" required placeholder="At least 8 characters">';
        main.innerHTML = '<section class="auth-wrap">' + heading("ACCOUNT ACCESS", registering ? "Create your account" : "Sign in", registering ? "Register to submit reports and receive community alerts." : "Sign in to publish incidents and view your submissions.", "profile") +
            '<form id="auth-form" class="form-card auth-card" data-mode="' + (registering ? "register" : "login") + '">' + fields +
            '<button class="button button-primary button-wide" type="submit">' + (registering ? "Create account" : "Sign in") + ' ' + ui.icon("arrow") + '</button>' +
            '<p class="auth-switch">' + (registering ? 'Already have an account? <button type="button" data-auth-mode="login">Sign in</button>' : 'New to Citizens Reporting? <button type="button" data-auth-mode="register">Create an account</button>') + '</p>' +
            '<p class="field-hint auth-note">Basic account access for the assessment MVP.</p></form></section>';
    }
    function renderDetails() {
        var report = state.reports.concat(state.myReports).filter(function (item) { return item.id === String(state.reportId); })[0];
        if (!report) { main.innerHTML = '<section class="detail-page">' + heading("INCIDENT DETAILS", "Report details", "Loading incident…", "home") + '</section>'; return; }
        main.innerHTML = '<section class="detail-page">' + heading("INCIDENT DETAILS", "Report details", "Review the information shared.", "home") +
            '<div class="detail-art art-' + esc(report.tone || "blue") + '">' + (report.imageUrl ? '<img class="detail-art-photo" src="' + esc(report.imageUrl) + '" alt="Report photo">' : "") + '<span class="detail-pin">' + ui.icon("pin") + '</span><span class="detail-art-copy">COMMUNITY<br>SAFETY</span></div>' +
            '<div class="detail-content"><div class="incident-card-top"><span class="category-pill">' + esc(report.category) + '</span><span class="incident-time">' + ui.icon("clock") + esc(report.date || report.time) + '</span></div>' +
            '<h1>' + esc(report.title) + '</h1><p class="detail-description">' + esc(report.description) + '</p>' +
            '<div class="detail-info"><div><span class="detail-info-icon">' + ui.icon("pin") + '</span><span><small>LOCATION</small><strong>' + esc(report.location) + '</strong></span></div>' +
            '<div><span class="detail-info-icon">' + ui.icon("map") + '</span><span><small>GPS COORDINATES</small><strong>' + esc(report.coordinates) + '</strong></span></div>' +
            '<div><span class="detail-info-icon">' + ui.icon("check") + '</span><span><small>REPORTED BY</small><strong>' + esc(report.reporter) + '</strong></span></div></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>If anyone is in immediate danger, contact local emergency services.</p></div></div></section>';
    }
    function render() {
        if (state.page === "home") renderHome();
        else if (state.page === "report") renderReport();
        else if (state.page === "my-reports") renderMyReports();
        else if (state.page === "notifications") renderNotifications();
        else if (state.page === "profile") renderProfile();
        else if (state.page === "auth") renderAuth(state.authMode, state.authNext);
        else if (state.page === "details") renderDetails();
        updateNavigation(); updateNotificationBadge(); main.focus({ preventScroll: true });
    }
    function updateNavigation() {
        var activePage = state.page === "details" || state.page === "auth" ? "profile" : state.page;
        Array.prototype.forEach.call(document.querySelectorAll(".bottom-nav [data-page]"), function (button) {
            var active = button.getAttribute("data-page") === activePage;
            button.classList.toggle("is-active", active);
            if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
        });
    }
    async function navigate(page) {
        if ((page === "report" || page === "my-reports" || page === "notifications") && !token) {
            state.page = "auth"; renderAuth("login", page); render(); return;
        }
        state.page = page;
        if (page === "home") { state.filter = "All reports"; state.query = ""; await loadFeed(false); }
        if (page === "my-reports") await loadMine();
        if (page === "notifications") await loadNotices();
        render(); window.scrollTo(0, 0);
    }
    function compressPhoto(file, callback) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) { showToast("Choose a JPG, PNG or WebP image up to 8 MB."); return; }
        var reader = new FileReader();
        reader.onload = function () {
            var source = new Image();
            source.onload = function () {
                var scale = Math.min(1, 1280 / Math.max(source.width, source.height));
                var canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(source.width * scale)); canvas.height = Math.max(1, Math.round(source.height * scale));
                canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(function (blob) { callback(canvas.toDataURL("image/jpeg", 0.72), blob); }, "image/jpeg", 0.72);
            };
            source.onerror = function () { showToast("The selected image could not be opened."); };
            source.src = reader.result;
        };
        reader.onerror = function () { showToast("The selected image could not be read."); };
        reader.readAsDataURL(file);
    }
    function captureLocation() {
        if (!navigator.geolocation) { showToast("Location is not available on this device."); return; }
        showToast("Finding your location…");
        navigator.geolocation.getCurrentPosition(function (position) {
            document.getElementById("incident-latitude").value = position.coords.latitude.toFixed(6);
            document.getElementById("incident-longitude").value = position.coords.longitude.toFixed(6);
            showToast("GPS coordinates added to the report.");
        }, function (error) {
            showToast(error.code === 1 ? "Allow location access in the Android permission prompt." : "Could not get location. Enter the coordinates manually.");
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }
    async function submitAuth(form) {
        var fields = new FormData(form), registering = form.getAttribute("data-mode") === "register";
        var payload = { password: String(fields.get("password") || "") };
        if (registering) {
            payload.username = String(fields.get("username") || "").trim(); payload.email = String(fields.get("email") || "").trim(); payload.name = String(fields.get("name") || "").trim();
        } else payload.email = String(fields.get("identifier") || "").trim();
        var button = form.querySelector('button[type="submit"]'); button.disabled = true;
        try {
            var result = await api.request(registering ? "/auth/register/" : "/auth/login/", { method: "POST", body: payload });
            token = result.token; window.localStorage.setItem(tokenKey, token); state.user = result.user;
            state.page = state.authNext; await loadCategories(); await loadFeed(false);
            if (state.page === "my-reports") await loadMine();
            if (state.page === "notifications") await loadNotices();
            render(); window.scrollTo(0, 0); showToast(registering ? "Account created. You are signed in." : "Welcome back.");
        } catch (error) { showToast(requestError(error)); button.disabled = false; }
    }
    async function submitReport(form) {
        var fields = new FormData(form), button = form.querySelector('button[type="submit"]');
        button.disabled = true; button.textContent = "Publishing…";
        var body = new FormData();
        body.append("title", String(fields.get("title") || "").trim());
        body.append("category", String(fields.get("category") || ""));
        body.append("description", String(fields.get("description") || "").trim());
        body.append("incident_at", new Date(fields.get("incidentTime")).toISOString());
        body.append("location_name", String(fields.get("location") || "").trim());
        var lat = String(fields.get("latitude") || "").trim(), lng = String(fields.get("longitude") || "").trim();
        if (lat && lng) { body.append("latitude", lat); body.append("longitude", lng); }
        if (state.photoBlob) body.append("image", new File([state.photoBlob], "incident-photo.jpg", { type: "image/jpeg" }));
        try {
            await api.request("/incidents/", { method: "POST", token: token, body: body });
            state.photoBlob = null; state.photoData = ""; state.page = "my-reports";
            await loadFeed(false); await loadMine(); await loadNotices(); render(); window.scrollTo(0, 0); showToast("Report published to the community.");
        } catch (error) { showToast(requestError(error)); button.disabled = false; button.innerHTML = 'Publish report ' + ui.icon("arrow"); }
    }

    document.addEventListener("click", async function (event) {
        var authButton = event.target.closest("[data-auth-mode]");
        if (authButton) { state.page = "auth"; renderAuth(authButton.getAttribute("data-auth-mode"), "home"); render(); return; }
        var pageButton = event.target.closest("[data-page]");
        if (pageButton) { event.preventDefault(); await navigate(pageButton.getAttribute("data-page")); return; }
        var filterButton = event.target.closest("[data-filter]");
        if (filterButton) { state.filter = filterButton.getAttribute("data-filter"); await loadFeed(false); renderHome(); return; }
        var retryButton = event.target.closest("[data-retry]");
        if (retryButton) { await loadCategories(); await loadFeed(false); renderHome(); if (state.online) showToast("Connected to the incident server."); else showToast("Server not reachable. Check the backend address."); return; }
        var locateButton = event.target.closest("[data-geolocate]");
        if (locateButton) { captureLocation(); return; }
        var logoutButton = event.target.closest("[data-logout]");
        if (logoutButton) {
            try { await api.request("/auth/logout/", { method: "POST", token: token }); } catch (error) { }
            token = ""; state.user = null; state.myReports = []; state.notices = []; state.unread = 0; window.localStorage.removeItem(tokenKey); await navigate("profile"); showToast("Signed out."); return;
        }
        var noticeButton = event.target.closest("[data-notification]");
        if (noticeButton) {
            var noticeId = noticeButton.getAttribute("data-notification"), incidentId = noticeButton.getAttribute("data-incident");
            try {
                await api.request("/notifications/" + encodeURIComponent(noticeId) + "/read/", { method: "PATCH", token: token, body: { is_read: true } });
                await loadNotices();
                var report = state.reports.concat(state.myReports).filter(function (item) { return item.id === String(incidentId); })[0];
                if (!report) { report = normalizeReport(await api.request("/incidents/" + encodeURIComponent(incidentId) + "/")); state.reports.unshift(report); }
                state.reportId = report.id; state.page = "details"; render(); window.scrollTo(0, 0);
            } catch (error) { showToast(requestError(error)); }
            return;
        }
        var reportButton = event.target.closest("[data-open-report]");
        if (reportButton) { state.reportId = reportButton.getAttribute("data-open-report"); state.page = "details"; render(); window.scrollTo(0, 0); }
    });
    document.addEventListener("input", function (event) {
        if (event.target.id !== "report-search") return;
        state.query = event.target.value;
        window.clearTimeout(state.searchTimer);
        state.searchTimer = window.setTimeout(async function () {
            var input = document.getElementById("report-search"), cursor = input ? input.selectionStart : state.query.length;
            await loadFeed(false);
            if (state.page === "home") {
                renderHome(); input = document.getElementById("report-search");
                if (input) { input.focus(); input.setSelectionRange(cursor, cursor); }
            }
        }, 300);
    });
    document.addEventListener("change", function (event) {
        if (event.target.id !== "incident-photo") return;
        var file = event.target.files && event.target.files[0], preview = document.getElementById("photo-preview");
        if (!file || !preview) return;
        compressPhoto(file, function (dataUrl, blob) {
            state.photoData = dataUrl; state.photoBlob = blob;
            preview.innerHTML = '<img src="' + dataUrl + '" alt="Selected incident photo preview"><span>' + esc(file.name) + '</span>'; preview.hidden = false;
        });
    });
    document.addEventListener("submit", function (event) {
        if (event.target.id === "auth-form") { event.preventDefault(); if (event.target.reportValidity()) submitAuth(event.target); }
        if (event.target.id === "incident-form") { event.preventDefault(); if (event.target.reportValidity()) submitReport(event.target); }
    });
    async function boot() {
        if (token) {
            try { state.user = await api.request("/auth/me/", { token: token }); }
            catch (error) { token = ""; window.localStorage.removeItem(tokenKey); }
        }
        await loadCategories(); await loadFeed(false); await loadNotices(); render();
        window.setInterval(async function () {
            var wasOnline = state.online;
            await loadFeed(true);
            if (token) await loadNotices();
            if (state.page === "home" && (state.online || wasOnline !== state.online)) renderHome();
            if (state.page === "notifications") renderNotifications();
        }, 25000);
    }
    boot();
})();
