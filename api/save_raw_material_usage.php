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
    echo json_encode(["success" => false, "message" => "Database connection failed: " . $conn->connect_error]);
    exit();
}

// --- Get Input Data ---
$data = json_decode(file_get_contents("php://input"));

if (
    !isset($data->rawMaterialId) ||
    !isset($data->quantityUsed) ||
    !isset($data->department) ||
    !isset($data->usageDate)
) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Incomplete usage log data provided."]);
    exit();
}

// --- Main Logic within a Transaction ---
$conn->begin_transaction();

try {
    $rawMaterialId = $data->rawMaterialId;
    $quantityUsed = $data->quantityUsed;
    $department = $data->department;
    $usageDate = $data->usageDate;
    $usageNumber = $data->usageNumber ?? 'USE-' . uniqid();
    $notes = $data->notes ?? '';
    $recordedBy = $data->recordedBy ?? 'System';

    // 1. Check current stock and get material details
    $stmt_check_stock = $conn->prepare("SELECT stock, name, unitOfMeasure FROM raw_materials WHERE id = ? FOR UPDATE");
    $stmt_check_stock->bind_param("s", $rawMaterialId);
    $stmt_check_stock->execute();
    $result = $stmt_check_stock->get_result();
    if ($result->num_rows === 0) {
        throw new Exception("Raw material with ID '{$rawMaterialId}' not found.");
    }
    $material = $result->fetch_assoc();
    $currentStock = $material['stock'];
    $materialName = $material['name'];
    $unitOfMeasure = $material['unitOfMeasure'];

    if ($currentStock < $quantityUsed) {
        throw new Exception("Insufficient stock for '{$materialName}'. Required: {$quantityUsed}, Available: {$currentStock}.");
    }

    // 2. Deduct stock from raw_materials table
    $stmt_update_stock = $conn->prepare("UPDATE raw_materials SET stock = stock - ? WHERE id = ?");
    $stmt_update_stock->bind_param("ds", $quantityUsed, $rawMaterialId);
    if (!$stmt_update_stock->execute()) {
        throw new Exception("Failed to update stock for '{$materialName}'.");
    }
    $stmt_update_stock->close();
    $stmt_check_stock->close();

    // 3. Insert a record into the usage log table
    $log_id = "usage_" . uniqid();
    $stmt_log_usage = $conn->prepare(
        "INSERT INTO raw_material_usage_logs (id, usageNumber, rawMaterialId, rawMaterialName, quantityUsed, unitOfMeasure, department, usageDate, notes, recordedBy, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())"
    );
    $stmt_log_usage->bind_param("ssssdsssss", $log_id, $usageNumber, $rawMaterialId, $materialName, $quantityUsed, $unitOfMeasure, $department, $usageDate, $notes, $recordedBy);
    if (!$stmt_log_usage->execute()) {
        throw new Exception("Failed to log material usage.");
    }
    $stmt_log_usage->close();

    // If all steps were successful, commit the transaction
    $conn->commit();
    http_response_code(200);
    echo json_encode(["success" => true, "message" => "Material usage recorded and stock updated successfully.", "logId" => $log_id]);

} catch (Exception $e) {
    // If any step fails, roll back the entire transaction
    $conn->rollback();
    http_response_code(500);
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}

$conn->close();
?>
