(function (root) {
    "use strict";
    var saved = "";
    try { saved = root.localStorage.getItem("citizensReportingApiBase") || ""; } catch (error) {}
    root.CitizensConfig = {
        // Android emulator reaches the host computer through 10.0.2.2.
        // For a physical phone, set localStorage.citizensReportingApiBase to your computer's LAN URL.
        apiBase: (saved || "http://10.0.2.2:8000/api").replace(/\/$/, "")
    };
})(window);
