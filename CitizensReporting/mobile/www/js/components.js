(function (root) {
    "use strict";

    function escapeHTML(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
            return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character];
        });
    }

    function icon(name) {
        var paths = {
            pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
            clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
            arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
            chevron: '<path d="m9 18 6-6-6-6"/>',
            image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
            search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
            shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
            check: '<path d="m5 12 4 4L19 6"/>',
            map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
            close: '<path d="m6 6 12 12M18 6 6 18"/>'
        };
        return '<svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || "") + "</svg>";
    }

    function reportCard(report, owned) {
        var title = escapeHTML(report.title);
        var category = escapeHTML(report.category);
        var description = escapeHTML(report.description);
        var location = escapeHTML(report.location || "Location not added");
        var time = escapeHTML(report.time || "Just now");
        var photo = report.imageUrl ? '<img class="incident-photo" src="' + escapeHTML(report.imageUrl) + '" alt="Report photo" loading="lazy">' : "";
        var status = owned ? '<span class="status-pill status-local">Saved on this device</span>' : "";
        return '<button class="incident-card" type="button" data-open-report="' + escapeHTML(report.id) + '">' +
            '<span class="incident-art art-' + escapeHTML(report.tone || "blue") + '">' + photo + '<span class="art-pin">' + icon("pin") + '</span><span class="art-label">' + category + '</span></span>' +
            '<span class="incident-content"><span class="incident-card-top"><span class="category-pill">' + category + '</span><span class="incident-time">' + icon("clock") + time + '</span></span>' +
            '<strong class="incident-title">' + title + '</strong><span class="incident-description">' + description + '</span>' +
            '<span class="incident-footer"><span class="incident-location">' + icon("pin") + location + '</span>' + status + '</span></span>' +
            '<span class="card-chevron">' + icon("chevron") + '</span></button>';
    }

    root.CitizensUI = { escapeHTML: escapeHTML, icon: icon, reportCard: reportCard };
})(window);
