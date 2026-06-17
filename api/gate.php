<?php
// api/gate.php - Automated Entry/Exit gate simulation using RFID or QR code authentication
header("Content-Type: application/json");
require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;

    $gate_type = $input['gate_type'] ?? ''; // 'entry' or 'exit'
    $scan_type = $input['scan_type'] ?? 'qr'; // 'qr' or 'rfid'
    $identifier = trim($input['identifier'] ?? '');

    if (!in_array($gate_type, ['entry', 'exit']) || empty($identifier)) {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "Missing or invalid gate_type or identifier."]);
        exit;
    }

    try {
        $pdo->beginTransaction();

        if ($gate_type === 'entry') {
            // Check for active reservation matching the QR code or RFID license
            $stmt = $pdo->prepare("
                SELECT b.*, s.name as slot_name 
                FROM bookings b 
                JOIN slots s ON b.slot_id = s.id 
                WHERE (b.qr_code = ? OR b.license_plate = ?) AND b.status = 'reserved' 
                LIMIT 1
            ");
            $stmt->execute([$identifier, $identifier]);
            $booking = $stmt->fetch();

            if ($booking) {
                // Check-in: set parked state and start the billing timer
                $upBooking = $pdo->prepare("
                    UPDATE bookings 
                    SET status = 'parked', check_in_time = datetime('now', 'localtime') 
                    WHERE id = ?
                ");
                $upBooking->execute([$booking['id']]);

                // Log entry success
                $insLog = $pdo->prepare("INSERT INTO gate_logs (gate_type, scan_type, identifier, status) VALUES ('entry', ?, ?, 'success')");
                $insLog->execute([$scan_type, $identifier]);

                // Success message for the 16x2 character LCD Screen simulation
                $lcd_line1 = "ACCESS GRANTED";
                $lcd_line2 = "SLOT: " . $booking['slot_name'];

                $pdo->commit();

                echo json_encode([
                    "status" => "success",
                    "action" => "open",
                    "message" => "Gate opened. Proceed to slot " . $booking['slot_name'],
                    "lcd" => [$lcd_line1, $lcd_line2],
                    "booking" => [
                        "license_plate" => $booking['license_plate'],
                        "slot_name" => $booking['slot_name']
                    ]
                ]);
            } else {
                // Denied: No matching reservation found
                $insLog = $pdo->prepare("INSERT INTO gate_logs (gate_type, scan_type, identifier, status) VALUES ('entry', ?, ?, 'denied')");
                $insLog->execute([$scan_type, $identifier]);

                $lcd_line1 = "ACCESS DENIED";
                $lcd_line2 = "NO RESERVATION";

                $pdo->commit();

                echo json_encode([
                    "status" => "denied",
                    "action" => "close",
                    "message" => "Access Denied: No active reservation found for this code.",
                    "lcd" => [$lcd_line1, $lcd_line2]
                ]);
            }
        } else {
            // Exit gate check-out
            $stmt = $pdo->prepare("
                SELECT b.*, s.id as slot_pk, s.name as slot_name 
                FROM bookings b 
                JOIN slots s ON b.slot_id = s.id 
                WHERE (b.qr_code = ? OR b.license_plate = ?) AND b.status = 'parked' 
                LIMIT 1
            ");
            $stmt->execute([$identifier, $identifier]);
            $booking = $stmt->fetch();

            if ($booking) {
                // Calculate parking duration and fees
                $check_in = strtotime($booking['check_in_time'] ?: 'now');
                $check_out = time();

                // Virtual speed-up factor: 20 seconds of real-time equals 1 virtual parking hour
                $seconds_diff = $check_out - $check_in;
                if ($seconds_diff < 5) $seconds_diff = 5; // Min 5 virtual minutes

                $virtual_hours = max(0.1, round($seconds_diff / 20.0, 2));
                $rate = $booking['billing_rate'];
                $amount = round($virtual_hours * $rate, 2);

                // Update booking to completed and write amount
                $upBooking = $pdo->prepare("
                    UPDATE bookings 
                    SET status = 'completed', check_out_time = datetime('now', 'localtime'), total_amount = ? 
                    WHERE id = ?
                ");
                $upBooking->execute([$amount, $booking['id']]);

                // Reset slot back to vacant
                $upSlot = $pdo->prepare("UPDATE slots SET status = 'vacant', sensor_value = 0, updated_at = datetime('now', 'localtime') WHERE id = ?");
                $upSlot->execute([$booking['slot_pk']]);

                // Log exit success
                $insLog = $pdo->prepare("INSERT INTO gate_logs (gate_type, scan_type, identifier, status) VALUES ('exit', ?, ?, 'success')");
                $insLog->execute([$scan_type, $identifier]);

                $lcd_line1 = "PAID: $" . number_format($amount, 2);
                $lcd_line2 = "HAVE A SAFE TRIP";

                $pdo->commit();

                echo json_encode([
                    "status" => "success",
                    "action" => "open",
                    "message" => "Payment processed: $" . number_format($amount, 2) . ". Thank you!",
                    "lcd" => [$lcd_line1, $lcd_line2],
                    "billing" => [
                        "duration_hours" => $virtual_hours,
                        "amount" => $amount
                    ]
                ]);
            } else {
                // Denied: Invalid vehicle exit scan
                $insLog = $pdo->prepare("INSERT INTO gate_logs (gate_type, scan_type, identifier, status) VALUES ('exit', ?, ?, 'denied')");
                $insLog->execute([$scan_type, $identifier]);

                $lcd_line1 = "ACCESS DENIED";
                $lcd_line2 = "INVALID TICKET";

                $pdo->commit();

                echo json_encode([
                    "status" => "denied",
                    "action" => "close",
                    "message" => "Access Denied: Ticket was not found, is already completed, or vehicle has not checked in.",
                    "lcd" => [$lcd_line1, $lcd_line2]
                ]);
            }
        }
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(["status" => "error", "message" => "Method Not Allowed"]);
?>
