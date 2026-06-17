// js/simulator.js - Handles IoT Hardware logic, sensor toggles, and gate actuator simulations

let slotsData = [];
let autoRefreshInterval = null;

document.addEventListener("DOMContentLoaded", () => {
    // Initial fetch of slot configurations
    fetchSlots();
    
    // Start automated polling to sync with reservations from customer app
    autoRefreshInterval = setInterval(fetchSlots, 2500);
});

// Fetch all slots from the API
async function fetchSlots() {
    try {
        const response = await fetch("api/slots.php");
        const json = await response.json();
        
        if (json.status === "success") {
            slotsData = json.data;
            renderSensorGrid();
        } else {
            console.error("API error: ", json.message);
        }
    } catch (error) {
        console.error("Failed to connect to slots API:", error);
    }
}

// Render the interactive physical sensor nodes in the HTML grid
function renderSensorGrid() {
    const grid = document.getElementById("sensor-slots-grid");
    if (!grid) return;
    
    grid.innerHTML = "";
    
    if (slotsData.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding: 2rem; color: var(--text-muted);">No slots found. Scale slots in Dashboard.</div>`;
        return;
    }
    
    slotsData.forEach(slot => {
        const card = document.createElement("div");
        card.className = `sensor-node-card ${slot.status}`;
        
        // Icon matching sensor type
        const sensorIcon = slot.sensor_type === "ultrasonic" ? "fa-wave-square" : "fa-bullseye";
        
        // Sensor current state label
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
        
        // Click action toggles physical state
        card.addEventListener("click", () => triggerSensorToggle(slot.id, slot.sensor_value));
        grid.appendChild(card);
    });
}

// Click trigger simulation for sensor nodes
async function triggerSensorToggle(slotId, currentValue) {
    // 0 = vacant (trigger to occupied/1), 1 = occupied (trigger to vacant/0)
    const newValue = currentValue === 1 ? 0 : 1;
    
    try {
        const response = await fetch("api/slots.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "update",
                slot_id: slotId,
                sensor_value: newValue
            })
        });
        
        const json = await response.json();
        if (json.status === "success") {
            const actionText = newValue === 1 ? "Vehicle detected in slot" : "Vehicle departed from slot";
            showToast(`${actionText} ID: ${slotId}`, "success");
            
            // Instantly pull changes to reflect
            fetchSlots();
        } else {
            showToast(`Error: ${json.message}`, "error");
        }
    } catch (error) {
        showToast("Network connection error, toggle failed.", "error");
    }
}

// Fill sample reservation code or cards for user testing
function fillTestIdentifier(val) {
    const input = document.getElementById("identifier-input");
    if (input) {
        if (val === 'QR-DEMO') {
            // Check if there is an active reservation QR code, otherwise use a placeholder
            fetchActiveReservationQR().then(qr => {
                input.value = qr || "QR-RESERVE-SAMPLE";
            });
        } else {
            input.value = val;
        }
    }
}

// Local helper to grab any active QR reservation to help demoing
async function fetchActiveReservationQR() {
    try {
        const res = await fetch("api/bookings.php");
        const json = await res.json();
        if (json.status === "success" && json.data.length > 0) {
            // Filter reserved bookings
            const activeRes = json.data.find(b => b.status === "reserved");
            if (activeRes) return activeRes.qr_code;
        }
    } catch(e) {}
    return null;
}

// Simulate Gate scans for Entry and Exit terminals
async function simulateGateScan(gateType) {
    const input = document.getElementById("identifier-input");
    if (!input || !input.value.trim()) {
        showToast("Please enter a QR code or RFID tag first.", "info");
        return;
    }
    
    const identifier = input.value.trim();
    const isQR = identifier.startsWith("QR-");
    const scanType = isQR ? "qr" : "rfid";
    
    // Update LCD Screen loading status
    updateLCD("PROCESSING CODE", "PLEASE WAIT...");
    
    try {
        const response = await fetch("api/gate.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                gate_type: gateType,
                scan_type: scanType,
                identifier: identifier
            })
        });
        
        const json = await response.json();
        
        if (json.status === "success") {
            // Update physical LCD lines from server response
            updateLCD(json.lcd[0], json.lcd[1]);
            
            // Actuate Servo motor boom gate
            actuateGate(true);
            showToast(json.message, "success");
            
            // Clear entry input on success
            input.value = "";
            
            // Sync database slots display
            fetchSlots();
        } else {
            updateLCD(json.lcd[0], json.lcd[1]);
            showToast(json.message, "error");
            actuateGate(false); // keep closed
        }
        
    } catch (error) {
        updateLCD("SERVER OFFLINE", "GATE COMM ERROR");
        showToast("Gateway connection timed out.", "error");
    }
}

// Animate boom arm using classes
function actuateGate(open) {
    const gateVisual = document.getElementById("servo-gate-visual");
    if (!gateVisual) return;
    
    if (open) {
        gateVisual.classList.add("open");
        
        // Auto-close gate barrier after 5 seconds
        setTimeout(() => {
            gateVisual.classList.remove("open");
            updateLCD("SMART PARK SYSTEM", "WELCOME - RFID/QR");
        }, 5000);
    } else {
        gateVisual.classList.remove("open");
    }
}

// Update LCD screen text lines
function updateLCD(line1, line2) {
    const l1 = document.getElementById("lcd-line1");
    const l2 = document.getElementById("lcd-line2");
    if (l1) l1.textContent = padLCDString(line1);
    if (l2) l2.textContent = padLCDString(line2);
}

// Helper to pad LCD screen lines to 16 characters max
function padLCDString(str) {
    str = String(str).toUpperCase();
    if (str.length > 16) return str.substring(0, 16);
    return str.padEnd(16, " ");
}

// Show Toast messages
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
