<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Smart Parking Management System | IoT Project Platform</title>
    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <!-- Font Awesome Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Main Style Sheet -->
    <link rel="stylesheet" href="css/style.css">
    <style>
        .arch-section {
            margin-top: 5rem;
            margin-bottom: 5rem;
        }
        .arch-title {
            text-align: center;
            font-size: 2.25rem;
            margin-bottom: 1rem;
            background: linear-gradient(135deg, #fff, var(--text-muted));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .arch-subtitle {
            text-align: center;
            color: var(--text-muted);
            max-width: 600px;
            margin: 0 auto 3rem auto;
            font-size: 1rem;
        }
        .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 2rem;
            margin-bottom: 5rem;
        }
        .feature-card {
            padding: 2rem;
            text-align: left;
        }
        .feature-card i {
            font-size: 2.5rem;
            margin-bottom: 1.5rem;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .feature-card h3 {
            font-size: 1.35rem;
            margin-bottom: 0.75rem;
            color: var(--text-primary);
        }
        .feature-card p {
            color: var(--text-muted);
            font-size: 0.925rem;
            line-height: 1.6;
        }
        .quick-links {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 2rem;
            margin-bottom: 5rem;
        }
        .link-card {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            align-items: flex-start;
            height: 100%;
        }
        .link-card-body {
            margin-bottom: 1.5rem;
        }
        .link-card-body i {
            font-size: 2.25rem;
            color: var(--secondary);
            margin-bottom: 1rem;
        }
        .link-card-body h3 {
            font-size: 1.4rem;
            margin-bottom: 0.5rem;
        }
        .link-card-body p {
            color: var(--text-muted);
            font-size: 0.9rem;
        }
        .badge-iot {
            display: inline-block;
            background: rgba(6, 182, 212, 0.15);
            color: var(--secondary);
            font-size: 0.75rem;
            font-weight: 700;
            padding: 0.25rem 0.6rem;
            border-radius: 9999px;
            margin-bottom: 0.75rem;
            text-transform: uppercase;
        }
    </style>
</head>
<body>

    <!-- Database Auto-Migration Trigger -->
    <?php require_once 'db.php'; ?>

    <!-- Navigation Header -->
    <nav class="navbar">
        <a href="index.php" class="nav-brand">
            <i class="fa-solid fa-square-parking"></i> SmartPark IoT
        </a>
        <div class="nav-links">
            <a href="index.php" class="nav-link active"><i class="fa-solid fa-house"></i> Home</a>
            <a href="dashboard.php" class="nav-link"><i class="fa-solid fa-chart-line"></i> Dashboard</a>
            <a href="app.php" class="nav-link"><i class="fa-solid fa-mobile-screen-button"></i> Mobile App</a>
            <a href="simulator.php" class="nav-link"><i class="fa-solid fa-microchip"></i> Hardware Simulator</a>
        </div>
    </nav>

    <!-- Main Container -->
    <div class="container">
        
        <!-- Hero Section -->
        <section class="hero-section">
            <div>
                <span class="hero-tag"><i class="fa-solid fa-circle-nodes"></i> Advanced IoT Solution</span>
                <h1 class="hero-title">Smart Parking Management System</h1>
                <p class="hero-desc">
                    A comprehensive, full-stack IoT platform integrating physical microcontrollers (ESP32), real-time occupancy detection (IR & Ultrasonic sensors), automated servo-motor gates, mobile client pathfinding, and rich cloud analytics databases.
                </p>
                <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                    <a href="simulator.php" class="btn btn-primary">
                        <i class="fa-solid fa-circle-play"></i> Launch Hardware Workbench
                    </a>
                    <a href="dashboard.php" class="btn btn-secondary">
                        <i class="fa-solid fa-chart-pie"></i> View Owner Analytics
                    </a>
                </div>
            </div>
            
            <div class="hero-image-wrapper">
                <div class="hero-image-glow"></div>
                <div class="glass-card" style="padding: 2rem; width: 100%; max-width: 420px; border-radius: 24px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                        <span style="font-weight: 700; color: var(--text-primary);"><i class="fa-solid fa-wifi text-secondary"></i> Broker Status</span>
                        <span style="background: rgba(16, 185, 129, 0.15); color: var(--vacant); font-size: 0.75rem; padding: 0.25rem 0.5rem; border-radius: 4px; font-weight: bold;">ONLINE</span>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 1rem;">
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.5rem;">
                            <span class="text-muted">MQTT Topic:</span>
                            <span style="font-family: monospace; color: var(--secondary);">parking/slots/#</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.5rem;">
                            <span class="text-muted">Controller Board:</span>
                            <span style="color: var(--text-primary);">NodeMCU ESP32-WROOM</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.5rem;">
                            <span class="text-muted">Gateway API:</span>
                            <span style="font-family: monospace; color: var(--primary);">RESTful / PHP-SQLite</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                            <span class="text-muted">Database Storage:</span>
                            <span style="color: var(--text-primary);">SQLite 3 (parking.db)</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Access Nodes Navigation Grid -->
        <h2 class="arch-title" style="margin-top: 3rem;">Access Project Workspaces</h2>
        <p class="arch-subtitle">Interact with different nodes of the ecosystem to understand hardware communication and client interactions.</p>
        
        <section class="quick-links">
            <!-- Link 1: Simulator -->
            <div class="glass-card link-card">
                <div class="link-card-body">
                    <span class="badge-iot">IoT Device Node</span>
                    <i class="fa-solid fa-microchip"></i>
                    <h3>Hardware Simulator</h3>
                    <p>Simulate the physical ESP32 terminal board. Toggle IR and ultrasonic slot sensors, trigger the entry/exit servo-motor barriers, scan reservation QR codes, and read status logs on the character LCD screen.</p>
                </div>
                <a href="simulator.php" class="btn btn-primary" style="width: 100%; justify-content: center;">
                    <i class="fa-solid fa-gear"></i> Open Hardware Panel
                </a>
            </div>

            <!-- Link 2: Customer App -->
            <div class="glass-card link-card">
                <div class="link-card-body">
                    <span class="badge-iot">Mobile Client Node</span>
                    <i class="fa-solid fa-mobile-button"></i>
                    <h3>Customer Application</h3>
                    <p>Experience the responsive Flutter/Android client application interface. Check slot maps, reserve vacant spaces, generate QR access code check-in keys, view pathfinding navigation guides, and manage billing receipts.</p>
                </div>
                <a href="app.php" class="btn btn-primary" style="width: 100%; justify-content: center;">
                    <i class="fa-solid fa-mobile-screen"></i> Launch Mobile App
                </a>
            </div>

            <!-- Link 3: Owner Dashboard -->
            <div class="glass-card link-card">
                <div class="link-card-body">
                    <span class="badge-iot">Cloud Dashboard Node</span>
                    <i class="fa-solid fa-server"></i>
                    <h3>Owner Cloud Portal</h3>
                    <p>Access the administrative analytics dashboard. Monitor parking revenues, view real-time occupancy profiles, check system logs, and dynamically resize the slot infrastructure layout from 8 to 100+ slots.</p>
                </div>
                <a href="dashboard.php" class="btn btn-primary" style="width: 100%; justify-content: center;">
                    <i class="fa-solid fa-chart-line"></i> Open Analytics Portal
                </a>
            </div>
        </section>

        <!-- System Architecture Section -->
        <section class="arch-section">
            <h2 class="arch-title">Project Architecture Design</h2>
            <p class="arch-subtitle">A flow outline showing how hardware components sync in real-time with web APIs and client portals.</p>

            <div class="glass-card flowchart-diagram">
                <!-- Step 1 -->
                <div class="flowchart-step">
                    <div class="flowchart-step-number">1</div>
                    <i class="fa-solid fa-car-rear"></i>
                    <h4>Detection Node</h4>
                    <p>Ultrasonic (HC-SR04) or IR Sensors measure slot distance, sending HIGH/LOW states to ESP32.</p>
                </div>
                <!-- Step 2 -->
                <div class="flowchart-step">
                    <div class="flowchart-step-number">2</div>
                    <i class="fa-solid fa-wifi"></i>
                    <h4>ESP32 Node</h4>
                    <p>Processes states and publishes JSON telemetry payloads to the Cloud Broker via MQTT protocol.</p>
                </div>
                <!-- Step 3 -->
                <div class="flowchart-step">
                    <div class="flowchart-step-number">3</div>
                    <i class="fa-solid fa-cloud"></i>
                    <h4>Cloud API Gateway</h4>
                    <p>Receives data, processes entry/exit credentials, writes to DB, and commands Servo/LED controllers.</p>
                </div>
                <!-- Step 4 -->
                <div class="flowchart-step">
                    <div class="flowchart-step-number">4</div>
                    <i class="fa-solid fa-display"></i>
                    <h4>User Terminals</h4>
                    <p>Updates client app maps and owner analytical dashboards immediately using asynchronous polling feeds.</p>
                </div>
            </div>
        </section>

        <!-- Detailed Features Section -->
        <section class="features-grid">
            <div class="glass-card feature-card">
                <i class="fa-solid fa-map-location-dot"></i>
                <h3>Real-time Slot Mapping</h3>
                <p>Ensures customers know exactly where vacant parking spots are before arriving, eliminating empty cruising and decreasing urban carbon emissions.</p>
            </div>
            
            <div class="glass-card feature-card">
                <i class="fa-solid fa-qrcode"></i>
                <h3>QR Code Authentication</h3>
                <p>Automates entry and exit logs without contact. Simply scan reservations to lift virtual servo gates and automatically compute billing duration.</p>
            </div>

            <div class="glass-card feature-card">
                <i class="fa-solid fa-chart-simple"></i>
                <h3>Scalable Cloud Analytics</h3>
                <p>Administrators can track slot usage metrics, examine hourly traffic trends, calculate revenues, and scale slot grids dynamically depending on facility sizes.</p>
            </div>
        </section>
        
    </div>

    <!-- Toast message popup wrapper -->
    <div id="toast" class="toast-msg">
        <i class="fa-solid fa-info-circle"></i>
        <span id="toast-text"></span>
    </div>

    <footer style="text-align: center; padding: 2rem 0; border-top: 1px solid var(--border-glass); margin-top: 4rem; color: var(--text-muted); font-size: 0.85rem;">
        <p>&copy; 2026 Smart Parking Management IoT System. Built with HTML5, CSS3, Javascript, PHP & SQLite.</p>
    </footer>

    <script>
        // Simple Toast utility for user cues
        function showToast(text, type = 'info') {
            const toast = document.getElementById('toast');
            const toastText = document.getElementById('toast-text');
            toastText.textContent = text;
            
            toast.className = 'toast-msg show ' + type;
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3500);
        }
    </script>
</body>
</html>
