// js/simulator_static.js - LocalStorage controller for static simulator.html hardware panel

let slotsData = [];
let autoRefreshInterval = null;

document.addEventListener("DOMContentLoaded", () => {
    // Sync slots initially
    fetchSlotsStatic();
    
    // Polling sync loop every 2 seconds
    autoRefreshInterval = setInterval(fetchSlotsStatic, 2000);
});

// Fetch slots from LocalStorage DB
function fetchSlotsStatic() {
    slotsData = getStaticSlots();
    renderSensorGrid();
}

// Render dynamic hardware sensor nodes
function renderSensorGrid() {
    const grid = document.getElementById("sensor-slots-grid");
    if (!grid) return;
    
    grid.innerHTML = "";
    
    if (slotsData.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding: 2rem; color: var(--text-muted);">No slots found. Resize slots inside Dashboard.</div>`;
        return;
    }
    
    slotsData.forEach(slot => {
        const card = document.createElement("div");
        card.className = `sensor-node-card ${slot.status}`;
        
        const sensorIcon = slot.sensor_type === "ultrasonic" ? "fa-wave-square" : "fa-bullseye";
        const toggleLabel = slot.sensor_value === 1 ? "OBJECT DETECTED" : "CLEAR";
        const indicatorColor = slot.status === "occupied" ? "var(--occupied)" : (slot.status === "reserved" ? "var(--reserved)" : "var(--vacant)");
        
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; width:100%; font-size:0.75rem; color: var(--text-muted);">
                <span>Slot ${slot.name}</span>
                <span>F${slot.floor}</span>
            </div>
            
            <i class="fa-solid ${sensorIcon} sensor-icon" style="color: ${indicatorColor}"></i>
            
            <div style="font-size:0.65rem; color: var(--text-muted); text-transform:uppercase;">
                ${slot.sensor_type} Node
            </div>
            
            <div class="sensor-toggle-switch">
                ${toggleLabel}
            </div>
            
            <span style="font-size: 0.65rem; color: var(--text-muted);">
                Click to Trigger
            </span>
        `;
        
        card.addEventListener("click", () => triggerSensorToggleStatic(slot.id, slot.sensor_value));
        grid.appendChild(card);
    });
}

// Toggle slot sensor presence value
function triggerSensorToggleStatic(slotId, currentValue) {
    const newValue = currentValue === 1 ? 0 : 1;
    const res = staticUpdateSlotSensor(slotId, newValue);
    
    if (res.status === "success") {
        const actionText = newValue === 1 ? "Vehicle detected in slot" : "Vehicle departed from slot";
        showToast(`${actionText} ID: ${slotId}`, "success");
        fetchSlotsStatic();
    } else {
        showToast(`Error: ${res.message}`, "error");
    }
}

// Fill sample QR pass code
function fillTestIdentifier(val) {
    const input = document.getElementById("identifier-input");
    if (input) {
        if (val === 'QR-DEMO') {
            const bookings = getStaticBookings();
            const activeRes = bookings.find(b => b.status === "reserved");
            input.value = activeRes ? activeRes.qr_code : "QR-SAMPLE-12345";
        } else {
            input.value = val;
        }
    }
}

// Process Entry/Exit check-in/checkout scans at gate
function simulateGateScan(gateType) {
    const input = document.getElementById("identifier-input");
    if (!input || !input.value.trim()) {
        showToast("Please enter a QR code or license plate tag first.", "info");
        return;
    }
    
    const identifier = input.value.trim();
    updateLCD("PROCESSING CODE", "PLEASE WAIT...");
    
    setTimeout(() => {
        const res = staticGateScan(gateType, identifier);
        
        if (res.status === "success") {
            updateLCD(res.lcd[0], res.lcd[1]);
            actuateGate(true);
            showToast(res.message, "success");
            input.value = "";
            fetchSlotsStatic();
        } else {
            updateLCD(res.lcd[0], res.lcd[1]);
            showToast(res.message, "error");
            actuateGate(false);
        }
    }, 800);
}

// Actuate virtual servo boom arm gate
function actuateGate(open) {
    const gateVisual = document.getElementById("servo-gate-visual");
    if (!gateVisual) return;
    
    if (open) {
        gateVisual.classList.add("open");
        
        setTimeout(() => {
            gateVisual.classList.remove("open");
            updateLCD("SMART PARK SYSTEM", "WELCOME - RFID/QR");
        }, 5000);
    } else {
        gateVisual.classList.remove("open");
    }
}

// Write line characters to LCD screen
function updateLCD(line1, line2) {
    const l1 = document.getElementById("lcd-line1");
    const l2 = document.getElementById("lcd-line2");
    if (l1) l1.textContent = padLCDString(line1);
    if (l2) l2.textContent = padLCDString(line2);
}

// Pad helper
function padLCDString(str) {
    str = String(str).toUpperCase();
    if (str.length > 16) return str.substring(0, 16);
    return str.padEnd(16, " ");
}

// Toast logs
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
