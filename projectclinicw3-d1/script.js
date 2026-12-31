// ===== 1. Sample data =====
const services = [
    { name: "General Checkup", category: "General", icon: "🩺", description: "Regular health examinations and consultations." },
    { name: "Dental Care", category: "Dental", icon: "🦷", description: "Complete dental care and oral health consultations." },
    { name: "Cardiology", category: "Specialist", icon: "❤️", description: "Heart health consultations and assessments." },
    { name: "Pediatrics", category: "Specialist", icon: "👶", description: "Healthcare for infants and children." },
    { name: "Eye Checkup", category: "Specialist", icon: "👁️", description: "Vision testing and eye health advice." },
    { name: "Skin Consultation", category: "Specialist", icon: "✨", description: "Advice for acne, rashes and allergies." }
];

// ===== 2. Navigation =====
const menuButton = document.querySelector(".menu-toggle");
const navMenu = document.querySelector(".nav-links");
const navAnchors = navMenu.querySelectorAll("a");

function setMenu(open) {
    navMenu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", open);
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

menuButton.addEventListener("click", () => setMenu(!navMenu.classList.contains("open")));
navAnchors.forEach(link => link.addEventListener("click", () => setMenu(false)));

// Close the mobile menu with the Escape key
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && navMenu.classList.contains("open")) {
        setMenu(false);
        menuButton.focus();
    }
});

// Highlight the link of the section on screen
function highlightLink() {
    let current = "home";
    let closest = -Infinity;
    navAnchors.forEach(anchor => {
        const section = document.querySelector(anchor.getAttribute("href"));
        const top = section.getBoundingClientRect().top;
        // of the sections already reached, keep the lowest one on the page
        if (top <= 150 && top > closest) {
            closest = top;
            current = section.id;
        }
    });
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = "contact";
    navAnchors.forEach(link => link.classList.toggle("active", link.getAttribute("href") === "#" + current));
}

window.addEventListener("scroll", highlightLink);
highlightLink();

// ===== 3. Dynamic cards, search and filters =====
const searchInput = document.querySelector("#service-search");
const filterBox = document.querySelector(".filter-buttons");
const container = document.querySelector(".services-container");
const noResults = document.querySelector(".no-results");
const serviceSelect = document.querySelector("#patient-service");

let activeCategory = "All";

function createCard(service) {
    const card = document.createElement("div");
    card.className = "service-card";
    card.innerHTML = `
        <div class="service-icon">${service.icon}</div>
        <span class="service-category">${service.category} care</span>
        <h3>${service.name}</h3>
        <p>${service.description}</p>
        <button type="button" class="book-btn">Book this</button>
    `;
    card.querySelector(".book-btn").addEventListener("click", () => {
        serviceSelect.value = service.name;
        serviceSelect.dispatchEvent(new Event("input")); // clears an old error
        document.querySelector("#patient-name").focus({ preventScroll: true });
        document.querySelector("#appointment").scrollIntoView({ behavior: "smooth" });
    });
    return card;
}

function showServices() {
    const query = searchInput.value.trim().toLowerCase();
    const matches = services.filter(service => {
        const inCategory = activeCategory === "All" || service.category === activeCategory;
        const inSearch = (service.name + " " + service.description).toLowerCase().includes(query);
        return inCategory && inSearch;
    });

    container.innerHTML = "";
    matches.forEach(service => container.appendChild(createCard(service)));
    noResults.hidden = matches.length > 0;
}

["All", "General", "Dental", "Specialist"].forEach(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    button.classList.toggle("active", category === activeCategory);
    button.setAttribute("aria-pressed", category === activeCategory);
    button.addEventListener("click", () => {
        activeCategory = category;
        filterBox.querySelectorAll("button").forEach(b => {
            b.classList.toggle("active", b === button);
            b.setAttribute("aria-pressed", b === button);
        });
        showServices();
    });
    filterBox.appendChild(button);
});

searchInput.addEventListener("input", showServices);
showServices();

// ===== 4. Appointment form =====
const form = document.querySelector("#appointment-form");
const nameInput = document.querySelector("#patient-name");
const phoneInput = document.querySelector("#patient-phone");
const emailInput = document.querySelector("#patient-email");
const dateInput = document.querySelector("#patient-date");
const message = document.querySelector(".form-message");
const appointmentList = document.querySelector("#appointment-list");
const dashboardEmpty = document.querySelector("#dashboard-empty");
const dashboardNote = document.querySelector(".dashboard-note");
const appointmentFilter = document.querySelector("#appointment-filter");
const appointmentStorageKey = "careplus-appointments";

services.forEach(service => serviceSelect.add(new Option(service.name, service.name)));

// Today's date in local time, as YYYY-MM-DD
const now = new Date();
const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
].join("-");
dateInput.min = today;

let appointments = [];
let canPersistAppointments = true;

function renderAppointments() {
    const visibleAppointments = appointments.filter(appointment =>
        appointmentFilter.value === "all" || appointment.status === appointmentFilter.value
    );

    document.querySelector("#total-appointments").textContent = appointments.length;
    document.querySelector("#pending-appointments").textContent =
        appointments.filter(appointment => appointment.status === "Pending").length;
    document.querySelector("#completed-appointments").textContent =
        appointments.filter(appointment => appointment.status === "Completed").length;

    appointmentList.replaceChildren();
    visibleAppointments.forEach(appointment => {
        const row = document.createElement("tr");
        const patientCell = document.createElement("td");
        const contact = document.createElement("small");
        const serviceCell = document.createElement("td");
        const dateCell = document.createElement("td");
        const statusCell = document.createElement("td");
        const statusLabel = document.createElement("span");
        const actionCell = document.createElement("td");
        const action = document.createElement("button");

        patientCell.textContent = appointment.name;
        contact.textContent = `${appointment.email} · ${appointment.phone}`;
        patientCell.appendChild(contact);
        serviceCell.textContent = appointment.service;
        dateCell.textContent = appointment.date;
        statusLabel.className = `status-label ${appointment.status.toLowerCase()}`;
        statusLabel.textContent = appointment.status;
        statusCell.appendChild(statusLabel);
        action.type = "button";
        action.className = "status-action";
        action.dataset.appointmentId = appointment.id;
        action.textContent = appointment.status === "Pending" ? "Mark complete" : "Reopen";
        actionCell.appendChild(action);
        [patientCell, serviceCell, dateCell, statusCell, actionCell].forEach((cell, i) => {
            cell.dataset.label = ["Patient", "Service", "Date", "Status", "Manage"][i];
        });
        action.setAttribute("aria-label", `${action.textContent}: ${appointment.name}`);
        row.append(patientCell, serviceCell, dateCell, statusCell, actionCell);
        appointmentList.appendChild(row);
    });

    dashboardEmpty.hidden = visibleAppointments.length > 0;
    dashboardEmpty.textContent = appointments.length === 0
        ? "No appointment requests yet. New demo requests will appear here."
        : "No requests in this status.";
}

try {
    const savedAppointments = localStorage.getItem(appointmentStorageKey);
    if (savedAppointments) {
        const parsedAppointments = JSON.parse(savedAppointments);
        if (!Array.isArray(parsedAppointments) || parsedAppointments.some(appointment =>
            !appointment || typeof appointment.id !== "string" ||
            typeof appointment.name !== "string" ||
            typeof appointment.phone !== "string" ||
            typeof appointment.email !== "string" ||
            typeof appointment.service !== "string" ||
            typeof appointment.date !== "string" ||
            !["Pending", "Completed"].includes(appointment.status)
        )) {
            throw new Error("Saved appointment data has an unexpected format.");
        }
        appointments = parsedAppointments;
    }
} catch (error) {
    canPersistAppointments = false;
    console.error("Could not load saved CarePlus appointments.", error);
    dashboardNote.textContent = "Saved requests could not be loaded. New requests will be kept for this page only.";
}

function saveAppointments() {
    if (!canPersistAppointments) return false;

    try {
        localStorage.setItem(appointmentStorageKey, JSON.stringify(appointments));
        return true;
    } catch (error) {
        canPersistAppointments = false;
        console.error("Could not save CarePlus appointments.", error);
        dashboardNote.textContent = "Requests are visible for this page only; browser storage is unavailable.";
        return false;
    }
}

appointmentFilter.addEventListener("change", renderAppointments);
appointmentList.addEventListener("click", event => {
    const action = event.target.closest("[data-appointment-id]");
    if (!action) return;

    const appointment = appointments.find(item => item.id === action.dataset.appointmentId);
    if (!appointment) return;

    appointment.status = appointment.status === "Pending" ? "Completed" : "Pending";
    saveAppointments();
    renderAppointments();
    const next = appointmentList.querySelector(`[data-appointment-id="${CSS.escape(appointment.id)}"]`);
    (next || appointmentFilter).focus();
});
renderAppointments();

// One rule for each field: return an error message, or "" if correct
const rules = [
    [nameInput, value => {
        if (!value) return "Name is required.";
        if (!/^(?=(?:.*\p{L}){2})[\p{L}\p{M} .'-]+$/u.test(value)) {
            return "Enter at least 2 letters; use only letters, spaces, apostrophes, periods or hyphens.";
        }
        return "";
    }],
    [phoneInput, value => {
        if (!value) return "Mobile number is required.";
        if (!/^[6-9]\d{9}$/.test(value)) return "Enter 10 digits starting with 6, 7, 8 or 9.";
        return "";
    }],
    [emailInput, value => {
        if (!value) return "Email is required.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter an email like name@example.com.";
        return "";
    }],
    [serviceSelect, value => value ? "" : "Please choose a service."],
    [dateInput, value => {
        if (!value) return "Date is required.";
        if (value < today) return "Choose today or a later date.";
        return "";
    }]
];

function showError(input, text) {
    document.querySelector("#" + input.id + "-error").textContent = text;
    input.setAttribute("aria-invalid", text !== "");
}

// Remove a field's error as soon as the user changes it
rules.forEach(([input]) => {
    ["input", "change"].forEach(eventName => {
        input.addEventListener(eventName, () => {
            showError(input, "");
            message.textContent = "";
            message.className = "form-message";
        });
    });
});

form.addEventListener("submit", event => {
    event.preventDefault(); // stop the page from reloading

    let firstInvalid = null;
    rules.forEach(([input, check]) => {
        const error = check(input.value.trim());
        showError(input, error);
        if (error && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) {
        message.textContent = "Please fix the highlighted fields.";
        message.className = "form-message error";
        firstInvalid.focus();
        return;
    }

    const appointment = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        email: emailInput.value.trim(),
        service: serviceSelect.value,
        date: dateInput.value,
        status: "Pending"
    };
    appointments.unshift(appointment);
    const isSaved = saveAppointments();
    message.textContent = isSaved
        ? `Thank you, ${appointment.name}! Demo request noted for ${appointment.service} on ${appointment.date}.`
        : `Thank you, ${appointment.name}! Your request is shown here for this page only and could not be saved in browser storage.`;
    message.className = isSaved ? "form-message success" : "form-message error";
    form.reset();
    renderAppointments();
});