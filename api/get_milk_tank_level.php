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

// --- Fetch Milk Tank Level ---
// =========================================================================
// IMPORTANT: CONFIGURE THIS VALUE
// Replace 'raw_1' with the actual ID of your 'Fresh Cow Milk' item 
// from your `raw_materials` table.
// =========================================================================
$milk_material_id = 'raw_1';

$stmt = $conn->prepare("SELECT stock FROM raw_materials WHERE id = ?");
$stmt->bind_param("s", $milk_material_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $row = $result->fetch_assoc();
    echo json_encode(["success" => true, "data" => ["tankLevelLtrs" => (float)$row['stock']]]);
} else {
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Fresh Cow Milk raw material record not found (ID: {$milk_material_id}). Please ensure this ID exists in the `raw_materials` table."]);
}

$stmt->close();
$conn->close();
?>
