
<?php
header("Access-Control-Allow-Origin: *"); // Allow requests from any origin
header("Access-Control-Allow-Methods: POST, GET, OPTIONS"); // Allowed HTTP methods
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With"); // Allowed headers
header("Content-Type: application/json; charset=UTF-8");

// Handle OPTIONS request (pre-flight)
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// --- Database Connection (replace with your actual connection logic) ---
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
// --- End Database Connection ---

$requestData = json_decode(file_get_contents("php://input"));

if (!$requestData || !isset($requestData->items) || !is_array($requestData->items) || empty($requestData->items)) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "No items provided in the batch or invalid payload."]);
    exit();
}

$batchItems = $requestData->items;
$batchLogNumber = $requestData->batchLogNumber ?? "BATCH_" . uniqid(); // Use provided or generate a batch ref

$conn->begin_transaction();
$errors = [];
$successCount = 0;
$processedItemDetails = []; // To return some info about what was processed

try {
    // Prepare statements outside the loop for efficiency
    $stmtLog = $conn->prepare("INSERT INTO product_stock_adjustment_logs (id, logNumber, productId, productName, quantityAdjusted, adjustmentType, adjustmentDate, notes, previousStock, newStock, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    if (!$stmtLog) throw new Exception("Failed to prepare log statement: " . $conn->error);

    $stmtStock = $conn->prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
    if (!$stmtStock) throw new Exception("Failed to prepare stock update statement: " . $conn->error);
    
    $stmtFetchStock = $conn->prepare("SELECT stock FROM products WHERE id = ? FOR UPDATE"); // Lock row
    if (!$stmtFetchStock) throw new Exception("Failed to prepare stock fetch statement: " . $conn->error);


    foreach ($batchItems as $item) {
        // Validate each item's essential fields
        if (!isset($item->productId) || empty($item->productId) ||
            !isset($item->productName) || empty($item->productName) ||
            !isset($item->quantityAdjusted) || !is_numeric($item->quantityAdjusted) || $item->quantityAdjusted <= 0 ||
            !isset($item->adjustmentType) || empty($item->adjustmentType) ||
            !isset($item->adjustmentDate) || empty($item->adjustmentDate) ||
            !isset($item->createdAt) || empty($item->createdAt)) {
            $errors[] = "Skipping item due to missing/invalid data: " . ($item->productName ?? 'Unknown Product');
            continue;
        }

        // 1. Fetch current stock FOR UPDATE
        $stmtFetchStock->bind_param("s", $item->productId);
        $stmtFetchStock->execute();
        $resultCurrentStock = $stmtFetchStock->get_result();
        if ($resultCurrentStock->num_rows === 0) {
            $errors[] = "Product ID " . htmlspecialchars($item->productId) . " not found for item '" . htmlspecialchars($item->productName) . "'.";
            continue; // Skip this item
        }
        $currentProductStockRow = $resultCurrentStock->fetch_assoc();
        $previousStock = (float)($currentProductStockRow['stock'] ?? 0); // Use fetched stock
        $newStock = $previousStock + (float)$item->quantityAdjusted;


        // 2. Insert into product_stock_adjustment_logs
        $logId = "stklog_" . uniqid("", true); 
        $logNumber = $item->logNumber ?? ($batchLogNumber . "_ITEM_" . uniqid()); // Ensure each log has a unique number

        // Ensure all bound parameters are not null where DB expects NOT NULL
        $notes = $item->notes ?? null;
        // Assuming 'adjustmentType' is sent correctly from frontend (e.g., 'ADDITION')
        // 'recordedBy' can be added if available from session/auth

        $stmtLog->bind_param(
            "ssssdssdsss", 
            $logId, 
            $logNumber, 
            $item->productId, 
            $item->productName, 
            $item->quantityAdjusted, 
            $item->adjustmentType, 
            $item->adjustmentDate, 
            $notes, 
            $previousStock, // Use the fetched previous stock
            $newStock, // Calculated new stock
            $item->createdAt
        );

        if (!$stmtLog->execute()) {
            $errors[] = "Log creation failed for '" . htmlspecialchars($item->productName) . "': " . $stmtLog->error;
            continue; // Skip to next item on log failure
        }

        // 3. Update products table
        $stmtStock->bind_param("ds", $item->quantityAdjusted, $item->productId);
        if (!$stmtStock->execute()) {
            $errors[] = "Stock update failed for '" . htmlspecialchars($item->productName) . "': " . $stmtStock->error;
            // Consider rolling back this specific log insert if stock update fails, or handle based on requirements
            // For now, we'll collect the error and continue, then decide on commit/rollback for the whole batch
            continue;
        }
        $successCount++;
        $processedItemDetails[] = ["productName" => $item->productName, "quantityAdded" => $item->quantityAdjusted, "newStock" => $newStock];
    }

    $stmtLog->close();
    $stmtStock->close();
    $stmtFetchStock->close();

    if (!empty($errors)) {
        // Decide if partial success is okay or if the whole batch should fail
        // For simplicity, if any error occurred, we roll back the whole batch.
        $conn->rollback();
        http_response_code(400); // Bad Request due to processing errors
        echo json_encode([
            "success" => false, 
            "message" => "Batch stock update failed. " . count($errors) . " item(s) had errors. See details.", 
            "errors" => $errors,
            "processedCount" => $successCount,
            "totalItemsInRequest" => count($batchItems)
        ]);
    } elseif ($successCount === 0 && count($batchItems) > 0) { // No successes but items were present
        $conn->rollback();
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "No items in the batch could be processed successfully.",
            "errors" => $errors, // Should contain reasons if any items were attempted
            "processedCount" => 0,
            "totalItemsInRequest" => count($batchItems)
        ]);
    } else {
        $conn->commit();
        echo json_encode([
            "success" => true, 
            "message" => "Batch stock update successful. " . $successCount . " item(s) processed.",
            "batchLogNumber" => $batchLogNumber,
            "processedItems" => $processedItemDetails
        ]);
    }

} catch (Exception $e) {
    $conn->rollback();
    error_log("Batch Stock Log Save Failed: " . $e->getMessage());
    http_response_code(500); // Internal Server Error
    echo json_encode(["success" => false, "message" => "An internal error occurred: " . $e->getMessage()]);
}

$conn->close();
?>
