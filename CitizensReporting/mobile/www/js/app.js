(function () {
    "use strict";

    var main = document.getElementById("main-content");
    var toast = document.getElementById("toast");
    var ui = window.CitizensUI;
    var data = window.CitizensData;
    var state = { page: "home", filter: "All reports", query: "", reportId: null, toastTimer: null, photoUrl: null };
    var storageKey = "citizensReportingLocalReports";

    function localReports() {
        try {
            var saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
            return Array.isArray(saved) ? saved : [];
        } catch (error) {
            return [];
        }
    }

    function saveLocalReports(reports) {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(reports));
            return true;
        } catch (error) {
            showToast("This device could not save the preview. Check available storage.");
            return false;
        }
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("is-visible");
        window.clearTimeout(state.toastTimer);
        state.toastTimer = window.setTimeout(function () { toast.classList.remove("is-visible"); }, 3200);
    }

    function heading(kicker, title, subtitle, backPage) {
        var back = backPage ? '<button class="back-link" type="button" data-page="' + ui.escapeHTML(backPage) + '">' + ui.icon("arrow") + '<span>Back</span></button>' : "";
        return '<div class="page-heading">' + back + '<p class="eyebrow">' + ui.escapeHTML(kicker) + '</p><h1>' + title + '</h1>' +
            (subtitle ? '<p class="page-subtitle">' + subtitle + '</p>' : "") + '</div>';
    }

    function emptyState(title, message, buttonText, page) {
        return '<div class="empty-state"><span class="empty-icon">' + ui.icon("image") + '</span><h2>' + title + '</h2><p>' + message + '</p>' +
            (buttonText ? '<button class="button button-primary" type="button" data-page="' + page + '">' + buttonText + '</button>' : "") + '</div>';
    }

    function allReports() { return data.reports.concat(localReports()); }

    function reportList(reports, owned) {
        if (!reports.length) return emptyState("Nothing to show yet", "When an incident is reported, it will appear here.", "Report an incident", "report");
        return reports.map(function (report) { return ui.reportCard(report, owned); }).join("");
    }

    function filteredReports() {
        var query = state.query.trim().toLowerCase();
        return data.reports.filter(function (report) {
            var categoryMatches = state.filter === "All reports" || report.category === state.filter;
            var text = [report.title, report.description, report.location, report.category].join(" ").toLowerCase();
            return categoryMatches && (!query || text.indexOf(query) !== -1);
        });
    }

    function renderHome() {
        var filters = data.categories.map(function (category) {
            var active = category === state.filter;
            return '<button class="filter-chip' + (active ? " is-selected" : "") + '" type="button" data-filter="' + ui.escapeHTML(category) + '"' +
                (active ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + ui.escapeHTML(category) + '</button>';
        }).join("");
        main.innerHTML = '<section class="home-hero"><div class="hero-copy"><span class="hero-eyebrow"><span class="live-dot"></span> COMMUNITY INCIDENTS</span>' +
            '<h1>Your community.<br><span>Your voice.</span></h1><p>Share what is happening around you and help your neighbours stay informed.</p>' +
            '<button class="button button-light" type="button" data-page="report">Report an incident ' + ui.icon("arrow") + '</button></div>' +
            '<div class="hero-visual" aria-hidden="true"><span class="hero-orbit orbit-one"></span><span class="hero-orbit orbit-two"></span>' +
            '<span class="hero-map-pin">' + ui.icon("pin") + '</span><span class="hero-map-label label-one">YOUR AREA</span><span class="hero-map-label label-two">STAY AWARE</span></div></section>' +
            '<section class="feed-section"><div class="section-heading"><div><p class="eyebrow">AROUND YOU <span class="preview-label">SAMPLE FEED</span></p><h2>Latest reports</h2></div>' +
            '<span class="feed-count">' + data.reports.length + ' reports</span></div>' +
            '<div class="feed-tools"><label class="search-field">' + ui.icon("search") + '<input id="report-search" type="search" placeholder="Search incidents or locations" value="' + ui.escapeHTML(state.query) + '" aria-label="Search reports"></label>' +
            '<div class="filter-row" role="group" aria-label="Filter reports by category">' + filters + '</div></div>' +
            '<div id="report-results" class="incident-list">' + reportList(filteredReports(), false) + '</div>' +
            '<p class="preview-note">Sample reports are shown for interface preview. Live reports will appear after the backend is connected.</p></section>';
    }

    function localDateTime() {
        var date = new Date();
        date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
        return date.toISOString().slice(0, 16);
    }

    function renderReport() {
        main.innerHTML = '<div class="form-page">' + heading("MAKE A REPORT", "Tell us what happened", "Share the details so people nearby can stay informed.", "home") +
            '<form id="incident-form" class="form-card" novalidate>' +
            '<div class="form-section-title"><span class="step-number">01</span><div><h2>Incident details</h2><p>Required fields are marked with an asterisk.</p></div></div>' +
            '<label class="field-label" for="incident-title">Report title <span>*</span></label><input class="text-input" id="incident-title" name="title" maxlength="100" required placeholder="For example, road accident near the market">' +
            '<div class="form-grid"><div><label class="field-label" for="incident-category">Category <span>*</span></label><select class="text-input" id="incident-category" name="category" required><option value="">Choose a category</option><option>Accident</option><option>Fighting</option><option>Rioting</option><option>Other</option></select></div>' +
            '<div><label class="field-label" for="incident-time">Date and time <span>*</span></label><input class="text-input" id="incident-time" name="incidentTime" type="datetime-local" value="' + localDateTime() + '" required></div></div>' +
            '<label class="field-label" for="incident-description">What happened? <span>*</span></label><textarea class="text-input text-area" id="incident-description" name="description" maxlength="1000" required placeholder="Describe the incident clearly. Avoid sharing personal details about others."></textarea><span class="field-hint">Keep it factual and helpful. Do not put yourself in danger to gather information.</span>' +
            '<div class="form-section-title section-spaced"><span class="step-number">02</span><div><h2>Where did it happen?</h2><p>Add a nearby address or capture your coordinates.</p></div></div>' +
            '<label class="field-label" for="incident-location">Location or address</label><input class="text-input" id="incident-location" name="location" maxlength="160" placeholder="Street, landmark or neighbourhood">' +
            '<div class="location-row"><button class="button button-outline" type="button" data-action="get-location">' + ui.icon("pin") + ' Use my current location</button><span id="location-status" class="field-hint">Location is optional. You can retry if it is unavailable.</span></div>' +
            '<div class="form-grid coordinate-fields"><div><label class="field-label" for="incident-latitude">Latitude</label><input class="text-input" id="incident-latitude" name="latitude" inputmode="decimal" placeholder="Optional" readonly></div><div><label class="field-label" for="incident-longitude">Longitude</label><input class="text-input" id="incident-longitude" name="longitude" inputmode="decimal" placeholder="Optional" readonly></div></div>' +
            '<div class="form-section-title section-spaced"><span class="step-number">03</span><div><h2>Add a photo</h2><p>Photos can help people understand what is happening.</p></div></div>' +
            '<label class="upload-box" for="incident-photo"><span class="upload-icon">' + ui.icon("image") + '</span><strong>Choose or take a photo</strong><span>JPG or PNG, up to 8 MB</span><input id="incident-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp" capture="environment"></label><div id="photo-preview" class="photo-preview" hidden></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>Your report stays on this device in this preview. It will be published to the community once server submission is implemented.</p></div>' +
            '<div class="form-actions"><button class="button button-outline" type="button" data-page="home">Cancel</button><button class="button button-primary" type="submit">Save preview ' + ui.icon("arrow") + '</button></div></form></div>';
    }

    function renderMyReports() {
        var reports = localReports();
        main.innerHTML = '<section class="standard-page">' + heading("YOUR ACTIVITY", "My reports", "Reports you have saved from this device.", null) +
            '<div class="local-storage-note">' + ui.icon("shield") + '<span>Reports are stored on this device for now. Account sync will be added with the backend.</span></div>' +
            '<div class="incident-list">' + (reports.length ? reportList(reports.slice().reverse(), true) : emptyState("Your reports will live here", "Start by sharing a local preview of an incident in your area.", "Report an incident", "report")) + '</div></section>';
    }

    function renderNotifications() {
        var notices = [
            { title: "Stay safe while reporting", text: "Only share what you can observe safely. Your wellbeing comes first.", time: "A moment ago", unread: true },
            { title: "Welcome to Citizens Reporting", text: "Use the report button to preview a report on this device.", time: "Today", unread: false }
        ];
        main.innerHTML = '<section class="standard-page">' + heading("UPDATES", "Notifications", "Important updates and safety reminders.", null) +
            '<div class="notification-list">' + notices.map(function (notice) {
                return '<article class="notification-card' + (notice.unread ? " is-unread" : "") + '"><span class="notification-icon">' + ui.icon("shield") + '</span><div><div class="notification-title-row"><h2>' + notice.title + '</h2>' + (notice.unread ? '<span class="unread-dot"></span>' : "") + '</div><p>' + notice.text + '</p><time>' + notice.time + '</time></div></article>';
            }).join("") + '</div><p class="preview-note">Push alerts will be enabled after notification services are connected.</p></section>';
    }

    function renderProfile() {
        main.innerHTML = '<section class="standard-page">' + heading("YOUR ACCOUNT", "Profile", "Manage your account and reporting history.", null) +
            '<div class="profile-card"><span class="profile-avatar">CR</span><div><h2>Welcome, neighbour</h2><p>Sign in to keep your reports linked to you.</p></div></div>' +
            '<div class="account-actions"><button class="account-action" type="button" data-page="login"><span class="action-icon">' + ui.icon("shield") + '</span><span><strong>Sign in</strong><small>View your account and reporting history</small></span>' + ui.icon("chevron") + '</button>' +
            '<button class="account-action" type="button" data-page="register"><span class="action-icon">' + ui.icon("check") + '</span><span><strong>Create an account</strong><small>Get started with Citizens Reporting</small></span>' + ui.icon("chevron") + '</button></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>Account access will be connected when the secure Django authentication service is implemented.</p></div></section>';
    }

    function renderAuth(register) {
        var title = register ? "Create your account" : "Welcome back";
        var sub = register ? "A few details will get you started." : "Sign in to see your personal reporting history.";
        main.innerHTML = '<div class="auth-wrap">' + heading(register ? "JOIN THE COMMUNITY" : "YOUR ACCOUNT", title, sub, "profile") +
            '<form id="auth-form" class="form-card auth-card" data-auth-mode="' + (register ? "register" : "login") + '">' +
            (register ? '<label class="field-label" for="auth-name">Full name</label><input class="text-input" id="auth-name" name="name" autocomplete="name" required placeholder="Your name">' : "") +
            '<label class="field-label" for="auth-email">Email address</label><input class="text-input" id="auth-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">' +
            (register ? '<label class="field-label" for="auth-username">Username</label><input class="text-input" id="auth-username" name="username" autocomplete="username" required placeholder="Choose a username">' : "") +
            '<label class="field-label" for="auth-password">Password</label><input class="text-input" id="auth-password" name="password" type="password" autocomplete="' + (register ? "new-password" : "current-password") + '" minlength="8" required placeholder="At least 8 characters">' +
            '<button class="button button-primary button-wide" type="submit">' + (register ? "Create account" : "Sign in") + ' ' + ui.icon("arrow") + '</button>' +
            '<p class="auth-switch">' + (register ? 'Already have an account? <button type="button" data-page="login">Sign in</button>' : 'New to Citizens Reporting? <button type="button" data-page="register">Create an account</button>') + '</p>' +
            '<p class="preview-note auth-note">Authentication is a preview screen. Secure sign-in will be connected to the backend.</p></form></div>';
    }

    function renderDetails() {
        var report = allReports().filter(function (item) { return item.id === state.reportId; })[0];
        if (!report) { state.page = "home"; render(); return; }
        main.innerHTML = '<section class="detail-page">' + heading("INCIDENT DETAILS", "Report details", "Review the information shared.", "home") +
            '<div class="detail-art art-' + ui.escapeHTML(report.tone || "blue") + '"><span class="detail-pin">' + ui.icon("pin") + '</span><span class="detail-art-copy">COMMUNITY<br>SAFETY</span></div>' +
            '<div class="detail-content"><div class="incident-card-top"><span class="category-pill">' + ui.escapeHTML(report.category) + '</span><span class="incident-time">' + ui.icon("clock") + ui.escapeHTML(report.time || "Just now") + '</span></div>' +
            '<h1>' + ui.escapeHTML(report.title) + '</h1><p class="detail-description">' + ui.escapeHTML(report.description) + '</p>' +
            '<div class="detail-info"><div><span class="detail-info-icon">' + ui.icon("pin") + '</span><span><small>LOCATION</small><strong>' + ui.escapeHTML(report.location || "Not provided") + '</strong></span></div>' +
            '<div><span class="detail-info-icon">' + ui.icon("map") + '</span><span><small>COORDINATES</small><strong>' + ui.escapeHTML(report.coordinates || "Not provided") + '</strong></span></div></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>If anyone is in immediate danger, contact local emergency services.</p></div></div></section>';
    }

    function render() {
        if (state.page === "home") renderHome();
        else if (state.page === "report") renderReport();
        else if (state.page === "my-reports") renderMyReports();
        else if (state.page === "notifications") renderNotifications();
        else if (state.page === "profile") renderProfile();
        else if (state.page === "login") renderAuth(false);
        else if (state.page === "register") renderAuth(true);
        else if (state.page === "details") renderDetails();
        updateNavigation();
        main.focus({ preventScroll: true });
    }

    function updateNavigation() {
        var activePage = state.page === "details" ? "home" : state.page;
        Array.prototype.forEach.call(document.querySelectorAll(".bottom-nav [data-page]"), function (button) {
            var active = button.getAttribute("data-page") === activePage;
            button.classList.toggle("is-active", active);
            if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
        });
    }

    function navigate(page) {
        state.page = page;
        if (page === "home") { state.filter = "All reports"; state.query = ""; }
        render();
        window.scrollTo(0, 0);
    }

    document.addEventListener("click", function (event) {
        var pageButton = event.target.closest("[data-page]");
        if (pageButton) { event.preventDefault(); navigate(pageButton.getAttribute("data-page")); return; }
        var filterButton = event.target.closest("[data-filter]");
        if (filterButton) { state.filter = filterButton.getAttribute("data-filter"); renderHome(); return; }
        var reportButton = event.target.closest("[data-open-report]");
        if (reportButton) { state.reportId = reportButton.getAttribute("data-open-report"); state.page = "details"; render(); window.scrollTo(0, 0); return; }
        var actionButton = event.target.closest("[data-action]");
        if (actionButton && actionButton.getAttribute("data-action") === "get-location") getLocation();
    });

    document.addEventListener("input", function (event) {
        if (event.target.id === "report-search") {
            state.query = event.target.value;
            var results = document.getElementById("report-results");
            if (results) results.innerHTML = reportList(filteredReports(), false);
        }
    });

    document.addEventListener("change", function (event) {
        if (event.target.id !== "incident-photo") return;
        var file = event.target.files && event.target.files[0];
        var preview = document.getElementById("photo-preview");
        if (!file || !preview) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) {
            event.target.value = "";
            preview.hidden = true;
            showToast("Choose a JPG, PNG or WebP image under 8 MB.");
            return;
        }
        if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
        state.photoUrl = URL.createObjectURL(file);
        preview.innerHTML = '<img src="' + state.photoUrl + '" alt="Selected incident photo preview"><span>' + ui.escapeHTML(file.name) + '</span>';
        preview.hidden = false;
    });

    document.addEventListener("submit", function (event) {
        if (event.target.id === "incident-form") { event.preventDefault(); submitIncident(event.target); }
        if (event.target.id === "auth-form") {
            event.preventDefault();
            showToast("Account services will be available after the backend is connected.");
        }
    });

    function submitIncident(form) {
        if (!form.reportValidity()) return;
        var fields = new FormData(form);
        var reports = localReports();
        var coordinates = [fields.get("latitude"), fields.get("longitude")].filter(Boolean).join(", ");
        var report = {
            id: "local-" + Date.now(), title: fields.get("title"), category: fields.get("category"),
            description: fields.get("description"), location: fields.get("location") || "Location not added",
            coordinates: coordinates || "Not provided", time: "Just now", tone: "blue", imageName: (form.elements.photo.files[0] || {}).name || ""
        };
        reports.push(report);
        if (!saveLocalReports(reports)) return;
        state.page = "my-reports";
        state.photoUrl = null;
        render();
        window.scrollTo(0, 0);
        showToast("Saved on this device. This preview has not been published.");
    }

    function getLocation() {
        var status = document.getElementById("location-status");
        var button = document.querySelector('[data-action="get-location"]');
        if (!navigator.geolocation) { showToast("Location is not available on this device."); return; }
        status.textContent = "Finding your location…";
        button.disabled = true;
        navigator.geolocation.getCurrentPosition(function (position) {
            document.getElementById("incident-latitude").value = position.coords.latitude.toFixed(6);
            document.getElementById("incident-longitude").value = position.coords.longitude.toFixed(6);
            status.textContent = "Coordinates added. You can retry if needed.";
            button.disabled = false;
        }, function () {
            status.textContent = "We could not get a location. Check permission and try again.";
            button.disabled = false;
        }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
    }

    render();
})();
