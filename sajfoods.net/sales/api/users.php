<?php
// Complete PHP API for SAJ Foods User Management
// Place this file at: sajfoods.net/sales/api/users.php

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database configuration - Update these with your actual database credentials
$servername = "localhost";
$username = "sajfood1_sageer";
$password = "Sajfoods1234@";
$dbname = "sajfood1_sajsystem";


// Error logging function
function logError($message) {
    error_log(date('Y-m-d H:i:s') . " - SAJ Foods API Error: " . $message . "\n", 3, "api_errors.log");
}

// Database connection with error handling
try {
   $pdo = new PDO("mysql:host=$servername;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    logError("Database connection failed: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed', 'details' => $e->getMessage()]);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

// Route requests based on HTTP method
switch ($method) {
    case 'GET':
        handleGet($pdo);
        break;
    case 'POST':
        // Explicitly check for an action in the POST request body
        if (!isset($input['action'])) {
            http_response_code(400);
            echo json_encode(['error' => 'No action specified for POST request.']);
            exit();
        }
        
        if ($input['action'] === 'login') {
            handleLogin($pdo, $input);
        } elseif ($input['action'] === 'create') {
            handleCreateUser($pdo, $input);
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid action specified.']);
            exit();
        }
        break;
    case 'PUT':
        handlePut($pdo, $input);
        break;
    case 'DELETE':
        handleDelete($pdo, $input);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

// Handle GET requests - Fetch users
function handleGet($pdo) {
    try {
        if (isset($_GET['id'])) {
            $stmt = $pdo->prepare("SELECT id, username, role, created_at, updated_at FROM users WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $user = $stmt->fetch();
            if ($user) {
                echo json_encode($user);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'User not found']);
            }
        } else {
            $stmt = $pdo->query("SELECT id, username, role, created_at, updated_at FROM users ORDER BY created_at DESC");
            $users = $stmt->fetchAll();
            echo json_encode($users);
        }
    } catch (PDOException $e) {
        logError("GET request failed: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Database error occurred', 'details' => $e->getMessage()]);
    }
}

// Handle Login requests
function handleLogin($pdo, $input) {
    try {
        if (!isset($input['username']) || !isset($input['password'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Username and password are required']);
            return;
        }

        $username = trim($input['username']);
        $password = $input['password'];

        $stmt = $pdo->prepare("SELECT id, username, role, password FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password'])) {
            // Password is correct, return user data (without the password hash)
            unset($user['password']);
            echo json_encode([
                'success' => true,
                'message' => 'Login successful',
                'user' => $user
            ]);
        } else {
            // Invalid credentials
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Invalid username or password']);
        }
    } catch (PDOException $e) {
        logError("Login failed: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Database error during login']);
    }
}


// Handle POST requests - Create new user
function handleCreateUser($pdo, $input) {
    try {
        if (!isset($input['username']) || !isset($input['password']) || !isset($input['role'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing required fields: username, password, role']);
            return;
        }

        $username = trim($input['username']);
        $password = $input['password'];
        $role = $input['role'];

        if (empty($username) || empty($password)) {
            http_response_code(400);
            echo json_encode(['error' => 'Username and password cannot be empty']);
            return;
        }

        $validRoles = ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep'];
        if (!in_array($role, $validRoles)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid role.']);
            return;
        }

        $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
        $stmt->execute([$username]);
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Username already exists']);
            return;
        }

        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

        $stmt = $pdo->prepare("INSERT INTO users (username, password, role, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())");
        $stmt->execute([$username, $hashedPassword, $role]);
        $userId = $pdo->lastInsertId();
        
        $stmt = $pdo->prepare("SELECT id, username, role, created_at, updated_at FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        http_response_code(201);
        echo json_encode(['success' => true, 'message' => 'User created successfully', 'user' => $user]);
        
    } catch (PDOException $e) {
        logError("POST request failed: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to create user', 'details' => $e->getMessage()]);
    }
}

// Handle PUT requests - Update existing user
function handlePut($pdo, $input) {
    try {
        if (!isset($input['id'])) { http_response_code(400); echo json_encode(['error' => 'User ID is required']); return; }
        $userId = (int)$input['id'];
        $updates = [];
        $params = [];
        $stmt = $pdo->prepare("SELECT id FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        if (!$stmt->fetch()) { http_response_code(404); echo json_encode(['error' => 'User not found']); return; }
        if (isset($input['username']) && !empty(trim($input['username']))) {
            $newUsername = trim($input['username']);
            $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
            $stmt->execute([$newUsername, $userId]);
            if ($stmt->fetch()) { http_response_code(409); echo json_encode(['error' => 'Username already exists']); return; }
            $updates[] = "username = ?"; $params[] = $newUsername;
        }
        if (isset($input['password']) && !empty($input['password'])) {
            $updates[] = "password = ?"; $params[] = password_hash($input['password'], PASSWORD_DEFAULT);
        }
        if (isset($input['role'])) {
            // Unified role list for consistency
            $validRoles = ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep']; 
            if (!in_array($input['role'], $validRoles)) { http_response_code(400); echo json_encode(['error' => 'Invalid role']); return; }
            $updates[] = "role = ?"; $params[] = $input['role'];
        }
        if (empty($updates)) { http_response_code(400); echo json_encode(['error' => 'No valid fields to update']); return; }
        $updates[] = "updated_at = NOW()"; $params[] = $userId;
        $sql = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?";
        $stmt = $pdo->prepare($sql); $stmt->execute($params);
        $stmt = $pdo->prepare("SELECT id, username, role, created_at, updated_at FROM users WHERE id = ?");
        $stmt->execute([$userId]); $user = $stmt->fetch();
        echo json_encode(['message' => 'User updated successfully', 'user' => $user]);
    } catch (PDOException $e) { logError("PUT request failed: " . $e->getMessage()); http_response_code(500); echo json_encode(['error' => 'Failed to update user', 'details' => $e->getMessage()]); }
}

// Handle DELETE requests - Delete user
function handleDelete($pdo, $input) {
    try {
        if (!isset($input['id'])) { http_response_code(400); echo json_encode(['error' => 'User ID is required']); return; }
        $userId = (int)$input['id'];
        $stmt = $pdo->prepare("SELECT username, role FROM users WHERE id = ?");
        $stmt->execute([$userId]); $user = $stmt->fetch();
        if (!$user) { http_response_code(404); echo json_encode(['error' => 'User not found']); return; }
        // Use 'Admin' for consistency
        if ($user['role'] === 'Admin') {
            $stmt = $pdo->query("SELECT COUNT(*) as admin_count FROM users WHERE role = 'Admin'");
            if ($stmt->fetch()['admin_count'] <= 1) { http_response_code(400); echo json_encode(['error' => 'Cannot delete the last admin']); return; }
        }
        $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?"); $stmt->execute([$userId]);
        echo json_encode(['message' => 'User deleted successfully', 'deleted_user' => ['id' => $userId, 'username' => $user['username'], 'role' => $user['role']]]);
    } catch (PDOException $e) { logError("DELETE request failed: " . $e->getMessage()); http_response_code(500); echo json_encode(['error' => 'Failed to delete user', 'details' => $e->getMessage()]); }
}
?>
    