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

// --- Fetch Raw Materials ---
$sql = "SELECT id, name, description, category, sku, unitOfMeasure, litres, stock, costPrice, lowStockThreshold, imageUrl, supplierId, createdAt, updatedAt FROM raw_materials ORDER BY name ASC";
$result = $conn->query($sql);

$materials = [];
if ($result) {
    while ($row = $result->fetch_assoc()) {
        // Ensure numeric types are correctly cast
        $row['stock'] = (float)$row['stock'];
        $row['costPrice'] = (float)$row['costPrice'];
        $row['lowStockThreshold'] = (float)$row['lowStockThreshold'];
        $row['litres'] = isset($row['litres']) ? (float)$row['litres'] : null;
        $materials[] = $row;
    }
    echo json_encode(["success" => true, "data" => $materials]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to fetch raw materials.", "error" => $conn->error]);
}

$conn->close();
?>
