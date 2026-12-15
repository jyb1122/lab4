const requestForm = document.getElementById("requestForm");
const requestList = document.getElementById("requestList");
const message = document.getElementById("message");
const searchBox = document.getElementById("searchBox");
const statusFilter = document.getElementById("statusFilter");
const detailsCard = document.getElementById("detailsCard");
const detailsList = document.getElementById("details");
const detailStatus = document.getElementById("detailStatus");
const closeDetails = document.getElementById("closeDetails");
const weatherEl = document.getElementById("weather");
const STORAGE_KEY = "studentHelpDeskRequests";
let selectedReference = null;

function getRequests() {
try {
const savedData = localStorage.getItem(STORAGE_KEY);
const requests = savedData ? JSON.parse(savedData) : [];
return Array.isArray(requests) ? requests : [];
} catch (error) {
console.error("Unable to read saved requests:", error);
return [];
}
}

function saveRequests(requests) {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
return true;
} catch (error) {
console.error("Unable to save requests:", error);
return false;
}
}

function generateReferenceNumber() {
return "SH-" + Date.now().toString(36).toUpperCase()
+ "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function formatDate(isoString) {
const date = new Date(isoString);
return isNaN(date) ? "Unknown" : date.toLocaleString();
}

function displayRequests() {
const requests = getRequests();
const term = searchBox.value.trim().toLowerCase();
const status = statusFilter.value;

const visible = requests.filter(function(request) {
const matchesSearch = !term
|| String(request.reference).toLowerCase().includes(term)
|| String(request.category).toLowerCase().includes(term);
const matchesStatus = status === "All" || request.status === status;
return matchesSearch && matchesStatus;
});

requestList.replaceChildren();

if (visible.length === 0) {
const row = document.createElement("tr");
const cell = document.createElement("td");
cell.colSpan = 5;
cell.textContent = requests.length === 0
? "No requests have been submitted yet."
: "No requests match your search or filter.";
row.appendChild(cell);
requestList.appendChild(row);
return;
}

visible.forEach(function(request) {
const row = document.createElement("tr");
row.className = "clickable";
if (request.reference === selectedReference) {
row.classList.add("selected");
}
row.tabIndex = 0;
row.addEventListener("click", function() {
showDetails(request.reference);
});
row.addEventListener("keydown", function(event) {
if (event.key === "Enter" || event.key === " ") {
event.preventDefault();
showDetails(request.reference);
}
});
const values = [
request.reference,
request.studentName,
request.category,
request.priority,
request.status
];
values.forEach(function(value) {
const cell = document.createElement("td");
cell.textContent = value;
row.appendChild(cell);
});
requestList.appendChild(row);
});
}

function showDetails(reference) {
const request = getRequests().find(function(item) {
return item.reference === reference;
});
if (!request) {
return;
}
selectedReference = reference;
detailsList.replaceChildren();
const fields = [
["Reference No.", request.reference],
["Student", request.studentName],
["Category", request.category],
["Priority", request.priority],
["Location", request.location],
["Description", request.description],
["Status", request.status],
["Submitted", formatDate(request.submittedAt)]
];
fields.forEach(function(pair) {
const dt = document.createElement("dt");
const dd = document.createElement("dd");
dt.textContent = pair[0];
dd.textContent = pair[1];
detailsList.appendChild(dt);
detailsList.appendChild(dd);
});
detailStatus.value = request.status;
detailsCard.hidden = false;
displayRequests();
detailsCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

detailStatus.addEventListener("change", function() {
const requests = getRequests();
const request = requests.find(function(item) {
return item.reference === selectedReference;
});
if (!request) {
return;
}
request.status = detailStatus.value;
if (!saveRequests(requests)) {
message.textContent = "Unable to update the status. Check browser storage settings.";
return;
}
showDetails(selectedReference);
});

closeDetails.addEventListener("click", function() {
selectedReference = null;
detailsCard.hidden = true;
displayRequests();
});

searchBox.addEventListener("input", displayRequests);
statusFilter.addEventListener("change", displayRequests);

requestForm.addEventListener("submit", function(event) {
event.preventDefault();
const studentName = document.getElementById("studentName").value.trim();
const category = document.getElementById("category").value;
const priority = document.getElementById("priority").value;
const location = document.getElementById("location").value.trim();
const description = document.getElementById("description").value.trim();

if (!studentName || !category || !priority ||
!location || !description) {
message.textContent = "Please complete all required fields.";
return;
}

const request = {
reference: generateReferenceNumber(),
studentName: studentName,
category: category,
priority: priority,
location: location,
description: description,
status: "Pending",
submittedAt: new Date().toISOString()
};

const requests = getRequests();
requests.unshift(request);
if (!saveRequests(requests)) {
message.textContent =
"Unable to save the request. Check browser storage settings.";
return;
}

message.textContent =
"Request submitted successfully! Reference number: "
+ request.reference;
requestForm.reset();
// reset() clears the message via the reset listener, so set it again.
message.textContent =
"Request submitted successfully! Reference number: "
+ request.reference;
displayRequests();
});

requestForm.addEventListener("reset", function() {
message.textContent = "";
});

/* ---- API enhancement: Open-Meteo weather (free, no API key) ---- */
const WEATHER_CODES = {
0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle",
55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail"
};

function loadWeather() {
// Valencia City, Bukidnon, Philippines
const url = "https://api.open-meteo.com/v1/forecast"
+ "?latitude=7.9064&longitude=125.0940&current_weather=true";
fetch(url)
.then(function(response) {
if (!response.ok) {
throw new Error("HTTP " + response.status);
}
return response.json();
})
.then(function(data) {
const w = data.current_weather;
const text = WEATHER_CODES[w.weathercode] || "Weather available";
weatherEl.textContent = "Campus weather (Valencia City): "
+ w.temperature + "°C, " + text;
})
.catch(function(error) {
console.error("Weather API unavailable:", error);
weatherEl.textContent = "Campus weather unavailable (offline).";
});
}

displayRequests();
loadWeather();
