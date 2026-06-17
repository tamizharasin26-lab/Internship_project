// js/db_static.js - Shared LocalStorage database mock for static HTML mode

// Initialize mock DB if empty
(function initMockDB() {
    if (!localStorage.getItem("smartpark_slots")) {
        const initialSlots = [];
        // Floor 1 (A-1 to A-6)
        for (let i = 1; i <= 6; i++) {
            initialSlots.push({
                id: i,
                name: `A-${i}`,
                floor: 1,
                status: "vacant",
                sensor_type: "ultrasonic",
                sensor_value: 0,
                updated_at: new Date().toISOString()
            });
        }
        // Floor 2 (B-1 to B-6)
        for (let i = 7; i <= 12; i++) {
            initialSlots.push({
                id: i,
                name: `B-${i - 6}`,
                floor: 2,
                status: "vacant",
                sensor_type: "ir",
                sensor_value: 0,
                updated_at: new Date().toISOString()
            });
        }
        localStorage.setItem("smartpark_slots", JSON.stringify(initialSlots));
    }

    if (!localStorage.getItem("smartpark_bookings")) {
        localStorage.setItem("smartpark_bookings", JSON.stringify([]));
    }

    if (!localStorage.getItem("smartpark_gate_logs")) {
        localStorage.setItem("smartpark_gate_logs", JSON.stringify([]));
    }
})();

// Data helper functions
function getStaticSlots() {
    return JSON.parse(localStorage.getItem("smartpark_slots") || "[]");
}

function saveStaticSlots(slots) {
    localStorage.setItem("smartpark_slots", JSON.stringify(slots));
}

function getStaticBookings() {
    return JSON.parse(localStorage.getItem("smartpark_bookings") || "[]");
}

function saveStaticBookings(bookings) {
    localStorage.setItem("smartpark_bookings", JSON.stringify(bookings));
}

function getStaticLogs() {
    return JSON.parse(localStorage.getItem("smartpark_gate_logs") || "[]");
}

function saveStaticLogs(logs) {
    localStorage.setItem("smartpark_gate_logs", JSON.stringify(logs));
}

// 1. Simulate api/slots.php (update sensor state)
function staticUpdateSlotSensor(slotId, sensorValue) {
    const slots = getStaticSlots();
    const bookings = getStaticBookings();
    const slot = slots.find(s => s.id === parseInt(slotId));

    if (!slot) return { status: "error", message: "Slot not found" };

    slot.sensor_value = parseInt(sensorValue);
    slot.updated_at = new Date().toISOString();

    if (slot.sensor_value === 1) {
        // Vehicle enters
        // Look for active reservation
        const activeBooking = bookings.find(b => b.slot_id === slot.id && (b.status === "reserved" || b.status === "parked"));
        if (activeBooking) {
            if (activeBooking.status === "reserved") {
                activeBooking.status = "parked";
                activeBooking.check_in_time = new Date().toISOString();
            }
        } else {
            // Instant check-in
            const randomId = Math.floor(1000 + Math.random() * 9000);
            bookings.push({
                id: Date.now(),
                slot_id: slot.id,
                license_plate: `DRIVE-IN-${randomId}`,
                qr_code: `QR-DRIVE-${Date.now()}`,
                status: "parked",
                reserved_at: new Date().toISOString(),
                check_in_time: new Date().toISOString(),
                check_out_time: null,
                billing_rate: 2.50,
                total_amount: 0.00
            });
        }
        slot.status = "occupied";
    } else {
        // Vehicle departs
        const activeBooking = bookings.find(b => b.slot_id === slot.id && b.status === "parked");
        // Spot goes to reserved if there is another booking pending, otherwise vacant
        const hasReservation = bookings.some(b => b.slot_id === slot.id && b.status === "reserved");
        slot.status = hasReservation ? "reserved" : "vacant";
    }

    saveStaticSlots(slots);
    saveStaticBookings(bookings);
    return { status: "success", message: "Sensor state updated", slot_status: slot.status };
}

// 2. Simulate api/slots.php (resize / scale slots count)
function staticResizeSlots(targetCount) {
    const slots = getStaticSlots();
    let bookings = getStaticBookings();
    const currentCount = slots.length;

    if (targetCount === currentCount) return { status: "success", count: targetCount };

    if (targetCount > currentCount) {
        // Add slots
        const toAdd = targetCount - currentCount;
        for (let i = 1; i <= toAdd; i++) {
            const nextNum = currentCount + i;
            const floor = Math.ceil(nextNum / 6);
            const floorLetter = String.fromCharCode(65 + ((floor - 1) % 26));
            const slotNum = ((nextNum - 1) % 6) + 1;
            const name = `${floorLetter}-${slotNum}`;
            const sensorType = nextNum % 2 === 0 ? "ultrasonic" : "ir";

            slots.push({
                id: nextNum,
                name: name,
                floor: floor,
                status: "vacant",
                sensor_type: sensorType,
                sensor_value: 0,
                updated_at: new Date().toISOString()
            });
        }
    } else {
        // Scale down (remove slots starting from highest ID)
        const toRemove = currentCount - targetCount;
        
        // Find IDs of vacant slots to delete first
        const vacantSlots = slots.filter(s => s.status === "vacant").sort((a,b) => b.id - a.id);
        const deleteIds = [];
        
        for (let i = 0; i < Math.min(toRemove, vacantSlots.length); i++) {
            deleteIds.push(vacantSlots[i].id);
        }

        // If not enough vacant slots, delete others starting from top
        if (deleteIds.length < toRemove) {
            const needed = toRemove - deleteIds.length;
            const remainingSlots = slots.filter(s => !deleteIds.includes(s.id)).sort((a,b) => b.id - a.id);
            for (let i = 0; i < needed; i++) {
                deleteIds.push(remainingSlots[i].id);
            }
        }

        // Filter out deleted slots
        const filteredSlots = slots.filter(s => !deleteIds.includes(s.id));
        saveStaticSlots(filteredSlots);

        // Filter out bookings related to deleted slots
        bookings = bookings.filter(b => !deleteIds.includes(b.slot_id));
        saveStaticBookings(bookings);

        return { status: "success", message: `Scaled slots down to ${filteredSlots.length}`, count: filteredSlots.length };
    }

    saveStaticSlots(slots);
    return { status: "success", message: `Scaled slots up to ${slots.length}`, count: slots.length };
}

// 3. Simulate api/bookings.php (reserve slot)
function staticReserveSlot(slotId, licensePlate) {
    const slots = getStaticSlots();
    const bookings = getStaticBookings();
    const slot = slots.find(s => s.id === parseInt(slotId));

    if (!slot) return { status: "error", message: "Slot not found" };
    if (slot.status !== "vacant") return { status: "error", message: "Slot is already occupied or reserved" };

    const plate = licensePlate.trim().toUpperCase();
    const activeBooking = bookings.find(b => b.license_plate === plate && (b.status === "reserved" || b.status === "parked"));
    if (activeBooking) {
        return { status: "error", message: "This plate already has an active parking session" };
    }

    const qr = `QR-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    bookings.push({
        id: Date.now(),
        slot_id: slot.id,
        license_plate: plate,
        qr_code: qr,
        status: "reserved",
        reserved_at: new Date().toISOString(),
        check_in_time: null,
        check_out_time: null,
        billing_rate: 2.50,
        total_amount: 0.00
    });

    slot.status = "reserved";
    slot.updated_at = new Date().toISOString();

    saveStaticSlots(slots);
    saveStaticBookings(bookings);

    return {
        status: "success",
        message: `Slot ${slot.name} reserved successfully`,
        data: {
            slot_id: slot.id,
            slot_name: slot.name,
            license_plate: plate,
            qr_code: qr,
            status: "reserved"
        }
    };
}

// 4. Simulate api/gate.php (gate scanner check-in/checkout)
function staticGateScan(gateType, identifier) {
    const slots = getStaticSlots();
    const bookings = getStaticBookings();
    const logs = getStaticLogs();
    const idCode = identifier.trim().toUpperCase();

    if (gateType === "entry") {
        const bookingIndex = bookings.findIndex(b => (b.qr_code === idCode || b.license_plate === idCode) && b.status === "reserved");
        
        if (bookingIndex !== -1) {
            const booking = bookings[bookingIndex];
            booking.status = "parked";
            booking.check_in_time = new Date().toISOString();
            
            const slot = slots.find(s => s.id === booking.slot_id);

            logs.unshift({
                id: Date.now(),
                gate_type: "entry",
                scan_type: idCode.startsWith("QR-") ? "qr" : "rfid",
                identifier: idCode,
                status: "success",
                timestamp: new Date().toISOString()
            });

            saveStaticBookings(bookings);
            saveStaticSlots(slots);
            saveStaticLogs(logs);

            return {
                status: "success",
                action: "open",
                message: `Gate opened. Proceed to slot ${slot ? slot.name : 'assigned'}`,
                lcd: ["ACCESS GRANTED", `SLOT: ${slot ? slot.name : 'OK'}`],
                booking: { license_plate: booking.license_plate, slot_name: slot ? slot.name : '' }
            };
        } else {
            logs.unshift({
                id: Date.now(),
                gate_type: "entry",
                scan_type: idCode.startsWith("QR-") ? "qr" : "rfid",
                identifier: idCode,
                status: "denied",
                timestamp: new Date().toISOString()
            });
            saveStaticLogs(logs);

            return {
                status: "denied",
                action: "close",
                message: "Access Denied: No active reservation found for this credential.",
                lcd: ["ACCESS DENIED", "NO RESERVATION"]
            };
        }
    } else {
        // Exit gate
        const bookingIndex = bookings.findIndex(b => (b.qr_code === idCode || b.license_plate === idCode) && b.status === "parked");
        
        if (bookingIndex !== -1) {
            const booking = bookings[bookingIndex];
            
            // Calculate fees: 1 second of real-time = 1 virtual minute. 20 seconds = 1 virtual hour
            const checkInTime = new Date(booking.check_in_time).getTime();
            const checkOutTime = Date.now();
            const diffMs = checkOutTime - checkInTime;
            
            let secondsDiff = Math.floor(diffMs / 1000);
            if (secondsDiff < 5) secondsDiff = 5; // Min 5 virtual minutes

            const virtualHours = Math.max(0.1, parseFloat((secondsDiff / 20.0).toFixed(2)));
            const billingAmount = parseFloat((virtualHours * booking.billing_rate).toFixed(2));

            booking.status = "completed";
            booking.check_out_time = new Date().toISOString();
            booking.total_amount = billingAmount;

            const slot = slots.find(s => s.id === booking.slot_id);
            if (slot) {
                slot.status = "vacant";
                slot.sensor_value = 0;
                slot.updated_at = new Date().toISOString();
            }

            logs.unshift({
                id: Date.now(),
                gate_type: "exit",
                scan_type: idCode.startsWith("QR-") ? "qr" : "rfid",
                identifier: idCode,
                status: "success",
                timestamp: new Date().toISOString()
            });

            saveStaticBookings(bookings);
            saveStaticSlots(slots);
            saveStaticLogs(logs);

            return {
                status: "success",
                action: "open",
                message: `Payment processed: $${billingAmount.toFixed(2)}. Goodbye!`,
                lcd: [`PAID: $${billingAmount.toFixed(2)}`, "HAVE A SAFE TRIP"],
                billing: { duration_hours: virtualHours, amount: billingAmount }
            };
        } else {
            logs.unshift({
                id: Date.now(),
                gate_type: "exit",
                scan_type: idCode.startsWith("QR-") ? "qr" : "rfid",
                identifier: idCode,
                status: "denied",
                timestamp: new Date().toISOString()
            });
            saveStaticLogs(logs);

            return {
                status: "denied",
                action: "close",
                message: "Access Denied: Ticket was not found, exit failed.",
                lcd: ["ACCESS DENIED", "INVALID TICKET"]
            };
        }
    }
}

// 5. Simulate api/analytics.php (dashboard queries)
function staticGetAnalytics() {
    const slots = getStaticSlots();
    const bookings = getStaticBookings();
    const logs = getStaticLogs();

    const totalSlots = slots.length;
    const vacantSlots = slots.filter(s => s.status === "vacant").length;
    const occupiedSlots = slots.filter(s => s.status === "occupied").length;
    const reservedSlots = slots.filter(s => s.status === "reserved").length;

    const occupancyRate = totalSlots > 0 ? parseFloat((((occupiedSlots + reservedSlots) / totalSlots) * 100).toFixed(1)) : 0;
    
    // Revenue calculations
    const completedBookings = bookings.filter(b => b.status === "completed");
    const totalRevenue = completedBookings.reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0);

    // Hourly occupancy profiles (12 periods)
    const hourlyLabels = ["12 AM", "2 AM", "4 AM", "6 AM", "8 AM", "10 AM", "12 PM", "2 PM", "4 PM", "6 PM", "8 PM", "10 PM"];
    const basePercentages = [12, 8, 15, 30, 65, 88, 74, 82, 92, 78, 48, 22];
    const hourlyOccupancy = basePercentages.map(pct => Math.round((pct / 100) * totalSlots));
    
    // Inject active occupancy into current slot
    const curHour = new Date().getHours();
    const bracketIndex = Math.min(11, Math.floor(curHour / 2));
    hourlyOccupancy[bracketIndex] = occupiedSlots + reservedSlots;

    // Weekly revenue profiles (7 days)
    const revenueLabels = [];
    const revenueData = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
        revenueLabels.push(dayName);

        if (i === 0) {
            // Today's completed revenue
            const todayStr = new Date().toISOString().substring(0, 10);
            const todayRev = completedBookings
                .filter(b => b.check_out_time && b.check_out_time.substring(0, 10) === todayStr)
                .reduce((sum, b) => sum + parseFloat(b.total_amount), 0);
            revenueData.push(parseFloat(todayRev.toFixed(2)));
        } else {
            // Deterministic mock history
            const seed = d.getDate();
            const simRev = 45.00 + ((seed * 17) % 70) + parseFloat((((seed * 3) % 100) / 100).toFixed(2));
            revenueData.push(parseFloat(simRev.toFixed(2)));
        }
    }

    return {
        status: "success",
        summary: {
            total_slots: totalSlots,
            vacant_slots: vacantSlots,
            occupied_slots: occupiedSlots,
            reserved_slots: reservedSlots,
            occupancy_rate: occupancyRate,
            total_revenue: totalRevenue,
            total_bookings: bookings.length
        },
        charts: {
            occupancy: { labels: hourlyLabels, data: hourlyOccupancy },
            revenue: { labels: revenueLabels, data: revenueData }
        },
        logs: logs.slice(0, 10)
    };
}
