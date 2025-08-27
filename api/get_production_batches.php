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

// --- Fetch Production Batch Yields ---
// Production batches are identified by the 'PRODUCTION_YIELD' adjustment type in the product stock log.
// We can group them by a common identifier if one exists, for now we fetch the individual yield logs.
// A common batch ID can be parsed from the logNumber or notes if a consistent format is used.
$sql = "SELECT id, logNumber, productId, productName, quantityAdjusted, adjustmentType, adjustmentDate, notes, createdAt 
        FROM product_stock_adjustment_logs 
        WHERE adjustmentType = 'PRODUCTION_YIELD' 
        ORDER BY adjustmentDate DESC, createdAt DESC";
        
$result = $conn->query($sql);

$batches = [];
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $row['quantityAdjusted'] = (int)$row['quantityAdjusted'];
        $batches[] = $row;
    }
    echo json_encode(["success" => true, "data" => $batches]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to fetch production batches.", "error" => $conn->error]);
}

$conn->close();
?>
