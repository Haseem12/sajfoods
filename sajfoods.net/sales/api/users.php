<?php
// Complete PHP API for SAJ Foods User Management (v4 - Focused Fix)
// Place this file at: sajfoods.net/sales/api/users.php

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// --- Database Configuration ---
$servername = "localhost";
$username = "sajfood1_sageer";
$password = "Sajfoods1234@";
$dbname = "sajfood1_sajsystem";

// --- Error Logging ---
function log_error($message) {
    error_log(date('[Y-m-d H:i:s] ') . $message . "\n", 3, "api_errors.log");
}

// --- Database Connection ---
try {
    $pdo = new PDO("mysql:host=$servername;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    log_error("Database Connection Failed: " . $e->getMessage());
    http_response_code(503); // Service Unavailable
    echo json_encode(['success' => false, 'error' => 'Database connection failed. Please try again later.']);
    exit();
}

$input = json_decode(file_get_contents('php://input'), true);

// --- Request Routing ---
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($input['action'])) {
    switch ($input['action']) {
        case 'login':
            handle_login($pdo, $input);
            break;
        case 'create':
            handle_create_user($pdo, $input);
            break;
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invalid action specified.']);
            break;
    }
} else {
    // Fallback for other methods or missing action
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed or action not specified.']);
}

// --- Login Handler ---
function handle_login($pdo, $input) {
    if (!isset($input['username']) || !isset($input['password'])) {
        http_response_code(400); // Bad Request
        echo json_encode(['success' => false, 'error' => 'Username and password are required.']);
        return;
    }

    $username = trim($input['username']);
    $password = $input['password'];

    try {
        $stmt = $pdo->prepare("SELECT id, username, role, password FROM auth WHERE username = ?");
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
            http_response_code(401); // Unauthorized
            log_error("Failed login attempt for username: " . $username);
            echo json_encode(['success' => false, 'error' => 'Invalid username or password.']);
        }
    } catch (PDOException $e) {
        log_error("Login DB Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Database error during login.']);
    }
}

// --- User Creation Handler ---
function handle_create_user($pdo, $input) {
    if (!isset($input['username']) || !isset($input['password']) || !isset($input['role'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Missing required fields: username, password, role']);
        return;
    }

    $username = trim($input['username']);
    $password = $input['password'];
    $role = $input['role'];
    $validRoles = ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep', 'Production'];

    if (empty($username) || empty($password) || !in_array($role, $validRoles)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid data provided. Check username, password, and role.']);
        return;
    }

    try {
        // Check if username exists
        $stmt = $pdo->prepare("SELECT id FROM auth WHERE username = ?");
        $stmt->execute([$username]);
        if ($stmt->fetch()) {
            http_response_code(409); // Conflict
            echo json_encode(['success' => false, 'error' => 'Username already exists.']);
            return;
        }

        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        
        $stmt = $pdo->prepare("INSERT INTO auth (username, password, role) VALUES (?, ?, ?)");
        $stmt->execute([$username, $hashedPassword, $role]);
        $userId = $pdo->lastInsertId();

        $stmt = $pdo->prepare("SELECT id, username, role FROM auth WHERE id = ?");
        $stmt->execute([$userId]);
        $newUser = $stmt->fetch();

        http_response_code(201); // Created
        echo json_encode(['success' => true, 'message' => 'User created successfully.', 'user' => $newUser]);

    } catch (PDOException $e) {
        log_error("Create User DB Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Database error during user creation.']);
    }
}
?>