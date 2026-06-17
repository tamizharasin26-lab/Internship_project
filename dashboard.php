<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Owner Analytics Dashboard | Smart Parking Cloud</title>
    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <!-- Font Awesome Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Chart.js Library from CDN -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <!-- Main Style Sheet -->
    <link rel="stylesheet" href="css/style.css">
    <style>
        .charts-container {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1.5rem;
            margin-bottom: 2rem;
        }
        @media (max-width: 900px) {
            .charts-container {
                grid-template-columns: 1fr;
            }
        }
        .chart-card {
            min-height: 320px;
        }
        .live-map-card {
            margin-bottom: 2rem;
        }
        .log-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
            margin-top: 1rem;
        }
        .log-table th {
            text-align: left;
            padding: 0.75rem;
            color: var(--text-muted);
            border-bottom: 1px solid var(--border-glass);
            font-weight: 600;
        }
        .log-table td {
            padding: 0.75rem;
            border-bottom: 1px solid rgba(255, 255, 255, 0.03);
            color: var(--text-primary);
        }
        .log-table tr:hover {
            background: rgba(255, 255, 255, 0.02);
        }
        .status-pill {
            display: inline-block;
            padding: 0.15rem 0.5rem;
            border-radius: 4px;
            font-size: 0.7rem;
            font-weight: bold;
            text-transform: uppercase;
        }
        .status-pill.success {
            background: rgba(16, 185, 129, 0.15);
            color: var(--vacant);
        }
        .status-pill.denied {
            background: rgba(239, 68, 68, 0.15);
            color: var(--occupied);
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
            <a href="dashboard.php" class="nav-link active"><i class="fa-solid fa-chart-line"></i> Dashboard</a>
            <a href="app.php" class="nav-link"><i class="fa-solid fa-mobile-screen-button"></i> Mobile App</a>
            <a href="simulator.php" class="nav-link"><i class="fa-solid fa-microchip"></i> Hardware Simulator</a>
        </div>
    </nav>

    <!-- Main Container -->
    <div class="container">
        
        <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem;">
            <div>
                <h1>Owner Analytics Cloud Portal</h1>
                <p style="color: var(--text-muted);">Real-time parking surveillance, infrastructure scaling, and revenue dashboards.</p>
            </div>
            
            <!-- Dynamic scaling panel -->
            <div class="glass-card" style="padding: 1rem 1.5rem; border-radius: 12px; display: flex; align-items: center; gap: 1rem;">
                <div style="display: flex; flex-direction: column;">
                    <span style="font-size: 0.7rem; text-transform: uppercase; font-weight: bold; color: var(--text-muted);">Scale Facilities</span>
                    <span style="font-size: 0.85rem; font-weight: bold;">Set Total Slots</span>
                </div>
                <div class="scale-control-panel">
                    <button class="btn btn-secondary" onclick="adjustSlotLimit(-4)" style="padding: 0.5rem 0.8rem; font-weight: bold;">-</button>
                    <input type="number" id="slots-scale-input" class="scale-input" value="12" min="8" max="120" readonly />
                    <button class="btn btn-secondary" onclick="adjustSlotLimit(4)" style="padding: 0.5rem 0.8rem; font-weight: bold;">+</button>
                    <button class="btn btn-primary" onclick="applySlotScaling()" style="padding: 0.5rem 1rem;">Apply</button>
                </div>
            </div>
        </header>

        <!-- Stats Overview Cards Grid -->
        <section class="stats-grid">
            <!-- Card 1: Occupancy -->
            <div class="glass-card stat-card">
                <div class="stat-icon primary">
                    <i class="fa-solid fa-car-side"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-value" id="stat-occupancy-rate">0%</span>
                    <span class="stat-label">Occupancy Rate</span>
                </div>
            </div>
            
            <!-- Card 2: Total Revenue -->
            <div class="glass-card stat-card">
                <div class="stat-icon success">
                    <i class="fa-solid fa-sack-dollar"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-value" id="stat-total-revenue">$0.00</span>
                    <span class="stat-label">Total Revenue</span>
                </div>
            </div>

            <!-- Card 3: Total Bookings -->
            <div class="glass-card stat-card">
                <div class="stat-icon secondary">
                    <i class="fa-solid fa-clipboard-check"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-value" id="stat-total-bookings">0</span>
                    <span class="stat-label">Parking Bookings</span>
                </div>
            </div>

            <!-- Card 4: Slot Allocations -->
            <div class="glass-card stat-card">
                <div class="stat-icon warning">
                    <i class="fa-solid fa-arrows-spin"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-value" id="stat-available-slots">0 / 0</span>
                    <span class="stat-label">Available Slots</span>
                </div>
            </div>
        </section>

        <!-- Core Grid: Left (Live Map) & Right (Access logs) -->
        <div class="dashboard-layout">
            
            <!-- Left Panel: Live Slots Map Grid View -->
            <div style="display: flex; flex-direction: column;">
                <div class="glass-card live-map-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.75rem; margin-bottom: 1rem;">
                        <h3><i class="fa-solid fa-server" style="color: var(--secondary);"></i> Live Slots Grid Inspector</h3>
                        <div style="display: flex; gap: 1rem; font-size: 0.75rem;">
                            <span><span class="slot-led" style="display:inline-block; vertical-align:middle; width:8px; height:8px; background:var(--vacant); box-shadow:0 0 5px var(--vacant); margin-right:4px;"></span> Vacant</span>
                            <span><span class="slot-led" style="display:inline-block; vertical-align:middle; width:8px; height:8px; background:var(--occupied); box-shadow:0 0 5px var(--occupied); margin-right:4px;"></span> Occupied</span>
                            <span><span class="slot-led" style="display:inline-block; vertical-align:middle; width:8px; height:8px; background:var(--reserved); box-shadow:0 0 5px var(--reserved); margin-right:4px;"></span> Reserved</span>
                        </div>
                    </div>
                    
                    <div class="slots-container" id="admin-slots-grid">
                        <!-- Filled dynamically by dashboard.js -->
                    </div>
                </div>
            </div>

            <!-- Right Panel: Gate Logs Feed -->
            <div style="display: flex; flex-direction: column; gap: 2rem;">
                <div class="glass-card" style="flex: 1;">
                    <h3><i class="fa-solid fa-door-open" style="color: var(--secondary);"></i> Entry/Exit Gate Logs</h3>
                    <p style="font-size: 0.8rem; color: var(--text-muted);">Real-time authentication records at the barrier terminals.</p>
                    
                    <div style="overflow-x: auto; width: 100%;">
                        <table class="log-table">
                            <thead>
                                <tr>
                                    <th>Time</th>
                                    <th>Terminal</th>
                                    <th>Code/Plate</th>
                                    <th>Auth</th>
                                </tr>
                            </thead>
                            <tbody id="gate-logs-table-body">
                                <tr>
                                    <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                                        No gate logs recorded yet.
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </div> <!-- End Core Grid -->

        <!-- Charts Section (Dynamically Loaded) -->
        <h2 style="margin-top: 2rem; margin-bottom: 1rem;"><i class="fa-solid fa-chart-column" style="color: var(--primary);"></i> Performance Visualizations</h2>
        
        <section class="charts-container">
            <!-- Chart 1: Hourly Occupancy Profiles -->
            <div class="glass-card chart-card">
                <h3>Occupancy Traffic Pattern</h3>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 1rem;">Slot usage profile at different times during the day.</p>
                <div style="position: relative; height: 220px; width: 100%;">
                    <canvas id="occupancyChart"></canvas>
                </div>
            </div>
            
            <!-- Chart 2: Weekly Revenue Patterns -->
            <div class="glass-card chart-card">
                <h3>Revenue Trend (Last 7 Days)</h3>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 1rem;">Daily totals from billing transactions.</p>
                <div style="position: relative; height: 220px; width: 100%;">
                    <canvas id="revenueChart"></canvas>
                </div>
            </div>
        </section>
        
    </div>

    <!-- Toast message popup wrapper -->
    <div id="toast" class="toast-msg">
        <i class="fa-solid fa-info-circle"></i>
        <span id="toast-text"></span>
    </div>

    <footer style="text-align: center; padding: 2rem 0; border-top: 1px solid var(--border-glass); margin-top: 4rem; color: var(--text-muted); font-size: 0.85rem;">
        <p>&copy; 2026 Smart Parking Management IoT System. Owner analytics portal.</p>
    </footer>

    <!-- Main JavaScript Dashboard logic -->
    <script src="js/dashboard.js"></script>
</body>
</html>
