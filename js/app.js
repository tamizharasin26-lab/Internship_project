// js/app.js - Customer Mobile App logic, pathfinding, and QR ticket management

let slotsData = [];
let activeBooking = null;
let currentFloor = 1;
let selectedSlotId = null;
let selectedSlotName = "";
let licensePlate = "TN-01-AB-1234";
let mobileRefreshInterval = null;

document.addEventListener("DOMContentLoaded", () => {
    // Sync Phone clock
    updatePhoneTime();
    setInterval(updatePhoneTime, 60000);
    
    // Load registered license plate
    const savedPlate = localStorage.getItem("smartpark_license");
    const plateInput = document.getElementById("app-license-plate");
    if (savedPlate && plateInput) {
        licensePlate = savedPlate;
        plateInput.value = savedPlate;
    }
    
    // Plate input listener
    if (plateInput) {
        plateInput.addEventListener("input", (e) => {
            licensePlate = e.target.value.trim().toUpperCase();
            localStorage.setItem("smartpark_license", licensePlate);
            checkActiveBooking();
        });
    }

    // Initial data synchronization
    fetchAppSlots();
    checkActiveBooking();

    // Start background sync
    mobileRefreshInterval = setInterval(() => {
        fetchAppSlots();
        // Only poll active booking if we are on the ticket tab to save resources
        const ticketTab = document.getElementById("tab-content-ticket");
        if (ticketTab && ticketTab.classList.contains("active")) {
            checkActiveBooking();
        }
    }, 3000);
});

// Update Simulated Clock in Phone Status Bar
function updatePhoneTime() {
    const timeSpan = document.getElementById("phone-time");
    if (timeSpan) {
        const now = new Date();
        let hours = now.getHours();
        let minutes = now.getMinutes();
        hours = hours < 10 ? '0' + hours : hours;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        timeSpan.textContent = `${hours}:${minutes}`;
    }
}

// Fetch slot metrics
async function fetchAppSlots() {
    try {
        const response = await fetch("api/slots.php");
        const json = await response.json();
        
        if (json.status === "success") {
            slotsData = json.data;
            renderAppSlots();
        }
    } catch (e) {
        console.error("Mobile App: Slots fetching failed.", e);
    }
}

// Fetch active parking reservation matching license plate
async function checkActiveBooking() {
    if (!licensePlate) return;
    
    try {
        const response = await fetch(`api/bookings.php?license_plate=${encodeURIComponent(licensePlate)}`);
        const json = await response.json();
        
        if (json.status === "success") {
            activeBooking = json.data;
            
            // If the user has an active booking, hide registration card to clean UI
            const profileCard = document.getElementById("profile-card");
            if (activeBooking && profileCard) {
                profileCard.style.display = "none";
            } else if (profileCard) {
                profileCard.style.display = "block";
            }
            
            // Refresh current tab content to reflect booking changes
            const ticketTab = document.getElementById("tab-content-ticket");
            if (ticketTab && ticketTab.classList.contains("active")) {
                renderActiveTicket();
            }
        }
    } catch (e) {
        console.error("Mobile App: Active booking check failed.", e);
    }
}

// Switch app view floors
function switchAppFloor(floorNum) {
    currentFloor = floorNum;
    
    document.getElementById("btn-floor1").classList.toggle("active", floorNum === 1);
    document.getElementById("btn-floor1").style.borderColor = floorNum === 1 ? "var(--primary)" : "var(--border-glass)";
    
    document.getElementById("btn-floor2").classList.toggle("active", floorNum === 2);
    document.getElementById("btn-floor2").style.borderColor = floorNum === 2 ? "var(--primary)" : "var(--border-glass)";
    
    renderAppSlots();
}

// Switch between Mobile App Screens Tabs
function switchAppTab(tabName) {
    // Deactivate all nav buttons
    document.querySelectorAll(".phone-nav-btn").forEach(btn => btn.classList.remove("active"));
    // Deactivate all tab layouts
    document.querySelectorAll(".tab-content").forEach(tab => tab.classList.remove("active"));
    
    // Set active states
    document.getElementById(`nav-${tabName}`).classList.add("active");
    document.getElementById(`tab-content-${tabName}`).classList.add("active");
    
    if (tabName === "ticket") {
        checkActiveBooking().then(() => renderActiveTicket());
    } else if (tabName === "history") {
        fetchHistoryLogs();
    }
}

// Render dynamic clickable slot grid for mobile view
function renderAppSlots() {
    const container = document.getElementById("app-slots-container");
    if (!container) return;
    
    container.innerHTML = "";
    
    // Filter slots for selected floor
    const floorSlots = slotsData.filter(slot => parseInt(slot.floor) === currentFloor);
    
    if (floorSlots.length === 0) {
        container.innerHTML = `<div style="grid-column: 1/-1; text-align:center; font-size:0.8rem; color:var(--text-muted); padding:1rem;">No slots configured for Floor ${currentFloor}</div>`;
        return;
    }
    
    floorSlots.forEach(slot => {
        const btn = document.createElement("div");
        btn.className = `app-slot-btn ${slot.status}`;
        
        // Highlight if currently selected by client
        if (selectedSlotId === slot.id) {
            btn.classList.add("selected");
        }
        
        btn.textContent = slot.name;
        
        // Clicks only trigger reservation setup on vacant slots
        if (slot.status === "vacant") {
            btn.addEventListener("click", () => {
                // Toggle selection
                if (selectedSlotId === slot.id) {
                    selectedSlotId = null;
                    selectedSlotName = "";
                    document.getElementById("booking-actions-card").style.display = "none";
                } else {
                    selectedSlotId = slot.id;
                    selectedSlotName = slot.name;
                    document.getElementById("selected-slot-name").textContent = slot.name;
                    document.getElementById("booking-actions-card").style.display = "block";
                }
                renderAppSlots(); // Redraw selection outline
            });
        }
        
        container.appendChild(btn);
    });
}

// Submit Slot Reservation
async function submitReservation() {
    if (!selectedSlotId || !licensePlate) {
        showToast("Please select a vacant slot first and enter your plate.", "info");
        return;
    }
    
    try {
        const response = await fetch("api/bookings.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "reserve",
                slot_id: selectedSlotId,
                license_plate: licensePlate
            })
        });
        
        const json = await response.json();
        
        if (json.status === "success") {
            showToast(json.message, "success");
            
            // Clear selection states
            selectedSlotId = null;
            selectedSlotName = "";
            document.getElementById("booking-actions-card").style.display = "none";
            
            // Re-sync active states & shift to Ticket pass tab
            await checkActiveBooking();
            switchAppTab("ticket");
        } else {
            showToast(`Reservation failed: ${json.message}`, "error");
        }
    } catch (error) {
        showToast("Network connection error, booking failed.", "error");
    }
}

// Render active ticket view
function renderActiveTicket() {
    const wrapper = document.getElementById("active-ticket-wrapper");
    if (!wrapper) return;
    
    if (!activeBooking) {
        wrapper.innerHTML = `
            <div style="text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
                <i class="fa-solid fa-ticket-simple" style="font-size: 3rem; color: #1e293b; margin-bottom: 1rem;"></i>
                <h4 style="color:var(--text-primary); margin-bottom:0.5rem;">No Active Ticket</h4>
                <p style="font-size: 0.8rem; line-height: 1.4;">Go to the "Find Spot" tab, register your license plate, select a vacant space, and book to generate your entrance pass.</p>
            </div>
        `;
        return;
    }
    
    // Layout template for active booking pass
    const pathfinderTitle = activeBooking.status === "reserved" 
        ? `<i class="fa-solid fa-compass"></i> Wayfinding: Guide to slot ${activeBooking.slot_name}`
        : `<i class="fa-solid fa-compass"></i> Checked-in: Active Session`;
        
    wrapper.innerHTML = `
        <div class="glass-card" style="border-radius: 16px; padding: 1.25rem;">
            <!-- Custom QR Code Canvas -->
            <div class="qr-container" style="background:#fff; padding:10px; border-radius:12px; margin: 0 auto 1rem auto; width:160px; height:160px;">
                <canvas id="qr-canvas" width="140" height="140"></canvas>
            </div>
            
            <div style="text-align:center; font-family: monospace; font-size:0.85rem; color:var(--text-primary); font-weight:bold; letter-spacing:1px; margin-bottom:1rem;">
                ${activeBooking.qr_code}
            </div>

            <!-- Booking details -->
            <div class="ticket-info-grid">
                <div class="ticket-info-item">
                    <div class="stat-label">Slot Node</div>
                    <div class="ticket-info-val">${activeBooking.slot_name}</div>
                </div>
                <div class="ticket-info-item">
                    <div class="stat-label">License Plate</div>
                    <div class="ticket-info-val">${activeBooking.license_plate}</div>
                </div>
                <div class="ticket-info-item">
                    <div class="stat-label">Rate</div>
                    <div class="ticket-info-val">$${parseFloat(activeBooking.billing_rate).toFixed(2)}/hr</div>
                </div>
                <div class="ticket-info-item">
                    <div class="stat-label">Status</div>
                    <div class="ticket-info-val" style="color:${activeBooking.status === 'parked' ? 'var(--occupied)' : 'var(--reserved)'}; text-transform:uppercase;">
                        ${activeBooking.status}
                    </div>
                </div>
            </div>

            <!-- Pathfinding micro-animation -->
            <div class="pathfinder-title">${pathfinderTitle}</div>
            
            <svg class="svg-nav-canvas" viewBox="0 0 320 220" id="svg-navigator">
                <!-- Outer outline & entrance -->
                <rect x="10" y="10" width="300" height="200" rx="12" fill="none" stroke="#1e293b" stroke-width="2" />
                
                <!-- Driveway channels (Base Roads) -->
                <path class="road-path" d="M 160 210 L 160 140" />
                <path class="road-path" d="M 60 140 L 260 140" />
                <path class="road-path" d="M 60 140 L 60 80" />
                <path class="road-path" d="M 260 140 L 260 80" />
                
                <!-- Parking Lots Layout Graphics (Floor 1 Slots) -->
                <!-- Left bank (A-1, A-2, A-3) -->
                <rect x="25" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="36" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-1</text>
                
                <rect x="50" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="61" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-2</text>
                
                <rect x="75" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="86" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-3</text>
                
                <!-- Right bank (A-4, A-5, A-6) -->
                <rect x="225" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="236" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-4</text>
                
                <rect x="250" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="261" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-5</text>
                
                <rect x="275" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="286" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-6</text>

                <!-- Gate text descriptors -->
                <text x="160" y="205" font-size="7" fill="var(--secondary)" font-weight="bold" text-anchor="middle">ENTRANCE</text>
                
                <!-- Dynamic Navigation Guideline -->
                <path class="nav-guideline" id="animated-nav-path" d="" />
                
                <!-- Blinking current position tracker dot -->
                <circle class="glow-point" id="navigation-tracker-dot" cx="-10" cy="-10" r="5" />
            </svg>
        </div>
    `;

    // Draw the QR Code matrix deterministically
    drawMockQR("qr-canvas", activeBooking.qr_code);
    
    // Draw and animate SVG pathfinder based on slot name
    drawPathfinderRoute(activeBooking.slot_name, activeBooking.status);
}

// Deterministic mock QR code matrix renderer on canvas
function drawMockQR(canvasId, text) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    ctx.clearRect(0,0,140,140);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,140,140);
    
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
        hash = text.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    ctx.fillStyle = '#0f172a';
    
    // Render top-left finder anchor
    ctx.fillRect(10, 10, 28, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 14, 20, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 18, 12, 12);
    
    // Render top-right finder anchor
    ctx.fillRect(102, 10, 28, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(106, 14, 20, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(110, 18, 12, 12);
    
    // Render bottom-left finder anchor
    ctx.fillRect(10, 102, 28, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 106, 20, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 110, 12, 12);
    
    // Generate checker matrices
    for (let r = 0; r < 14; r++) {
        for (let c = 0; c < 14; c++) {
            // Bypass positioning markers
            if ((r < 5 && c < 5) || (r < 5 && c > 8) || (r > 8 && c < 5)) continue;
            const bit = (hash >> ((r * c) % 32)) & 1;
            if (bit === 1) {
                ctx.fillRect(10 + c*8, 10 + r*8, 8, 8);
            }
        }
    }
}

// Compute and animate SVG pathfinder based on assigned Slot
function drawPathfinderRoute(slotName, bookingStatus) {
    const pathEl = document.getElementById("animated-nav-path");
    const tracker = document.getElementById("navigation-tracker-dot");
    if (!pathEl || !tracker) return;

    let dAttribute = "";
    
    // Base entrance coordinates: (160, 210)
    // Left channel crossway: (60, 140)
    // Right channel crossway: (260, 140)
    // A-1: (36, 75)
    // A-2: (61, 75)
    // A-3: (86, 75)
    // A-4: (236, 75)
    // A-5: (261, 75)
    // A-6: (286, 75)

    if (bookingStatus === "parked") {
        // If already parked, the app navigates back to EXIT gate (or general exit)
        // Let's set route from slot to exit
        if (slotName.startsWith("A-")) {
            const slotNum = parseInt(slotName.split("-")[1]);
            let startX = 60;
            if (slotNum <= 3) {
                startX = 36 + (slotNum - 1) * 25;
                dAttribute = `M ${startX} 75 L ${startX} 140 L 160 140 L 160 210`;
            } else {
                startX = 236 + (slotNum - 4) * 25;
                dAttribute = `M ${startX} 75 L ${startX} 140 L 160 140 L 160 210`;
            }
        } else {
            // For floor 2 slots, show a path to the ramp/exit
            dAttribute = "M 160 140 L 160 210";
        }
    } else {
        // Route from entrance to slot
        if (slotName.startsWith("A-")) {
            const slotNum = parseInt(slotName.split("-")[1]);
            let destX = 60;
            if (slotNum <= 3) {
                destX = 36 + (slotNum - 1) * 25;
                dAttribute = `M 160 210 L 160 140 L 60 140 L 60 100 L ${destX} 100 L ${destX} 75`;
            } else {
                destX = 236 + (slotNum - 4) * 25;
                dAttribute = `M 160 210 L 160 140 L 260 140 L 260 100 L ${destX} 100 L ${destX} 75`;
            }
        } else {
            // Floor B slots (Floor 2 simulation guide)
            dAttribute = "M 160 210 L 160 140 L 60 140 L 60 100 L 160 100";
        }
    }

    pathEl.setAttribute("d", dAttribute);
    
    // Animate the tracking tracker dot along the SVG path
    let pathLength = pathEl.getTotalLength();
    let duration = 4000; // 4s animation loop
    let startTime = null;

    function step(timestamp) {
        if (!startTime) startTime = timestamp;
        let progress = (timestamp - startTime) / duration;
        
        if (progress > 1) {
            startTime = timestamp; // loop
            progress = 0;
        }

        // Get point at progress fraction
        let currentLen = progress * pathLength;
        let pt = pathEl.getPointAtLength(currentLen);
        
        tracker.setAttribute("cx", pt.x);
        tracker.setAttribute("cy", pt.y);
        
        // request next frame if elements are still on screen
        if (document.getElementById("navigation-tracker-dot")) {
            requestAnimationFrame(step);
        }
    }
    
    requestAnimationFrame(step);
}

// Fetch transaction history
async function fetchHistoryLogs() {
    const container = document.getElementById("app-history-container");
    if (!container) return;
    
    container.innerHTML = `<div style="text-align:center; padding:2rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</div>`;
    
    try {
        const response = await fetch(`api/bookings.php?history=true&license_plate=${encodeURIComponent(licensePlate)}`);
        const json = await response.json();
        
        if (json.status === "success") {
            container.innerHTML = "";
            const logs = json.data;
            
            if (logs.length === 0) {
                container.innerHTML = `<div style="text-align:center; font-size:0.8rem; color:var(--text-muted); padding:3rem 1rem;">No completed bookings found.</div>`;
                return;
            }
            
            logs.forEach(log => {
                const item = document.createElement("div");
                item.className = "history-item";
                
                // Format check-in/out readable formats
                const checkInReadable = log.check_in_time ? log.check_in_time.substring(11, 16) : '';
                const checkOutReadable = log.check_out_time ? log.check_out_time.substring(11, 16) : '';
                const dateReadable = log.check_out_time ? log.check_out_time.substring(5, 10) : '';
                
                item.innerHTML = `
                    <div style="display:flex; flex-direction:column; gap:0.2rem;">
                        <div style="display:flex; gap:0.5rem; align-items:center;">
                            <span class="history-plate">${log.license_plate}</span>
                            <span style="font-size:0.75rem; color:var(--secondary); font-weight:bold;">Slot ${log.slot_name}</span>
                        </div>
                        <div class="history-time">
                            Date: ${dateReadable} | ${checkInReadable} - ${checkOutReadable}
                        </div>
                    </div>
                    <div class="history-amount">
                        $${parseFloat(log.total_amount).toFixed(2)}
                    </div>
                `;
                container.appendChild(item);
            });
        }
    } catch (e) {
        container.innerHTML = `<div style="text-align:center; color:var(--occupied); font-size:0.8rem;">Failed to fetch history logs.</div>`;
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
