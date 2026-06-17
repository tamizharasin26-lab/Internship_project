// js/app_static.js - LocalStorage controller for static app.html customer mobile view

let slotsData = [];
let activeBooking = null;
let currentFloor = 1;
let selectedSlotId = null;
let selectedSlotName = "";
let licensePlate = "TN-01-AB-1234";
let mobileRefreshInterval = null;

document.addEventListener("DOMContentLoaded", () => {
    updatePhoneTime();
    setInterval(updatePhoneTime, 60000);
    
    // License plate storage synchronization
    const savedPlate = localStorage.getItem("smartpark_license");
    const plateInput = document.getElementById("app-license-plate");
    if (savedPlate && plateInput) {
        licensePlate = savedPlate;
        plateInput.value = savedPlate;
    }
    
    if (plateInput) {
        plateInput.addEventListener("input", (e) => {
            licensePlate = e.target.value.trim().toUpperCase();
            localStorage.setItem("smartpark_license", licensePlate);
            checkActiveBookingStatic();
        });
    }

    // Initialize display state
    syncAppStatic();

    // Set polling sync loop
    mobileRefreshInterval = setInterval(() => {
        syncAppStatic();
    }, 2000);
});

// Update Phone status clock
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

// Sync all app components from LocalStorage DB
function syncAppStatic() {
    slotsData = getStaticSlots();
    renderAppSlots();

    // Check bookings
    checkActiveBookingStatic();
    
    const ticketTab = document.getElementById("tab-content-ticket");
    if (ticketTab && ticketTab.classList.contains("active")) {
        renderActiveTicket();
    }
}

// Check active bookings state in LocalStorage
function checkActiveBookingStatic() {
    if (!licensePlate) return;
    const bookings = getStaticBookings();
    const active = bookings.find(b => b.license_plate === licensePlate && (b.status === "reserved" || b.status === "parked"));
    
    activeBooking = active || null;

    const profileCard = document.getElementById("profile-card");
    if (activeBooking && profileCard) {
        profileCard.style.display = "none";
    } else if (profileCard) {
        profileCard.style.display = "block";
    }
}

// Switch view floors
function switchAppFloor(floorNum) {
    currentFloor = floorNum;
    
    document.getElementById("btn-floor1").classList.toggle("active", floorNum === 1);
    document.getElementById("btn-floor1").style.borderColor = floorNum === 1 ? "var(--primary)" : "var(--border-glass)";
    
    document.getElementById("btn-floor2").classList.toggle("active", floorNum === 2);
    document.getElementById("btn-floor2").style.borderColor = floorNum === 2 ? "var(--primary)" : "var(--border-glass)";
    
    renderAppSlots();
}

// Switch bottom tabs
function switchAppTab(tabName) {
    document.querySelectorAll(".phone-nav-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(tab => tab.classList.remove("active"));
    
    document.getElementById(`nav-${navNameMap(tabName)}`).classList.add("active");
    document.getElementById(`tab-content-${tabName}`).classList.add("active");
    
    if (tabName === "ticket") {
        syncAppStatic();
    } else if (tabName === "history") {
        fetchHistoryLogsStatic();
    }
}

function navNameMap(name) {
    return name; // returns map, ticket, or history
}

// Render slot selection grid
function renderAppSlots() {
    const container = document.getElementById("app-slots-container");
    if (!container) return;
    
    container.innerHTML = "";
    
    const floorSlots = slotsData.filter(slot => parseInt(slot.floor) === currentFloor);
    
    if (floorSlots.length === 0) {
        container.innerHTML = `<div style="grid-column: 1/-1; text-align:center; font-size:0.8rem; color:var(--text-muted); padding:1rem;">No slots found.</div>`;
        return;
    }
    
    floorSlots.forEach(slot => {
        const btn = document.createElement("div");
        btn.className = `app-slot-btn ${slot.status}`;
        
        if (selectedSlotId === slot.id) {
            btn.classList.add("selected");
        }
        
        btn.textContent = slot.name;
        
        if (slot.status === "vacant") {
            btn.addEventListener("click", () => {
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
                renderAppSlots();
            });
        }
        
        container.appendChild(btn);
    });
}

// Confirm reservation submission
function submitReservation() {
    if (!selectedSlotId || !licensePlate) {
        showToast("Please select a vacant slot first.", "info");
        return;
    }
    
    const res = staticReserveSlot(selectedSlotId, licensePlate);
    
    if (res.status === "success") {
        showToast(res.message, "success");
        selectedSlotId = null;
        selectedSlotName = "";
        document.getElementById("booking-actions-card").style.display = "none";
        
        syncAppStatic();
        switchAppTab("ticket");
    } else {
        showToast(`Reservation failed: ${res.message}`, "error");
    }
}

// Render active entry ticket layout
function renderActiveTicket() {
    const wrapper = document.getElementById("active-ticket-wrapper");
    if (!wrapper) return;
    
    if (!activeBooking) {
        wrapper.innerHTML = `
            <div style="text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
                <i class="fa-solid fa-ticket-simple" style="font-size: 3rem; color: #1e293b; margin-bottom: 1rem;"></i>
                <h4 style="color:var(--text-primary); margin-bottom:0.5rem;">No Active Ticket</h4>
                <p style="font-size: 0.8rem; line-height: 1.4;">Go to the "Find Spot" tab, select a vacant space, and book to generate your entrance pass.</p>
            </div>
        `;
        return;
    }
    
    const pathfinderTitle = activeBooking.status === "reserved" 
        ? `<i class="fa-solid fa-compass"></i> Wayfinding: Guide to slot ${activeBooking.slot_name}`
        : `<i class="fa-solid fa-compass"></i> Checked-in: Active Session`;
        
    wrapper.innerHTML = `
        <div class="glass-card" style="border-radius: 16px; padding: 1.25rem;">
            <div class="qr-container" style="background:#fff; padding:10px; border-radius:12px; margin: 0 auto 1rem auto; width:160px; height:160px;">
                <canvas id="qr-canvas" width="140" height="140"></canvas>
            </div>
            
            <div style="text-align:center; font-family: monospace; font-size:0.85rem; color:var(--text-primary); font-weight:bold; letter-spacing:1px; margin-bottom:1rem;">
                ${activeBooking.qr_code}
            </div>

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

            <div class="pathfinder-title">${pathfinderTitle}</div>
            
            <svg class="svg-nav-canvas" viewBox="0 0 320 220" id="svg-navigator">
                <rect x="10" y="10" width="300" height="200" rx="12" fill="none" stroke="#1e293b" stroke-width="2" />
                
                <path class="road-path" d="M 160 210 L 160 140" />
                <path class="road-path" d="M 60 140 L 260 140" />
                <path class="road-path" d="M 60 140 L 60 80" />
                <path class="road-path" d="M 260 140 L 260 80" />
                
                <rect x="25" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="36" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-1</text>
                
                <rect x="50" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="61" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-2</text>
                
                <rect x="75" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="86" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-3</text>
                
                <rect x="225" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="236" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-4</text>
                
                <rect x="250" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="261" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-5</text>
                
                <rect x="275" y="30" width="22" height="40" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.05)" />
                <text x="286" y="55" font-size="7" font-weight="bold" fill="var(--text-muted)" text-anchor="middle">A-6</text>

                <text x="160" y="205" font-size="7" fill="var(--secondary)" font-weight="bold" text-anchor="middle">ENTRANCE</text>
                
                <path class="nav-guideline" id="animated-nav-path" d="" />
                <circle class="glow-point" id="navigation-tracker-dot" cx="-10" cy="-10" r="5" />
            </svg>
        </div>
    `;

    drawMockQR("qr-canvas", activeBooking.qr_code);
    drawPathfinderRoute(activeBooking.slot_name, activeBooking.status);
}

// Deterministic QR canvas draw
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
    ctx.fillRect(10, 10, 28, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 14, 20, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 18, 12, 12);
    
    ctx.fillRect(102, 10, 28, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(106, 14, 20, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(110, 18, 12, 12);
    
    ctx.fillRect(10, 102, 28, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 106, 20, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 110, 12, 12);
    
    for (let r = 0; r < 14; r++) {
        for (let c = 0; c < 14; c++) {
            if ((r < 5 && c < 5) || (r < 5 && c > 8) || (r > 8 && c < 5)) continue;
            const bit = (hash >> ((r * c) % 32)) & 1;
            if (bit === 1) {
                ctx.fillRect(10 + c*8, 10 + r*8, 8, 8);
            }
        }
    }
}

// Animate pathfinder vectors
function drawPathfinderRoute(slotName, bookingStatus) {
    const pathEl = document.getElementById("animated-nav-path");
    const tracker = document.getElementById("navigation-tracker-dot");
    if (!pathEl || !tracker) return;

    let dAttribute = "";

    if (bookingStatus === "parked") {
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
            dAttribute = "M 160 140 L 160 210";
        }
    } else {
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
            dAttribute = "M 160 210 L 160 140 L 60 140 L 60 100 L 160 100";
        }
    }

    pathEl.setAttribute("d", dAttribute);
    
    let pathLength = pathEl.getTotalLength();
    let duration = 4000;
    let startTime = null;

    function step(timestamp) {
        if (!startTime) startTime = timestamp;
        let progress = (timestamp - startTime) / duration;
        
        if (progress > 1) {
            startTime = timestamp;
            progress = 0;
        }

        let currentLen = progress * pathLength;
        let pt = pathEl.getPointAtLength(currentLen);
        
        tracker.setAttribute("cx", pt.x);
        tracker.setAttribute("cy", pt.y);
        
        if (document.getElementById("navigation-tracker-dot")) {
            requestAnimationFrame(step);
        }
    }
    
    requestAnimationFrame(step);
}

// Fetch billing logs history
function fetchHistoryLogsStatic() {
    const container = document.getElementById("app-history-container");
    if (!container) return;
    
    container.innerHTML = "";
    const bookings = getStaticBookings();
    const plateBookings = bookings.filter(b => b.license_plate === licensePlate && b.status === "completed");

    if (plateBookings.length === 0) {
        container.innerHTML = `<div style="text-align:center; font-size:0.8rem; color:var(--text-muted); padding:3rem 1rem;">No completed bookings found.</div>`;
        return;
    }

    plateBookings.forEach(log => {
        const item = document.createElement("div");
        item.className = "history-item";
        
        const checkInReadable = log.check_in_time ? log.check_in_time.substring(11, 16) : '';
        const checkOutReadable = log.check_out_time ? log.check_out_time.substring(11, 16) : '';
        const dateReadable = log.check_out_time ? log.check_out_time.substring(5, 10) : '';
        const slotName = slotsData.find(s => s.id === log.slot_id)?.name || "Slot";
        
        item.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:0.2rem;">
                <div style="display:flex; gap:0.5rem; align-items:center;">
                    <span class="history-plate">${log.license_plate}</span>
                    <span style="font-size:0.75rem; color:var(--secondary); font-weight:bold;">Slot ${slotName}</span>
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
