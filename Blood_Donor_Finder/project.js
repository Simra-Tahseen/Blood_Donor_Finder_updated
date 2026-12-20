/* =====================================
   BLOOD DONOR FINDER &
   EMERGENCY BLOOD REQUEST NETWORK
   Data is stored by the Spring Boot backend and MySQL database.
===================================== */

const $ = id => document.getElementById(id);

function load(key, fallback) {
    return bdfApi.cache[key] ?? fallback;
}
function save(key, value) {
    bdfApi.save(key, value).catch(e => alert(e.message));
}

const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Set to true to make visitors log in before they can see any page.
const REQUIRE_LOGIN = false;

let donors, requests, camps, stock, certificates, users;
function uniqueCertificates(list) {
    const seen = new Set();
    return list.filter(c => {
        if (!c.id || seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
    });
}
function loadAll() {
    donors = load("donors", []);
    requests = load("requests", []);
    certificates = uniqueCertificates(load("certificates", []));
    stock = load("stock", {});
    users = load("users", []);
    camps = load("camps", []);
}
loadAll();

/* ---------- Demo records ----------
   Made up from the state and district name, so every district has results.
   They have NO phone numbers, so nobody real can be called by mistake. */
const firstNames = ["Aarav", "Ananya", "Arjun", "Bhavana", "Charan", "Divya", "Farhan", "Gayathri", "Harsha", "Isha", "Joseph", "Kavya", "Manoj", "Neha", "Pranav", "Rahul", "Sameera", "Simran", "Tejas", "Vaishnavi"];

function seed(text) {
    let n = 7;
    for (const c of text) n = (n * 31 + c.charCodeAt(0)) % 100003;
    return n;
}
function districtsOf(state, district) {
    return district ? [district] : (districtList[state] || "").split(",").filter(Boolean);
}
function demoDonors(state, district) {
    return districtsOf(state, district).flatMap(d => groups.map((blood, i) => {
        const n = seed(state + d) + i * 7;
        return {
            demo: true, name: firstNames[n % firstNames.length] + " " + "ABCDGKMNPRSTV"[n % 13] + ".",
            blood, state, district: d, availability: "Available"
        };
    }));
}
function demoBanks(state, district) {
    return districtsOf(state, district).flatMap(d => [["Sample District Blood Centre", 1], ["Sample Community Blood Bank", 2]].map(([kind, k]) => ({
        name: kind + ", " + d, state, district: d,
        units: groups.map((g, i) => (seed(state + d + k) + i * 11) % 19)
    })));
}
/* ---------- Helpers ---------- */

function today() {
    const d = new Date();
    return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function newId(prefix) {
    return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
}
function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}
function button(label, onClick, className) {
    const b = el("button", label, className);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
}
function link(label, href, className) {
    const a = el("a", label, className);
    a.href = href;
    if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
}
function card(title, lines) {
    const box = el("div", undefined, "result-card");
    box.append(el("h3", title), ...lines.map(line => el("p", line)));
    return box;
}
function place(item) {
    return [item.village, item.mandal, item.district, item.state].filter(Boolean).join(", ");
}
function say(id, text, ok) {
    $(id).style.color = ok ? "green" : "#b00020";
    $(id).textContent = text;
}


/* ---------- Compatibility and eligibility ---------- */

// Can red cells from "donor" group be given to "patient" group?
function canGive(donor, patient) {
    const parts = g => [g.slice(0, -1).replace("O", ""), g.slice(-1)];
    const [dType, dRh] = parts(donor);
    const [pType, pRh] = parts(patient);
    return [...dType].every(antigen => pType.includes(antigen)) && (dRh === "-" || pRh === "+");
}

// Minimum gap: 90 days for men, 120 for women (and others, to be safe).
function nextEligibleDate(gender, lastDonation) {
    if (!lastDonation) return "";
    const d = new Date(lastDonation + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + (gender === "Male" ? 90 : 120));
    return d.toISOString().slice(0, 10);
}
function isReady(donor) {
    return donor.availability === "Available" && nextEligibleDate(donor.gender, donor.lastDonation) <= today();
}
function matchingDonors(blood, state, district) {
    return [...donors, ...demoDonors(state, district)].filter(d => isReady(d) && canGive(d.blood, blood) && d.state === state && (!district || d.district === district));
}


/* ---------- Page navigation (browser Back button works) ---------- */

let authNotice = "";

function showPage(pageId) {
    if (!$(pageId)) pageId = "home";
    if (location.hash !== "#" + pageId) { location.hash = pageId; return; }
    renderPage(pageId);
}
function renderPage(pageId) {
    if (!$(pageId) || !$(pageId).classList.contains("page")) pageId = "home";
    loadAll();
    // Page guards: only administrators open the dashboard.
    if (pageId === "admin" && !isAdmin()) {
        authNotice = currentUser() ? "Only administrators can open the Admin Dashboard." : "Please log in as an administrator to open the Admin Dashboard.";
        location.hash = "login";
        return;
    }
    if (REQUIRE_LOGIN && !currentUser() && pageId !== "login") {
        authNotice = "Please log in or create an account to continue.";
        location.hash = "login";
        return;
    }
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === pageId));
    document.querySelectorAll("[data-page]").forEach(a => a.classList.toggle("current", a.dataset.page === pageId));
    window.scrollTo(0, 0);
    if (pageId === "login") renderAuthPage();
    refresh();
}
window.addEventListener("hashchange", () => renderPage(location.hash.slice(1)));
document.querySelectorAll("[data-page]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    showPage(a.dataset.page);
}));


/* ---------- Location dropdowns ---------- */

function fillOptions(select, placeholder, values) {
    select.innerHTML = "";
    select.add(new Option(placeholder, ""));
    values.forEach(v => select.add(new Option(v, v)));
}
function fillList(id, values) {
    $(id).replaceChildren(...values.map(v => new Option(v, v)));
}

["donor", "search", "request", "campFilter", "campAdd"].forEach(prefix => {
    const state = $(prefix + "State");
    const district = $(prefix + "District");
    const mandal = $(prefix + "Mandal");
    const village = $(prefix + "Village");
    const needsDistrict = prefix === "donor" || prefix === "request" || prefix === "campAdd";
    const districtLabel = needsDistrict ? "Select District" : "All Districts";

    fillOptions(state, "Select State", Object.keys(districtList));

    function clearAreas() {
        if (!mandal) return;
        mandal.value = village.value = "";
        fillList(prefix + "MandalList", Object.keys(areaData[district.value] || {}));
        fillList(prefix + "VillageList", []);
    }
    state.addEventListener("change", () => {
        fillOptions(district, districtLabel, (districtList[state.value] || "").split(",").filter(Boolean));
        district.disabled = false;
        clearAreas();
    });
    district.addEventListener("change", clearAreas);
    if (mandal) mandal.addEventListener("input", () => {
        fillList(prefix + "VillageList", areaData[district.value]?.[mandal.value] || []);
    });
    // Keep dependent fields in step after a form reset.
    state.form.addEventListener("reset", () => {
        if (needsDistrict) {
            fillOptions(district, districtLabel, []);
            district.disabled = true;
        }
    });
});

$("campFilterState").options[0].text = "All States";
$("campFilterState").addEventListener("change", renderCamps);
$("campFilterDistrict").addEventListener("change", renderCamps);

$("lastDonation").max = $("elLast").max = today();
$("requiredDate").min = $("campDate").min = today();


/* ---------- Donor registration ---------- */

$("donorForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    loadAll();
    const value = id => $(id).value.trim();
    const phone = value("donorPhone");
    const email = value("donorEmail");

    if (donors.some(d => d.phone && d.phone === phone)) {
        say("donorMessage", "This mobile number is already registered.", false);
        return;
    }

    const donor = {
        id: newId("BDN"), name: value("donorName"), age: Number(value("donorAge")),
        weight: Number(value("donorWeight")), gender: value("donorGender"), blood: value("donorBlood"),
        phone, email, state: value("donorState"), district: value("donorDistrict"),
        mandal: value("donorMandal"), village: value("donorVillage"), pincode: value("donorPincode"),
        address: value("donorAddress"), availability: value("donorAvailability"),
        lastDonation: value("lastDonation") || null
    };
    try {
        const saved = await bdfApi.createDonor(donor);
        await bdfApi.bootstrap();
        this.reset();
        say("donorMessage", "Registration successful! Your Donor ID is " + saved.id + ". Save it to manage your profile.", true);
        refresh();
    } catch (error) {
        say("donorMessage", error.message, false);
    }
});


/* ---------- Find donors ---------- */

$("searchForm").addEventListener("submit", function (event) {
    event.preventDefault();
    loadAll();
    const blood = $("searchBlood").value;
    const anyCompatible = $("searchCompatible").checked;
    const matches = (value, typed) => !typed || (value || "").toLowerCase().includes(typed.trim().toLowerCase());

    const state = $("searchState").value;
    const district = $("searchDistrict").value;
    const inDistrict = [...donors, ...demoDonors(state, district)].filter(d =>
        isReady(d) &&
        (anyCompatible ? canGive(d.blood, blood) : d.blood === blood) &&
        d.state === state &&
        (!district || d.district === district)
    ).sort((a, b) => Boolean(a.demo) - Boolean(b.demo) || (b.blood === blood) - (a.blood === blood));

    let results = inDistrict.filter(d =>
        matches(d.mandal, $("searchMandal").value) && matches(d.village, $("searchVillage").value));
    const widened = !results.length && inDistrict.length;
    if (widened) results = inDistrict;

    const box = $("donorResults");
    box.replaceChildren();
    if (!results.length) {
        box.append(el("p", "No matching donors found. Try another location or post an emergency request."));
        return;
    }
    box.append(el("p", (widened ? "None in that mandal or village, so showing the whole district. " : "") + results.length + " donor(s) found."));
    showInPages(box, results, d => {
        const item = card(d.name, ["Blood Group: " + d.blood, "Location: " + place(d)]);
        const actions = el("div", undefined, "actions");
        // Phone number stays hidden until someone asks for it.
        actions.append(button("Show Contact", async () => {
            if (d.demo) {
                actions.replaceChildren(el("span", "Demo donor: no phone number. Registered donors show Call and WhatsApp here."));
                return;
            }
            try {
                const contact = await bdfApi.revealContact(d.id);
                actions.replaceChildren(
                    link("Call " + contact.phone, "tel:" + contact.phone),
                    link("WhatsApp", "https://wa.me/91" + contact.phone + "?text=" +
                        encodeURIComponent("Hello, " + blood + " blood is needed. Are you able to donate?"), "green")
                );
            } catch (error) {
                alert(error.message);
            }
        }));
        if (d.demo) item.firstChild.append(el("span", "Demo", "badge"));
        item.append(actions);
        return item;
    });
});

// Show 20 results at a time.
function showInPages(box, list, build) {
    let shown = 0;
    const more = button("Show more", () => next(), "more");
    function next() {
        list.slice(shown, shown + 20).forEach(item => box.insertBefore(build(item), more));
        shown += 20;
        more.hidden = shown >= list.length;
    }
    box.append(more);
    next();
}

/* ---------- Emergency request ---------- */

$("requestForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    loadAll();
    const value = id => $(id).value.trim();
    const request = {
        id: newId("REQ"), patient: value("patientName"), blood: value("requestBlood"),
        units: Number(value("requestUnits")), hospital: value("hospitalName"), phone: value("hospitalPhone"),
        state: value("requestState"), district: value("requestDistrict"), mandal: value("requestMandal"),
        village: value("requestVillage"), urgency: value("requestUrgency"), requiredDate: value("requiredDate"),
        details: value("requestDetails"), status: "Open", created: new Date().toISOString()
    };
    try {
        const saved = await bdfApi.createRequest(request);
        await bdfApi.bootstrap();
        const found = matchingDonors(saved.blood, saved.state, saved.district).length;
        this.reset();
        say("requestMessage", "Request submitted! ID: " + saved.id + ". " + found +
            " compatible donor(s) available in " + saved.district + ". Keep this ID and call the hospital to confirm.", true);
        refresh();
    } catch (error) {
        say("requestMessage", error.message, false);
    }
});


/* ---------- Find donors for a request (used by the admin dashboard) ---------- */

function findDonorsFor(r) {
    $("searchBlood").value = r.blood;
    $("searchCompatible").checked = true;
    $("searchState").value = r.state;
    $("searchState").dispatchEvent(new Event("change"));
    $("searchDistrict").value = r.district;
    showPage("donors");
    $("searchForm").requestSubmit();
}


/* ---------- Compatibility and eligibility checker ---------- */

function renderCompatibility() {
    const g = $("compatGroup").value;
    $("compatResult").replaceChildren(card("Blood group " + g, [
        "Can receive from: " + groups.filter(d => canGive(d, g)).join(", "),
        "Can donate to: " + groups.filter(p => canGive(g, p)).join(", ")
    ]));
}
$("compatGroup").addEventListener("change", renderCompatibility);

$("eligibilityForm").addEventListener("submit", event => {
    event.preventDefault();
    const age = Number($("elAge").value);
    const next = nextEligibleDate($("elGender").value, $("elLast").value);
    const reasons = [];
    if (age < 18 || age > 65) reasons.push("age must be 18 to 65");
    if (Number($("elWeight").value) < 45) reasons.push("weight must be at least 45 kg");
    if (next > today()) reasons.push("you can donate again from " + next);
    if (!$("elWell").checked) reasons.push("you should be feeling well");
    say("elMessage", reasons.length ? "Not right now: " + reasons.join("; ") + "." :
        "You appear eligible. The blood centre will confirm after a check-up.", !reasons.length);
});


/* ---------- My donor profile ---------- */

$("profileForm").addEventListener("submit", async event => {
    event.preventDefault();
    await renderProfile();
});
async function renderProfile() {
    const box = $("profileResult");
    box.replaceChildren();
    const id = $("profileId").value.trim().toUpperCase();
    const phone = $("profilePhone").value.trim();
    if (!phone) {
        box.replaceChildren();
        return;
    }
    let donor;
    try {
        donor = await bdfApi.lookupDonor({ id, phone });
    } catch (error) {
        box.append(el("p", "Unable to load donor profile: " + error.message));
        return;
    }
    if (!donor) {
        box.append(el("p", id ?
            "No donor found with this ID and mobile number." :
            "No donor found with this mobile number."));
        return;
    }
    const next = nextEligibleDate(donor.gender, donor.lastDonation);
    const item = card(donor.name, [
        "Donor ID: " + donor.id,
        "Blood Group: " + donor.blood,
        "Location: " + place(donor),
        "Availability: " + donor.availability,
        next > today() ? "Next eligible date: " + next : "Donation gap: eligible now"
    ]);
    const actions = el("div", undefined, "actions");
    actions.append(
        button(donor.availability === "Available" ? "Set Unavailable" : "Set Available", async () => {
            const availability = donor.availability === "Available" ? "Unavailable" : "Available";
            try {
                await bdfApi.updateAvailability(donor.id, availability);
                await bdfApi.bootstrap();
                await renderProfile();
            } catch (error) {
                alert(error.message);
            }
        }),
        button("Delete My Details", async () => {
            if (!confirm("Remove your donor record?")) return;
            try {
                await bdfApi.deleteDonor(donor.id);
                await bdfApi.bootstrap();
                $("profileForm").reset();
                $("profileResult").replaceChildren(el("p", "Your donor record has been removed."));
                refresh();
            } catch (error) {
                alert(error.message);
            }
        }, "alt")
    );
    try {
        const donorCertificates = await bdfApi.searchCertificates(donor.id);
        donorCertificates.forEach(c => item.append(el("p", "Certificate: " + c.id + " (" + c.date + ")")));
    } catch (error) {
        item.append(el("p", "Certificate lookup unavailable: " + error.message));
    }
    item.append(actions);
    box.append(item);
}


/* ---------- Certificates ---------- */

async function recordDonation(donorId, place, messageId) {
    if (!isAdmin()) {
        say(messageId, "Only administrators can record donations. Please log in as an administrator.", false);
        return null;
    }
    try {
        await bdfApi.bootstrap();
        loadAll();
    } catch (error) {
        say(messageId, error.message, false);
        return null;
    }
    const donor = donors.find(d => d.id === donorId.trim().toUpperCase());
    if (!donor) {
        say(messageId, "Donor ID not found. Check the ID shown in the donor profile.", false);
        return null;
    }
    const certificate = {
        id: newId("CERT"), donorId: donor.id, name: donor.name, blood: donor.blood,
        date: today(), place: place.trim()
    };
    try {
        const saved = await bdfApi.createCertificate(certificate);
        await bdfApi.bootstrap();
        say(messageId, "Donation recorded. Certificate ID: " + saved.id, true);
        refresh();
        return saved;
    } catch (error) {
        say(messageId, error.message, false);
        return null;
    }
}

$("donationForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const certificate = await recordDonation(
        $("donationDonor").value,
        $("donationPlace").value,
        "donationMessage"
    );
    if (certificate) this.reset();
});

$("issueCertificateForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const certificate = await recordDonation(
        $("issueDonor").value,
        $("issuePlace").value,
        "issueCertificateMessage"
    );
    if (certificate) {
        this.reset();
        $("certificateResult").replaceChildren(certificateView(certificate));
    }
});

function drawCertificate(c) {
    const canvas = el("canvas");
    canvas.width = 1600;
    canvas.height = 1130;
    const x = canvas.getContext("2d");
    const text = (value, y, font, color, max = 1300) => {
        x.font = font;
        x.fillStyle = color;
        x.textAlign = "center";
        x.fillText(value, 800, y, max);
    };
    const bg = x.createLinearGradient(0, 0, 1600, 1130);
    bg.addColorStop(0, "#fffdf8");
    bg.addColorStop(1, "#fff0ee");
    x.fillStyle = bg;
    x.fillRect(0, 0, 1600, 1130);

    // Frame and corner ribbons
    x.strokeStyle = "#a4161a"; x.lineWidth = 16; x.strokeRect(30, 30, 1540, 1070);
    x.strokeStyle = "#c9a227"; x.lineWidth = 4; x.strokeRect(62, 62, 1476, 1006);
    x.fillStyle = "#a4161a";
    [[30, 30, 1, 1], [1570, 30, -1, 1], [30, 1100, 1, -1], [1570, 1100, -1, -1]].forEach(([px, py, sx, sy]) => {
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + 150 * sx, py); x.lineTo(px, py + 150 * sy); x.fill();
    });

    // Blood drop emblem
    x.fillStyle = "#d62828";
    x.beginPath();
    x.moveTo(800, 95);
    x.bezierCurveTo(830, 145, 855, 170, 855, 200);
    x.arc(800, 200, 55, 0, Math.PI);
    x.bezierCurveTo(745, 170, 770, 145, 800, 95);
    x.fill();
    text(c.blood, 218, "bold 40px Georgia", "#fff");

    text("BLOOD DONOR FINDER & EMERGENCY BLOOD REQUEST NETWORK", 310, "bold 28px Arial", "#7f1010");
    text("Certificate of Appreciation", 405, "bold 76px Georgia", "#a4161a");
    text("for voluntary blood donation", 460, "italic 34px Georgia", "#6b5a2a");
    text("This is proudly presented to", 545, "30px Georgia", "#444");
    text(c.name, 650, "bold italic 84px Georgia", "#222");
    x.fillStyle = "#c9a227"; x.fillRect(400, 678, 800, 3);
    text(`for donating ${c.blood} blood on ${c.date}`, 745, "34px Georgia", "#333");
    text("at " + c.place, 797, "34px Georgia", "#333");
    text("Your gift can help save a life. Thank you.", 865, "italic 30px Georgia", "#a4161a");

    // Seal
    x.fillStyle = "#c9a227"; x.beginPath(); x.arc(800, 955, 58, 0, 7); x.fill();
    x.strokeStyle = "#fff"; x.lineWidth = 4; x.beginPath(); x.arc(800, 955, 47, 0, 7); x.stroke();
    text("LIFE", 950, "bold 24px Arial", "#fff");
    text("SAVER", 978, "bold 24px Arial", "#fff");

    x.textAlign = "left"; x.fillStyle = "#333"; x.font = "24px Arial";
    x.fillText("Certificate ID: " + c.id, 190, 970);
    x.textAlign = "right";
    x.fillText("Issued: " + c.date, 1410, 970);
    text("Student project record. Not an official or medical certificate.", 1045, "22px Arial", "#777");

    if (c.sample) {
        x.save(); x.translate(800, 565); x.rotate(-0.45); x.globalAlpha = 0.16;
        x.font = "bold 280px Arial"; x.fillStyle = "#a4161a"; x.textAlign = "center";
        x.fillText("SAMPLE", 0, 90);
        x.restore();
    }
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `Certificate ${c.id}: ${c.name} donated ${c.blood} blood on ${c.date} at ${c.place}`);
    return canvas;
}

function certificateView(c) {
    const sheet = el("div", undefined, "certificate");
    const canvas = drawCertificate(c);
    const actions = el("div", undefined, "actions");
    actions.append(
        button("Download Image", () => {
            const a = link("", canvas.toDataURL("image/png"));
            a.download = c.id + ".png";
            a.click();
        }),
        button("Print / Save as PDF", () => {
            document.querySelectorAll(".printing").forEach(n => n.classList.remove("printing"));
            sheet.classList.add("printing");
            window.print();
        })
    );
    if (!c.sample) actions.append(link("Share on WhatsApp", "https://wa.me/?text=" + encodeURIComponent(
        `I donated ${c.blood} blood on ${c.date}. Certificate ID: ${c.id}`), "green"));
    sheet.append(canvas, actions);
    return sheet;
}

$("certificateForm").addEventListener("submit", async event => {
    event.preventDefault();
    const query = $("certificateId").value.trim();
    let found = [];
    try {
        found = await bdfApi.searchCertificates(query);
    } catch (error) {
        alert(error.message);
    }
    $("certificateResult").replaceChildren(...(found.length ? found.map(certificateView) : [el("p",
        "No certificate found. For a completed donation, authorized staff can generate it using the form below.")]));
});
$("sampleCert").addEventListener("click", () => {
    $("certificateResult").replaceChildren(certificateView({
        sample: true, id: "SAMPLE-0000", name: "Your Name Here", blood: "O+", date: today(), place: "Sample Blood Centre"
    }));
});


/* ---------- Accounts (login and register) ----------
   Prototype only: accounts live in this browser. The FIRST account ever created
   becomes the administrator; every later account is a normal user. */

function currentUser() {
    return bdfApi.currentUser;
}
function isAdmin() {
    const u = currentUser();
    return Boolean(u && u.role === "Admin");
}

async function hashPassword(password, salt) {
    if (!(window.crypto && crypto.subtle)) throw new Error("Secure password hashing is not available in this browser. Open the site over https or localhost.");
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function randomSalt() {
    return [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
}

let authMode = null; // "login" or "signup"; null = choose automatically

function renderAuthPage() {
    const user = currentUser();
    const mode = authMode || (bdfApi.accountCount ? "login" : "signup");
    $("loginForm").hidden = Boolean(user) || mode !== "login";
    $("signupForm").hidden = Boolean(user) || mode !== "signup";
    $("switchAuth").parentElement.hidden = Boolean(user);
    if (user) {
        $("authTitle").textContent = "You are logged in";
        $("authNote").textContent = (authNotice ? authNotice + " " : "") + "Signed in as " + user.name + " (" + user.role + "). Use Logout in the top bar to switch account.";
    } else if (mode === "login") {
        $("authTitle").textContent = "Login";
        $("authNote").textContent = authNotice || "Log in to your account.";
        $("switchText").textContent = "New here?";
        $("switchAuth").textContent = "Create an account";
    } else {
        $("authTitle").textContent = "Create Account";
        $("authNote").textContent = [authNotice, bdfApi.accountCount ?
            (authNotice ? "" : "Register to use your account.") :
            "No accounts exist yet, so the first account you create becomes the administrator."].filter(Boolean).join(" ");
        $("switchText").textContent = "Already registered?";
        $("switchAuth").textContent = "Login";
    }
    authNotice = "";
}
$("switchAuth").addEventListener("click", () => {
    authMode = $("signupForm").hidden ? "signup" : "login";
    $("loginMessage").textContent = $("signupMessage").textContent = "";
    renderAuthPage();
});

function startSession(user) {
    authMode = null;
    showPage(user.role === "Admin" ? "admin" : "home");
    refresh();
}

$("signupForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    loadAll();
    const name = $("signupName").value.trim();
    const email = $("signupEmail").value.trim().toLowerCase();
    const phone = $("signupPhone").value.trim();
    const password = $("signupPassword").value;
    if (password !== $("signupConfirm").value) return say("signupMessage", "The two passwords do not match.", false);
    if (password.length < 8) return say("signupMessage", "Use a password of at least 8 characters.", false);
    if (!/^[0-9]{10}$/.test(phone)) return say("signupMessage", "Enter a valid 10-digit mobile number.", false);
    try {
        const user = await bdfApi.register({ name, email, phone, password });
        this.reset();
        startSession(user);
    } catch (e) {
        say("signupMessage", e.message, false);
    }
});

$("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const email = $("loginEmail").value.trim().toLowerCase();
    try {
        const user = await bdfApi.login({ email, password: $("loginPassword").value });
        this.reset();
        $("loginMessage").textContent = "";
        startSession(user);
    } catch (e) {
        say("loginMessage", e.message, false);
    }
});

$("authBtn").addEventListener("click", async () => {
    if (currentUser()) {
        await bdfApi.logout();
        showPage("home");
        refresh();
    } else {
        showPage("login");
    }
});

function renderAuthUI() {
    const user = currentUser();
    $("authBtn").textContent = user ? "Logout" : "Login";
    $("userLabel").hidden = !user;
    $("userLabel").textContent = user ? user.name + (user.role === "Admin" ? " (Admin)" : "") : "";
    $("adminNavLink").hidden = !isAdmin();
    $("issueBlock").hidden = !isAdmin();
}


/* ---------- Donation camps ---------- */

function campWhen(c) {
    return c.date + (c.time ? " at " + c.time : "");
}
function campPlace(c) {
    return [c.venue, c.district, c.state].filter(Boolean).join(", ") || c.location || "";
}
function sortedCamps(list) {
    const upcoming = list.filter(c => c.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
    const past = list.filter(c => c.date < today()).sort((a, b) => b.date.localeCompare(a.date));
    return [...upcoming, ...past];
}

function renderCamps() {
    const state = $("campFilterState").value;
    const district = $("campFilterDistrict").value;
    const box = $("campResults");
    box.replaceChildren();
    const list = sortedCamps(camps.filter(c => (!state || c.state === state) && (!district || c.district === district)));
    if (!list.length) {
        box.append(el("p", state ? "No camps found for this location. Try another district or state." : "No donation camps are scheduled yet. Please check again soon."));
        return;
    }
    list.forEach(c => {
        const done = c.date < today();
        const item = card(c.name, [
            "Date: " + campWhen(c),
            "Location: " + campPlace(c),
            "Organizer: " + c.organizer
        ]);
        if (done) item.firstChild.append(el("span", "Completed", "badge Fulfilled"));
        const actions = el("div", undefined, "actions");
        if (c.phone) actions.append(link("Call " + c.phone, "tel:" + c.phone));
        if (!done) actions.append(link("Share on WhatsApp", "https://wa.me/?text=" + encodeURIComponent(
            `Blood donation camp: ${c.name} on ${campWhen(c)} at ${campPlace(c)}. Organizer: ${c.organizer}.`), "green"));
        if (actions.children.length) item.append(actions);
        box.append(item);
    });
}

$("campForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    loadAll();
    if (!isAdmin()) return say("campMessage", "Only administrators can add camps.", false);
    const value = id => $(id).value.trim();
    const camp = {
        id: newId("CMP"), name: value("campName"), organizer: value("campOrganizer"), date: value("campDate"),
        time: value("campTime") || null, state: value("campAddState"), district: value("campAddDistrict"),
        venue: value("campVenue"), phone: value("campPhone") || null
    };
    try {
        await bdfApi.createCamp(camp);
        await bdfApi.bootstrap();
        this.reset();
        say("campMessage", "Camp added. It now shows on the Donation Camps page.", true);
        refresh();
    } catch (error) {
        say("campMessage", error.message, false);
    }
});


/* ---------- Admin dashboard ---------- */

function fillTable(bodyId, rows, columns, emptyText) {
    const body = $(bodyId);
    body.replaceChildren();
    if (!rows.length) {
        const td = el("td", emptyText);
        td.colSpan = columns;
        const tr = el("tr");
        tr.append(td);
        body.append(tr);
        return;
    }
    rows.forEach(cells => {
        const tr = el("tr");
        cells.forEach(c => {
            const td = el("td");
            td.append(c);
            tr.append(td);
        });
        body.append(tr);
    });
}
function rowActions(...buttons) {
    const box = el("div", undefined, "actions");
    box.append(...buttons);
    return box;
}

function renderAdmin() {
    if (!isAdmin()) return;
    const me = currentUser();
    $("adminWho").textContent = me.name;
    $("adminUsers").textContent = users.length;
    $("adminDonors").textContent = donors.length;
    $("adminRequests").textContent = requests.filter(r => r.status === "Open").length;
    $("adminCamps").textContent = camps.length;

    // Requests: open first, then most urgent, then earliest required date.
    const rank = { Emergency: 0, Urgent: 1, Normal: 2 };
    const ordered = [...requests].sort((a, b) =>
        (a.status === "Open" ? 0 : 1) - (b.status === "Open" ? 0 : 1) ||
        (rank[a.urgency] ?? 9) - (rank[b.urgency] ?? 9) ||
        (a.requiredDate || "").localeCompare(b.requiredDate || ""));
    fillTable("adminRequestTable", ordered.map(r => {
        const badge = el("span", r.urgency, "badge " + r.urgency);
        const status = el("span", r.status, "badge " + (r.status === "Fulfilled" ? "Fulfilled" : ""));
        return [
            r.id, r.patient, r.blood, String(r.units), badge,
            r.hospital + " (" + r.phone + "), " + place(r) + ". Needed by " + r.requiredDate, status,
            rowActions(
                button("Find Donors (" + matchingDonors(r.blood, r.state, r.district).length + ")", () => findDonorsFor(r)),
                button(r.status === "Open" ? "Mark Fulfilled" : "Reopen", async () => {
                    try {
                        await bdfApi.updateRequestStatus(r.id, r.status === "Open" ? "Fulfilled" : "Open");
                        await bdfApi.bootstrap();
                        refresh();
                    } catch (error) {
                        alert(error.message);
                    }
                }, "alt"),
                button("Delete", async () => {
                    if (!confirm("Delete request " + r.id + "?")) return;
                    try {
                        await bdfApi.deleteRequest(r.id);
                        await bdfApi.bootstrap();
                        refresh();
                    } catch (error) {
                        alert(error.message);
                    }
                }, "alt"))
        ];
    }), 8, "No blood requests yet.");

    fillTable("adminUserTable", users.map(u => [
        u.name, u.email, u.phone || "-", el("span", u.role, "badge" + (u.role === "Admin" ? " Fulfilled" : "")), u.created || "-",
        u.id === me.id ? "You" : rowActions(
            button(u.role === "Admin" ? "Make User" : "Make Admin", async () => {
                if (!confirm("Change " + u.name + " to " + (u.role === "Admin" ? "a normal user" : "an administrator") + "?")) return;
                try {
                    await bdfApi.updateUserRole(u.id, u.role === "Admin" ? "User" : "Admin");
                    await bdfApi.bootstrap();
                    refresh();
                } catch (error) {
                    alert(error.message);
                }
            }, "alt"),
            button("Remove", async () => {
                if (!confirm("Remove the account of " + u.name + "?")) return;
                try {
                    await bdfApi.deleteUser(u.id);
                    await bdfApi.bootstrap();
                    refresh();
                } catch (error) {
                    alert(error.message);
                }
            }, "alt"))
    ]), 6, "No users yet.");

    fillTable("adminDonorTable", donors.map(d => [
        d.id, d.name, d.blood, place(d), d.availability,
        rowActions(button("Delete", async () => {
            if (!confirm("Remove donor " + d.name + " (" + d.id + ")?")) return;
            try {
                await bdfApi.deleteDonor(d.id);
                await bdfApi.bootstrap();
                refresh();
            } catch (error) {
                alert(error.message);
            }
        }, "alt"))
    ]), 6, "No donors registered yet.");

    fillTable("adminCampTable", sortedCamps(camps).map(c => [
        c.name, campWhen(c), campPlace(c), c.organizer,
        rowActions(button("Delete", async () => {
            if (!confirm("Delete camp \"" + c.name + "\"?")) return;
            try {
                await bdfApi.deleteCamp(c.id);
                await bdfApi.bootstrap();
                refresh();
            } catch (error) {
                alert(error.message);
            }
        }, "alt"))
    ]), 5, "No camps yet. Add one above.");
}


function renderDashboard() {
    $("totalDonors").textContent = donors.length;
    $("totalRequests").textContent = requests.length;
    $("totalCamps").textContent = camps.length;
}


/* ---------- Refresh (also when another tab changes data) ---------- */

function refresh() {
    loadAll();
    renderDashboard();
    renderCamps();
    renderCompatibility();
    if ($("profile").classList.contains("active")) renderProfile();
    renderAuthUI();
    renderAdmin();
}
window.addEventListener("storage", () => {
    loadAll();
    // If this tab lost admin rights (for example after a logout in another tab), leave the dashboard.
    if (location.hash === "#admin" && !isAdmin()) renderPage("admin");
    else refresh();
});

function startBloodFlow() {
    const canvas = $("bloodFlowCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];
    let raf = 0;

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        particles = Array.from({ length: Math.max(34, Math.round(width / 22)) }, (_, i) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 2 + Math.random() * 5,
            speed: 0.18 + Math.random() * 0.55,
            drift: (Math.random() - 0.5) * 0.32,
            phase: Math.random() * Math.PI * 2,
            depth: 0.42 + Math.random() * 0.42,
            kind: i % 7 === 0 ? "white" : "red"
        }));
    }

    function drawCell(p, time) {
        const wobble = Math.sin(time * 0.0015 + p.phase) * 0.12;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(wobble);
        ctx.scale(1.25, 0.82);
        const radius = p.r * p.depth;
        const gradient = ctx.createRadialGradient(-radius * 0.35, -radius * 0.45, radius * 0.08,
            0, 0, radius);
        if (p.kind === "white") {
            gradient.addColorStop(0, "#fff0ef");
            gradient.addColorStop(0.45, "#dab5b4");
            gradient.addColorStop(1, "#7c4248");
        } else {
            gradient.addColorStop(0, "#ffb2a6");
            gradient.addColorStop(0.22, "#ef5755");
            gradient.addColorStop(0.68, "#bd1d28");
            gradient.addColorStop(1, "#681015");
        }
        ctx.beginPath();
        ctx.moveTo(-radius * 1.28, 0);
        ctx.bezierCurveTo(-radius * 1.02, -radius * .82, radius * 1.02, -radius * .82, radius * 1.28, 0);
        ctx.bezierCurveTo(radius * 1.02, radius * .82, -radius * 1.02, radius * .82, -radius * 1.28, 0);
        ctx.fillStyle = gradient;
        ctx.shadowBlur = radius * 2.2;
        ctx.shadowColor = p.kind === "white" ? "rgba(255,220,220,.18)" : "rgba(255,45,50,.28)";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * .52, radius * .27, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.kind === "white" ? "#7d464b" : "#731018";
        ctx.fill();
        ctx.globalAlpha = 0.38;
        ctx.beginPath();
        ctx.ellipse(-radius * .12, -radius * .10, radius * .32, radius * .13, -.2, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd3c9";
        ctx.fill();
        ctx.restore();
    }

    function animate(time) {
        ctx.clearRect(0, 0, width, height);
        particles.forEach(p => {
            p.x += p.speed * p.depth;
            p.y += p.drift + Math.sin(time * 0.001 + p.phase) * 0.12;
            if (p.x > width + 25) {
                p.x = -25;
                p.y = Math.random() * height;
            }
            if (p.y < -25) p.y = height + 25;
            if (p.y > height + 25) p.y = -25;
            drawCell(p, time);
        });
        raf = requestAnimationFrame(animate);
    }

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) cancelAnimationFrame(raf);
        else raf = requestAnimationFrame(animate);
    });
    raf = requestAnimationFrame(animate);
}

$("menuBtn").addEventListener("click", () => {
    const open = $("mainNav").classList.toggle("open");
    $("menuBtn").setAttribute("aria-expanded", open);
});
$("mainNav").addEventListener("click", () => {
    $("mainNav").classList.remove("open");
    $("menuBtn").setAttribute("aria-expanded", false);
});
async function initializeApp() {
    try {
        await bdfApi.bootstrap();
        loadAll();
        renderPage(location.hash.slice(1));
        startBloodFlow();
    } catch (error) {
        alert("Unable to connect to the backend: " + error.message);
    }
}
initializeApp();
