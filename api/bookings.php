<?php
// api/bookings.php - Customer reservations, check-in registration, and billing history
header("Content-Type: application/json");
require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $history = isset($_GET['history']) && $_GET['history'] === 'true';
    $license = $_GET['license_plate'] ?? '';

    try {
        if ($history) {
            // Retrieve history of completed sessions
            if ($license !== '') {
                $stmt = $pdo->prepare("SELECT b.*, s.name as slot_name FROM bookings b JOIN slots s ON b.slot_id = s.id WHERE b.status = 'completed' AND b.license_plate = ? ORDER BY b.check_out_time DESC");
                $stmt->execute([$license]);
            } else {
                $stmt = $pdo->query("SELECT b.*, s.name as slot_name FROM bookings b JOIN slots s ON b.slot_id = s.id WHERE b.status = 'completed' ORDER BY b.check_out_time DESC LIMIT 20");
            }
            $data = $stmt->fetchAll();
            echo json_encode(["status" => "success", "data" => $data]);
        } else {
            // Retrieve active session for a specific license plate
            if ($license !== '') {
                $stmt = $pdo->prepare("SELECT b.*, s.name as slot_name FROM bookings b JOIN slots s ON b.slot_id = s.id WHERE b.status IN ('reserved', 'parked') AND b.license_plate = ? ORDER BY b.id DESC LIMIT 1");
                $stmt->execute([$license]);
                $data = $stmt->fetch();
                echo json_encode(["status" => "success", "data" => $data ?: null]);
            } else {
                // Return all active parking sessions
                $stmt = $pdo->query("SELECT b.*, s.name as slot_name FROM bookings b JOIN slots s ON b.slot_id = s.id WHERE b.status IN ('reserved', 'parked') ORDER BY b.id DESC");
                $data = $stmt->fetchAll();
                echo json_encode(["status" => "success", "data" => $data]);
            }
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
    $action = $input['action'] ?? '';

    if ($action === 'reserve') {
        $slot_id = $input['slot_id'] ?? null;
        $license = strtoupper(trim($input['license_plate'] ?? ''));

        if (!$slot_id || empty($license)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Missing slot_id or license_plate"]);
            exit;
        }

        try {
            // Get target slot state
            $stmt = $pdo->prepare("SELECT * FROM slots WHERE id = ?");
            $stmt->execute([$slot_id]);
            $slot = $stmt->fetch();

            if (!$slot) {
                http_response_code(404);
                echo json_encode(["status" => "error", "message" => "Slot not found"]);
                exit;
            }

            if ($slot['status'] !== 'vacant') {
                http_response_code(400);
                echo json_encode(["status" => "error", "message" => "Selected slot is already reserved or occupied."]);
                exit;
            }

            // Check if vehicle has an active session
            $stmtActive = $pdo->prepare("SELECT COUNT(*) FROM bookings WHERE license_plate = ? AND status IN ('reserved', 'parked')");
            $stmtActive->execute([$license]);
            if ($stmtActive->fetchColumn() > 0) {
                http_response_code(400);
                echo json_encode(["status" => "error", "message" => "This license plate already has an active reservation or checked-in vehicle."]);
                exit;
            }

            $pdo->beginTransaction();

            // Generate unique checkout QR key
            $qr = "QR-" . strtoupper(substr(md5(uniqid($license, true)), 0, 8));

            // Insert booking
            $ins = $pdo->prepare("INSERT INTO bookings (slot_id, license_plate, qr_code, status, reserved_at) VALUES (?, ?, ?, 'reserved', datetime('now', 'localtime'))");
            $ins->execute([$slot_id, $license, $qr]);

            // Mark slot as reserved
            $upSlot = $pdo->prepare("UPDATE slots SET status = 'reserved', updated_at = datetime('now', 'localtime') WHERE id = ?");
            $upSlot->execute([$slot_id]);

            $pdo->commit();

            echo json_encode([
                "status" => "success",
                "message" => "Slot A-" . $slot_id . " has been successfully reserved.",
                "data" => [
                    "slot_id" => $slot_id,
                    "slot_name" => $slot['name'],
                    "license_plate" => $license,
                    "qr_code" => $qr,
                    "status" => "reserved"
                ]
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
