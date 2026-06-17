<?php
// api/slots.php - Manage and update parking slot states
header("Content-Type: application/json");
require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $pdo->query("SELECT * FROM slots ORDER BY id ASC");
        $slots = $stmt->fetchAll();
        echo json_encode(["status" => "success", "data" => $slots]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}

if ($method === 'POST') {
    // Read input payload
    $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
    $action = $input['action'] ?? '';

    // Handle IoT Sensor Trigger Simulation
    if ($action === 'update') {
        $slot_id = $input['slot_id'] ?? null;
        $sensor_value = isset($input['sensor_value']) ? intval($input['sensor_value']) : null; // 0 = empty, 1 = occupied
        
        if ($slot_id === null || $sensor_value === null) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Missing slot_id or sensor_value"]);
            exit;
        }

        try {
            $stmt = $pdo->prepare("SELECT * FROM slots WHERE id = ?");
            $stmt->execute([$slot_id]);
            $slot = $stmt->fetch();

            if (!$slot) {
                http_response_code(404);
                echo json_encode(["status" => "error", "message" => "Slot not found"]);
                exit;
            }

            $pdo->beginTransaction();

            // Set sensor value
            $upSlotSensor = $pdo->prepare("UPDATE slots SET sensor_value = ? WHERE id = ?");
            $upSlotSensor->execute([$sensor_value, $slot_id]);

            if ($sensor_value === 1) {
                // Vehicle occupies the slot.
                // If it is reserved, keep it reserved but mark it as occupied since the vehicle is now parked there.
                // If it was vacant, set it to occupied (instant drive-in check-in, without reservation).
                $stmtBook = $pdo->prepare("SELECT * FROM bookings WHERE slot_id = ? AND status IN ('reserved', 'parked') ORDER BY id DESC LIMIT 1");
                $stmtBook->execute([$slot_id]);
                $booking = $stmtBook->fetch();

                if ($booking) {
                    // If it was reserved, update it to parked (checked-in at slot)
                    if ($booking['status'] === 'reserved') {
                        $upBooking = $pdo->prepare("UPDATE bookings SET status = 'parked', check_in_time = datetime('now', 'localtime') WHERE id = ?");
                        $upBooking->execute([$booking['id']]);
                    }
                } else {
                    // Instant ad-hoc drive-in. Create a booking on the fly
                    $license = "DRIVE-IN-" . rand(1000, 9999);
                    $qr = "QR-DRIVE-" . uniqid();
                    $insBooking = $pdo->prepare("INSERT INTO bookings (slot_id, license_plate, qr_code, status, check_in_time) VALUES (?, ?, ?, 'parked', datetime('now', 'localtime'))");
                    $insBooking->execute([$slot_id, $license, $qr]);
                }

                // Update slot state to occupied
                $upSlot = $pdo->prepare("UPDATE slots SET status = 'occupied', updated_at = datetime('now', 'localtime') WHERE id = ?");
                $upSlot->execute([$slot_id]);

            } else {
                // Vehicle vacates the slot.
                // Find any active booking at this slot
                $stmtBook = $pdo->prepare("SELECT * FROM bookings WHERE slot_id = ? AND status = 'parked' ORDER BY id DESC LIMIT 1");
                $stmtBook->execute([$slot_id]);
                $booking = $stmtBook->fetch();

                // If booking exists, we do NOT complete it yet (the user completes and pays when scanning the QR at the exit gate).
                // However, the slot itself becomes vacant now so others can see it's open, OR if there's a reservation pending, it goes back to reserved.
                $stmtRes = $pdo->prepare("SELECT COUNT(*) FROM bookings WHERE slot_id = ? AND status = 'reserved'");
                $stmtRes->execute([$slot_id]);
                $hasReservation = $stmtRes->fetchColumn() > 0;

                $newStatus = $hasReservation ? 'reserved' : 'vacant';

                $upSlot = $pdo->prepare("UPDATE slots SET status = ?, updated_at = datetime('now', 'localtime') WHERE id = ?");
                $upSlot->execute([$newStatus, $slot_id]);
            }

            $pdo->commit();
            echo json_encode(["status" => "success", "message" => "Sensor state updated", "slot_status" => $sensor_value === 1 ? 'occupied' : 'vacant']);

        } catch (Exception $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        exit;
    }

    // Handle Dynamically Scaling/Resizing the Parking Slot count
    if ($action === 'resize') {
        $count = isset($input['count']) ? intval($input['count']) : 0;
        if ($count < 8 || $count > 120) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Slot count must be between 8 and 120."]);
            exit;
        }

        try {
            $slots = $pdo->query("SELECT * FROM slots ORDER BY id ASC")->fetchAll();
            $current_count = count($slots);

            if ($count === $current_count) {
                echo json_encode(["status" => "success", "message" => "Count unchanged", "count" => $count]);
                exit;
            }

            $pdo->beginTransaction();

            if ($count > $current_count) {
                // Add new slots
                $to_add = $count - $current_count;
                for ($i = 1; $i <= $to_add; $i++) {
                    $next_num = $current_count + $i;
                    $floor = ceil($next_num / 6); // 6 slots per floor
                    $floor_letter = chr(65 + ($floor - 1) % 26);
                    $slot_num = (($next_num - 1) % 6) + 1;
                    $name = "$floor_letter-$slot_num";

                    // Handle name duplicate collisions
                    $check = $pdo->prepare("SELECT COUNT(*) FROM slots WHERE name = ?");
                    $check->execute([$name]);
                    if ($check->fetchColumn() > 0) {
                        $name = "$floor_letter-$slot_num-" . rand(10, 99);
                    }

                    // Alternate sensors between ultrasonic and infrared (IR)
                    $sensor_type = ($next_num % 2 === 0) ? 'ultrasonic' : 'ir';

                    $stmt = $pdo->prepare("INSERT INTO slots (name, floor, status, sensor_type) VALUES (?, ?, 'vacant', ?)");
                    $stmt->execute([$name, $floor, $sensor_type]);
                }
            } else {
                // Scale down (remove slots)
                $to_remove = $current_count - $count;

                // First find vacant slots to delete to avoid deleting active bookings
                $stmt = $pdo->prepare("SELECT id FROM slots WHERE status = 'vacant' ORDER BY id DESC LIMIT ?");
                $stmt->execute([$to_remove]);
                $delete_ids = $stmt->fetchAll(PDO::FETCH_COLUMN);

                // If not enough vacant slots, delete others starting from highest ID
                if (count($delete_ids) < $to_remove) {
                    $needed = $to_remove - count($delete_ids);
                    $exclude = empty($delete_ids) ? "0" : implode(",", $delete_ids);
                    $stmt2 = $pdo->query("SELECT id FROM slots WHERE id NOT IN ($exclude) ORDER BY id DESC LIMIT $needed");
                    $additional_ids = $stmt2->fetchAll(PDO::FETCH_COLUMN);
                    $delete_ids = array_merge($delete_ids, $additional_ids);
                }

                if (!empty($delete_ids)) {
                    $placeholders = implode(",", array_fill(0, count($delete_ids), "?"));

                    // Set bookings references to null or delete associated bookings
                    $delBookings = $pdo->prepare("DELETE FROM bookings WHERE slot_id IN ($placeholders)");
                    $delBookings->execute($delete_ids);

                    $delSlots = $pdo->prepare("DELETE FROM slots WHERE id IN ($placeholders)");
                    $delSlots->execute($delete_ids);
                }
            }

            $pdo->commit();
            $final_count = $pdo->query("SELECT COUNT(*) FROM slots")->fetchColumn();

            echo json_encode([
                "status" => "success",
                "message" => "Parking slots successfully scaled to $final_count slots.",
                "count" => $final_count
            ]);

        } catch (Exception $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        exit;
    }
}

http_response_code(405);
echo json_encode(["status" => "error", "message" => "Method Not Allowed"]);
?>
