<?php
session_start();
header('Content-Type: application/json');

require_once 'config.php';

$action = isset($_GET['action']) ? $_GET['action'] : '';
$method = $_SERVER['REQUEST_METHOD'];

// Handle login - allow without session
if ($action === 'login' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $username = $conn->real_escape_string($data['username'] ?? '');
    $password = $data['password'] ?? '';
    
    $result = $conn->query("SELECT * FROM admin_users WHERE username = '$username'");
    $user = $result->fetch_assoc();
    
    if ($user && password_verify($password, $user['password_hash'])) {
        $_SESSION['admin_logged_in'] = true;
        $_SESSION['admin_id'] = $user['id'];
        echo json_encode(['success' => true, 'message' => 'Login successful']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Invalid credentials']);
    }
    exit;
}

// Check authentication for other actions
if (!isset($_SESSION['admin_logged_in'])) {
    die(json_encode(['success' => false, 'message' => 'Not authenticated']));
}

// Handle logout
if ($action === 'logout') {
    session_destroy();
    echo json_encode(['success' => true, 'message' => 'Logged out']);
    exit;
}

// Get all VPS servers
if ($action === 'get_servers' && $method === 'GET') {
    $result = $conn->query("SELECT * FROM vps_servers ORDER BY created_at DESC");
    $servers = [];
    
    while ($row = $result->fetch_assoc()) {
        $row['password'] = '••••••••'; // Hide password
        $servers[] = $row;
    }
    
    echo json_encode(['success' => true, 'data' => $servers]);
    exit;
}

// Get single server
if ($action === 'get_server' && $method === 'GET') {
    $id = (int)$_GET['id'];
    $result = $conn->query("SELECT * FROM vps_servers WHERE id = $id");
    $server = $result->fetch_assoc();
    
    if ($server) {
        echo json_encode(['success' => true, 'data' => $server]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Server not found']);
    }
    exit;
}

// Add new VPS server
if ($action === 'add_server' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $ipv4 = $conn->real_escape_string($data['ipv4'] ?? '');
    $ipv6 = $conn->real_escape_string($data['ipv6'] ?? '');
    $hostname = $conn->real_escape_string($data['hostname'] ?? '');
    $username = $conn->real_escape_string($data['username'] ?? '');
    $password = $conn->real_escape_string($data['password'] ?? '');
    $provider = $conn->real_escape_string($data['provider'] ?? '');
    $is_production = isset($data['is_production']) ? (int)$data['is_production'] : 0;
    $production_notes = $conn->real_escape_string($data['production_notes'] ?? '');
    $bandwidth_limit = $conn->real_escape_string($data['bandwidth_limit'] ?? '');
    $billing_date = $conn->real_escape_string($data['billing_date'] ?? '');
    
    $query = "INSERT INTO vps_servers (ipv4, ipv6, hostname, username, password, provider, is_production, production_notes, bandwidth_limit, billing_date)
              VALUES ('$ipv4', '$ipv6', '$hostname', '$username', '$password', '$provider', $is_production, '$production_notes', '$bandwidth_limit', '$billing_date')";
    
    if ($conn->query($query)) {
        echo json_encode(['success' => true, 'message' => 'Server added successfully', 'id' => $conn->insert_id]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error adding server: ' . $conn->error]);
    }
    exit;
}

// Update VPS server
if ($action === 'update_server' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id = (int)$data['id'];
    
    $ipv4 = $conn->real_escape_string($data['ipv4'] ?? '');
    $ipv6 = $conn->real_escape_string($data['ipv6'] ?? '');
    $hostname = $conn->real_escape_string($data['hostname'] ?? '');
    $username = $conn->real_escape_string($data['username'] ?? '');
    $password = $conn->real_escape_string($data['password'] ?? '');
    $provider = $conn->real_escape_string($data['provider'] ?? '');
    $is_production = isset($data['is_production']) ? (int)$data['is_production'] : 0;
    $production_notes = $conn->real_escape_string($data['production_notes'] ?? '');
    $bandwidth_limit = $conn->real_escape_string($data['bandwidth_limit'] ?? '');
    $billing_date = $conn->real_escape_string($data['billing_date'] ?? '');
    
    $query = "UPDATE vps_servers SET 
              ipv4 = '$ipv4',
              ipv6 = '$ipv6',
              hostname = '$hostname',
              username = '$username',
              password = '$password',
              provider = '$provider',
              is_production = $is_production,
              production_notes = '$production_notes',
              bandwidth_limit = '$bandwidth_limit',
              billing_date = '$billing_date'
              WHERE id = $id";
    
    if ($conn->query($query)) {
        echo json_encode(['success' => true, 'message' => 'Server updated successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error updating server: ' . $conn->error]);
    }
    exit;
}

// Delete VPS server
if ($action === 'delete_server' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id = (int)$data['id'];
    
    if ($conn->query("DELETE FROM vps_servers WHERE id = $id")) {
        echo json_encode(['success' => true, 'message' => 'Server deleted successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error deleting server: ' . $conn->error]);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Invalid action']);
?>
