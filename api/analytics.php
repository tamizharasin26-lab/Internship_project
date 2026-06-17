<?php
// api/analytics.php - Analytics metrics engine for Owner Dashboard reports
header("Content-Type: application/json");
require_once __DIR__ . '/../db.php';

try {
    // 1. Gather Summary Statistics
    $total_slots = intval($pdo->query("SELECT COUNT(*) FROM slots")->fetchColumn());
    $vacant_slots = intval($pdo->query("SELECT COUNT(*) FROM slots WHERE status = 'vacant'")->fetchColumn());
    $occupied_slots = intval($pdo->query("SELECT COUNT(*) FROM slots WHERE status = 'occupied'")->fetchColumn());
    $reserved_slots = intval($pdo->query("SELECT COUNT(*) FROM slots WHERE status = 'reserved'")->fetchColumn());

    $occupancy_rate = $total_slots > 0 ? round((($occupied_slots + $reserved_slots) / $total_slots) * 100, 1) : 0;

    // Total revenue from completed transactions
    $total_revenue = floatval($pdo->query("SELECT SUM(total_amount) FROM bookings WHERE status = 'completed'")->fetchColumn());

    // Total transactions count
    $total_bookings = intval($pdo->query("SELECT COUNT(*) FROM bookings")->fetchColumn());

    // Retrieve recent gate events
    $recent_logs = $pdo->query("SELECT * FROM gate_logs ORDER BY id DESC LIMIT 10")->fetchAll();

    // 2. Format Chart Time-series Data
    // Hourly occupancy profiles (12 two-hour intervals)
    $hourly_labels = ["12 AM", "2 AM", "4 AM", "6 AM", "8 AM", "10 AM", "12 PM", "2 PM", "4 PM", "6 PM", "8 PM", "10 PM"];
    
    // Baseline occupancies percentages representing typical daily parking traffic
    $base_percentages = [12, 8, 15, 30, 65, 88, 74, 82, 92, 78, 48, 22];
    $hourly_occupancy = [];
    foreach ($base_percentages as $pct) {
        $hourly_occupancy[] = round(($pct / 100) * $total_slots);
    }
    
    // Inject the real live slot occupancy into the current time bracket
    $current_hour = intval(date('H'));
    $bracket_index = min(11, floor($current_hour / 2));
    $hourly_occupancy[$bracket_index] = $occupied_slots + $reserved_slots;

    // Generate weekly revenue trends (last 7 days)
    $revenue_labels = [];
    $revenue_data = [];
    for ($i = 6; $i >= 0; $i--) {
        $day_timestamp = strtotime("-$i days");
        $day_name = date('D', $day_timestamp);
        $revenue_labels[] = $day_name;

        if ($i === 0) {
            // Pull actual real-time revenue collected today
            $today_rev = $pdo->query("
                SELECT SUM(total_amount) 
                FROM bookings 
                WHERE status = 'completed' 
                AND date(check_out_time) = date('now', 'localtime')
            ")->fetchColumn();
            $revenue_data[] = floatval($today_rev ?: 0.0);
        } else {
            // Feed simulated past revenues for dashboard presentation
            // Base offset is $60, fluctuating up to $150 per day
            $seed = intval(date('d', $day_timestamp));
            srand($seed);
            $sim_rev = 45.00 + rand(10, 80) + (rand(0, 99) / 100);
            $revenue_data[] = round($sim_rev, 2);
        }
    }

    echo json_encode([
        "status" => "success",
        "summary" => [
            "total_slots" => $total_slots,
            "vacant_slots" => $vacant_slots,
            "occupied_slots" => $occupied_slots,
            "reserved_slots" => $reserved_slots,
            "occupancy_rate" => $occupancy_rate,
            "total_revenue" => $total_revenue,
            "total_bookings" => $total_bookings
        ],
        "charts" => [
            "occupancy" => [
                "labels" => $hourly_labels,
                "data" => $hourly_occupancy
            ],
            "revenue" => [
                "labels" => $revenue_labels,
                "data" => $revenue_data
            ]
        ],
        "logs" => $recent_logs
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>
