(function (root) {
    "use strict";
    var tokenKey = "citizensReportingToken";

    function token() {
        try { return root.localStorage.getItem(tokenKey) || ""; } catch (error) { return ""; }
    }
    function saveToken(value) {
        try { if (value) root.localStorage.setItem(tokenKey, value); else root.localStorage.removeItem(tokenKey); }
        catch (error) { throw new Error("Could not save the sign-in token on this device."); }
    }
    function request(path, options) {
        options = options || {};
        var headers = new Headers(options.headers || {});
        if (token()) headers.set("Authorization", "Token " + token());
        if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
        return fetch(root.CitizensConfig.apiBase + path, Object.assign({}, options, { headers: headers }))
            .then(function (response) {
                if (response.status === 204) return null;
                return response.json().catch(function () { return {}; }).then(function (body) {
                    if (!response.ok) {
                        if (response.status === 401) saveToken("");
                        var detail = body.detail || body.non_field_errors && body.non_field_errors[0] || "Request failed (" + response.status + ").";
                        throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
                    }
                    return body;
                });
            }).catch(function (error) {
                if (error instanceof TypeError) throw new Error("Could not reach the server. Check the API address and your connection.");
                throw error;
            });
    }
    function auth(path, payload) {
        return request(path, { method: "POST", body: JSON.stringify(payload) }).then(function (body) {
            if (body && body.token) saveToken(body.token);
            return body;
        });
    }
    root.CitizensAPI = {
        request: request,
        isAuthenticated: function () { return !!token(); },
        login: function (payload) { return auth("/auth/login/", payload); },
        register: function (payload) { return auth("/auth/register/", payload); },
        logout: function () { return request("/auth/logout/", { method: "POST" }).finally(function () { saveToken(""); }); },
        incidents: function (query) { return request("/incidents/" + (query || "")); },
        myIncidents: function () { return request("/incidents/mine/"); },
        categories: function () { return request("/categories/"); },
        notifications: function () { return request("/notifications/"); },
        markNotificationRead: function (id) { return request("/notifications/" + encodeURIComponent(id) + "/read/", { method: "PATCH", body: JSON.stringify({}) }); },
        createIncident: function (formData) { return request("/incidents/", { method: "POST", body: formData }); }
    };
})(window);
