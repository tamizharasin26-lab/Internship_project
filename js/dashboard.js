// js/dashboard.js - Handles Cloud Analytics Dashboard metrics updates and Chart.js renderings

let dashboardRefreshInterval = null;
let occupancyChartInstance = null;
let revenueChartInstance = null;

document.addEventListener("DOMContentLoaded", () => {
    // Initial fetch
    syncDashboardData();
    
    // Set polling to refresh every 2.5s to keep live feed updating
    dashboardRefreshInterval = setInterval(syncDashboardData, 2500);
});

// Primary coordinator to sync all metrics from APIs
async function syncDashboardData() {
    try {
        // Fetch summary metrics & charts
        const response = await fetch("api/analytics.php");
        const json = await response.json();
        
        if (json.status === "success") {
            updateStatsUI(json.summary);
            renderGateLogs(json.logs);
            renderCharts(json.charts);
        }
        
        // Fetch detailed slots grid
        const slotsResponse = await fetch("api/slots.php");
        const slotsJson = await slotsResponse.json();
        
        if (slotsJson.status === "success") {
            renderAdminSlotGrid(slotsJson.data);
        }

    } catch (error) {
        console.error("Dashboard Sync: Network error", error);
    }
}

// Update basic stats card text contents
function updateStatsUI(summary) {
    document.getElementById("stat-occupancy-rate").textContent = `${summary.occupancy_rate}%`;
    document.getElementById("stat-total-revenue").textContent = `$${parseFloat(summary.total_revenue).toFixed(2)}`;
    document.getElementById("stat-total-bookings").textContent = summary.total_bookings;
    document.getElementById("stat-available-slots").textContent = `${summary.vacant_slots} / ${summary.total_slots}`;
    
    // Pre-populate input scale value if it's currently matching database
    const scaleInput = document.getElementById("slots-scale-input");
    if (scaleInput && !scaleInput.dataset.focused) {
        scaleInput.value = summary.total_slots;
    }
}

// Render the grid of parking slots in administration page
function renderAdminSlotGrid(slots) {
    const grid = document.getElementById("admin-slots-grid");
    if (!grid) return;
    
    grid.innerHTML = "";
    
    if (slots.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding: 2rem; color: var(--text-muted);">No slots found. Use the scalability panel to generate.</div>`;
        return;
    }
    
    slots.forEach(slot => {
        const card = document.createElement("div");
        card.className = `parking-slot-card ${slot.status}`;
        
        // Dynamic labels based on occupancy
        let statusLabel = "VACANT";
        if (slot.status === "occupied") statusLabel = "OCCUPIED";
        if (slot.status === "reserved") statusLabel = "RESERVED";
        
        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; width:100%;">
                <span class="slot-type-badge">${slot.sensor_type}</span>
                <span class="slot-led"></span>
            </div>
            
            <div class="slot-name">${slot.name}</div>
            
            <div style="display: flex; flex-direction: column; align-items: center; gap: 0.1rem; width: 100%;">
                <span style="font-size:0.65rem; color: var(--text-muted); font-weight:600;">FLOOR ${slot.floor}</span>
                <span class="slot-sensor-val">${statusLabel}</span>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

// Populates recent entry/exit verification logs
function renderGateLogs(logs) {
    const tbody = document.getElementById("gate-logs-table-body");
    if (!tbody) return;
    
    if (logs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 2rem;">No logs recorded yet.</td></tr>`;
        return;
    }
    
    tbody.innerHTML = "";
    logs.forEach(log => {
        const row = document.createElement("tr");
        
        // Format date/time
        const timeStr = log.timestamp ? log.timestamp.substring(11, 19) : "";
        const terminalName = log.gate_type === "entry" ? "Entry Gate" : "Exit Gate";
        const authStatus = log.status === "success" ? "GRANTED" : "DENIED";
        const authClass = log.status === "success" ? "success" : "denied";
        const icon = log.gate_type === "entry" ? "fa-circle-right" : "fa-circle-left";
        
        row.innerHTML = `
            <td>${timeStr}</td>
            <td><i class="fa-solid ${icon} text-secondary" style="margin-right:4px;"></i> ${terminalName}</td>
            <td style="font-family: monospace; font-weight:bold;">${log.identifier}</td>
            <td><span class="status-pill ${authClass}">${authStatus}</span></td>
        `;
        tbody.appendChild(row);
    });
}

// Adjust virtual slots scale inputs (+ or - buttons)
function adjustSlotLimit(offset) {
    const input = document.getElementById("slots-scale-input");
    if (!input) return;
    
    // Set attribute to prevent polling updates from overwriting user choice
    input.dataset.focused = "true";
    
    let val = parseInt(input.value) + offset;
    if (val < 8) val = 8;
    if (val > 120) val = 120;
    input.value = val;
}

// Apply new slots resizing in backend SQLite DB
async function applySlotScaling() {
    const input = document.getElementById("slots-scale-input");
    if (!input) return;
    
    const targetCount = parseInt(input.value);
    
    showToast(`Scaling parking structure to ${targetCount} slots...`, "info");
    
    try {
        const response = await fetch("api/slots.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "resize",
                count: targetCount
            })
        });
        
        const json = await response.json();
        
        if (json.status === "success") {
            showToast(json.message, "success");
            
            // Release lock and re-sync
            delete input.dataset.focused;
            syncDashboardData();
        } else {
            showToast(`Scale Error: ${json.message}`, "error");
        }
        
    } catch (error) {
        showToast("Failed to connect to resizing service.", "error");
    }
}

// Render Chart.js dashboards
function renderCharts(chartData) {
    // 1. Occupancy Chart
    const ctxOcc = document.getElementById("occupancyChart");
    if (ctxOcc) {
        const dataOcc = chartData.occupancy;
        
        if (occupancyChartInstance) {
            // Update labels and dataset
            occupancyChartInstance.data.labels = dataOcc.labels;
            occupancyChartInstance.data.datasets[0].data = dataOcc.data;
            occupancyChartInstance.update('none'); // Update without animation to look smooth
        } else {
            occupancyChartInstance = new Chart(ctxOcc, {
                type: 'line',
                data: {
                    labels: dataOcc.labels,
                    datasets: [{
                        label: 'Active Vehicles',
                        data: dataOcc.data,
                        borderColor: '#6366f1',
                        backgroundColor: 'rgba(99, 102, 241, 0.15)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#818cf8',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: '#6366f1'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            grid: { color: 'rgba(255,255,255,0.05)' },
                            ticks: { color: '#94a3b8', font: { family: 'Inter' }, stepSize: 1 },
                            beginAtZero: true
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: '#94a3b8', font: { family: 'Inter' } }
                        }
                    }
                }
            });
        }
    }

    // 2. Revenue Chart
    const ctxRev = document.getElementById("revenueChart");
    if (ctxRev) {
        const dataRev = chartData.revenue;
        
        if (revenueChartInstance) {
            revenueChartInstance.data.labels = dataRev.labels;
            revenueChartInstance.data.datasets[0].data = dataRev.data;
            revenueChartInstance.update('none');
        } else {
            revenueChartInstance = new Chart(ctxRev, {
                type: 'bar',
                data: {
                    labels: dataRev.labels,
                    datasets: [{
                        label: 'Revenue ($)',
                        data: dataRev.data,
                        backgroundColor: 'rgba(6, 182, 212, 0.4)',
                        borderColor: '#06b6d4',
                        borderWidth: 2,
                        borderRadius: 6,
                        hoverBackgroundColor: 'rgba(6, 182, 212, 0.7)'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            grid: { color: 'rgba(255,255,255,0.05)' },
                            ticks: { 
                                color: '#94a3b8', 
                                font: { family: 'Inter' },
                                callback: function(value) { return '$' + value; }
                            },
                            beginAtZero: true
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: '#94a3b8', font: { family: 'Inter' } }
                        }
                    }
                }
            });
        }
    }
}

// Show Toast cues
function showToast(text, type = 'info') {
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toast-text');
    if (!toast || !toastText) return;
    
    toastText.textContent = text;
    
    toast.className = 'toast-msg show ' + type;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}
