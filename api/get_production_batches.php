<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// --- Database Connection ---
$servername = "localhost";
$username = "your_db_username";
$password = "your_db_password";
$dbname = "your_db_name";

try {
    $conn = new mysqli($servername, $username, $password, $dbname);

    if ($conn->connect_error) {
        throw new Exception("Database connection failed: " . $conn->connect_error);
    }

    // --- Fetch Production Batch Yields ---
    // Production batches are identified by the 'PRODUCTION_YIELD' adjustment type in the product stock log.
    $sql = "SELECT id, logNumber, productId, productName, quantityAdjusted, adjustmentType, adjustmentDate, notes, createdAt 
            FROM product_stock_adjustment_logs 
            WHERE adjustmentType = 'PRODUCTION_YIELD' 
            ORDER BY adjustmentDate DESC, createdAt DESC";
            
    $result = $conn->query($sql);

    if (!$result) {
        throw new Exception("Query failed: " . $conn->error);
    }

    $batches = [];
    while ($row = $result->fetch_assoc()) {
        $row['quantityAdjusted'] = isset($row['quantityAdjusted']) ? (int)$row['quantityAdjusted'] : 0;
        $batches[] = $row;
    }

    http_response_code(200);
    echo json_encode(["success" => true, "data" => $batches]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "An error occurred: " . $e->getMessage()]);
} finally {
    if (isset($conn)) {
        $conn->close();
    }
}
?>