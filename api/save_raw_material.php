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
    !isset($data->name) ||
    !isset($data->category) ||
    !isset($data->sku) ||
    !isset($data->unitOfMeasure) ||
    !isset($data->stock) ||
    !isset($data->costPrice)
) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Incomplete raw material data provided."]);
    exit();
}

$id = $data->id ?? 'raw_' . uniqid();
$name = $data->name;
$description = $data->description ?? '';
$category = $data->category;
$sku = $data->sku;
$unitOfMeasure = $data->unitOfMeasure;
$litres = $data->litres ?? null;
$stock = $data->stock;
$costPrice = $data->costPrice;
$lowStockThreshold = $data->lowStockThreshold ?? 0;
$imageUrl = $data->imageUrl ?? '';
$supplierId = $data->supplierId ?? null;
$createdAt = $data->createdAt ?? date('Y-m-d H:i:s');
$updatedAt = date('Y-m-d H:i:s');


if (isset($data->id)) {
    // --- Update Existing Raw Material ---
    $stmt = $conn->prepare("UPDATE raw_materials SET name=?, description=?, category=?, sku=?, unitOfMeasure=?, litres=?, stock=?, costPrice=?, lowStockThreshold=?, imageUrl=?, supplierId=?, updatedAt=? WHERE id=?");
    $stmt->bind_param("sssssdissssss", $name, $description, $category, $sku, $unitOfMeasure, $litres, $stock, $costPrice, $lowStockThreshold, $imageUrl, $supplierId, $updatedAt, $data->id);

    if ($stmt->execute()) {
        echo json_encode(["success" => true, "message" => "Raw material updated successfully.", "id" => $data->id]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Failed to update raw material.", "error" => $stmt->error]);
    }
} else {
    // --- Insert New Raw Material ---
    $stmt = $conn->prepare("INSERT INTO raw_materials (id, name, description, category, sku, unitOfMeasure, litres, stock, costPrice, lowStockThreshold, imageUrl, supplierId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("sssssdisdsssss", $id, $name, $description, $category, $sku, $unitOfMeasure, $litres, $stock, $costPrice, $lowStockThreshold, $imageUrl, $supplierId, $createdAt, $updatedAt);
    
    if ($stmt->execute()) {
        echo json_encode(["success" => true, "message" => "Raw material added successfully.", "id" => $id]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Failed to add raw material.", "error" => $stmt->error]);
    }
}

$stmt->close();
$conn->close();
?>
