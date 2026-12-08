(function (root) {
    "use strict";
    var base = root.CitizensConfig.apiBase.replace(/\/$/, "");
    function request(path, options) {
        options = options || {};
        var headers = { Accept: "application/json" };
        if (options.token) headers.Authorization = "Token " + options.token;
        var body = options.body;
        if (body && !(body instanceof FormData)) { headers["Content-Type"] = "application/json"; body = JSON.stringify(body); }
        return fetch(base + path, { method: options.method || "GET", headers: headers, body: body, cache: "no-store" }).then(async function (response) {
            var result = null;
            try { result = await response.json(); } catch (error) { }
            if (!response.ok) {
                var message = result && (result.detail || result.non_field_errors || result.error);
                if (!message && result && typeof result === "object") {
                    var first = Object.keys(result)[0]; message = first ? first.replace(/_/g, " ") + ": " + result[first] : "Request failed.";
                }
                if (Array.isArray(message)) message = message.join(" ");
                throw new Error(message || ("Request failed (" + response.status + ")."));
            }
            return result;
        }).catch(function (error) {
            if (error instanceof TypeError) throw new Error("The page could not read a response from " + base + ". Check that Django is running and that this page's local origin is allowed by CORS.");
            throw error;
        });
    }
    root.CitizensAPI = {
        base: base,
        request: request,
        mediaUrl: function (path) { return base.replace(/\/api$/, "") + path; }
    };
})(window);
