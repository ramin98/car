// Randevular üçün JavaScript
document.addEventListener('DOMContentLoaded', function() {
    loadAppointments();
    loadBranches();
    loadServices();
    loadCustomers();
    
    // Bugünkü tarixi göstər
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('filter-date').value = today;
    
    // Tarix filterini tətbiq et
    document.getElementById('filter-date').addEventListener('change', loadAppointments);
    document.getElementById('filter-status').addEventListener('change', loadAppointments);
    document.getElementById('filter-branch').addEventListener('change', loadAppointments);
});

// Randevuları yüklə
async function loadAppointments() {
    try {
        const date = document.getElementById('filter-date').value;
        const status = document.getElementById('filter-status').value;
        const branchId = document.getElementById('filter-branch').value;
        
        let url = '/api/appointments?';
        const params = [];
        
        if (date) params.push(`date=${date}`);
        if (status && status !== 'all') params.push(`status=${status}`);
        if (branchId && branchId !== 'all') params.push(`branchId=${branchId}`);
        
        url += params.join('&');
        
        const response = await fetch(url);
        const appointments = await response.json();
        
        displayAppointments(appointments);
    } catch (error) {
        console.error('Randevuları yükləyərkən xəta:', error);
        document.getElementById('appointments-list').innerHTML = 
            '<tr><td colspan="9" class="text-center">Xəta baş verdi</td></tr>';
    }
}

// Randevuları göstər
function displayAppointments(appointments) {
    const tbody = document.getElementById('appointments-list');
    
    if (appointments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    <i class="fas fa-calendar-times"></i> Heç bir randevu tapılmadı
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = appointments.map(apt => `
        <tr>
            <td>${apt.appointmentNumber || 'APT' + apt.id.slice(-6)}</td>
            <td>
                <strong>${apt.customerName || 'Müştəri'}</strong><br>
                <small>${apt.customerPhone || ''}</small>
            </td>
            <td>${apt.carModel || ''}<br><small>${apt.carPlate || ''}</small></td>
            <td>${apt.branchName || 'Filial'}</td>
            <td>${apt.serviceName || 'Xidmət'}</td>
            <td>
                ${new Date(apt.date).toLocaleDateString('az-AZ')}<br>
                <small>${new Date(apt.date).toLocaleTimeString('az-AZ', {hour: '2-digit', minute:'2-digit'})}</small>
            </td>
            <td>
                <span class="badge status-${apt.status}">
                    ${getStatusText(apt.status)}
                </span>
            </td>
            <td>${apt.price ? apt.price.toFixed(2) + ' ₼' : '-'}</td>
            <td>
                <div class="action-buttons">
                    <button onclick="viewAppointment('${apt.id}')" class="btn-small btn-info">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="editAppointment('${apt.id}')" class="btn-small btn-warning">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="updateStatus('${apt.id}', 'completed')" class="btn-small btn-success">
                        <i class="fas fa-check"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Status mətnini al
function getStatusText(status) {
    const statusMap = {
        'pending': 'Gözləyir',
        'confirmed': 'Təsdiqləndi',
        'in_progress': 'Davam edir',
        'completed': 'Tamamlandı',
        'cancelled': 'Ləğv edildi'
    };
    return statusMap[status] || status;
}

// Filialları yüklə
async function loadBranches() {
    try {
        const response = await fetch('/api/branches');
        const branches = await response.json();
        
        const filterBranch = document.getElementById('filter-branch');
        const newAppointmentBranch = document.getElementById('new-branch');
        
        branches.forEach(branch => {
            const option = `<option value="${branch.id}">${branch.name}</option>`;
            filterBranch.innerHTML += option;
            newAppointmentBranch.innerHTML += option;
        });
    } catch (error) {
        console.error('Filialları yükləyərkən xəta:', error);
    }
}

// Xidmətləri yüklə
async function loadServices() {
    try {
        const response = await fetch('/api/services');
        const services = await response.json();
        
        const serviceSelect = document.getElementById('new-service');
        serviceSelect.innerHTML = '<option value="">Xidmət seçin</option>';
        
        services.filter(s => s.isActive).forEach(service => {
            serviceSelect.innerHTML += `
                <option value="${service.id}" data-price="${service.price}" data-duration="${service.duration}">
                    ${service.name} - ${service.price} ₼ (${service.duration} dəq)
                </option>
            `;
        });
        
        // Qiymət və müddəti avtomatik dəyiş
        serviceSelect.addEventListener('change', function() {
            const selectedOption = this.options[this.selectedIndex];
            const price = selectedOption.getAttribute('data-price');
            const duration = selectedOption.getAttribute('data-duration');
            
            if (price) {
                document.getElementById('new-price').value = price;
            }
            if (duration) {
                // Vaxt hesabla
                updateTimeSlots(duration);
            }
        });
    } catch (error) {
        console.error('Xidmətləri yükləyərkən xəta:', error);
    }
}

// Müştəriləri yüklə
async function loadCustomers() {
    try {
        const response = await fetch('/api/customers');
        const customers = await response.json();
        
        const customerSelect = document.getElementById('new-customer');
        const customerSearch = document.getElementById('customer-search');
        
        customers.forEach(customer => {
            const option = `<option value="${customer.id}">${customer.fullName} - ${customer.phone}</option>`;
            customerSelect.innerHTML += option;
            
            // Axtarış üçün datalist
            customerSearch.innerHTML += `<option value="${customer.fullName} - ${customer.phone}">`;
        });
        
        // Yeni müştəri əlavə et
        document.getElementById('add-new-customer').addEventListener('click', function() {
            document.getElementById('new-customer-modal').classList.add('active');
        });
    } catch (error) {
        console.error('Müştəriləri yükləyərkən xəta:', error);
    }
}

// Vaxt slotlarını yenilə
async function updateTimeSlots(duration) {
    const branchId = document.getElementById('new-branch').value;
    const date = document.getElementById('new-date').value;
    
    if (!branchId || !date) {
        alert('Zəhmət olmasa filial və tarix seçin');
        return;
    }
    
    try {
        const response = await fetch(`/api/availability/${branchId}/${date}`);
        const slots = await response.json();
        
        const timeSelect = document.getElementById('new-time');
        timeSelect.innerHTML = '<option value="">Vaxt seçin</option>';
        
        // Müddətə görə filter
        const availableSlots = slots.filter(slot => slot.available);
        
        if (availableSlots.length === 0) {
            timeSelect.innerHTML = '<option value="">Boş vaxt yoxdur</option>';
        } else {
            availableSlots.forEach(slot => {
                timeSelect.innerHTML += `<option value="${slot.datetime}">${slot.time}</option>`;
            });
        }
    } catch (error) {
        console.error('Vaxt slotlarını yükləyərkən xəta:', error);
    }
}

// Yeni randevu yarat
async function createAppointment() {
    const form = document.getElementById('new-appointment-form');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Validation
    if (!data.customerId || !data.branchId || !data.serviceId || !data.date || !data.time) {
        alert('Zəhmət olmasa bütün məlumatları doldurun');
        return;
    }
    
    try {
        // Tam tarix yarat
        const dateTime = new Date(data.time);
        
        const appointmentData = {
            customerId: data.customerId,
            branchId: data.branchId,
            serviceId: data.serviceId,
            serviceName: document.getElementById('new-service').options[document.getElementById('new-service').selectedIndex].text,
            date: dateTime.toISOString(),
            price: parseFloat(data.price),
            duration: parseInt(data.duration) || 30,
            carModel: data.carModel,
            carPlate: data.carPlate,
            notes: data.notes,
            amountPaid: parseFloat(data.amountPaid) || 0
        };
        
        const response = await fetch('/api/appointments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(appointmentData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('Randevu uğurla yaradıldı!');
            form.reset();
            loadAppointments();
            
            // Modalı bağla
            document.getElementById('new-appointment-modal').classList.remove('active');
        } else {
            alert('Xəta: ' + (result.error || 'Bilinməyən xəta'));
        }
    } catch (error) {
        console.error('Randevu yaratma xətası:', error);
        alert('Şəbəkə xətası baş verdi');
    }
}

// Randevu statusunu yenilə
async function updateStatus(appointmentId, status) {
    if (!confirm('Statusu dəyişmək istədiyinizə əminsiniz?')) return;
    
    try {
        const response = await fetch(`/api/appointments/${appointmentId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: status })
        });
        
        if (response.ok) {
            alert('Status uğurla yeniləndi');
            loadAppointments();
        } else {
            alert('Xəta baş verdi');
        }
    } catch (error) {
        console.error('Status yeniləmə xətası:', error);
        alert('Xəta baş verdi');
    }
}

// Randevu detallarını göstər
async function viewAppointment(appointmentId) {
    try {
        const response = await fetch('/api/appointments');
        const appointments = await response.json();
        const appointment = appointments.find(a => a.id === appointmentId);
        
        if (!appointment) {
            alert('Randevu tapılmadı');
            return;
        }
        
        // Modal məzmununu doldur
        document.getElementById('view-appointment-details').innerHTML = `
            <div class="appointment-detail">
                <h4>Randevu Məlumatları</h4>
                <p><strong>Nömrə:</strong> ${appointment.appointmentNumber || 'N/A'}</p>
                <p><strong>Müştəri:</strong> ${appointment.customerName}</p>
                <p><strong>Telefon:</strong> ${appointment.customerPhone}</p>
                <p><strong>Maşın:</strong> ${appointment.carModel} (${appointment.carPlate})</p>
                <p><strong>Filial:</strong> ${appointment.branchName}</p>
                <p><strong>Xidmət:</strong> ${appointment.serviceName}</p>
                <p><strong>Tarix:</strong> ${new Date(appointment.date).toLocaleString('az-AZ')}</p>
                <p><strong>Müddət:</strong> ${appointment.duration} dəqiqə</p>
                <p><strong>Qiymət:</strong> ${appointment.price ? appointment.price.toFixed(2) + ' ₼' : '-'}</p>
                <p><strong>Ödənilən:</strong> ${appointment.amountPaid ? appointment.amountPaid.toFixed(2) + ' ₼' : '-'}</p>
                <p><strong>Status:</strong> <span class="badge status-${appointment.status}">${getStatusText(appointment.status)}</span></p>
                ${appointment.notes ? `<p><strong>Qeydlər:</strong> ${appointment.notes}</p>` : ''}
            </div>
        `;
        
        // Modalı aç
        document.getElementById('view-appointment-modal').classList.add('active');
    } catch (error) {
        console.error('Randevu detallarını yükləyərkən xəta:', error);
    }
}

// Randevunu redaktə et
async function editAppointment(appointmentId) {
    alert('Redaktə funksiyası hazırlanır...');
    // Burada randevu redaktə formu doldurulacaq
}

// Yeni müştəri əlavə et
async function addNewCustomer() {
    const form = document.getElementById('new-customer-form');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    if (!data.fullName || !data.phone) {
        alert('Ad və telefon nömrəsi tələb olunur');
        return;
    }
    
    try {
        const response = await fetch('/api/customers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const newCustomer = await response.json();
            alert('Müştəri uğurla əlavə edildi!');
            
            // Formu yenilə
            loadCustomers();
            form.reset();
            
            // Modalı bağla
            document.getElementById('new-customer-modal').classList.remove('active');
        } else {
            alert('Xəta baş verdi');
        }
    } catch (error) {
        console.error('Müştəri əlavə etmə xətası:', error);
        alert('Xəta baş verdi');
    }
}

// Print funksiyası
function printAppointments() {
    const printContent = document.getElementById('appointments-table').outerHTML;
    const originalContent = document.body.innerHTML;
    
    document.body.innerHTML = `
        <style>
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .text-center { text-align: center; }
        </style>
        <h2>Randevu Siyahısı - ${new Date().toLocaleDateString('az-AZ')}</h2>
        ${printContent}
    `;
    
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}

// Export funksiyası
function exportAppointments() {
    alert('Export funksiyası hazırlanır...');
    // Burada CSV export funksiyası olacaq
}