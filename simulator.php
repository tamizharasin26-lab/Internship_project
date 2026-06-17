<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>IoT Hardware Simulator | Smart Parking Workbench</title>
    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <!-- Font Awesome Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Main Style Sheet -->
    <link rel="stylesheet" href="css/style.css">
    <style>
        .esp-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid rgba(255,255,255,0.1);
            padding-bottom: 1rem;
            margin-bottom: 1rem;
        }
        .esp-title {
            color: var(--secondary);
            font-weight: 700;
            font-size: 1.25rem;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        .esp-status-chip {
            background: rgba(16, 185, 129, 0.15);
            color: var(--vacant);
            font-size: 0.75rem;
            font-weight: bold;
            padding: 0.2rem 0.5rem;
            border-radius: 4px;
        }
        .gate-control-card {
            display: flex;
            flex-direction: column;
            gap: 1rem;
            margin-top: 1.5rem;
        }
        .terminal-input-group {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .terminal-input {
            width: 100%;
            background: #0f172a;
            border: 1px solid var(--border-glass);
            border-radius: 8px;
            color: var(--text-primary);
            padding: 0.75rem;
            font-family: monospace;
            font-size: 1rem;
        }
        .terminal-input:focus {
            outline: none;
            border-color: var(--primary);
            box-shadow: 0 0 8px var(--primary-glow);
        }
        .scan-actions-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1rem;
        }
        .terminal-badge-btn {
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid var(--border-glass);
            border-radius: 6px;
            padding: 0.4rem 0.8rem;
            font-size: 0.75rem;
            color: var(--text-muted);
            cursor: pointer;
            text-align: center;
            transition: var(--transition);
        }
        .terminal-badge-btn:hover {
            background: rgba(255,255,255,0.1);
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
            <a href="app.php" class="nav-link"><i class="fa-solid fa-mobile-screen-button"></i> Mobile App</a>
            <a href="simulator.php" class="nav-link active"><i class="fa-solid fa-microchip"></i> Hardware Simulator</a>
        </div>
    </nav>

    <!-- Main Container -->
    <div class="container">
        <header>
            <h1>IoT Hardware Simulator Workbench</h1>
            <p style="color: var(--text-muted);">Simulate sensor telemetry updates, scan barcodes/RFID passes, and watch gate actuators trigger in real-time.</p>
        </header>

        <!-- Hardware Panel Grid -->
        <div class="hardware-panel">
            
            <!-- Left Column: Gates Terminal & LCD Display -->
            <div style="display: flex; flex-direction: column; gap: 2rem;">
                
                <!-- ESP32 Logic Board -->
                <div class="esp32-board glass-card">
                    <!-- Pin Layout Details -->
                    <div class="esp32-pins">
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                    </div>
                    <div class="esp32-pins esp32-pins-right">
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                        <span class="esp32-pin"></span>
                    </div>

                    <div class="esp-header">
                        <span class="esp-title"><i class="fa-solid fa-microchip"></i> ESP32-WROOM-32</span>
                        <span class="esp-status-chip"><i class="fa-solid fa-rss animate-pulse"></i> MQTT BROADCAST</span>
                    </div>

                    <!-- LCD Screen -->
                    <h4 style="margin-bottom: 0.5rem; font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase;">
                        I2C 16x2 Character LCD Screen
                    </h4>
                    <div class="lcd-display">
                        <div class="lcd-line" id="lcd-line1">SMART PARK SYSTEM</div>
                        <div class="lcd-line" id="lcd-line2">WELCOME - RFID/QR</div>
                    </div>

                    <!-- Servo Gate Visualizer -->
                    <h4 style="margin-bottom: 0.5rem; font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase;">
                        SG90 Servo Motor Boom Gate
                    </h4>
                    <div class="gate-visual-wrapper" id="servo-gate-visual">
                        <div class="gate-light-indicator"></div>
                        <div class="gate-post">
                            <div class="gate-servo-axis"></div>
                            <div class="gate-barrier-arm" id="gate-arm"></div>
                        </div>
                    </div>
                </div>

                <!-- RFID / QR Authentication Terminal -->
                <div class="glass-card">
                    <h3 style="margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
                        <i class="fa-solid fa-qrcode" style="color: var(--secondary);"></i> Scan Reader Terminal
                    </h3>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">
                        Input your QR reservation ticket string (generated in Mobile App) or swipe your RFID card value.
                    </p>

                    <div class="gate-control-card">
                        <div class="terminal-input-group">
                            <label for="identifier-input" style="font-size: 0.75rem; font-weight: bold; text-transform: uppercase; color: var(--text-muted);">
                                Pass Identifier Code
                            </label>
                            <input type="text" id="identifier-input" class="terminal-input" placeholder="e.g. QR-AB12CD or License Plate" />
                        </div>

                        <!-- Shortcut helpers for quick testing -->
                        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.5rem;">
                            <span class="terminal-badge-btn" onclick="fillTestIdentifier('QR-DEMO')">Insert QR Code</span>
                            <span class="terminal-badge-btn" onclick="fillTestIdentifier('TN-01-AB-1234')">Insert RFID plate</span>
                        </div>

                        <div class="scan-actions-grid">
                            <button class="btn btn-primary" onclick="simulateGateScan('entry')">
                                <i class="fa-solid fa-right-to-bracket"></i> Scan at Entry
                            </button>
                            <button class="btn btn-secondary" onclick="simulateGateScan('exit')">
                                <i class="fa-solid fa-right-from-bracket"></i> Scan at Exit
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right Column: Simulated Physical Slots Sensor Array -->
            <div class="glass-card" style="display: flex; flex-direction: column;">
                <h3 style="margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
                    <i class="fa-solid fa-car" style="color: var(--vacant);"></i> Vehicle Detectors array
                </h3>
                <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">
                    Click a slot card to simulate parking (vehicle occupies space) or vacating (vehicle leaves space). Sensor signals trigger immediately.
                </p>

                <!-- Grid wrapper dynamically loaded via JS -->
                <div class="sim-sensor-grid" id="sensor-slots-grid">
                    <!-- Loading placeholder state -->
                    <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--text-muted);">
                        <i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                        <p>Connecting to backend API, fetching slot nodes...</p>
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
        <p>&copy; 2026 Smart Parking Management IoT System. Hardware simulator node.</p>
    </footer>

    <!-- Main JavaScript simulator logic -->
    <script src="js/simulator.js"></script>
</body>
</html>
