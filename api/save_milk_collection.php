<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// --- Database Connection ---
$servername = "localhost";
$username = "your_db_username";
$password = "your_db_password";
$dbname = "your_db_name";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database connection failed: " . $conn->connect_error]);
    exit();
}

// --- Get Input Data ---
$data = json_decode(file_get_contents("php://input"));

if (
    !isset($data->deliveryId) ||
    !isset($data->deliveryDate) ||
    !isset($data->quantityLtrs)
) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Incomplete milk delivery data provided."]);
    exit();
}

$conn->begin_transaction();

try {
    // --- Define Payload ---
    $id = "milk_" . uniqid();
    $deliveryId = $data->deliveryId;
    $deliveryDate = $data->deliveryDate;
    $quantityLtrs = $data->quantityLtrs;
    $temperature = $data->temperature ?? null;
    $fatPercentage = $data->fatPercentage ?? null;
    $notes = $data->notes ?? '';
    $createdAt = date('Y-m-d H:i:s');
    $updatedAt = date('Y-m-d H:i:s');
    
    // =========================================================================
    // IMPORTANT: The system identifies the milk tank by the SKU 'MILK-TANK-001'.
    // Ensure you have created a raw material item with this exact SKU.
    // =========================================================================
    $milk_material_sku = 'MILK-TANK-001';

    // 1. Log the delivery for record-keeping
    $stmt_log = $conn->prepare(
        "INSERT INTO milk_deliveries (id, deliveryId, deliveryDate, quantityLtrs, temperature, fatPercentage, status, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, 'Accepted', ?, ?, ?)"
    );
    $stmt_log->bind_param("ssdddsiss", $id, $deliveryId, $deliveryDate, $quantityLtrs, $temperature, $fatPercentage, $notes, $createdAt, $updatedAt);

    if (!$stmt_log->execute()) {
        throw new Exception("Failed to log milk delivery: " . $stmt_log->error);
    }
    $stmt_log->close();

    // 2. Update the stock in the raw_materials table using SKU
    $stmt_update_stock = $conn->prepare("UPDATE raw_materials SET stock = stock + ? WHERE sku = ?");
    $stmt_update_stock->bind_param("ds", $quantityLtrs, $milk_material_sku);
    
    if (!$stmt_update_stock->execute()) {
        throw new Exception("Failed to update milk tank stock: " . $stmt_update_stock->error);
    }
    if ($stmt_update_stock->affected_rows === 0) {
        throw new Exception("Milk tank raw material with SKU '{$milk_material_sku}' not found. Please ensure this item exists in the `raw_materials` table.");
    }
    $stmt_update_stock->close();

    // If all successful, commit the transaction
    $conn->commit();
    http_response_code(200);
    echo json_encode(["success" => true, "message" => "Milk collection recorded and stock updated successfully.", "id" => $id]);

} catch (Exception $e) {
    $conn->rollback();
    http_response_code(500);
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}

$conn->close();
?>
