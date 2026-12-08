(function () {
    "use strict";

    var main = document.getElementById("main-content");
    var toast = document.getElementById("toast");
    var ui = window.CitizensUI;
    var data = window.CitizensData;
    var storageKey = "citizensReportingLocalReports";
    var state = { page: "home", filter: "All reports", query: "", reportId: null, photoData: "", toastTimer: null };

    function localReports() {
        try {
            var reports = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
            return Array.isArray(reports) ? reports : [];
        } catch (error) { return []; }
    }

    function saveLocalReports(reports) {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(reports));
            return true;
        } catch (error) {
            showToast("Device storage is full. Remove older photos and try again.");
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

    function allReports() { return localReports().concat(data.reports); }

    function reportList(reports) {
        if (!reports.length) return emptyState("Nothing to show yet", "Create a report to start your local incident log.", "Report an incident", "report");
        return reports.map(function (report) { return ui.reportCard(report, !!report.savedLocally); }).join("");
    }

    function filteredReports() {
        var query = state.query.trim().toLowerCase();
        return allReports().filter(function (report) {
            var categoryMatches = state.filter === "All reports" || report.category === state.filter;
            var searchable = [report.title, report.description, report.location, report.category].join(" ").toLowerCase();
            return categoryMatches && (!query || searchable.indexOf(query) !== -1);
        });
    }

    function renderHome() {
        var filters = data.categories.map(function (category) {
            var active = category === state.filter;
            return '<button class="filter-chip' + (active ? " is-selected" : "") + '" type="button" data-filter="' + ui.escapeHTML(category) + '" aria-pressed="' + active + '">' + ui.escapeHTML(category) + '</button>';
        }).join("");
        main.innerHTML = '<section class="home-hero"><div class="hero-copy"><span class="hero-eyebrow"><span class="live-dot"></span> COMMUNITY INCIDENTS</span>' +
            '<h1>Your community.<br><span>Your voice.</span></h1><p>Share an incident and keep a simple record on this device.</p>' +
            '<button class="button button-light" type="button" data-page="report">Create a report ' + ui.icon("arrow") + '</button></div>' +
            '<div class="hero-visual" aria-hidden="true"><span class="hero-orbit orbit-one"></span><span class="hero-orbit orbit-two"></span>' +
            '<span class="hero-map-pin">' + ui.icon("pin") + '</span><span class="hero-map-label label-one">YOUR AREA</span><span class="hero-map-label label-two">STAY AWARE</span></div></section>' +
            '<section class="feed-section"><div class="section-heading"><div><p class="eyebrow">INCIDENTS <span class="preview-label">MVP PREVIEW</span></p><h2>Latest reports</h2></div>' +
            '<span class="feed-count">' + allReports().length + ' reports</span></div>' +
            '<div class="feed-tools"><label class="search-field">' + ui.icon("search") + '<input id="report-search" type="search" placeholder="Search incidents or locations" value="' + ui.escapeHTML(state.query) + '" aria-label="Search reports"></label>' +
            '<div class="filter-row" role="group" aria-label="Filter reports by category">' + filters + '</div></div>' +
            '<div id="report-results" class="incident-list">' + reportList(filteredReports()) + '</div>' +
            '<p class="preview-note">Sample incidents are for demonstration. New reports are stored on this device.</p></section>';
    }

    function localDateTime() {
        var date = new Date();
        date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
        return date.toISOString().slice(0, 16);
    }

    function renderReport() {
        main.innerHTML = '<div class="form-page">' + heading("NEW REPORT", "Tell us what happened", "Add a few details to save a report on this device.", "home") +
            '<form id="incident-form" class="form-card" novalidate>' +
            '<div class="form-section-title"><span class="step-number">01</span><div><h2>Incident details</h2><p>Required fields are marked with an asterisk.</p></div></div>' +
            '<label class="field-label" for="incident-title">Report title <span>*</span></label><input class="text-input" id="incident-title" name="title" maxlength="100" required placeholder="For example, road accident near the market">' +
            '<div class="form-grid"><div><label class="field-label" for="incident-category">Category <span>*</span></label><select class="text-input" id="incident-category" name="category" required><option value="">Choose a category</option><option>Accident</option><option>Fighting</option><option>Rioting</option><option>Other</option></select></div>' +
            '<div><label class="field-label" for="incident-time">Date and time <span>*</span></label><input class="text-input" id="incident-time" name="incidentTime" type="datetime-local" value="' + localDateTime() + '" required></div></div>' +
            '<label class="field-label" for="incident-description">What happened? <span>*</span></label><textarea class="text-input text-area" id="incident-description" name="description" maxlength="1000" required placeholder="Describe what you saw."></textarea><span class="field-hint">Keep it factual. Do not put yourself in danger to gather information.</span>' +
            '<div class="form-section-title section-spaced"><span class="step-number">02</span><div><h2>Where did it happen?</h2><p>A nearby address or landmark is enough.</p></div></div>' +
            '<label class="field-label" for="incident-location">Location or address</label><input class="text-input" id="incident-location" name="location" maxlength="160" placeholder="Street, landmark or neighbourhood">' +
            '<div class="form-section-title section-spaced"><span class="step-number">03</span><div><h2>Add a photo</h2><p>Optional. Choose an image from your device.</p></div></div>' +
            '<label class="upload-box" for="incident-photo"><span class="upload-icon">' + ui.icon("image") + '</span><strong>Choose a photo</strong><span>JPG, PNG or WebP</span><input id="incident-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp" capture="environment"></label><div id="photo-preview" class="photo-preview" hidden></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>MVP mode: reports stay on this device and are not sent to a server.</p></div>' +
            '<div class="form-actions"><button class="button button-outline" type="button" data-page="home">Cancel</button><button class="button button-primary" type="submit">Save report ' + ui.icon("arrow") + '</button></div></form></div>';
    }

    function renderMyReports() {
        var reports = localReports();
        main.innerHTML = '<section class="standard-page">' + heading("ON THIS DEVICE", "My reports", "Reports saved locally on this device.", null) +
            '<div class="local-storage-note">' + ui.icon("shield") + '<span>Offline MVP · reports do not sync to other devices.</span></div>' +
            '<div class="incident-list">' + (reports.length ? reportList(reports) : emptyState("No reports yet", "Your saved reports will appear here.", "Create a report", "report")) + '</div></section>';
    }

    function renderNotifications() {
        var notices = [
            { title: "Stay safe", text: "Only report what you can observe safely. Your wellbeing comes first.", time: "Safety tip" },
            { title: "Saved on this device", text: "This MVP keeps your reports in local device storage. They are not shared or backed up.", time: "About this app" }
        ];
        main.innerHTML = '<section class="standard-page">' + heading("QUICK NOTES", "Alerts", "A couple of reminders for using the MVP.", null) +
            '<div class="notification-list">' + notices.map(function (notice) {
                return '<article class="notification-card"><span class="notification-icon">' + ui.icon("shield") + '</span><div><div class="notification-title-row"><h2>' + notice.title + '</h2></div><p>' + notice.text + '</p><time>' + notice.time + '</time></div></article>';
            }).join("") + '</div></section>';
    }

    function renderProfile() {
        main.innerHTML = '<section class="standard-page">' + heading("ABOUT", "Citizens Reporting", "A simple community incident reporting MVP.", null) +
            '<div class="profile-card"><span class="profile-avatar">CR</span><div><h2>Community incidents</h2><p>Browse sample reports, then create a report saved on this device.</p></div></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>This submission build works offline. It does not require sign-in and does not upload personal information.</p></div></section>';
    }

    function renderDetails() {
        var report = allReports().filter(function (item) { return item.id === state.reportId; })[0];
        if (!report) { state.page = "home"; render(); return; }
        main.innerHTML = '<section class="detail-page">' + heading("INCIDENT DETAILS", "Report details", "Review the information shared.", "home") +
            '<div class="detail-art art-' + ui.escapeHTML(report.tone || "blue") + '">' + (report.imageUrl ? '<img class="detail-art-photo" src="' + ui.escapeHTML(report.imageUrl) + '" alt="Report photo">' : "") + '<span class="detail-pin">' + ui.icon("pin") + '</span><span class="detail-art-copy">COMMUNITY<br>SAFETY</span></div>' +
            '<div class="detail-content"><div class="incident-card-top"><span class="category-pill">' + ui.escapeHTML(report.category) + '</span><span class="incident-time">' + ui.icon("clock") + ui.escapeHTML(report.time || "Just now") + '</span></div>' +
            '<h1>' + ui.escapeHTML(report.title) + '</h1><p class="detail-description">' + ui.escapeHTML(report.description) + '</p>' +
            '<div class="detail-info"><div><span class="detail-info-icon">' + ui.icon("pin") + '</span><span><small>LOCATION</small><strong>' + ui.escapeHTML(report.location || "Not provided") + '</strong></span></div></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>If anyone is in immediate danger, contact local emergency services.</p></div></div></section>';
    }

    function render() {
        if (state.page === "home") renderHome();
        else if (state.page === "report") renderReport();
        else if (state.page === "my-reports") renderMyReports();
        else if (state.page === "notifications") renderNotifications();
        else if (state.page === "profile") renderProfile();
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

    function compressPhoto(file, callback) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024) {
            showToast("Choose a JPG, PNG or WebP image under 12 MB.");
            return;
        }
        var reader = new FileReader();
        reader.onload = function () {
            var source = new Image();
            source.onload = function () {
                var scale = Math.min(1, 1280 / Math.max(source.width, source.height));
                var canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(source.width * scale));
                canvas.height = Math.max(1, Math.round(source.height * scale));
                canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
                callback(canvas.toDataURL("image/jpeg", 0.68));
            };
            source.onerror = function () { showToast("The selected image could not be opened."); };
            source.src = reader.result;
        };
        reader.onerror = function () { showToast("The selected image could not be read."); };
        reader.readAsDataURL(file);
    }

    document.addEventListener("click", function (event) {
        var pageButton = event.target.closest("[data-page]");
        if (pageButton) { event.preventDefault(); navigate(pageButton.getAttribute("data-page")); return; }
        var filterButton = event.target.closest("[data-filter]");
        if (filterButton) { state.filter = filterButton.getAttribute("data-filter"); renderHome(); return; }
        var reportButton = event.target.closest("[data-open-report]");
        if (reportButton) { state.reportId = reportButton.getAttribute("data-open-report"); state.page = "details"; render(); window.scrollTo(0, 0); }
    });

    document.addEventListener("input", function (event) {
        if (event.target.id === "report-search") {
            state.query = event.target.value;
            var results = document.getElementById("report-results");
            if (results) results.innerHTML = reportList(filteredReports());
        }
    });

    document.addEventListener("change", function (event) {
        if (event.target.id !== "incident-photo") return;
        var file = event.target.files && event.target.files[0];
        var preview = document.getElementById("photo-preview");
        if (!file || !preview) return;
        compressPhoto(file, function (imageData) {
            state.photoData = imageData;
            preview.innerHTML = '<img src="' + imageData + '" alt="Selected incident photo preview"><span>' + ui.escapeHTML(file.name) + '</span>';
            preview.hidden = false;
        });
    });

    document.addEventListener("submit", function (event) {
        if (event.target.id !== "incident-form") return;
        event.preventDefault();
        var form = event.target;
        if (!form.reportValidity()) return;
        var fields = new FormData(form);
        var report = {
            id: "local-" + Date.now(),
            title: String(fields.get("title")).trim(),
            category: String(fields.get("category")),
            description: String(fields.get("description")).trim(),
            location: String(fields.get("location") || "").trim() || "Location not added",
            coordinates: "Not provided",
            time: new Date(fields.get("incidentTime")).toLocaleString(),
            tone: "blue",
            imageUrl: state.photoData,
            savedLocally: true
        };
        var reports = [report].concat(localReports());
        if (!saveLocalReports(reports)) return;
        state.photoData = "";
        state.page = "my-reports";
        render();
        window.scrollTo(0, 0);
        showToast("Report saved on this device.");
    });

    render();
})();
