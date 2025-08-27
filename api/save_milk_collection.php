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
    !isset($data->deliveryId) ||
    !isset($data->deliveryDate) ||
    !isset($data->supplierId) ||
    !isset($data->quantityLtrs)
) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Incomplete milk delivery data provided."]);
    exit();
}

$id = "milk_" . uniqid();
$deliveryId = $data->deliveryId;
$deliveryDate = $data->deliveryDate;
$supplierId = $data->supplierId;
$quantityLtrs = $data->quantityLtrs;
$temperature = $data->temperature ?? null;
$fatPercentage = $data->fatPercentage ?? null;
$status = $data->status ?? 'Pending Quality Check'; // Default status
$notes = $data->notes ?? '';
$createdAt = date('Y-m-d H:i:s');
$updatedAt = date('Y-m-d H:i:s');

// --- Insert New Milk Delivery Record ---
// This script only logs the delivery. A separate process/script in the QA module
// would handle approving and moving this quantity into the raw_materials stock.
$stmt = $conn->prepare(
    "INSERT INTO milk_deliveries (id, deliveryId, deliveryDate, supplierId, quantityLtrs, temperature, fatPercentage, status, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
);
$stmt->bind_param("ssssddissss", $id, $deliveryId, $deliveryDate, $supplierId, $quantityLtrs, $temperature, $fatPercentage, $status, $notes, $createdAt, $updatedAt);

if ($stmt->execute()) {
    echo json_encode(["success" => true, "message" => "Milk delivery recorded successfully and is pending quality check.", "id" => $id]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to record milk delivery.", "error" => $stmt->error]);
}

$stmt->close();
$conn->close();
?>
