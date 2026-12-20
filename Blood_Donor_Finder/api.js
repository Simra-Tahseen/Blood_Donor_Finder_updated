(() => {
    const apiBase = window.location.protocol === "file:"
        ? "http://localhost:8080"
        : "";
    const cache = {};
    const snapshots = {};
    let token = localStorage.getItem("bdf_jwt");
    let currentUser = null;
    let accountCount = 0;

    function clone(value) {
        return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    }

    async function request(path, options = {}) {
        const headers = { ...(options.headers || {}) };
        if (options.body !== undefined) headers["Content-Type"] = "application/json";
        if (token) headers.Authorization = "Bearer " + token;
        const response = await fetch(apiBase + path, { ...options, headers });
        if (!response.ok) {
            let message = "The server could not complete this request.";
            try {
                const body = await response.json();
                message = body.error || message;
            } catch (_) {
                message = "The server returned an unexpected response (" + response.status + ").";
            }
            throw new Error(message);
        }
        if (response.status === 204) return null;
        const text = await response.text();
        return text ? JSON.parse(text) : null;
    }

    function same(a, b) {
        return JSON.stringify(a) === JSON.stringify(b);
    }

    function byId(list) {
        return new Map((list || []).map(item => [item.id, item]));
    }

    async function syncCollection(oldValue, value, endpoint, changedRequest) {
        const oldMap = byId(oldValue);
        const newMap = byId(value);
        const tasks = [];

        for (const id of oldMap.keys()) {
            if (!newMap.has(id)) tasks.push(request(endpoint + "/" + encodeURIComponent(id), { method: "DELETE" }));
        }
        for (const [id, item] of newMap) {
            const old = oldMap.get(id);
            if (!old) tasks.push(request(endpoint, { method: "POST", body: JSON.stringify(item) }));
            else if (!same(old, item)) tasks.push(changedRequest(id, item));
        }
        await Promise.all(tasks);
    }

    async function persist(key, value, oldValue) {
        switch (key) {
            case "donors":
                await syncCollection(oldValue, value, "/api/donors", (id, item) =>
                    request("/api/donors/" + encodeURIComponent(id) + "/availability", {
                        method: "PATCH", body: JSON.stringify({ availability: item.availability })
                    }));
                break;
            case "requests":
                await syncCollection(oldValue, value, "/api/requests", (id, item) =>
                    request("/api/requests/" + encodeURIComponent(id) + "/status", {
                        method: "PUT", body: JSON.stringify({ status: item.status })
                    }));
                break;
            case "camps":
                await syncCollection(oldValue, value, "/api/camps", () => Promise.resolve());
                break;
            case "certificates":
                await syncCollection(oldValue, value, "/api/certificates", () => Promise.resolve());
                break;
            case "users":
                await syncCollection(oldValue, value, "/api/users", (id, item) =>
                    request("/api/users/" + encodeURIComponent(id) + "/role", {
                        method: "PUT", body: JSON.stringify({ role: item.role })
                    }));
                break;
            case "stock": {
                const oldStock = oldValue || {};
                const tasks = Object.keys(value)
                    .filter(group => oldStock[group] !== value[group])
                    .map(group => request("/api/stock/" + encodeURIComponent(group), {
                        method: "PUT", body: JSON.stringify({ units: value[group] })
                    }));
                await Promise.all(tasks);
                break;
            }
        }
    }

    function setCache(key, value) {
        cache[key] = value;
        snapshots[key] = clone(value);
    }

    async function bootstrap() {
        const data = await request("/api/bootstrap");
        setCache("donors", data.donors || []);
        setCache("requests", data.requests || []);
        setCache("camps", data.camps || []);
        setCache("stock", data.stock || {});
        setCache("certificates", data.certificates || []);
        setCache("users", data.users || []);
        currentUser = data.currentUser || null;
        accountCount = data.accountCount || 0;
        return data;
    }

    async function authenticate(path, body) {
        const result = await request(path, {
            method: "POST",
            body: JSON.stringify(body)
        });
        token = result.token;
        localStorage.setItem("bdf_jwt", token);
        currentUser = result.user;
        await bootstrap();
        return result.user;
    }

    async function save(key, value) {
        const old = snapshots[key];
        const next = clone(value);
        try {
            await persist(key, next, old);
            setCache(key, next);
        } catch (error) {
            setCache(key, old);
            throw error;
        }
    }

    async function logout() {
        token = null;
        currentUser = null;
        localStorage.removeItem("bdf_jwt");
        await bootstrap();
    }

    async function createDonor(donor) {
        return request("/api/donors", {
            method: "POST",
            body: JSON.stringify(donor)
        });
    }

    async function deleteDonor(id) {
        return request("/api/donors/" + encodeURIComponent(id), {
            method: "DELETE"
        });
    }

    async function lookupDonor(body) {
        return request("/api/donors/profile/lookup", {
            method: "POST",
            body: JSON.stringify(body)
        });
    }

    async function revealContact(id) {
        return request("/api/donors/" + encodeURIComponent(id) + "/contact", {
            method: "POST"
        });
    }

    async function updateAvailability(id, availability) {
        return request("/api/donors/" + encodeURIComponent(id) + "/availability", {
            method: "PATCH",
            body: JSON.stringify({ availability })
        });
    }

    async function createRequest(item) {
        return request("/api/requests", {
            method: "POST",
            body: JSON.stringify(item)
        });
    }

    async function updateRequestStatus(id, status) {
        return request("/api/requests/" + encodeURIComponent(id) + "/status", {
            method: "PUT",
            body: JSON.stringify({ status })
        });
    }

    async function deleteRequest(id) {
        return request("/api/requests/" + encodeURIComponent(id), {
            method: "DELETE"
        });
    }

    async function createCamp(item) {
        return request("/api/camps", {
            method: "POST",
            body: JSON.stringify(item)
        });
    }

    async function deleteCamp(id) {
        return request("/api/camps/" + encodeURIComponent(id), {
            method: "DELETE"
        });
    }

    async function createCertificate(item) {
        return request("/api/certificates", {
            method: "POST",
            body: JSON.stringify(item)
        });
    }

    async function searchCertificates(query) {
        return request("/api/certificates/search?query=" + encodeURIComponent(query));
    }

    async function updateUserRole(id, role) {
        return request("/api/users/" + encodeURIComponent(id) + "/role", {
            method: "PUT",
            body: JSON.stringify({ role })
        });
    }

    async function deleteUser(id) {
        return request("/api/users/" + encodeURIComponent(id), {
            method: "DELETE"
        });
    }

    async function updateStock(bloodGroup, units) {
        return request("/api/stock/" + encodeURIComponent(bloodGroup), {
            method: "PUT",
            body: JSON.stringify({ units })
        });
    }

    window.bdfApi = {
        cache,
        get currentUser() {
            return currentUser;
        },
        get accountCount() {
            return accountCount;
        },
        bootstrap,
        save,
        createDonor,
        deleteDonor,
        lookupDonor,
        revealContact,
        updateAvailability,
        createRequest,
        updateRequestStatus,
        deleteRequest,
        createCamp,
        deleteCamp,
        createCertificate,
        searchCertificates,
        updateUserRole,
        deleteUser,
        updateStock,
        register(body) {
            return authenticate("/api/auth/register", body);
        },
        login(body) {
            return authenticate("/api/auth/login", body);
        },
        logout
    };
})();
