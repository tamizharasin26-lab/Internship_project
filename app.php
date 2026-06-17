<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Customer Mobile App | Smart Parking Client</title>
    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <!-- Font Awesome Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Main Style Sheet -->
    <link rel="stylesheet" href="css/style.css">
    <style>
        /* Extra mobile simulator adjustments */
        .tab-content {
            display: none;
        }
        .tab-content.active {
            display: block;
        }
        .profile-setup-card {
            background: rgba(99, 102, 241, 0.1);
            border: 1px solid rgba(99, 102, 241, 0.2);
            padding: 1rem;
            border-radius: 12px;
            margin-bottom: 1.5rem;
        }
        .profile-input {
            width: 100%;
            background: #0f172a;
            border: 1px solid var(--border-glass);
            border-radius: 6px;
            color: var(--text-primary);
            padding: 0.5rem;
            text-align: center;
            font-weight: 700;
            font-size: 0.9rem;
            margin-top: 0.5rem;
            text-transform: uppercase;
        }
        .app-booking-form {
            display: flex;
            flex-direction: column;
            gap: 1rem;
            margin-top: 1rem;
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--border-glass);
            padding: 1rem;
            border-radius: 12px;
        }
        .pathfinder-title {
            font-size: 0.85rem;
            color: var(--secondary);
            font-weight: bold;
            margin-top: 1rem;
            display: flex;
            align-items: center;
            gap: 0.25rem;
        }
        .ticket-info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0.75rem;
            margin-top: 1rem;
            font-size: 0.8rem;
        }
        .ticket-info-item {
            background: rgba(255,255,255,0.03);
            border: 1px solid var(--border-glass);
            padding: 0.5rem;
            border-radius: 8px;
            text-align: center;
        }
        .ticket-info-val {
            font-weight: 700;
            color: var(--text-primary);
        }
    </style>
</head>
<body>

    <!-- Navigation Header -->
    <nav class="navbar">
        <a href="index.php" class="nav-brand">
            <i class="fa-solid fa-square-parking"></i> SmartPark IoT
        </a>
        <div class="nav-links">
            <a href="index.php" class="nav-link"><i class="fa-solid fa-house"></i> Home</a>
            <a href="dashboard.php" class="nav-link"><i class="fa-solid fa-chart-line"></i> Dashboard</a>
            <a href="app.php" class="nav-link active"><i class="fa-solid fa-mobile-screen-button"></i> Mobile App</a>
            <a href="simulator.php" class="nav-link"><i class="fa-solid fa-microchip"></i> Hardware Simulator</a>
        </div>
    </nav>

    <!-- Main Container -->
    <div class="container" style="max-width: 800px;">
        <header style="text-align: center; margin-bottom: 2rem;">
            <h1>Customer Mobile App Simulation</h1>
            <p style="color: var(--text-muted);">Simulate user actions: register vehicle plates, reserve vacant spots, check active QR passes, and view pathfinding guide routes.</p>
        </header>

        <!-- Simulated Phone Layout Frame -->
        <div class="mobile-frame-container">
            <div class="phone-body">
                <div class="phone-notch"></div>
                
                <div class="phone-screen">
                    
                    <!-- Phone Title Header -->
                    <div class="phone-header">
                        <span class="phone-title"><i class="fa-solid fa-parking" style="color:var(--primary);"></i> SmartPark Mobile</span>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">
                            <span id="phone-time">12:00</span> <i class="fa-solid fa-battery-three-quarters"></i>
                        </div>
                    </div>

                    <!-- PHONE SCREEN MAIN CONTENT SCROLL AREA -->
                    <div class="phone-screen-content">
                        
                        <!-- PROFILE REGISTRATION PANEL (Saved in LocalStorage) -->
                        <div class="profile-setup-card" id="profile-card">
                            <span style="font-size: 0.75rem; font-weight: bold; text-transform: uppercase; color: var(--text-muted);">
                                <i class="fa-solid fa-id-card"></i> Vehicle Registration
                            </span>
                            <div style="display: flex; gap: 0.5rem; align-items: center;">
                                <input type="text" id="app-license-plate" class="profile-input" placeholder="e.g. TN-01-AB-1234" value="TN-01-AB-1234" />
                            </div>
                        </div>

                        <!-- ============================================== -->
                        <!-- TAB 1: SLOTS GRID & RESERVATION FORM           -->
                        <!-- ============================================== -->
                        <div id="tab-content-map" class="tab-content active">
                            <h3 style="font-size: 1.1rem; margin-bottom: 0.25rem;">Find Parking Space</h3>
                            <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 1rem;">
                                Select a green vacant spot below to reserve it.
                            </p>

                            <!-- Floor Selector buttons -->
                            <div style="display: flex; gap: 0.5rem; margin-bottom: 0.75rem;">
                                <span class="terminal-badge-btn active" id="btn-floor1" onclick="switchAppFloor(1)" style="flex:1; border-color:var(--primary);">Floor 1</span>
                                <span class="terminal-badge-btn" id="btn-floor2" onclick="switchAppFloor(2)" style="flex:1;">Floor 2</span>
                            </div>

                            <!-- Interactive Grid -->
                            <div class="app-slot-grid" id="app-slots-container">
                                <!-- Dynamically Rendered by app.js -->
                            </div>

                            <!-- Booking Actions Panel -->
                            <div class="app-booking-form" id="booking-actions-card" style="display: none;">
                                <h4 style="font-size: 0.9rem; color: var(--text-primary);">
                                    Reserve Slot <span id="selected-slot-name" style="color: var(--secondary);">None</span>
                                </h4>
                                <div style="display: flex; justify-content: space-between; font-size: 0.75rem;">
                                    <span class="text-muted">Hourly Rate:</span>
                                    <span style="font-weight: bold; color: var(--vacant);">$2.50 / hour</span>
                                </div>
                                <button class="btn btn-success" onclick="submitReservation()" style="width: 100%; justify-content: center; padding: 0.5rem 1rem;">
                                    <i class="fa-solid fa-bookmark"></i> Confirm Reservation
                                </button>
                            </div>
                        </div>

                        <!-- ============================================== -->
                        <!-- TAB 2: ACTIVE TICKET & SVG PATHFINDER          -->
                        <!-- ============================================== -->
                        <div id="tab-content-ticket" class="tab-content">
                            <h3 style="font-size: 1.1rem; margin-bottom: 0.25rem;">Active Entry Pass</h3>
                            <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 1rem;">
                                Scan this QR code at the entry servo gate terminal to open it.
                            </p>

                            <!-- Ticket Details or Empty State -->
                            <div id="active-ticket-wrapper">
                                <!-- Filled by app.js -->
                            </div>
                        </div>

                        <!-- ============================================== -->
                        <!-- TAB 3: TRANSACTIONAL HISTORY & BILLS           -->
                        <!-- ============================================== -->
                        <div id="tab-content-history" class="tab-content">
                            <h3 style="font-size: 1.1rem; margin-bottom: 0.25rem;">Parking Logs & History</h3>
                            <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 1rem;">
                                Receipts from your past completed parking sessions.
                            </p>

                            <div class="history-list" id="app-history-container">
                                <!-- Filled by app.js -->
                            </div>
                        </div>

                    </div> <!-- END PHONE SCREEN MAIN CONTENT -->

                    <!-- Phone Bottom Navigation Bar -->
                    <div class="phone-footer-nav">
                        <div class="phone-nav-btn active" id="nav-map" onclick="switchAppTab('map')">
                            <i class="fa-solid fa-map-location-dot"></i>
                            <span>Find Spot</span>
                        </div>
                        <div class="phone-nav-btn" id="nav-ticket" onclick="switchAppTab('ticket')">
                            <i class="fa-solid fa-qrcode"></i>
                            <span>My Pass</span>
                        </div>
                        <div class="phone-nav-btn" id="nav-history" onclick="switchAppTab('history')">
                            <i class="fa-solid fa-receipt"></i>
                            <span>History</span>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    </div>

    <!-- Toast message popup wrapper -->
    <div id="toast" class="toast-msg">
        <i class="fa-solid fa-info-circle"></i>
        <span id="toast-text"></span>
    </div>

    <footer style="text-align: center; padding: 2rem 0; border-top: 1px solid var(--border-glass); margin-top: 4rem; color: var(--text-muted); font-size: 0.85rem;">
        <p>&copy; 2026 Smart Parking Management IoT System. Mobile node simulator.</p>
    </footer>

    <!-- Main JavaScript Mobile application logic -->
    <script src="js/app.js"></script>
</body>
</html>
