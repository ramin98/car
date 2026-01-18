// Əsas JavaScript funksiyaları

document.addEventListener('DOMContentLoaded', function() {
    // Cari tarixi göstər
    const currentDateElement = document.getElementById('current-date');
    if (currentDateElement) {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        currentDateElement.textContent = now.toLocaleDateString('az-AZ', options);
    }

    // Statistik məlumatları yüklə
    loadQuickStats();
    loadRecentActivities();
});

// Tez statistik məlumatlar
async function loadQuickStats() {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        // Bugünkü randevular
        const appointmentsRes = await fetch(`/api/appointments?date=${today}`);
        const appointments = await appointmentsRes.json();
        
        // Bugünkü gəlir
        const reportsRes = await fetch(`/api/reports/daily/${today}`);
        const dailyReport = await reportsRes.json();
        
        // Ümumi müştərilər
        const customersRes = await fetch('/api/customers');
        const customers = await customersRes.json();
        
        // İşçilər
        const employeesRes = await fetch('/api/employees');
        const employees = await employeesRes.json();
        const activeEmployees = employees.filter(emp => emp.isActive).length;
        
        // DOM elementlərinə tətbiq et
        if (document.getElementById('today-appointments')) {
            document.getElementById('today-appointments').textContent = 
                appointments.filter(a => a.status !== 'cancelled').length;
        }
        
        if (document.getElementById('today-revenue')) {
            document.getElementById('today-revenue').textContent = 
                dailyReport.totalIncome.toFixed(2) + ' ₼';
        }
        
        if (document.getElementById('active-employees')) {
            document.getElementById('active-employees').textContent = activeEmployees;
        }
        
        if (document.getElementById('total-customers')) {
            document.getElementById('total-customers').textContent = customers.length;
        }
    } catch (error) {
        console.error('Statistik məlumatları yükləyərkən xəta:', error);
    }
}

// Son fəaliyyətləri yüklə
async function loadRecentActivities() {
    try {
        const res = await fetch('/api/appointments?status=completed&_limit=5');
        const appointments = await res.json();
        
        const activitiesContainer = document.getElementById('recent-activities');
        if (!activitiesContainer) return;
        
        if (appointments.length === 0) {
            activitiesContainer.innerHTML = '<div class="activity-item">Son fəaliyyət yoxdur</div>';
            return;
        }
        
        activitiesContainer.innerHTML = appointments.map(appointment => `
            <div class="activity-item">
                <div class="activity-info">
                    <h5>${appointment.customerName || 'Müştəri'}</h5>
                    <p>${appointment.serviceName} - ${formatTime(appointment.date)}</p>
                </div>
                <div class="activity-status status-completed">
                    ${appointment.price ? appointment.price.toFixed(2) + ' ₼' : 'Tamamlandı'}
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Son fəaliyyətləri yükləyərkən xəta:', error);
        document.getElementById('recent-activities').innerHTML = 
            '<div class="loading">Xəta baş verdi</div>';
    }
}

// Tarixi formatla
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('az-AZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Vaxtı formatla
function formatTime(dateTimeString) {
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Pul formatı
function formatCurrency(amount) {
    return amount.toFixed(2) + ' ₼';
}

// Modal funksiyaları
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

// Tab funksiyaları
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

// Form göndərmə
async function submitForm(formId, endpoint, method = 'POST') {
    const form = document.getElementById(formId);
    if (!form) return;
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(endpoint, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('Məlumatlar uğurla yadda saxlandı!');
            form.reset();
            return result;
        } else {
            alert('Xəta baş verdi: ' + (result.error || 'Bilinməyən xəta'));
        }
    } catch (error) {
        console.error('Form göndərilərkən xəta:', error);
        alert('Şəbəkə xətası baş verdi');
    }
}

// Sıralama funksiyası
function sortTable(tableId, column, isNumeric = false) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    rows.sort((a, b) => {
        const aVal = a.querySelector(`td:nth-child(${column + 1})`).textContent;
        const bVal = b.querySelector(`td:nth-child(${column + 1})`).textContent;
        
        if (isNumeric) {
            return parseFloat(aVal) - parseFloat(bVal);
        }
        
        return aVal.localeCompare(bVal);
    });
    
    // Sıralanmış sıraları tətbiq et
    rows.forEach(row => tbody.appendChild(row));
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

// Export funksiyaları
function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
        alert('Məlumat yoxdur');
        return;
    }
    
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => {
            const cell = row[header];
            return typeof cell === 'string' ? `"${cell}"` : cell;
        }).join(','))
    ].join('\n');
    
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

function printElement(elementId) {
    const printContent = document.getElementById(elementId).innerHTML;
    const originalContent = document.body.innerHTML;
    
    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}