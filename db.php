<?php
// db.php - Database connection and migrations for Smart Parking Management System

$db_file = __DIR__ . '/parking.db';

try {
    $pdo = new PDO("sqlite:" . $db_file);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    // 1. Create slots table
    $pdo->exec("CREATE TABLE IF NOT EXISTS slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        floor INTEGER DEFAULT 1,
        status TEXT CHECK(status IN ('vacant', 'occupied', 'reserved')) DEFAULT 'vacant',
        sensor_type TEXT CHECK(sensor_type IN ('ultrasonic', 'ir')) DEFAULT 'ultrasonic',
        sensor_value INTEGER DEFAULT 0, -- 0 = vacant (no car), 1 = occupied (car detected)
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");

    // 2. Create bookings table
    $pdo->exec("CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slot_id INTEGER,
        license_plate TEXT,
        qr_code TEXT UNIQUE,
        status TEXT CHECK(status IN ('reserved', 'parked', 'completed')) DEFAULT 'reserved',
        reserved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        check_in_time TIMESTAMP,
        check_out_time TIMESTAMP,
        billing_rate REAL DEFAULT 2.50, -- Hourly rate in USD
        total_amount REAL DEFAULT 0.00,
        FOREIGN KEY(slot_id) REFERENCES slots(id)
    )");

    // 3. Create gate_logs table
    $pdo->exec("CREATE TABLE IF NOT EXISTS gate_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        gate_type TEXT CHECK(gate_type IN ('entry', 'exit')),
        scan_type TEXT CHECK(scan_type IN ('rfid', 'qr')),
        identifier TEXT,
        status TEXT, -- 'success', 'denied'
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");

    // Seed default slots if database is empty
    $count = $pdo->query("SELECT COUNT(*) FROM slots")->fetchColumn();
    if ($count == 0) {
        $pdo->beginTransaction();
        
        // Floor 1 (A-1 to A-6) - Ultrasonic sensors
        for ($i = 1; $i <= 6; $i++) {
            $stmt = $pdo->prepare("INSERT INTO slots (name, floor, status, sensor_type) VALUES (?, 1, 'vacant', 'ultrasonic')");
            $stmt->execute(["A-$i"]);
        }
        
        // Floor 2 (B-1 to B-6) - IR sensors
        for ($i = 1; $i <= 6; $i++) {
            $stmt = $pdo->prepare("INSERT INTO slots (name, floor, status, sensor_type) VALUES (?, 2, 'vacant', 'ir')");
            $stmt->execute(["B-$i"]);
        }
        
        $pdo->commit();
    }

} catch (PDOException $e) {
    die("Database initialization error: " . $e->getMessage());
}
?>
