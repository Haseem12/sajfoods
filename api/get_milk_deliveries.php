<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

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

// --- Fetch Milk Deliveries ---
$sql = "SELECT d.id, d.deliveryId, d.deliveryDate, d.supplierId, s.name as supplierName, d.quantityLtrs, d.temperature, d.fatPercentage, d.status, d.notes, d.createdAt, d.updatedAt 
        FROM milk_deliveries d
        LEFT JOIN ledger_accounts s ON d.supplierId = s.id
        ORDER BY d.deliveryDate DESC, d.createdAt DESC";
        
$result = $conn->query($sql);

$deliveries = [];
if ($result) {
    while ($row = $result->fetch_assoc()) {
         // Ensure numeric types are correctly cast
        $row['quantityLtrs'] = (float)$row['quantityLtrs'];
        $row['temperature'] = isset($row['temperature']) ? (float)$row['temperature'] : null;
        $row['fatPercentage'] = isset($row['fatPercentage']) ? (float)$row['fatPercentage'] : null;
        $deliveries[] = $row;
    }
    echo json_encode(["success" => true, "data" => $deliveries]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to fetch milk deliveries.", "error" => $conn->error]);
}

$conn->close();
?>
