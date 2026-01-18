// Admin paneli üçün JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Tabları başlat
    document.querySelector('.tab-btn').click();
    
    // Məlumatları yüklə
    loadBranches();
    loadEmployees();
    loadServices();
    loadCustomersList();
    loadSettings();
});

// ========== Filiallar Bölməsi ==========
async function loadBranches() {
    try {
        const response = await fetch('/api/branches');
        const branches = await response.json();
        
        displayBranches(branches);
    } catch (error) {
        console.error('Filialları yükləyərkən xəta:', error);
    }
}

function displayBranches(branches) {
    const container = document.getElementById('branches-list');
    
    if (branches.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="text-center">Heç bir filial yoxdur</td></tr>';
        return;
    }
    
    container.innerHTML = branches.map(branch => `
        <tr>
            <td>${branch.name}</td>
            <td>${branch.address}</td>
            <td>${branch.phone}</td>
            <td>${branch.manager}</td>
            <td>${branch.openingTime} - ${branch.closingTime}</td>
            <td>${branch.capacity} maşın</td>
            <td>
                <span class="badge ${branch.isActive ? 'status-completed' : 'status-cancelled'}">
                    ${branch.isActive ? 'Aktiv' : 'Qeyri-aktiv'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button onclick="editBranch('${branch.id}')" class="btn-small btn-warning">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="toggleBranchStatus('${branch.id}', ${!branch.isActive})" 
                            class="btn-small ${branch.isActive ? 'btn-danger' : 'btn-success'}">
                        <i class="fas ${branch.isActive ? 'fa-ban' : 'fa-check'}"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function saveBranch() {
    const form = document.getElementById('branch-form');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    if (!data.name || !data.address || !data.phone) {
        alert('Zəhmət olmasa əsas məlumatları doldurun');
        return;
    }
    
    const branchId = document.getElementById('branch-id').value;
    const method = branchId ? 'PUT' : 'POST';
    const url = branchId ? `/api/branches/${branchId}` : '/api/branches';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                ...data,
                capacity: parseInt(data.capacity),
                isActive: data.isActive === 'true'
            })
        });
        
        if (response.ok) {
            alert('Filial uğurla yadda saxlandı!');
            form.reset();
            document.getElementById('branch-id').value = '';
            loadBranches();
            closeModal('branch-modal');
        } else {
            alert('Xəta baş verdi');
        }
    } catch (error) {
        console.error('Filial saxlanarkən xəta:', error);
        alert('Xəta baş verdi');
    }
}

function editBranch(branchId) {
    // Burada filial məlumatlarını formda göstər
    alert('Redaktə funksiyası hazırlanır...');
}

async function toggleBranchStatus(branchId, newStatus) {
    const action = newStatus ? 'aktivləşdirmək' : 'deaktiv etmək';
    if (!confirm(`Filialı ${action} istədiyinizə əminsiniz?`)) return;
    
    // Burada status dəyişikliyi API çağırışı
    alert('Status dəyişikliyi hazırlanır...');
}

// ========== İşçilər Bölməsi ==========
async function loadEmployees() {
    try {
        const response = await fetch('/api/employees');
        const employees = await response.json();
        
        displayEmployees(employees);
    } catch (error) {
        console.error('İşçiləri yükləyərkən xəta:', error);
    }
}

function displayEmployees(employees) {
    const container = document.getElementById('employees-list');
    
    if (employees.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="text-center">Heç bir işçi yoxdur</td></tr>';
        return;
    }
    
    container.innerHTML = employees.map(emp => `
        <tr>
            <td>
                <strong>${emp.name}</strong><br>
                <small>${emp.position}</small>
            </td>
            <td>${emp.phone}</td>
            <td>${emp.email || '-'}</td>
            <td>${emp.specialties ? emp.specialties.join(', ') : '-'}</td>
            <td>${emp.hourlyRate ? emp.hourlyRate.toFixed(2) + ' ₼/saat' : '-'}</td>
            <td>${emp.totalJobs || 0}</td>
            <td>
                <span class="badge ${emp.isActive ? 'status-completed' : 'status-cancelled'}">
                    ${emp.isActive ? 'Aktiv' : 'Qeyri-aktiv'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button onclick="viewEmployee('${emp.id}')" class="btn-small btn-info">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="editEmployee('${emp.id}')" class="btn-small btn-warning">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function saveEmployee() {
    const form = document.getElementById('employee-form');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    if (!data.name || !data.phone || !data.position) {
        alert('Zəhmət olmasa əsas məlumatları doldurun');
        return;
    }
    
    try {
        const response = await fetch('/api/employees', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                ...data,
                hourlyRate: parseFloat(data.hourlyRate) || 0,
                specialties: data.specialties ? data.specialties.split(',').map(s => s.trim()) : [],
                isActive: data.isActive === 'true'
            })
        });
        
        if (response.ok) {
            alert('İşçi uğurla əlavə edildi!');
            form.reset();
            loadEmployees();
            closeModal('employee-modal');
        } else {
            alert('Xəta baş verdi');
        }
    } catch (error) {
        console.error('İşçi əlavə edərkən xəta:', error);
        alert('Xəta baş verdi');
    }
}

function viewEmployee(employeeId) {
    alert('İşçi detalları hazırlanır...');
}

function editEmployee(employeeId) {
    alert('İşçi redaktəsi hazırlanır...');
}

// ========== Xidmətlər Bölməsi ==========
async function loadServices() {
    try {
        const response = await fetch('/api/services');
        const services = await response.json();
        
        displayServices(services);
    } catch (error) {
        console.error('Xidmətləri yükləyərkən xəta:', error);
    }
}

function displayServices(services) {
    const container = document.getElementById('services-list');
    
    if (services.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="text-center">Heç bir xidmət yoxdur</td></tr>';
        return;
    }
    
    container.innerHTML = services.map(service => `
        <tr>
            <td>${service.name}</td>
            <td>${service.description || '-'}</td>
            <td>${service.category || '-'}</td>
            <td>${service.price ? service.price.toFixed(2) + ' ₼' : '-'}</td>
            <td>${service.cost ? service.cost.toFixed(2) + ' ₼' : '-'}</td>
            <td>${service.duration || 0} dəq</td>
            <td>
                <span class="badge ${service.isActive ? 'status-completed' : 'status-cancelled'}">
                    ${service.isActive ? 'Aktiv' : 'Qeyri-aktiv'}
                </span>
                ${service.isPopular ? '<span class="badge" style="background-color: #FF9800; margin-left: 5px;">Populyar</span>' : ''}
            </td>
            <td>
                <div class="action-buttons">
                    <button onclick="editService('${service.id}')" class="btn-small btn-warning">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="toggleServiceStatus('${service.id}', ${!service.isActive})" 
                            class="btn-small ${service.isActive ? 'btn-danger' : 'btn-success'}">
                        <i class="fas ${service.isActive ? 'fa-ban' : 'fa-check'}"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function saveService() {
    const form = document.getElementById('service-form');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    if (!data.name || !data.price) {
        alert('Zəhmət olmasa əsas məlumatları doldurun');
        return;
    }
    
    try {
        const response = await fetch('/api/services', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                ...data,
                price: parseFloat(data.price),
                cost: parseFloat(data.cost) || 0,
                duration: parseInt(data.duration) || 30,
                isActive: data.isActive === 'true',
                isPopular: data.isPopular === 'true'
            })
        });
        
        if (response.ok) {
            alert('Xidmət uğurla əlavə edildi!');
            form.reset();
            loadServices();
            closeModal('service-modal');
        } else {
            alert('Xəta baş verdi');
        }
    } catch (error) {
        console.error('Xidmət əlavə edərkən xəta:', error);
        alert('Xəta baş verdi');
    }
}

function editService(serviceId) {
    alert('Xidmət redaktəsi hazırlanır...');
}

async function toggleServiceStatus(serviceId, newStatus) {
    const action = newStatus ? 'aktivləşdirmək' : 'deaktiv etmək';
    if (!confirm(`Xidməti ${action} istədiyinizə əminsiniz?`)) return;
    
    // Burada status dəyişikliyi API çağırışı
    alert('Status dəyişikliyi hazırlanır...');
}

// ========== Müştərilər Bölməsi ==========
async function loadCustomersList() {
    try {
        const response = await fetch('/api/customers');
        const customers = await response.json();
        
        displayCustomersList(customers);
    } catch (error) {
        console.error('Müştəriləri yükləyərkən xəta:', error);
    }
}

function displayCustomersList(customers) {
    const container = document.getElementById('customers-list');
    
    if (customers.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="text-center">Heç bir müştəri yoxdur</td></tr>';
        return;
    }
    
    container.innerHTML = customers.map(customer => `
        <tr>
            <td>
                <strong>${customer.fullName}</strong><br>
                <small>${customer.carModel || ''} ${customer.carPlate ? '(' + customer.carPlate + ')' : ''}</small>
            </td>
            <td>${customer.phone}</td>
            <td>${customer.email || '-'}</td>
            <td>${customer.totalVisits || 0}</td>
            <td>${customer.totalSpent ? customer.totalSpent.toFixed(2) + ' ₼' : '-'}</td>
            <td>${customer.points || 0} xal</td>
            <td>${customer.lastVisit ? new Date(customer.lastVisit).toLocaleDateString('az-AZ') : '-'}</td>
            <td>
                <div class="action-buttons">
                    <button onclick="viewCustomer('${customer.id}')" class="btn-small btn-info">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="editCustomer('${customer.id}')" class="btn-small btn-warning">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function viewCustomer(customerId) {
    alert('Müştəri detalları hazırlanır...');
}

function editCustomer(customerId) {
    alert('Müştəri redaktəsi hazırlanır...');
}

// ========== Parametrlər Bölməsi ==========
async function loadSettings() {
    try {
        // Burada parametrləri yüklə
        const settings = {
            businessName: 'Avtoyuma Pro',
            currency: '₼',
            timezone: 'Asia/Baku',
            workHours: '08:00-20:00',
            taxRate: 18,
            notificationEmail: 'admin@avtoyuma.az',
            smsEnabled: true,
            onlineBooking: true
        };
        
        displaySettings(settings);
    } catch (error) {
        console.error('Parametrləri yükləyərkən xəta:', error);
    }
}

function displaySettings(settings) {
    document.getElementById('business-name').value = settings.businessName;
    document.getElementById('currency').value = settings.currency;
    document.getElementById('timezone').value = settings.timezone;
    document.getElementById('work-hours').value = settings.workHours;
    document.getElementById('tax-rate').value = settings.taxRate;
    document.getElementById('notification-email').value = settings.notificationEmail;
    document.getElementById('sms-enabled').checked = settings.smsEnabled;
    document.getElementById('online-booking').checked = settings.onlineBooking;
}

async function saveSettings() {
    const form = document.getElementById('settings-form');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    try {
        // Burada parametrləri serverə göndər
        alert('Parametrlər uğurla yadda saxlandı!');
        
        // Yenidən yüklə
        loadSettings();
    } catch (error) {
        console.error('Parametrləri saxlayarkən xəta:', error);
        alert('Xəta baş verdi');
    }
}

// ========== Ümumi Funksiyalar ==========
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Tab funksiyası
function openTab(evt, tabName) {
    const tabContents = document.getElementsByClassName('tab-content');
    for (let i = 0; i < tabContents.length; i++) {
        tabContents[i].classList.remove('active');
    }
    
    const tabButtons = document.getElementsByClassName('tab-btn');
    for (let i = 0; i < tabButtons.length; i++) {
        tabButtons[i].classList.remove('active');
    }
    
    document.getElementById(tabName).classList.add('active');
    evt.currentTarget.classList.add('active');
}

// Export funksiyaları
function exportData(type) {
    const filename = `avtoyuma-${type}-${new Date().toISOString().split('T')[0]}.csv`;
    
    let data = [];
    let headers = [];
    
    switch (type) {
        case 'branches':
            data = [...document.querySelectorAll('#branches-list tr')].map(row => 
                Array.from(row.cells).map(cell => cell.textContent.trim())
            );
            headers = ['Filial Adı', 'Ünvan', 'Telefon', 'Menecer', 'İş Saatları', 'Tutum', 'Status'];
            break;
        case 'employees':
            data = [...document.querySelectorAll('#employees-list tr')].map(row => 
                Array.from(row.cells).map(cell => cell.textContent.trim())
            );
            headers = ['Ad', 'Telefon', 'Email', 'İxtisaslar', 'Saatlıq Qiymət', 'İş Sayı', 'Status'];
            break;
        case 'services':
            data = [...document.querySelectorAll('#services-list tr')].map(row => 
                Array.from(row.cells).map(cell => cell.textContent.trim())
            );
            headers = ['Xidmət Adı', 'Təsvir', 'Kateqoriya', 'Qiymət', 'Xərc', 'Müddət', 'Status'];
            break;
        case 'customers':
            data = [...document.querySelectorAll('#customers-list tr')].map(row => 
                Array.from(row.cells).map(cell => cell.textContent.trim())
            );
            headers = ['Müştəri', 'Telefon', 'Email', 'Ziyarət', 'Xərclənən', 'Xallar', 'Son Ziyarət'];
            break;
    }
    
    // CSV yarat
    const csvContent = [
        headers.join(','),
        ...data.map(row => row.join(','))
    ].join('\n');
    
    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (navigator.msSaveBlob) {
        navigator.msSaveBlob(blob, filename);
    } else {
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// Backup funksiyası
async function backupData() {
    if (!confirm('Bütün məlumatların backup-unu yaratmaq istədiyinizə əminsiniz?')) return;
    
    try {
        // Bütün data fayllarını yüklə
        const endpoints = ['branches', 'customers', 'employees', 'services', 'appointments', 'transactions'];
        const allData = {};
        
        for (const endpoint of endpoints) {
            const response = await fetch(`/api/${endpoint}`);
            allData[endpoint] = await response.json();
        }
        
        // JSON faylı kimi download et
        const dataStr = JSON.stringify(allData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const filename = `avtoyuma-backup-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', filename);
        linkElement.click();
        
        alert('Backup uğurla yaradıldı!');
    } catch (error) {
        console.error('Backup yaradarkən xəta:', error);
        alert('Backup yaradarkən xəta baş verdi');
    }
}

// Axtarış funksiyası
function searchTable(tableId, inputId) {
    const input = document.getElementById(inputId);
    const filter = input.value.toUpperCase();
    const table = document.getElementById(tableId);
    
    if (!table) return;
    
    const tr = table.querySelectorAll('tbody tr');
    
    for (let i = 0; i < tr.length; i++) {
        const td = tr[i].getElementsByTagName('td');
        let match = false;
        
        for (let j = 0; j < td.length; j++) {
            if (td[j]) {
                const txtValue = td[j].textContent || td[j].innerText;
                if (txtValue.toUpperCase().indexOf(filter) > -1) {
                    match = true;
                    break;
                }
            }
        }
        
        tr[i].style.display = match ? '' : 'none';
    }
}