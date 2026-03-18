let currentUser = null;
const STORAGE_KEY = 'ipt_demo_v1';

window.db = {
  accounts:    [],
  departments: [],
  employees:   [],
  requests:    []
};

function showToast(message, type) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast ' + type;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(function() { toast.classList.add('show'); }, 10);
  setTimeout(function() {
    toast.classList.remove('show');
    setTimeout(function() { toast.remove(); }, 300);
  }, 3000);
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
  } catch(e) {}
}

function loadFromStorage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.accounts) {
        window.db = parsed;
        return;
      }
    }
  } catch(e) {}
  seedDefaultData();
}

function seedDefaultData() {
  window.db = {
    accounts: [
      { id: 1, firstName: 'Admin', lastName: 'User', email: 'admin@example.com', password: 'Password123!', role: 'admin', verified: true }
    ],
    departments: [
      { id: 1, name: 'Engineering', description: 'Software development team' },
      { id: 2, name: 'HR', description: 'Human resources department' }
    ],
    employees: [],
    requests: []
  };
  saveToStorage();
}

function setAuthState(isAuth, user) {
  if (isAuth && user) {
    currentUser = user;
    document.body.classList.remove('not-authenticated');
    document.body.classList.add('authenticated');
    const display = document.getElementById('username-display');
    if (display) display.textContent = user.firstName;
    if (user.role === 'admin') {
      document.body.classList.add('is-admin');
    } else {
      document.body.classList.remove('is-admin');
    }
    document.querySelectorAll('.role-admin').forEach(function(el) {
      el.style.display = user.role === 'admin' ? '' : 'none';
    });
  } else {
    currentUser = null;
    document.body.classList.remove('authenticated', 'is-admin');
    document.body.classList.add('not-authenticated');
    document.querySelectorAll('.role-admin').forEach(function(el) {
      el.style.display = 'none';
    });
  }
}

function checkAuthState() {
  const token = localStorage.getItem('auth_token');
  if (!token) return;
  const user = window.db.accounts.find(function(acc) { return acc.email === token; });
  if (user && user.verified) {
    setAuthState(true, user);
  } else {
    localStorage.removeItem('auth_token');
  }
}

function handleRegister(e) {
  e.preventDefault();
  const firstName = document.getElementById('reg-firstname').value.trim();
  const lastName  = document.getElementById('reg-lastname').value.trim();
  const email     = document.getElementById('reg-email').value.trim();
  const password  = document.getElementById('reg-password').value;
  const exists = window.db.accounts.find(function(acc) { return acc.email === email; });
  if (exists) { showToast('Email already registered!', 'error'); return; }
  const newAccount = {
    id: window.db.accounts.length + 1,
    firstName: firstName, lastName: lastName,
    email: email, password: password,
    role: 'user', verified: false
  };
  window.db.accounts.push(newAccount);
  saveToStorage();
  localStorage.setItem('unverified_email', email);
  showToast('Registration successful! Please verify email.', 'success');
  navigateTo('#/verify-email');
}

function handleVerify() {
  const email = localStorage.getItem('unverified_email');
  if (!email) { showToast('No email to verify', 'error'); return; }
  const account = window.db.accounts.find(function(acc) { return acc.email === email; });
  if (account) {
    account.verified = true;
    saveToStorage();
    localStorage.removeItem('unverified_email');
    showToast('Email verified! You can login now.', 'success');
    navigateTo('#/login');
  }
}

function handleLogin(e) {
  e.preventDefault();
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const account  = window.db.accounts.find(function(acc) {
    return acc.email === email && acc.password === password && acc.verified === true;
  });
  if (account) {
    localStorage.setItem('auth_token', email);
    setAuthState(true, account);
    showToast('Welcome, ' + account.firstName + '!', 'success');
    navigateTo('#/profile');
  } else {
    showToast('Invalid email or password', 'error');
  }
}

function handleLogout(e) {
  e.preventDefault();
  localStorage.removeItem('auth_token');
  setAuthState(false);
  showToast('Logged out successfully', 'info');
  navigateTo('#/');
}

function navigateTo(hash) {
  window.location.hash = hash;
}

function renderProfile() {
  if (!currentUser) return;
  const content = document.getElementById('profile-content');
  if (!content) return;
  const roleClass = currentUser.role === 'admin' ? 'badge-danger' : 'badge-primary';
  content.innerHTML =
    '<p><strong>Name:</strong> ' + currentUser.firstName + ' ' + currentUser.lastName + '</p>' +
    '<p><strong>Email:</strong> ' + currentUser.email + '</p>' +
    '<p><strong>Role:</strong> <span class="badge ' + roleClass + '">' + currentUser.role + '</span></p>' +
    '<p><strong>Status:</strong> <span class="badge badge-success">Verified</span></p>' +
    '<hr>' +
    '<button class="btn btn-info" onclick="alert(\'Edit profile feature coming soon!\')">Edit Profile</button>';
}

function renderAccountsList() {
  const content = document.getElementById('accounts-content');
  if (!content) return;
  let html = '<button class="btn btn-success" onclick="showAddAccountForm()">+ Add Account</button>';
  html += '<div id="account-form"></div>';
  html += '<table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th>Actions</th></tr></thead><tbody>';
  for (let i = 0; i < window.db.accounts.length; i++) {
    const acc = window.db.accounts[i];
    const rc = acc.role === 'admin' ? 'badge-danger' : 'badge-primary';
    html += '<tr>';
    html += '<td>' + acc.firstName + ' ' + acc.lastName + '</td>';
    html += '<td>' + acc.email + '</td>';
    html += '<td><span class="badge ' + rc + '">' + acc.role + '</span></td>';
    html += '<td>' + (acc.verified ? '&#10003;' : '&mdash;') + '</td>';
    html += '<td>';
    html += '<button class="btn btn-warning" onclick="editAccount(' + acc.id + ')">Edit</button> ';
    html += '<button class="btn btn-info" onclick="resetPassword(' + acc.id + ')">Reset PW</button> ';
    html += '<button class="btn btn-danger" onclick="deleteAccount(' + acc.id + ')">Delete</button>';
    html += '</td></tr>';
  }
  html += '</tbody></table>';
  content.innerHTML = html;
}

function showAddAccountForm() {
  const formDiv = document.getElementById('account-form');
  if (!formDiv) return;
  formDiv.innerHTML =
    '<div class="form-card"><h5>Add Account</h5>' +
    '<input type="text" id="acc-fname" placeholder="First Name">' +
    '<input type="text" id="acc-lname" placeholder="Last Name">' +
    '<input type="email" id="acc-email" placeholder="Email">' +
    '<input type="password" id="acc-password" placeholder="Password (min 6 chars)">' +
    '<select id="acc-role"><option value="user">User</option><option value="admin">Admin</option></select>' +
    '<label><input type="checkbox" id="acc-verified"> Verified</label><br><br>' +
    '<button class="btn btn-success" onclick="saveAccount()">Save</button> ' +
    '<button class="btn btn-secondary" onclick="renderAccountsList()">Cancel</button>' +
    '</div>';
}

function saveAccount() {
  const fname    = document.getElementById('acc-fname').value.trim();
  const lname    = document.getElementById('acc-lname').value.trim();
  const email    = document.getElementById('acc-email').value.trim();
  const password = document.getElementById('acc-password').value;
  const role     = document.getElementById('acc-role').value;
  const verified = document.getElementById('acc-verified').checked;
  if (!fname || !lname || !email || !password) { showToast('All fields are required!', 'error'); return; }
  if (password.length < 6) { showToast('Password must be at least 6 characters!', 'error'); return; }
  const exists = window.db.accounts.find(function(a) { return a.email === email; });
  if (exists) { showToast('Email already exists!', 'error'); return; }
  window.db.accounts.push({ id: window.db.accounts.length + 1, firstName: fname, lastName: lname, email: email, password: password, role: role, verified: verified });
  saveToStorage();
  showToast('Account created!', 'success');
  renderAccountsList();
}

function editAccount(id) {
  const acc = window.db.accounts.find(function(a) { return a.id === id; });
  if (!acc) return;
  const formDiv = document.getElementById('account-form');
  if (!formDiv) return;
  formDiv.innerHTML =
    '<div class="form-card"><h5>Edit Account</h5>' +
    '<input type="text" id="edit-fname" value="' + acc.firstName + '">' +
    '<input type="text" id="edit-lname" value="' + acc.lastName + '">' +
    '<input type="email" id="edit-email" value="' + acc.email + '">' +
    '<select id="edit-role">' +
    '<option value="user"' + (acc.role === 'user' ? ' selected' : '') + '>User</option>' +
    '<option value="admin"' + (acc.role === 'admin' ? ' selected' : '') + '>Admin</option>' +
    '</select>' +
    '<label><input type="checkbox" id="edit-verified"' + (acc.verified ? ' checked' : '') + '> Verified</label><br><br>' +
    '<button class="btn btn-success" onclick="updateAccount(' + id + ')">Update</button> ' +
    '<button class="btn btn-secondary" onclick="renderAccountsList()">Cancel</button>' +
    '</div>';
}

function updateAccount(id) {
  const acc = window.db.accounts.find(function(a) { return a.id === id; });
  if (!acc) return;
  acc.firstName = document.getElementById('edit-fname').value.trim();
  acc.lastName  = document.getElementById('edit-lname').value.trim();
  acc.email     = document.getElementById('edit-email').value.trim();
  acc.role      = document.getElementById('edit-role').value;
  acc.verified  = document.getElementById('edit-verified').checked;
  saveToStorage();
  showToast('Account updated!', 'success');
  renderAccountsList();
}

function resetPassword(id) {
  const newPw = prompt('Enter new password (min 6 characters):');
  if (!newPw) return;
  if (newPw.length < 6) { showToast('Password must be at least 6 characters!', 'error'); return; }
  const acc = window.db.accounts.find(function(a) { return a.id === id; });
  if (acc) { acc.password = newPw; saveToStorage(); showToast('Password reset!', 'success'); }
}

function deleteAccount(id) {
  if (currentUser && currentUser.id === id) { showToast('Cannot delete your own account!', 'error'); return; }
  if (confirm('Are you sure you want to delete this account?')) {
    window.db.accounts = window.db.accounts.filter(function(a) { return a.id !== id; });
    saveToStorage();
    showToast('Account deleted!', 'success');
    renderAccountsList();
  }
}

function renderDepartmentsList() {
  const content = document.getElementById('departments-content');
  if (!content) return;
  let html = '<button class="btn btn-success" onclick="showAddDeptForm()">+ Add Department</button>';
  html += '<div id="dept-form"></div>';
  html += '<table><thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead><tbody>';
  for (let i = 0; i < window.db.departments.length; i++) {
    const dept = window.db.departments[i];
    html += '<tr>';
    html += '<td>' + dept.name + '</td>';
    html += '<td>' + dept.description + '</td>';
    html += '<td>';
    html += '<button class="btn btn-warning" onclick="editDept(' + dept.id + ')">Edit</button> ';
    html += '<button class="btn btn-danger" onclick="deleteDept(' + dept.id + ')">Delete</button>';
    html += '</td></tr>';
  }
  html += '</tbody></table>';
  content.innerHTML = html;
}

function showAddDeptForm() {
  const formDiv = document.getElementById('dept-form');
  if (!formDiv) return;
  formDiv.innerHTML =
    '<div class="form-card"><h5>Add Department</h5>' +
    '<input type="text" id="dept-name" placeholder="Name">' +
    '<textarea id="dept-desc" placeholder="Description" rows="3"></textarea>' +
    '<button class="btn btn-success" onclick="saveDept()">Save</button> ' +
    '<button class="btn btn-secondary" onclick="renderDepartmentsList()">Cancel</button>' +
    '</div>';
}

function saveDept() {
  const name = document.getElementById('dept-name').value.trim();
  const desc = document.getElementById('dept-desc').value.trim();
  if (!name) { showToast('Department name is required!', 'error'); return; }
  window.db.departments.push({ id: window.db.departments.length + 1, name: name, description: desc });
  saveToStorage();
  showToast('Department created!', 'success');
  renderDepartmentsList();
}

function editDept(id) {
  const dept = window.db.departments.find(function(d) { return d.id === id; });
  if (!dept) return;
  const formDiv = document.getElementById('dept-form');
  if (!formDiv) return;
  formDiv.innerHTML =
    '<div class="form-card"><h5>Edit Department</h5>' +
    '<input type="text" id="edit-dept-name" value="' + dept.name + '">' +
    '<textarea id="edit-dept-desc" rows="3">' + dept.description + '</textarea>' +
    '<button class="btn btn-success" onclick="updateDept(' + id + ')">Update</button> ' +
    '<button class="btn btn-secondary" onclick="renderDepartmentsList()">Cancel</button>' +
    '</div>';
}

function updateDept(id) {
  const dept = window.db.departments.find(function(d) { return d.id === id; });
  if (!dept) return;
  dept.name        = document.getElementById('edit-dept-name').value.trim();
  dept.description = document.getElementById('edit-dept-desc').value.trim();
  saveToStorage();
  showToast('Department updated!', 'success');
  renderDepartmentsList();
}

function deleteDept(id) {
  if (confirm('Are you sure you want to delete this department?')) {
    window.db.departments = window.db.departments.filter(function(d) { return d.id !== id; });
    saveToStorage();
    showToast('Department deleted!', 'success');
    renderDepartmentsList();
  }
}

function renderEmployeesList() {
  const content = document.getElementById('employees-content');
  if (!content) return;

  let tableHtml = '';
  if (window.db.employees.length === 0) {
    tableHtml = '<p class="text-muted" style="margin-top:15px;">No employees.</p>';
  } else {
    tableHtml = '<table><thead><tr><th>ID</th><th>Name</th><th>Position</th><th>Dept</th><th>Actions</th></tr></thead><tbody>';
    for (let i = 0; i < window.db.employees.length; i++) {
      const emp  = window.db.employees[i];
      const user = window.db.accounts.find(function(a) { return a.id === emp.userId; });
      const dept = window.db.departments.find(function(d) { return d.id === emp.deptId; });
      const name = user ? (user.firstName + ' ' + user.lastName) : 'N/A';
      tableHtml += '<tr>';
      tableHtml += '<td>' + emp.empId + '</td>';
      tableHtml += '<td>' + name + '</td>';
      tableHtml += '<td>' + emp.position + '</td>';
      tableHtml += '<td>' + (dept ? dept.name : 'N/A') + '</td>';
      tableHtml += '<td>';
      tableHtml += '<button class="btn btn-warning" onclick="editEmp(' + emp.id + ')">Edit</button> ';
      tableHtml += '<button class="btn btn-danger" onclick="deleteEmp(' + emp.id + ')">Delete</button>';
      tableHtml += '</td></tr>';
    }
    tableHtml += '</tbody></table>';
  }

  content.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
    '<span></span>' +
    '<button class="btn btn-success" onclick="showAddEmpForm()">+ Add Employee</button>' +
    '</div>' +
    tableHtml +
    '<div id="emp-modal-overlay" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.4);z-index:1000;justify-content:center;align-items:center;">' +
    '<div style="background:#fff;border-radius:10px;padding:28px;width:100%;max-width:440px;position:relative;box-shadow:0 8px 32px rgba(0,0,0,0.2);">' +
    '<h5 style="margin-top:0;">Add/Edit Employee</h5>' +
    '<div id="emp-form"></div>' +
    '</div></div>';
}

function showAddEmpForm() {
  renderEmployeesList();
  const overlay = document.getElementById('emp-modal-overlay');
  const formDiv = document.getElementById('emp-form');
  if (!overlay || !formDiv) return;

  let userOptions = '<option value="">-- Select User --</option>';
  for (let i = 0; i < window.db.accounts.length; i++) {
    const a = window.db.accounts[i];
    userOptions += '<option value="' + a.id + '">' + a.email + '</option>';
  }

  let deptOptions = '';
  for (let i = 0; i < window.db.departments.length; i++) {
    const d = window.db.departments[i];
    deptOptions += '<option value="' + d.id + '">' + d.name + '</option>';
  }

  formDiv.innerHTML =
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Employee ID</label>' +
    '<input type="text" id="emp-id" placeholder="e.g. EMP-001" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">User Email</label>' +
    '<select id="emp-user" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' + userOptions + '</select>' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Position</label>' +
    '<input type="text" id="emp-position" placeholder="e.g. Developer" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Department</label>' +
    '<select id="emp-dept" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' + deptOptions + '</select>' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Hire Date</label>' +
    '<input type="date" id="emp-hire-date" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:18px;box-sizing:border-box;">' +
    '<button class="btn btn-success" onclick="saveEmp()">Save</button> ' +
    '<button class="btn btn-secondary" onclick="closeEmpModal()">Cancel</button>';

  overlay.style.display = 'flex';
}

function closeEmpModal() {
  const overlay = document.getElementById('emp-modal-overlay');
  if (overlay) overlay.style.display = 'none';
}

function saveEmp() {
  const empId    = document.getElementById('emp-id').value.trim();
  const userVal  = document.getElementById('emp-user').value;
  const position = document.getElementById('emp-position').value.trim();
  const deptVal  = document.getElementById('emp-dept').value;
  const hireDate = document.getElementById('emp-hire-date').value;

  if (!empId)    { showToast('Employee ID is required!', 'error'); return; }
  if (!userVal)  { showToast('Please select a user!', 'error'); return; }
  if (!position) { showToast('Position is required!', 'error'); return; }
  if (!deptVal)  { showToast('Please select a department!', 'error'); return; }
  if (!hireDate) { showToast('Hire date is required!', 'error'); return; }

  const duplicate = window.db.employees.find(function(e) { return e.empId === empId; });
  if (duplicate) { showToast('Employee ID already exists!', 'error'); return; }

  window.db.employees.push({
    id:       window.db.employees.length + 1,
    empId:    empId,
    userId:   parseInt(userVal),
    position: position,
    deptId:   parseInt(deptVal),
    hireDate: hireDate
  });

  saveToStorage();
  showToast('Employee added successfully!', 'success');
  closeEmpModal();
  renderEmployeesList();
}

function editEmp(id) {
  const emp = window.db.employees.find(function(e) { return e.id === id; });
  if (!emp) return;

  renderEmployeesList();
  const overlay = document.getElementById('emp-modal-overlay');
  const formDiv = document.getElementById('emp-form');
  const modalTitle = overlay ? overlay.querySelector('h5') : null;
  if (!overlay || !formDiv) return;
  if (modalTitle) modalTitle.textContent = 'Add/Edit Employee';

  let userOptions = '';
  for (let i = 0; i < window.db.accounts.length; i++) {
    const a = window.db.accounts[i];
    const sel = a.id === emp.userId ? ' selected' : '';
    userOptions += '<option value="' + a.id + '"' + sel + '>' + a.email + '</option>';
  }

  let deptOptions = '';
  for (let i = 0; i < window.db.departments.length; i++) {
    const d = window.db.departments[i];
    const sel = d.id === emp.deptId ? ' selected' : '';
    deptOptions += '<option value="' + d.id + '"' + sel + '>' + d.name + '</option>';
  }

  formDiv.innerHTML =
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Employee ID</label>' +
    '<input type="text" id="edit-emp-id" value="' + emp.empId + '" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">User Email</label>' +
    '<select id="edit-emp-user" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' + userOptions + '</select>' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Position</label>' +
    '<input type="text" id="edit-emp-position" value="' + emp.position + '" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Department</label>' +
    '<select id="edit-emp-dept" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:12px;box-sizing:border-box;">' + deptOptions + '</select>' +
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Hire Date</label>' +
    '<input type="date" id="edit-emp-hire-date" value="' + emp.hireDate + '" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:18px;box-sizing:border-box;">' +
    '<button class="btn btn-success" onclick="updateEmp(' + id + ')">Update</button> ' +
    '<button class="btn btn-secondary" onclick="closeEmpModal()">Cancel</button>';

  overlay.style.display = 'flex';
}

function updateEmp(id) {
  const emp = window.db.employees.find(function(e) { return e.id === id; });
  if (!emp) return;

  const empId    = document.getElementById('edit-emp-id').value.trim();
  const userVal  = document.getElementById('edit-emp-user').value;
  const position = document.getElementById('edit-emp-position').value.trim();
  const deptVal  = document.getElementById('edit-emp-dept').value;
  const hireDate = document.getElementById('edit-emp-hire-date').value;

  if (!empId)    { showToast('Employee ID is required!', 'error'); return; }
  if (!userVal)  { showToast('Please select a user!', 'error'); return; }
  if (!position) { showToast('Position is required!', 'error'); return; }
  if (!deptVal)  { showToast('Please select a department!', 'error'); return; }
  if (!hireDate) { showToast('Hire date is required!', 'error'); return; }

  emp.empId    = empId;
  emp.userId   = parseInt(userVal);
  emp.position = position;
  emp.deptId   = parseInt(deptVal);
  emp.hireDate = hireDate;

  saveToStorage();
  showToast('Employee updated!', 'success');
  closeEmpModal();
  renderEmployeesList();
}

function deleteEmp(id) {
  if (confirm('Are you sure you want to delete this employee?')) {
    window.db.employees = window.db.employees.filter(function(e) { return e.id !== id; });
    saveToStorage();
    showToast('Employee deleted!', 'success');
    renderEmployeesList();
  }
}

function renderRequestsList() {
  if (!currentUser) return;
  const content = document.getElementById('requests-content');
  if (!content) return;

  const userRequests = currentUser.role === 'admin'
    ? window.db.requests
    : window.db.requests.filter(function(r) { return r.employeeEmail === currentUser.email; });

  var tableHtml = '';
  if (userRequests.length === 0) {
    tableHtml =
      '<p class="text-muted" style="margin-top:15px;">You have no requests yet.</p>' +
      '<button class="btn btn-success" onclick="showAddRequestForm()" style="margin-top:4px;">Create One</button>';
  } else {
    tableHtml = '<table><thead><tr><th>Date</th><th>Type</th><th>Items</th><th>Status</th>';
    if (currentUser.role === 'admin') tableHtml += '<th>Employee</th><th>Actions</th>';
    tableHtml += '</tr></thead><tbody>';
    for (var i = 0; i < userRequests.length; i++) {
      var req = userRequests[i];
      var bc = 'badge-warning';
      if (req.status === 'Approved') bc = 'badge-success';
      if (req.status === 'Rejected') bc = 'badge-danger';
      tableHtml += '<tr>';
      tableHtml += '<td>' + req.date + '</td>';
      tableHtml += '<td>' + req.type + '</td>';
      tableHtml += '<td>' + req.items.length + ' item(s)</td>';
      tableHtml += '<td><span class="badge ' + bc + '">' + req.status + '</span></td>';
      if (currentUser.role === 'admin') {
        tableHtml += '<td>' + req.employeeEmail + '</td>';
        tableHtml += '<td>';
        tableHtml += '<button class="btn btn-success" onclick="updateRequestStatus(' + req.id + ',\'Approved\')">Approve</button> ';
        tableHtml += '<button class="btn btn-danger" onclick="updateRequestStatus(' + req.id + ',\'Rejected\')">Reject</button>';
        tableHtml += '</td>';
      }
      tableHtml += '</tr>';
    }
    tableHtml += '</tbody></table>';
  }

  content.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
    '<span></span>' +
    '<button class="btn btn-success" onclick="showAddRequestForm()">+ New Request</button>' +
    '</div>' +
    tableHtml +
    '<div id="req-modal-overlay" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.4);z-index:1000;justify-content:center;align-items:center;">' +
    '<div style="background:#fff;border-radius:10px;padding:28px;width:100%;max-width:440px;position:relative;box-shadow:0 8px 32px rgba(0,0,0,0.2);">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
    '<h5 style="margin:0;">New Request</h5>' +
    '<button onclick="closeReqModal()" style="background:none;border:none;font-size:22px;cursor:pointer;line-height:1;">&times;</button>' +
    '</div>' +
    '<div id="request-form"></div>' +
    '</div></div>';
}
function showAddRequestForm() {
  renderRequestsList();
  const overlay = document.getElementById('req-modal-overlay');
  const formDiv = document.getElementById('request-form');
  if (!overlay || !formDiv) return;

  formDiv.innerHTML =
    '<label style="font-weight:600;display:block;margin-bottom:4px;">Type</label>' +
    '<select id="req-type" style="width:100%;padding:9px;border:1px solid #ddd;border-radius:6px;margin-bottom:16px;box-sizing:border-box;">' +
    '<option value="Equipment">Equipment</option>' +
    '<option value="Leave">Leave</option>' +
    '<option value="Resources">Resources</option>' +
    '</select>' +
    '<label style="font-weight:600;display:block;margin-bottom:8px;">Items</label>' +
    '<div id="items-container">' +
    '<div class="item-row" style="display:flex;gap:8px;margin-bottom:8px;">' +
    '<input type="text" placeholder="Item name" style="flex:2;padding:8px;border:1px solid #ddd;border-radius:6px;">' +
    '<input type="number" value="1" min="1" style="flex:0 0 50px;padding:8px;border:1px solid #ddd;border-radius:6px;text-align:center;">' +
    '<button type="button" onclick="addItemRow()" style="flex:0 0 32px;background:#28a745;color:#fff;border:none;border-radius:6px;font-size:18px;cursor:pointer;line-height:1;">+</button>' +
    '</div></div>' +
    '<div id="extra-items"></div>' +
    '<br>' +
    '<button class="btn btn-success" style="width:100%;" onclick="saveRequest()">Submit Request</button>';

  overlay.style.display = 'flex';
}

function closeReqModal() {
  const overlay = document.getElementById('req-modal-overlay');
  if (overlay) overlay.style.display = 'none';
}

function addItemRow() {
  const container = document.getElementById('items-container');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'item-row';
  row.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;';
  row.innerHTML =
    '<input type="text" placeholder="Item name" style="flex:2;padding:8px;border:1px solid #ddd;border-radius:6px;">' +
    '<input type="number" value="1" min="1" style="flex:0 0 50px;padding:8px;border:1px solid #ddd;border-radius:6px;text-align:center;">' +
    '<button type="button" onclick="this.parentElement.remove()" style="flex:0 0 32px;background:#dc3545;color:#fff;border:none;border-radius:6px;font-size:18px;cursor:pointer;line-height:1;">&times;</button>';
  container.appendChild(row);
}

function saveRequest() {
  if (!currentUser) return;
  const itemRows = document.querySelectorAll('.item-row');
  const items = [];
  for (let i = 0; i < itemRows.length; i++) {
    const inputs = itemRows[i].querySelectorAll('input');
    if (inputs[0] && inputs[0].value.trim()) {
      items.push({ name: inputs[0].value.trim(), quantity: parseInt(inputs[1].value) || 1 });
    }
  }
  if (items.length === 0) { showToast('Please add at least one item!', 'error'); return; }
  window.db.requests.push({
    id:            window.db.requests.length + 1,
    type:          document.getElementById('req-type').value,
    items:         items,
    status:        'Pending',
    date:          new Date().toISOString().split('T')[0],
    employeeEmail: currentUser.email
  });
  saveToStorage();
  showToast('Request submitted!', 'success');
  closeReqModal();
  renderRequestsList();
}

function updateRequestStatus(id, status) {
  const req = window.db.requests.find(function(r) { return r.id === id; });
  if (!req) return;
  req.status = status;
  saveToStorage();
  showToast('Request ' + status.toLowerCase() + '!', status === 'Approved' ? 'success' : 'warning');
  renderRequestsList();
}

function handleRouting() {
  const hash  = window.location.hash || '#/';
  const route = hash.replace('#/', '');

  document.querySelectorAll('.page').forEach(function(p) { p.classList.remove('active'); });

  const isAuth  = !!currentUser;
  const isAdmin = !!(currentUser && currentUser.role === 'admin');

  let pageId = null;

  if (route === '' || route === 'home') {
    pageId = 'home-page';

  } else if (route === 'login') {
    if (isAuth) { navigateTo('#/profile'); return; }
    pageId = 'login-page';

  } else if (route === 'register') {
    if (isAuth) { navigateTo('#/profile'); return; }
    pageId = 'register-page';

  } else if (route === 'verify-email') {
    const email = localStorage.getItem('unverified_email');
    if (email) {
      const el = document.getElementById('verification-email');
      if (el) el.textContent = email;
    }
    pageId = 'verify-email-page';

  } else if (route === 'profile') {
    if (!isAuth) { showToast('Please login first', 'warning'); navigateTo('#/login'); return; }
    renderProfile();
    pageId = 'profile-page';

  } else if (route === 'accounts') {
    if (!isAuth || !isAdmin) { showToast('Admin access required', 'error'); navigateTo('#/'); return; }
    renderAccountsList();
    pageId = 'accounts-page';

  } else if (route === 'departments') {
    if (!isAuth || !isAdmin) { showToast('Admin access required', 'error'); navigateTo('#/'); return; }
    renderDepartmentsList();
    pageId = 'departments-page';

  } else if (route === 'employees') {
    if (!isAuth || !isAdmin) { showToast('Admin access required', 'error'); navigateTo('#/'); return; }
    renderEmployeesList();
    pageId = 'employees-page';

  } else if (route === 'requests') {
    if (!isAuth) { showToast('Please login first', 'warning'); navigateTo('#/login'); return; }
    renderRequestsList();
    pageId = 'requests-page';

  } else {
    navigateTo('#/');
    return;
  }

  if (pageId) {
    const page = document.getElementById(pageId);
    if (page) page.classList.add('active');
  }
}

window.addEventListener('hashchange', handleRouting);

document.addEventListener('DOMContentLoaded', function() {
  loadFromStorage();
  checkAuthState();

  if (!window.location.hash) window.location.hash = '#/';
  handleRouting();

  const regForm  = document.getElementById('register-form');
  const loginForm = document.getElementById('login-form');
  const verifyBtn = document.getElementById('verify-btn');
  const logoutBtn = document.getElementById('logout-btn');

  if (regForm)   regForm.addEventListener('submit', handleRegister);
  if (loginForm) loginForm.addEventListener('submit', handleLogin);
  if (verifyBtn) verifyBtn.addEventListener('click', handleVerify);
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
});