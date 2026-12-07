(function () {
    "use strict";

    var main = document.getElementById("main-content");
    var toast = document.getElementById("toast");
    var ui = window.CitizensUI;
    var data = window.CitizensData;
    var state = { page: "home", filter: "All reports", query: "", reportId: null, toastTimer: null, photoUrl: null, photoBlob: null, apiReports: [], categories: data.categories.slice() };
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

    function mapApiReport(report) {
        var created = report.created_at ? new Date(report.created_at) : new Date();
        var imageUrl = report.image || "";
        if (imageUrl && imageUrl.charAt(0) === "/") imageUrl = window.CitizensConfig.apiBase.replace(/\/api\/?$/, "") + imageUrl;
        return { id: String(report.id), title: report.title, category: report.category_name || report.category,
            description: report.description, location: report.location_name || "Location not added",
            coordinates: report.latitude && report.longitude ? report.latitude + ", " + report.longitude : "Not provided",
            time: created.toLocaleString(), tone: "blue", imageUrl: imageUrl };
    }

    function allReports() { return state.apiReports.concat(data.reports, localReports()); }

    function reportList(reports, owned) {
        if (!reports.length) return emptyState("Nothing to show yet", "When an incident is reported, it will appear here.", "Report an incident", "report");
        return reports.map(function (report) { return ui.reportCard(report, owned); }).join("");
    }

    function filteredReports() {
        var query = state.query.trim().toLowerCase();
        return allReports().filter(function (report) {
            var categoryMatches = state.filter === "All reports" || report.category === state.filter;
            var text = [report.title, report.description, report.location, report.category].join(" ").toLowerCase();
            return categoryMatches && (!query || text.indexOf(query) !== -1);
        });
    }

    function renderHome() {
        var filters = state.categories.map(function (category) {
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
            '<span class="feed-count">' + allReports().length + ' reports</span></div>' +
            '<div class="feed-tools"><label class="search-field">' + ui.icon("search") + '<input id="report-search" type="search" placeholder="Search incidents or locations" value="' + ui.escapeHTML(state.query) + '" aria-label="Search reports"></label>' +
            '<div class="filter-row" role="group" aria-label="Filter reports by category">' + filters + '</div></div>' +
            '<div id="report-results" class="incident-list">' + reportList(filteredReports(), false) + '</div>' +
            '<p class="preview-note">Sample reports are marked for preview. Live reports appear when the API is reachable.</p></section>';
        loadPublicFeed();
    }

    function loadPublicFeed() {
        if (!window.CitizensAPI) return;
        var query = state.filter !== "All reports" ? "?category=" + encodeURIComponent(state.filter.toLowerCase()) : "";
        if (state.query) query += (query ? "&" : "?") + "q=" + encodeURIComponent(state.query);
        window.CitizensAPI.incidents(query).then(function (response) {
            var rows = Array.isArray(response) ? response : (response.results || []);
            state.apiReports = rows.map(mapApiReport);
            window.CitizensAPI.categories().then(function (categoryResponse) {
                var categoryRows = Array.isArray(categoryResponse) ? categoryResponse : (categoryResponse.results || []);
                if (categoryRows.length) state.categories = ["All reports"].concat(categoryRows.map(function (item) { return item.name; }));
            }).catch(function () {});
            if (state.page === "home") {
                var results = document.getElementById("report-results");
                if (results) results.innerHTML = reportList(filteredReports(), false);
                var count = document.querySelector(".feed-count");
                if (count) count.textContent = allReports().length + " reports";
            }
        }).catch(function () {});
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
            '<div class="location-row"><button class="button button-outline" type="button" data-action="get-location">' + ui.icon("pin") + ' Use my current location</button><span id="location-status" class="field-hint">Your location is added only to this report after you tap the button. Permission is requested by Android.</span></div>' +
            '<div class="form-grid coordinate-fields"><div><label class="field-label" for="incident-latitude">Latitude</label><input class="text-input" id="incident-latitude" name="latitude" inputmode="decimal" placeholder="Optional" readonly></div><div><label class="field-label" for="incident-longitude">Longitude</label><input class="text-input" id="incident-longitude" name="longitude" inputmode="decimal" placeholder="Optional" readonly></div></div>' +
            '<div class="form-section-title section-spaced"><span class="step-number">03</span><div><h2>Add a photo</h2><p>Photos can help people understand what is happening.</p></div></div>' +
            '<label class="upload-box" for="incident-photo"><span class="upload-icon">' + ui.icon("image") + '</span><strong>Choose a photo from your gallery</strong><span>JPG, PNG or WebP, up to 8 MB</span><input id="incident-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="photo-actions"><button class="button button-outline" type="button" data-action="take-photo">' + ui.icon("image") + ' Take a photo</button></div><div id="photo-preview" class="photo-preview" hidden></div>' +
            '<div class="form-notice">' + ui.icon("shield") + '<p>Your report is sent to the community only after the server confirms it has been saved.</p></div>' +
            '<div class="form-actions"><button class="button button-outline" type="button" data-page="home">Cancel</button><button class="button button-primary" type="submit">Publish report ' + ui.icon("arrow") + '</button></div></form></div>';
    }

    function renderMyReports() {
        var reports = localReports();
        main.innerHTML = '<section class="standard-page">' + heading("YOUR ACTIVITY", "My reports", "Reports you have saved from this device.", null) +
            '<div class="local-storage-note">' + ui.icon("shield") + '<span>' + (window.CitizensAPI && window.CitizensAPI.isAuthenticated() ? "Your reports are loaded from your account." : "Sign in to view reports linked to your account.") + '</span></div>' +
            '<div class="incident-list">' + (reports.length ? reportList(reports.slice().reverse(), true) : emptyState("Your reports will live here", "Start by sharing a local preview of an incident in your area.", "Report an incident", "report")) + '</div></section>';
        if (window.CitizensAPI && window.CitizensAPI.isAuthenticated()) {
            window.CitizensAPI.myIncidents().then(function (response) {
                var rows = Array.isArray(response) ? response : (response.results || []);
                var list = document.querySelector(".standard-page .incident-list");
                if (list && state.page === "my-reports") list.innerHTML = rows.length ? rows.map(function (item) { return ui.reportCard(mapApiReport(item), false); }).join("") : emptyState("No reports yet", "Reports you submit will appear here.", "Report an incident", "report");
            }).catch(function (error) { showToast(error.message); });
        }
    }

    function renderNotifications() {
        var notices = [
            { title: "Stay safe while reporting", text: "Only share what you can observe safely. Your wellbeing comes first.", time: "A moment ago", unread: true },
            { title: "Welcome to Citizens Reporting", text: "Use the report button to preview a report on this device.", time: "Today", unread: false }
        ];
        main.innerHTML = '<section class="standard-page">' + heading("UPDATES", "Notifications", "Important updates and safety reminders.", null) +
            '<div id="notification-list" class="notification-list">' + notices.map(function (notice) {
                return '<article class="notification-card' + (notice.unread ? " is-unread" : "") + '"><span class="notification-icon">' + ui.icon("shield") + '</span><div><div class="notification-title-row"><h2>' + notice.title + '</h2>' + (notice.unread ? '<span class="unread-dot"></span>' : "") + '</div><p>' + notice.text + '</p><time>' + notice.time + '</time></div></article>';
            }).join("") + '</div><p class="preview-note">Push alerts will be enabled after notification services are connected.</p></section>';
        if (window.CitizensAPI && window.CitizensAPI.isAuthenticated()) {
            window.CitizensAPI.notifications().then(function (response) {
                var rows = Array.isArray(response) ? response : (response.results || []);
                var list = document.getElementById("notification-list");
                if (!list || state.page !== "notifications") return;
                if (!rows.length) { list.innerHTML = '<div class="empty-state"><h2>No new notifications</h2><p>Updates about community reports will show here.</p></div>'; return; }
                list.innerHTML = rows.map(function (notice) {
                    return '<article class="notification-card' + (notice.is_read ? "" : " is-unread") + '"><span class="notification-icon">' + ui.icon("shield") + '</span><div><div class="notification-title-row"><h2>' + ui.escapeHTML(notice.incident_title || "Community update") + '</h2>' + (notice.is_read ? "" : '<button class="mark-read" type="button" data-mark-read="' + ui.escapeHTML(notice.id) + '">Mark read</button>') + '</div><p>' + ui.escapeHTML(notice.message) + '</p><time>' + ui.escapeHTML(new Date(notice.created_at).toLocaleString()) + '</time></div></article>';
                }).join("");
            }).catch(function (error) { showToast(error.message); });
        }
    }

    function renderProfile() {
        var signedIn = window.CitizensAPI && window.CitizensAPI.isAuthenticated();
        main.innerHTML = '<section class="standard-page">' + heading("YOUR ACCOUNT", "Profile", "Manage your account and reporting history.", null) +
            '<div class="profile-card"><span class="profile-avatar">CR</span><div><h2>' + (signedIn ? "You're signed in" : "Welcome, neighbour") + '</h2><p>' + (signedIn ? "Your reports are linked to your account." : "Sign in to keep your reports linked to you.") + '</p></div></div>' +
            (signedIn ? '<div class="account-actions"><button class="account-action" type="button" data-action="logout"><span class="action-icon">' + ui.icon("shield") + '</span><span><strong>Sign out</strong><small>Remove this account from the device</small></span>' + ui.icon("chevron") + '</button></div>' :
            '<div class="account-actions"><button class="account-action" type="button" data-page="login"><span class="action-icon">' + ui.icon("shield") + '</span><span><strong>Sign in</strong><small>View your account and reporting history</small></span>' + ui.icon("chevron") + '</button>' +
            '<button class="account-action" type="button" data-page="register"><span class="action-icon">' + ui.icon("check") + '</span><span><strong>Create an account</strong><small>Get started with Citizens Reporting</small></span>' + ui.icon("chevron") + '</button></div>') +
            '<div class="form-notice">' + ui.icon("shield") + '<p>Use the Django API server configured for this app. Do not send reports over a public unencrypted connection.</p></div></section>';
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
             '<p class="preview-note auth-note">Connect to the Django API to sign in or create an account.</p></form></div>';
    }

    function renderDetails() {
        var report = allReports().filter(function (item) { return item.id === state.reportId; })[0];
        if (!report) { state.page = "home"; render(); return; }
        main.innerHTML = '<section class="detail-page">' + heading("INCIDENT DETAILS", "Report details", "Review the information shared.", "home") +
            '<div class="detail-art art-' + ui.escapeHTML(report.tone || "blue") + '">' + (report.imageUrl ? '<img class="detail-art-photo" src="' + ui.escapeHTML(report.imageUrl) + '" alt="Report photo">' : "") + '<span class="detail-pin">' + ui.icon("pin") + '</span><span class="detail-art-copy">COMMUNITY<br>SAFETY</span></div>' +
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
        if (actionButton && actionButton.getAttribute("data-action") === "take-photo") takePhoto();
        if (actionButton && actionButton.getAttribute("data-action") === "logout") {
            window.CitizensAPI.logout().catch(function () {}).finally(function () { navigate("profile"); showToast("You are signed out."); });
        }
        var readButton = event.target.closest("[data-mark-read]");
        if (readButton) window.CitizensAPI.markNotificationRead(readButton.getAttribute("data-mark-read")).then(function () { renderNotifications(); }).catch(function (error) { showToast(error.message); });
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
        state.photoBlob = file;
        preview.innerHTML = '<img src="' + state.photoUrl + '" alt="Selected incident photo preview"><span>' + ui.escapeHTML(file.name) + '</span>';
        preview.hidden = false;
    });

    document.addEventListener("submit", function (event) {
        if (event.target.id === "incident-form") { event.preventDefault(); submitIncident(event.target); }
        if (event.target.id === "auth-form") {
            event.preventDefault();
            submitAuth(event.target);
        }
    });

    function submitAuth(form) {
        if (!form.reportValidity()) return;
        var fields = new FormData(form);
        var register = form.getAttribute("data-auth-mode") === "register";
        var payload = { email: fields.get("email"), password: fields.get("password") };
        if (register) {
            payload.name = fields.get("name");
            payload.username = fields.get("username");
        }
        var button = form.querySelector('[type="submit"]');
        button.disabled = true;
        (register ? window.CitizensAPI.register(payload) : window.CitizensAPI.login(payload)).then(function () {
            navigate("home");
            showToast(register ? "Your account is ready." : "Welcome back.");
        }).catch(function (error) {
            showToast(error.message);
            button.disabled = false;
        });
    }

    function submitIncident(form) {
        if (!form.reportValidity()) return;
        if (!window.CitizensAPI || !window.CitizensAPI.isAuthenticated()) {
            showToast("Sign in before submitting a report.");
            navigate("login");
            return;
        }
        var fields = new FormData(form);
        var payload = new FormData();
        payload.append("title", fields.get("title"));
        payload.append("category", String(fields.get("category")).toLowerCase());
        payload.append("description", fields.get("description"));
        payload.append("incident_at", fields.get("incidentTime"));
        payload.append("location_name", fields.get("location") || "");
        if (fields.get("latitude")) payload.append("latitude", fields.get("latitude"));
        if (fields.get("longitude")) payload.append("longitude", fields.get("longitude"));
        var photo = state.photoBlob || form.elements.photo.files[0];
        if (photo) payload.append("image", photo, photo.name);
        var submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        window.CitizensAPI.createIncident(payload).then(function () {
            state.photoUrl = null;
            state.photoBlob = null;
            state.page = "my-reports";
            render();
            window.scrollTo(0, 0);
            showToast("Your report was published.");
        }).catch(function (error) {
            submit.disabled = false;
            showToast(error.message);
        });
    }

    function takePhoto() {
        if (!navigator.camera || !navigator.camera.getPicture) {
            showToast("Camera is unavailable here. Choose a photo from the gallery instead.");
            return;
        }
        var camera = navigator.camera;
        camera.getPicture(function (dataUrl) {
            fetch(dataUrl).then(function (response) { return response.blob(); }).then(function (blob) {
                if (blob.size > 8 * 1024 * 1024) throw new Error("Choose a photo under 8 MB.");
                if (!/^image\/(jpeg|png|webp)$/.test(blob.type)) throw new Error("Use a JPEG, PNG, or WebP photo.");
                if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
                state.photoBlob = new File([blob], "incident-photo." + (blob.type.split("/")[1] || "jpg"), { type: blob.type });
                state.photoUrl = URL.createObjectURL(blob);
                var preview = document.getElementById("photo-preview");
                preview.innerHTML = '<img src="' + state.photoUrl + '" alt="Selected incident photo preview"><span>Camera photo</span>';
                preview.hidden = false;
            }).catch(function (error) { showToast(error.message); });
        }, function (message) {
            if (message && !/cancel/i.test(String(message))) showToast("Could not open the camera. Check camera permission and retry.");
        }, {
            quality: 70,
            destinationType: camera.DestinationType.DATA_URL,
            sourceType: camera.PictureSourceType.CAMERA,
            encodingType: camera.EncodingType.JPEG,
            correctOrientation: true,
            targetWidth: 1600,
            targetHeight: 1600,
            mediaType: camera.MediaType.PICTURE
        });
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
