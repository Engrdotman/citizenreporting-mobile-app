(function (root) {
    "use strict";
    // Emulator default: Android's 10.0.2.2 address reaches the computer running Django.
    // Set window.CITIZENS_API_BASE before building to use a hosted API or a phone's LAN address.
    var android = /Android/i.test(navigator.userAgent || "");
    var fallback = android ? "http://10.0.2.2:8000/api" : "http://127.0.0.1:8000/api";
    root.CitizensConfig = { apiBase: root.CITIZENS_API_BASE || fallback };
})(window);
