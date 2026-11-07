
const API_URL = "http://127.0.0.1:5000";

// DOM elements
const analyzerForm = document.getElementById("analyzerForm");
const messageInput = document.getElementById("messageInput");
const analyzeBtn = document.getElementById("analyzeBtn");

const resultBox = document.getElementById("resultBox");
const predictionBadge = document.getElementById("predictionBadge");
const riskScore = document.getElementById("riskScore");
const riskBarFill = document.getElementById("riskBarFill");
const resultExplanation = document.getElementById("resultExplanation");

const errorMessage = document.getElementById("errorMessage");
const charCount = document.getElementById("charCount");

const analyzerPageInput = document.getElementById("analyzerPageInput");
const analyzerPageBtn = document.getElementById("analyzerPageBtn");
const analyzerPageResult = document.getElementById("analyzerPageResult");
const analyzerPagePrediction = document.getElementById("analyzerPagePrediction");
const analyzerPageScore = document.getElementById("analyzerPageScore");
const analyzerPageExplanation = document.getElementById("analyzerPageExplanation");
const analyzerPageError = document.getElementById("analyzerPageError");

const recentScans = document.getElementById("recentScans");
const allScans = document.getElementById("allScans");

const totalScans = document.getElementById("totalScans");
const scamCount = document.getElementById("scamCount");
const legitimateCount = document.getElementById("legitimateCount");
const averageRisk = document.getElementById("averageRisk");

const historySearch = document.getElementById("historySearch");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

// Load saved history
let scanHistory = JSON.parse(
    localStorage.getItem("fraudShieldHistory") || "[]"
);

// Save history
function saveHistory() {
    localStorage.setItem(
        "fraudShieldHistory",
        JSON.stringify(scanHistory)
    );
}

// Character counter
if (messageInput) {
    messageInput.addEventListener("input", () => {
        charCount.textContent =
            `${messageInput.value.length} / 5000 characters`;
    });
}

// Backend connection status
async function checkBackend() {
    const status = document.getElementById("backendStatus");
    const dot = document.getElementById("statusDot");

    if (!status || !dot) return;

    try {
        const response = await fetch(API_URL, {
            method: "GET"
        });

        if (!response.ok) {
            throw new Error("Backend unavailable");
        }

        status.textContent = "Backend Connected";
        dot.className = "status-dot online";

    } catch (error) {
        status.textContent = "Backend Offline";
        dot.className = "status-dot offline";
    }
}

// Get prediction from trained ML model
async function analyzeMessage(message) {

    const response = await fetch(`${API_URL}/api/predict`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            message: message
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.message || "Analysis failed");
    }

    if (
        !data.prediction ||
        data.scam_score === undefined ||
        data.explanation === undefined
    ) {
        throw new Error("Invalid response received from the server.");
    }

    return data;
}

// Display dashboard analysis result
function displayResult(data) {

    const prediction = String(data.prediction).toLowerCase();
    const score = Math.min(
        100,
        Math.max(0, Number(data.scam_score))
    );

    resultBox.hidden = false;
    errorMessage.hidden = true;

    if (prediction === "scam") {
        predictionBadge.textContent = "SCAM DETECTED";
        predictionBadge.className = "scam";
        riskBarFill.style.background = "#f06472";
    } else {
        predictionBadge.textContent = "LEGITIMATE";
        predictionBadge.className = "legitimate";
        riskBarFill.style.background = "#22c58b";
    }

    riskScore.textContent = `${score.toFixed(2)}%`;
    riskBarFill.style.width = `${score}%`;

    resultExplanation.textContent = data.explanation;
}

// Save a scan to history
function addToHistory(message, data) {

    scanHistory.unshift({
        message: message,
        prediction: data.prediction,
        scam_score: Number(data.scam_score),
        explanation: data.explanation,
        date: new Date().toLocaleString()
    });

    // Keep the latest 100 scans
    scanHistory = scanHistory.slice(0, 100);

    saveHistory();
    updateDashboard();
    renderHistory();
}

// Safely create table cells
function createCell(text, className = "") {
    const cell = document.createElement("td");
    cell.textContent = text;

    if (className) {
        cell.className = className;
    }

    return cell;
}

// Create a scan table row
function createScanRow(scan) {

    const row = document.createElement("tr");

    row.appendChild(
        createCell(
            scan.message.length > 65
                ? scan.message.substring(0, 65) + "..."
                : scan.message
        )
    );

    const predictionCell = createCell("");
    const tag = document.createElement("span");

    const isScam =
        String(scan.prediction).toLowerCase() === "scam";

    tag.className = `prediction-tag ${
        isScam ? "scam" : "legitimate"
    }`;

    tag.textContent = scan.prediction;

    predictionCell.appendChild(tag);
    row.appendChild(predictionCell);

    row.appendChild(
        createCell(`${Number(scan.scam_score).toFixed(2)}%`)
    );

    row.appendChild(createCell(scan.date));

    return row;
}

// Update recent scans
function renderRecentScans() {

    if (!recentScans) return;

    recentScans.replaceChildren();

    if (scanHistory.length === 0) {
        recentScans.innerHTML =
            '<tr><td colspan="4">No scans available yet.</td></tr>';
        return;
    }

    scanHistory.slice(0, 5).forEach(scan => {
        recentScans.appendChild(createScanRow(scan));
    });
}

// Update scan history table
function renderHistory() {

    if (!allScans) return;

    allScans.replaceChildren();

    const searchText = historySearch
        ? historySearch.value.toLowerCase()
        : "";

    const filteredHistory = scanHistory.filter(scan =>
        scan.message.toLowerCase().includes(searchText) ||
        scan.prediction.toLowerCase().includes(searchText)
    );

    if (filteredHistory.length === 0) {
        allScans.innerHTML =
            '<tr><td colspan="4">No matching scan records found.</td></tr>';
        return;
    }

    filteredHistory.forEach(scan => {
        allScans.appendChild(createScanRow(scan));
    });
}

// Update dashboard statistics
function updateDashboard() {

    const total = scanHistory.length;

    const scams = scanHistory.filter(
        scan => String(scan.prediction).toLowerCase() === "scam"
    ).length;

    const legitimate = total - scams;

    const average = total > 0
        ? scanHistory.reduce(
            (sum, scan) => sum + Number(scan.scam_score),
            0
        ) / total
        : 0;

    if (totalScans) totalScans.textContent = total;
    if (scamCount) scamCount.textContent = scams;
    if (legitimateCount) legitimateCount.textContent = legitimate;

    if (averageRisk) {
        averageRisk.textContent = `${average.toFixed(1)}%`;
    }

    renderRecentScans();
}

// Handle dashboard analyzer form
if (analyzerForm) {

    analyzerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const message = messageInput.value.trim();

        if (!message) {
            errorMessage.textContent = "Please enter a message.";
            errorMessage.hidden = false;
            return;
        }

        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing...";

        resultBox.hidden = true;
        errorMessage.hidden = true;

        try {

            const data = await analyzeMessage(message);

            displayResult(data);
            addToHistory(message, data);

        } catch (error) {

            errorMessage.textContent =
                error.message || "Unable to analyze the message.";

            errorMessage.hidden = false;

        } finally {

            analyzeBtn.disabled = false;
            analyzeBtn.textContent = "Analyze Message →";
        }
    });
}

// Handle second analyzer section
if (analyzerPageBtn) {

    analyzerPageBtn.addEventListener("click", async () => {

        const message = analyzerPageInput.value.trim();

        if (!message) {
            analyzerPageError.textContent = "Please enter a message.";
            analyzerPageError.hidden = false;
            return;
        }

        analyzerPageBtn.disabled = true;
        analyzerPageBtn.textContent = "Analyzing...";

        analyzerPageResult.hidden = true;
        analyzerPageError.hidden = true;

        try {

            const data = await analyzeMessage(message);

            const score = Number(data.scam_score);
            const isScam =
                String(data.prediction).toLowerCase() === "scam";

            analyzerPagePrediction.textContent = data.prediction;
            analyzerPageScore.textContent = `${score.toFixed(2)}%`;
            analyzerPageExplanation.textContent = data.explanation;

            analyzerPagePrediction.style.color =
                isScam ? "#f06472" : "#22c58b";

            analyzerPageResult.hidden = false;

            addToHistory(message, data);

        } catch (error) {

            analyzerPageError.textContent =
                error.message || "Unable to analyze the message.";

            analyzerPageError.hidden = false;

        } finally {

            analyzerPageBtn.disabled = false;
            analyzerPageBtn.textContent = "Analyze Message →";
        }
    });
}

// Sidebar navigation
document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        const pageId = link.dataset.page;
        showPage(pageId);
    });
});

// Navigate to a page
function showPage(pageId) {

    const target = document.getElementById(pageId);

    if (!target || !target.classList.contains("page")) return;

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    target.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageId
        );
    });

    const pageName = document.getElementById("pageName");
    const pageTitle = document.getElementById("pageTitle");

    if (pageName) {
        pageName.textContent =
            pageId.charAt(0).toUpperCase() + pageId.slice(1);
    }

    if (pageTitle) {
        pageTitle.textContent = {
            dashboard: "Dashboard Overview",
            analyzer: "Message Analyzer",
            history: "Scan History",
            about: "About FraudShield"
        }[pageId] || "FraudShield";
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Buttons that navigate to another page
document.querySelectorAll("[data-go]").forEach(button => {

    button.addEventListener("click", () => {
        showPage(button.dataset.go);
    });
});

// Search history
if (historySearch) {
    historySearch.addEventListener("input", renderHistory);
}

// Export scan history as CSV
if (exportCsvBtn) {

    exportCsvBtn.addEventListener("click", () => {

        if (scanHistory.length === 0) {
            alert("There is no scan history to export.");
            return;
        }

        const escapeCsv = value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`;

        const headers = [
            "Message",
            "Prediction",
            "Scam Score",
            "Explanation",
            "Date"
        ];

        const rows = scanHistory.map(scan => [
            scan.message,
            scan.prediction,
            scan.scam_score,
            scan.explanation,
            scan.date
        ]);

        const csv = [
            headers.map(escapeCsv).join(","),
            ...rows.map(row => row.map(escapeCsv).join(","))
        ].join("\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "FraudShield_Scan_History.csv";
        link.click();

        URL.revokeObjectURL(url);
    });
}

// Clear scan history
if (clearHistoryBtn) {

    clearHistoryBtn.addEventListener("click", () => {

        if (scanHistory.length === 0) {
            alert("Scan history is already empty.");
            return;
        }

        const confirmed = confirm(
            "Are you sure you want to clear all scan history?"
        );

        if (confirmed) {
            scanHistory = [];
            saveHistory();
            updateDashboard();
            renderHistory();
        }
    });
}

// Initialize application
function initializeApp() {
    updateDashboard();
    renderHistory();
    checkBackend();
}

initializeApp();
