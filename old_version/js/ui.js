// ============================================================
// Shared UI utilities — sidebar, toast, user chip
// ============================================================
import { getCurrentUser, logout } from './auth.js';

// ============================================================
// Inject Sidebar + Topbar into any internal page
// ============================================================
export async function initLayout(pageTitle, activeNavId) {
  const user = await getCurrentUser();
  if (!user) { window.location.href = '/index.html'; return null; }

  const initials = user.full_name ? user.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) : 'U';

  const isAdmin = user.role === 'admin';
  const isTech  = user.role === 'technician';

  const sidebar = document.getElementById('sidebar');
  if (sidebar) {
    sidebar.innerHTML = `
      <div class="sidebar-logo">
        <div class="logo-mark">🔧 MaintainIQ</div>
        <div class="logo-sub">Maintenance Platform</div>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-section-label">Overview</div>
        <a href="dashboard.html" class="nav-link ${activeNavId==='dashboard'?'active':''}" id="nav-dashboard">
          <span class="nav-icon">📊</span> Dashboard
        </a>

        <div class="nav-section-label">Assets</div>
        <a href="assets.html" class="nav-link ${activeNavId==='assets'?'active':''}" id="nav-assets">
          <span class="nav-icon">🏗️</span> All Assets
        </a>
        ${isAdmin ? `<a href="assets.html?action=new" class="nav-link ${activeNavId==='new-asset'?'active':''}" id="nav-new-asset">
          <span class="nav-icon">➕</span> Add Asset
        </a>` : ''}

        <div class="nav-section-label">Maintenance</div>
        <a href="issues.html" class="nav-link ${activeNavId==='issues'?'active':''}" id="nav-issues">
          <span class="nav-icon">⚠️</span> Issues
        </a>
        ${isAdmin || isTech ? `<a href="issues.html?filter=assigned" class="nav-link" id="nav-my-issues">
          <span class="nav-icon">👤</span> My Assigned
        </a>` : ''}
      </nav>
      <div class="sidebar-footer">
        <div class="user-chip">
          <div class="user-avatar">${initials}</div>
          <div>
            <div class="user-name">${user.full_name || 'User'}</div>
            <div class="user-role">${user.role}</div>
          </div>
        </div>
        <button class="btn btn-secondary w-full mt-2" onclick="window.appLogout()" style="font-size:13px;padding:8px;">
          🚪 Sign Out
        </button>
      </div>
    `;
  }

  const topbarTitle = document.getElementById('topbar-title');
  if (topbarTitle) topbarTitle.textContent = pageTitle;

  // Mobile menu toggle
  const menuBtn = document.getElementById('menu-toggle');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  window.appLogout = logout;
  return user;
}

// ============================================================
// Toast Notifications
// ============================================================
let toastContainer = null;

export function showToast(message, type = 'info', duration = 3500) {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = 'all 0.3s'; setTimeout(() => toast.remove(), 300); }, duration);
}

// ============================================================
// Loading overlay
// ============================================================
export function showLoading() {
  let el = document.getElementById('loading-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'loading-overlay';
    el.className = 'loading-overlay';
    el.innerHTML = `<div style="text-align:center"><div class="spinner" style="width:36px;height:36px;border-width:3px;margin:0 auto 12px"></div><p style="color:var(--text-secondary);font-size:14px">Loading...</p></div>`;
    document.body.appendChild(el);
  }
  el.style.display = 'flex';
}

export function hideLoading() {
  const el = document.getElementById('loading-overlay');
  if (el) el.style.display = 'none';
}

// ============================================================
// Format helpers
// ============================================================
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-PK', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function statusBadge(status) {
  const map = {
    'Operational': 'badge-operational',
    'Issue Reported': 'badge-issue-reported',
    'Under Inspection': 'badge-under-inspection',
    'Under Maintenance': 'badge-under-maintenance',
    'Out of Service': 'badge-out-of-service',
    'Retired': 'badge-retired',
  };
  const cls = map[status] || 'badge-retired';
  return `<span class="badge ${cls}">${status}</span>`;
}

export function priorityBadge(priority) {
  const cls = `priority-${priority?.toLowerCase()}`;
  const icons = { Critical: '🔴', High: '🟠', Medium: '🟡', Low: '🟢' };
  return `<span class="${cls} font-bold">${icons[priority] || ''} ${priority}</span>`;
}

export function generateAssetCode(category) {
  const prefixes = {
    'Electronics': 'ELEC', 'HVAC': 'HVAC', 'Mechanical': 'MECH',
    'Electrical': 'ELEC', 'Safety': 'SAFE', 'Plumbing': 'PLMB',
    'Furniture': 'FURN', 'IT Equipment': 'IT', 'Vehicle': 'VEH',
  };
  const prefix = prefixes[category] || 'ASSET';
  const num = String(Math.floor(Math.random() * 900) + 100);
  return `${prefix}-${num}`;
}

export function generateIssueNumber() {
  const year = new Date().getFullYear();
  const num = String(Math.floor(Math.random() * 9000) + 1000);
  return `ISS-${year}-${num}`;
}

// ============================================================
// Confirm dialog
// ============================================================
export function confirmAction(message) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open';
    overlay.innerHTML = `
      <div class="modal" style="max-width:400px">
        <div style="text-align:center;padding:8px 0">
          <div style="font-size:40px;margin-bottom:12px">⚠️</div>
          <h3 class="modal-title" style="margin-bottom:8px">Confirm Action</h3>
          <p style="color:var(--text-secondary);font-size:14px;margin-bottom:24px">${message}</p>
          <div style="display:flex;gap:12px;justify-content:center">
            <button class="btn btn-secondary" id="confirm-no">Cancel</button>
            <button class="btn btn-danger" id="confirm-yes">Yes, Proceed</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#confirm-yes').onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector('#confirm-no').onclick = () => { overlay.remove(); resolve(false); };
  });
}
