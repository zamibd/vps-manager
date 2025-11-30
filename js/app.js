// Global state
let servers = [];
let deleteServerId = null;
let currentFilter = 'all';
let currentView = 'grid';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkLoginStatus();
    setupEventListeners();
    setupPageNavigation();
});

// Setup all event listeners
function setupEventListeners() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('saveServerBtn').addEventListener('click', saveServer);
    document.getElementById('confirmDeleteBtn').addEventListener('click', confirmDelete);
    document.getElementById('isProduction').addEventListener('change', toggleProductionNotes);
    document.getElementById('togglePassword').addEventListener('click', togglePasswordVisibility);
    document.getElementById('serverForm').addEventListener('reset', resetServerForm);
    
    // Sidebar toggle
    document.getElementById('topbarMenuToggle').addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
    
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.filter;
            renderServers();
        });
    });
    
    // View options
    document.getElementById('gridViewBtn').addEventListener('click', () => {
        currentView = 'grid';
        document.getElementById('gridViewBtn').classList.add('active');
        document.getElementById('listViewBtn').classList.remove('active');
        document.getElementById('serversContainer').classList.remove('list-view');
        renderServers();
    });
    
    document.getElementById('listViewBtn').addEventListener('click', () => {
        currentView = 'list';
        document.getElementById('listViewBtn').classList.add('active');
        document.getElementById('gridViewBtn').classList.remove('active');
        document.getElementById('serversContainer').classList.add('list-view');
        renderServers();
    });
    
    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        document.querySelectorAll('.vps-card').forEach(card => {
            const hostname = card.querySelector('.vps-card-title h5').textContent.toLowerCase();
            card.parentElement.style.display = hostname.includes(searchTerm) ? '' : 'none';
        });
    });
    
    document.getElementById('serverModal').addEventListener('hide.bs.modal', resetServerForm);
}

// Setup page navigation
function setupPageNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.currentTarget.dataset.page;
            navigateToPage(page);
        });
    });
}

// Navigate to page
function navigateToPage(page) {
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
    
    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    
    // Show selected page
    const pageId = `${page}Page`;
    const pageElement = document.getElementById(pageId);
    if (pageElement) {
        pageElement.style.display = '';
        
        // Load page-specific content
        if (page === 'dashboard') {
            updateDashboard();
        } else if (page === 'analytics') {
            updateAnalytics();
        }
    }
    
    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
        document.querySelector('.sidebar').classList.remove('show');
    }
}

// Toggle sidebar
function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('show');
}

// Check if user is logged in
function checkLoginStatus() {
    fetch('api.php?action=get_servers')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('loginPage').style.display = 'none';
                document.getElementById('mainApp').style.display = '';
                loadServers();
                updateDashboard();
            } else {
                document.getElementById('loginPage').style.display = '';
                document.getElementById('mainApp').style.display = 'none';
            }
        })
        .catch(() => {
            document.getElementById('loginPage').style.display = '';
            document.getElementById('mainApp').style.display = 'none';
        });
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    // Show loading state
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing in...';
    
    fetch('api.php?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('loginForm').reset();
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('mainApp').style.display = '';
            loadServers();
            updateDashboard();
        } else {
            showAlert('Invalid credentials. Please try again.', 'danger');
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    })
    .catch(error => {
        showAlert('Login failed. Please try again.', 'danger');
        console.error('Error:', error);
        btn.disabled = false;
        btn.innerHTML = originalText;
    });
}

// Handle logout
function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        fetch('api.php?action=logout', { method: 'POST' })
            .then(() => {
                document.getElementById('mainApp').style.display = 'none';
                document.getElementById('loginPage').style.display = '';
                document.getElementById('loginForm').reset();
            });
    }
}

// Load all servers
function loadServers() {
    fetch('api.php?action=get_servers')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                servers = data.data;
                renderServers();
                updateDashboard();
            } else {
                showAlert('Failed to load servers', 'danger');
            }
        })
        .catch(error => {
            showAlert('Error loading servers', 'danger');
            console.error('Error:', error);
        });
}

// Render servers in grid/list
function renderServers() {
    const container = document.getElementById('serversContainer');
    
    // Apply filters
    let filteredServers = servers;
    if (currentFilter === 'production') {
        filteredServers = servers.filter(s => s.is_production === 1);
    } else if (currentFilter === 'staging') {
        filteredServers = servers.filter(s => s.is_production === 0);
    }
    
    if (filteredServers.length === 0) {
        container.innerHTML = `
            <div class="col-12">
                <div class="empty-state">
                    <i class="bi bi-inbox"></i>
                    <h4>No servers found</h4>
                    <p>Click "Add New Server" to get started</p>
                </div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filteredServers.map(server => createServerCard(server)).join('');
}

// Create server card HTML
function createServerCard(server) {
    const badge = server.is_production 
        ? '<span class="vps-badge badge-production"><i class="bi bi-check-circle"></i> Production</span>'
        : '<span class="vps-badge badge-staging"><i class="bi bi-info-circle"></i> Staging</span>';
    
    return `
        <div class="vps-card">
            <div class="vps-card-header">
                <div class="vps-card-title">
                    <h5>${escapeHtml(server.hostname)}</h5>
                    ${badge}
                </div>
            </div>
            <div class="vps-card-body">
                ${server.ipv4 ? `
                    <div class="info-row">
                        <span class="info-label">IPv4:</span>
                        <span class="info-value">${escapeHtml(server.ipv4)}</span>
                    </div>
                ` : ''}
                
                ${server.ipv6 ? `
                    <div class="info-row">
                        <span class="info-label">IPv6:</span>
                        <span class="info-value">${escapeHtml(server.ipv6)}</span>
                    </div>
                ` : ''}
                
                <div class="info-row">
                    <span class="info-label">Username:</span>
                    <span class="info-value">${escapeHtml(server.username)}</span>
                </div>
                
                <div class="info-row">
                    <span class="info-label">Password:</span>
                    <span class="info-value hidden-password">${server.password}</span>
                </div>
                
                ${server.provider ? `
                    <div class="info-row">
                        <span class="info-label">Provider:</span>
                        <span class="info-value">${escapeHtml(server.provider)}</span>
                    </div>
                ` : ''}
                
                ${server.bandwidth_limit ? `
                    <div class="info-row">
                        <span class="info-label">Bandwidth:</span>
                        <span class="info-value">${escapeHtml(server.bandwidth_limit)}</span>
                    </div>
                ` : ''}
                
                ${server.billing_date ? `
                    <div class="info-row">
                        <span class="info-label">Billing Date:</span>
                        <span class="info-value">${formatDate(server.billing_date)}</span>
                    </div>
                ` : ''}
                
                ${server.production_notes ? `
                    <div class="info-row">
                        <span class="info-label">Notes:</span>
                        <span class="info-value">${escapeHtml(server.production_notes)}</span>
                    </div>
                ` : ''}
            </div>
            <div class="vps-card-footer">
                <button class="btn btn-info" onclick="editServer(${server.id})">
                    <i class="bi bi-pencil"></i> Edit
                </button>
                <button class="btn btn-danger" onclick="deleteServer(${server.id})">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </div>
        </div>
    `;
}

// Update dashboard with stats and analytics
function updateDashboard() {
    const total = servers.length;
    const production = servers.filter(s => s.is_production === 1).length;
    const staging = servers.filter(s => s.is_production === 0).length;
    const providers = new Set(servers.map(s => s.provider).filter(p => p));
    
    // Update stats
    document.getElementById('totalServers').textContent = total;
    document.getElementById('prodServers').textContent = production;
    document.getElementById('stagingServers').textContent = staging;
    document.getElementById('totalProviders').textContent = providers.size;
    
    // Update provider distribution
    updateProviderList();
    
    // Update billing information
    updateBillingList();
    
    // Update recent servers
    updateRecentServers();
}

// Update provider list
function updateProviderList() {
    const providerCounts = {};
    servers.forEach(server => {
        if (server.provider) {
            providerCounts[server.provider] = (providerCounts[server.provider] || 0) + 1;
        }
    });
    
    const html = Object.entries(providerCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([provider, count]) => `
            <div class="provider-item">
                <span class="provider-name">${escapeHtml(provider)}</span>
                <span class="provider-count">${count} server${count !== 1 ? 's' : ''}</span>
            </div>
        `).join('');
    
    document.getElementById('providerList').innerHTML = html || '<p style="color: var(--gray); font-size: 13px;">No providers</p>';
}

// Update billing list
function updateBillingList() {
    const billingServers = servers
        .filter(s => s.billing_date)
        .sort((a, b) => new Date(a.billing_date) - new Date(b.billing_date))
        .slice(0, 5);
    
    const html = billingServers
        .map(server => `
            <div class="billing-item">
                <div class="billing-hostname">${escapeHtml(server.hostname)}</div>
                <div class="billing-date">Due: ${formatDate(server.billing_date)}</div>
            </div>
        `).join('');
    
    document.getElementById('billingList').innerHTML = html || '<p style="color: var(--gray); font-size: 13px;">No billing dates</p>';
}

// Update recent servers
function updateRecentServers() {
    const recentServers = servers.slice(-3).reverse();
    
    const html = recentServers
        .map(server => {
            const badge = server.is_production ? 'badge-prod' : 'badge-stag';
            const badgeText = server.is_production ? 'Production' : 'Staging';
            return `
                <div class="recent-server-card">
                    <span class="recent-server-badge ${badge}">${badgeText}</span>
                    <div class="recent-server-name">${escapeHtml(server.hostname)}</div>
                    <div class="recent-server-provider">${escapeHtml(server.provider || 'N/A')}</div>
                </div>
            `;
        }).join('');
    
    document.getElementById('recentServers').innerHTML = html || '<p style="color: var(--gray); font-size: 13px;">No servers yet</p>';
}

// Update analytics
function updateAnalytics() {
    const total = servers.length;
    const production = servers.filter(s => s.is_production === 1).length;
    const staging = total - production;
    
    // Update status distribution
    document.getElementById('prodCount').textContent = production;
    document.getElementById('stagCount').textContent = staging;
    
    if (total > 0) {
        const prodPercent = (production / total) * 100;
        const stagPercent = (staging / total) * 100;
        
        document.getElementById('prodBar').innerHTML = `<div class="status-bar-fill" style="width: ${prodPercent}%"></div>`;
        document.getElementById('stagBar').innerHTML = `<div class="status-bar-fill" style="width: ${stagPercent}%"></div>`;
    }
    
    // Update top providers
    updateTopProviders();
    
    // Update upcoming billing
    updateUpcomingBilling();
}

// Update top providers
function updateTopProviders() {
    const providerCounts = {};
    servers.forEach(server => {
        if (server.provider) {
            providerCounts[server.provider] = (providerCounts[server.provider] || 0) + 1;
        }
    });
    
    const html = Object.entries(providerCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([provider, count]) => `
            <div class="provider-stat">
                <span class="provider-stat-name">${escapeHtml(provider)}</span>
                <span class="provider-stat-count">${count}</span>
            </div>
        `).join('');
    
    document.getElementById('topProviders').innerHTML = html || '<p style="color: var(--gray); font-size: 13px;">No data</p>';
}

// Update upcoming billing
function updateUpcomingBilling() {
    const billingServers = servers
        .filter(s => s.billing_date)
        .sort((a, b) => new Date(a.billing_date) - new Date(b.billing_date));
    
    if (billingServers.length === 0) {
        document.getElementById('upcomingBilling').innerHTML = '<p style="color: var(--gray); font-size: 13px;">No billing dates set</p>';
        return;
    }
    
    const html = `
        <table class="billing-table">
            <thead>
                <tr>
                    <th>Server</th>
                    <th>Provider</th>
                    <th>Billing Date</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                ${billingServers.map(server => {
                    const daysUntil = Math.ceil((new Date(server.billing_date) - new Date()) / (1000 * 60 * 60 * 24));
                    let status = '<span style="color: var(--success);">✓ Upcoming</span>';
                    if (daysUntil < 7) status = '<span style="color: var(--danger);">⚠ Due Soon</span>';
                    if (daysUntil < 0) status = '<span style="color: var(--danger);">✕ Overdue</span>';
                    
                    return `
                        <tr>
                            <td>${escapeHtml(server.hostname)}</td>
                            <td>${escapeHtml(server.provider || 'N/A')}</td>
                            <td>${formatDate(server.billing_date)}</td>
                            <td>${status}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    document.getElementById('upcomingBilling').innerHTML = html;
}

// Edit server
function editServer(id) {
    const server = servers.find(s => s.id === id);
    if (!server) return;
    
    document.getElementById('serverModalTitle').innerHTML = '<i class="bi bi-pencil"></i> Edit Server';
    document.getElementById('serverId').value = server.id;
    document.getElementById('ipv4').value = server.ipv4 || '';
    document.getElementById('ipv6').value = server.ipv6 || '';
    document.getElementById('hostname').value = server.hostname || '';
    document.getElementById('username').value = server.username || '';
    document.getElementById('password').value = server.password || '';
    document.getElementById('provider').value = server.provider || '';
    document.getElementById('bandwidthLimit').value = server.bandwidth_limit || '';
    document.getElementById('billingDate').value = server.billing_date || '';
    document.getElementById('isProduction').checked = server.is_production === 1;
    document.getElementById('productionNotes').value = server.production_notes || '';
    
    document.getElementById('productionNotesContainer').style.display = 
        server.is_production === 1 ? 'block' : 'none';
    
    const serverModal = new bootstrap.Modal(document.getElementById('serverModal'));
    serverModal.show();
}

// Save server (add or update)
function saveServer() {
    const serverId = document.getElementById('serverId').value;
    const data = {
        ipv4: document.getElementById('ipv4').value,
        ipv6: document.getElementById('ipv6').value,
        hostname: document.getElementById('hostname').value,
        username: document.getElementById('username').value,
        password: document.getElementById('password').value,
        provider: document.getElementById('provider').value,
        is_production: document.getElementById('isProduction').checked ? 1 : 0,
        production_notes: document.getElementById('productionNotes').value,
        bandwidth_limit: document.getElementById('bandwidthLimit').value,
        billing_date: document.getElementById('billingDate').value
    };
    
    if (!data.hostname || !data.username || !data.password) {
        showAlert('Hostname, Username, and Password are required', 'warning');
        return;
    }
    
    const endpoint = serverId ? 'update_server' : 'add_server';
    if (serverId) {
        data.id = serverId;
    }
    
    fetch(`api.php?action=${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert(result.message, 'success');
            const serverModal = bootstrap.Modal.getInstance(document.getElementById('serverModal'));
            serverModal.hide();
            loadServers();
        } else {
            showAlert(result.message || 'Error saving server', 'danger');
        }
    })
    .catch(error => {
        showAlert('Error saving server', 'danger');
        console.error('Error:', error);
    });
}

// Delete server
function deleteServer(id) {
    deleteServerId = id;
    const server = servers.find(s => s.id === id);
    if (server) {
        document.querySelector('#deleteModal .modal-body').innerHTML = 
            `<p>Are you sure you want to delete <strong>${escapeHtml(server.hostname)}</strong>?</p>
             <p class="text-muted small">This action cannot be undone.</p>`;
    }
    const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
    deleteModal.show();
}

// Confirm delete
function confirmDelete() {
    if (!deleteServerId) return;
    
    fetch('api.php?action=delete_server', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteServerId })
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert(result.message, 'success');
            const deleteModal = bootstrap.Modal.getInstance(document.getElementById('deleteModal'));
            deleteModal.hide();
            loadServers();
        } else {
            showAlert(result.message || 'Error deleting server', 'danger');
        }
    })
    .catch(error => {
        showAlert('Error deleting server', 'danger');
        console.error('Error:', error);
    });
}

// Toggle password visibility
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.getElementById('togglePassword');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.innerHTML = '<i class="bi bi-eye-slash"></i>';
    } else {
        passwordInput.type = 'password';
        toggleBtn.innerHTML = '<i class="bi bi-eye"></i>';
    }
}

// Toggle production notes visibility
function toggleProductionNotes() {
    const isChecked = document.getElementById('isProduction').checked;
    document.getElementById('productionNotesContainer').style.display = 
        isChecked ? 'block' : 'none';
}

// Reset server form
function resetServerForm() {
    document.getElementById('serverForm').reset();
    document.getElementById('serverId').value = '';
    document.getElementById('serverModalTitle').innerHTML = '<i class="bi bi-plus-circle"></i> Add New Server';
    document.getElementById('productionNotesContainer').style.display = 'none';
    document.getElementById('password').type = 'password';
    document.getElementById('togglePassword').innerHTML = '<i class="bi bi-eye"></i>';
}

// Show alert
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    const alertId = 'alert-' + Date.now();
    
    const alertHtml = `
        <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    alertContainer.insertAdjacentHTML('beforeend', alertHtml);
    
    setTimeout(() => {
        const alert = document.getElementById(alertId);
        if (alert) {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        }
    }, 5000);
}

// Utility functions
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function formatDate(dateString) {
    if (!dateString) return '';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}
