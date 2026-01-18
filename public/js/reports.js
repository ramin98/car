// Hesabatlar üçün JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Cari tarixləri təyin et
    const today = new Date().toISOString().split('T')[0];
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 2)
        .toISOString().split('T')[0];
    
    document.getElementById('report-start-date').value = firstDayOfMonth;
    document.getElementById('report-end-date').value = today;
    
    // Tabları başlat
    document.querySelector('.tab-btn').click();
    
    // İlkin hesabatları yüklə
    loadDailyReport(today);
    loadMonthlyReport();
    loadBranchComparison();
});

// Günlük hesabat
async function loadDailyReport(date) {
    try {
        const response = await fetch(`/api/reports/daily/${date}`);
        const report = await response.json();
        
        displayDailyReport(report);
    } catch (error) {
        console.error('Günlük hesabat yüklənmədi:', error);
        document.getElementById('daily-report-content').innerHTML = 
            '<div class="alert alert-error">Xəta baş verdi</div>';
    }
}

function displayDailyReport(report) {
    const container = document.getElementById('daily-report-content');
    
    if (!report || !report.date) {
        container.innerHTML = '<div class="alert alert-info">Bu tarix üçün məlumat yoxdur</div>';
        return;
    }
    
    // Xidmət statistikası cədvəli
    let serviceTable = '';
    if (report.serviceStats && Object.keys(report.serviceStats).length > 0) {
        serviceTable = `
            <h4><i class="fas fa-list-alt"></i> Xidmət Statistikası</h4>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Xidmət</th>
                            <th>Sayı</th>
                            <th>Pay (%)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.entries(report.serviceStats).map(([service, count]) => `
                            <tr>
                                <td>${service}</td>
                                <td>${count}</td>
                                <td>${((count / report.totalAppointments) * 100).toFixed(1)}%</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    
    container.innerHTML = `
        <div class="quick-stats">
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #4CAF50;">
                    <i class="fas fa-calendar-day"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.totalAppointments || 0}</h3>
                    <p>Ümumi Randevu</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #2196F3;">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.completedAppointments || 0}</h3>
                    <p>Tamamlanan</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #FF9800;">
                    <i class="fas fa-money-bill-wave"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.totalIncome ? report.totalIncome.toFixed(2) : '0.00'} ₼</h3>
                    <p>Ümumi Gəlir</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #9C27B0;">
                    <i class="fas fa-percentage"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.totalAppointments ? 
                        ((report.completedAppointments / report.totalAppointments) * 100).toFixed(1) : 
                        '0.0'}%</h3>
                    <p>Tamamlanma Oranı</p>
                </div>
            </div>
        </div>
        
        ${serviceTable}
        
        ${report.appointments && report.appointments.length > 0 ? `
            <div class="table-container" style="margin-top: 20px;">
                <h4><i class="fas fa-history"></i> Günün Randevuları</h4>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Nömrə</th>
                                <th>Müştəri</th>
                                <th>Xidmət</th>
                                <th>Vaxt</th>
                                <th>Status</th>
                                <th>Qiymət</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${report.appointments.slice(0, 10).map(apt => `
                                <tr>
                                    <td>${apt.appointmentNumber || 'N/A'}</td>
                                    <td>${apt.customerName || 'Müştəri'}</td>
                                    <td>${apt.serviceName || 'Xidmət'}</td>
                                    <td>${new Date(apt.date).toLocaleTimeString('az-AZ', {hour: '2-digit', minute:'2-digit'})}</td>
                                    <td><span class="badge status-${apt.status}">${getStatusText(apt.status)}</span></td>
                                    <td>${apt.price ? apt.price.toFixed(2) + ' ₼' : '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        ` : ''}
    `;
}

// Aylıq hesabat
async function loadMonthlyReport() {
    const year = document.getElementById('report-year').value || new Date().getFullYear();
    const month = document.getElementById('report-month').value || 
                  String(new Date().getMonth() + 1).padStart(2, '0');
    
    try {
        const response = await fetch(`/api/reports/monthly/${year}/${month}`);
        const report = await response.json();
        
        displayMonthlyReport(report);
    } catch (error) {
        console.error('Aylıq hesabat yüklənmədi:', error);
        document.getElementById('monthly-report-content').innerHTML = 
            '<div class="alert alert-error">Xəta baş verdi</div>';
    }
}

function displayMonthlyReport(report) {
    const container = document.getElementById('monthly-report-content');
    
    if (!report || !report.period) {
        container.innerHTML = '<div class="alert alert-info">Məlumat yoxdur</div>';
        return;
    }
    
    // Günlük analiz cədvəli
    let dailyTable = '';
    if (report.dailyAnalysis && Object.keys(report.dailyAnalysis).length > 0) {
        const days = Object.keys(report.dailyAnalysis).sort();
        dailyTable = `
            <h4><i class="fas fa-chart-line"></i> Günlük Analiz</h4>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Tarix</th>
                            <th>Randevu Sayı</th>
                            <th>Gəlir (₼)</th>
                            <th>Orta Qiymət (₼)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${days.map(day => {
                            const data = report.dailyAnalysis[day];
                            const avgPrice = data.appointments > 0 ? data.revenue / data.appointments : 0;
                            return `
                                <tr>
                                    <td>${new Date(day).toLocaleDateString('az-AZ')}</td>
                                    <td>${data.appointments}</td>
                                    <td>${data.revenue.toFixed(2)}</td>
                                    <td>${avgPrice.toFixed(2)}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    
    // Top xidmətlər
    let topServices = '';
    if (report.topServices && report.topServices.length > 0) {
        topServices = `
            <div class="chart-container">
                <h4><i class="fas fa-trophy"></i> Ən Çox Satılan Xidmətlər</h4>
                <div style="display: flex; align-items: flex-end; gap: 10px; height: 200px; padding: 20px; background: #f8f9fa; border-radius: 8px;">
                    ${report.topServices.map((service, index) => {
                        const maxCount = Math.max(...report.topServices.map(s => s.count));
                        const height = maxCount > 0 ? (service.count / maxCount) * 150 : 10;
                        const colors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#E91E63'];
                        return `
                            <div style="text-align: center; flex: 1;">
                                <div style="height: ${height}px; background-color: ${colors[index] || '#4CAF50'}; 
                                    border-radius: 5px 5px 0 0;"></div>
                                <div style="margin-top: 10px; font-size: 0.9rem;">
                                    <div><strong>${service.name}</strong></div>
                                    <div>${service.count} dəfə</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }
    
    container.innerHTML = `
        <div class="quick-stats">
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #4CAF50;">
                    <i class="fas fa-calendar-alt"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.totalAppointments || 0}</h3>
                    <p>Aylıq Randevu</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #2196F3;">
                    <i class="fas fa-check-double"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.completedAppointments || 0}</h3>
                    <p>Tamamlanan</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #FF9800;">
                    <i class="fas fa-money-bill-trend-up"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.totalRevenue ? report.totalRevenue.toFixed(2) : '0.00'} ₼</h3>
                    <p>Ümumi Gəlir</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #9C27B0;">
                    <i class="fas fa-chart-bar"></i>
                </div>
                <div class="stat-info">
                    <h3>${report.totalAppointments ? 
                        ((report.completedAppointments / report.totalAppointments) * 100).toFixed(1) : 
                        '0.0'}%</h3>
                    <p>Uğur Oranı</p>
                </div>
            </div>
        </div>
        
        ${dailyTable}
        ${topServices}
        
        ${report.employeePerformance && Object.keys(report.employeePerformance).length > 0 ? `
            <div class="table-container" style="margin-top: 20px;">
                <h4><i class="fas fa-user-tie"></i> İşçi Performansı</h4>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>İşçi</th>
                                <th>Tamamlanan İş</th>
                                <th>Gəlir (₼)</th>
                                <th>Orta Gəlir/İş</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Object.entries(report.employeePerformance).map(([empId, data]) => `
                                <tr>
                                    <td>İşçi #${empId.slice(-3)}</td>
                                    <td>${data.jobs}</td>
                                    <td>${data.revenue.toFixed(2)}</td>
                                    <td>${data.jobs > 0 ? (data.revenue / data.jobs).toFixed(2) : '0.00'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        ` : ''}
    `;
}

// Filial müqayisəsi
async function loadBranchComparison() {
    try {
        const response = await fetch('/api/reports/branch-comparison');
        const comparison = await response.json();
        
        displayBranchComparison(comparison);
    } catch (error) {
        console.error('Filial müqayisəsi yüklənmədi:', error);
        document.getElementById('comparison-report-content').innerHTML = 
            '<div class="alert alert-error">Xəta baş verdi</div>';
    }
}

function displayBranchComparison(comparison) {
    const container = document.getElementById('comparison-report-content');
    
    if (!comparison || comparison.length === 0) {
        container.innerHTML = '<div class="alert alert-info">Filial məlumatı yoxdur</div>';
        return;
    }
    
    // Ən yaxşı performansı tap
    const bestByRevenue = [...comparison].sort((a, b) => b.totalRevenue - a.totalRevenue)[0];
    const bestByEfficiency = [...comparison].sort((a, b) => {
        const aEfficiency = a.totalAppointments > 0 ? a.completedAppointments / a.totalAppointments : 0;
        const bEfficiency = b.totalAppointments > 0 ? b.completedAppointments / b.totalAppointments : 0;
        return bEfficiency - aEfficiency;
    })[0];
    
    container.innerHTML = `
        <div class="quick-stats">
            ${comparison.map(branch => `
                <div class="stat-card" style="${branch.branchId === bestByRevenue.branchId ? 'border: 2px solid #27ae60;' : ''}">
                    <div class="stat-icon" style="background-color: ${branch.branchId === bestByRevenue.branchId ? '#27ae60' : '#3498db'};">
                        <i class="fas fa-store"></i>
                    </div>
                    <div class="stat-info">
                        <h4>${branch.branchName}</h4>
                        <p><strong>Randevu:</strong> ${branch.totalAppointments}</p>
                        <p><strong>Tamamlanan:</strong> ${branch.completedAppointments}</p>
                        <p><strong>Gəlir:</strong> ${branch.totalRevenue.toFixed(2)} ₼</p>
                        <p><strong>Effektivlik:</strong> ${((branch.completedAppointments / branch.totalAppointments) * 100 || 0).toFixed(1)}%</p>
                        ${branch.branchId === bestByRevenue.branchId ? 
                            '<span class="badge" style="background-color: #27ae60; color: white; margin-top: 5px;">Ən Çox Gəlir</span>' : ''}
                        ${branch.branchId === bestByEfficiency.branchId ? 
                            '<span class="badge" style="background-color: #3498db; color: white; margin-top: 5px;">Ən Səmərəli</span>' : ''}
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="chart-container" style="margin-top: 30px;">
            <h4><i class="fas fa-chart-bar"></i> Filial Müqayisəsi</h4>
            <div class="chart-placeholder" style="height: 300px; display: flex; flex-direction: column; gap: 20px; padding: 20px;">
                <!-- Gəlir qrafiki -->
                <div>
                    <h5>Gəlir Müqayisəsi (₼)</h5>
                    <div style="display: flex; align-items: flex-end; gap: 20px; height: 150px;">
                        ${comparison.map(branch => {
                            const maxRevenue = Math.max(...comparison.map(b => b.totalRevenue));
                            const height = maxRevenue > 0 ? (branch.totalRevenue / maxRevenue) * 120 : 10;
                            return `
                                <div style="text-align: center; flex: 1;">
                                    <div style="height: ${height}px; background-color: ${branch.branchId === bestByRevenue.branchId ? '#27ae60' : '#3498db'}; 
                                        border-radius: 5px 5px 0 0; position: relative;">
                                        <div style="position: absolute; bottom: -25px; left: 0; right: 0; font-size: 0.8rem;">
                                            ${branch.totalRevenue.toFixed(0)}₼
                                        </div>
                                    </div>
                                    <div style="margin-top: 40px; font-size: 0.9rem;">
                                        <strong>${branch.branchName}</strong>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                
                <!-- Randevu qrafiki -->
                <div>
                    <h5>Randevu Sayı Müqayisəsi</h5>
                    <div style="display: flex; align-items: flex-end; gap: 20px; height: 100px;">
                        ${comparison.map(branch => {
                            const maxAppointments = Math.max(...comparison.map(b => b.totalAppointments));
                            const height = maxAppointments > 0 ? (branch.totalAppointments / maxAppointments) * 80 : 10;
                            return `
                                <div style="text-align: center; flex: 1;">
                                    <div style="height: ${height}px; background-color: #FF9800; border-radius: 5px 5px 0 0;"></div>
                                    <div style="margin-top: 10px; font-size: 0.8rem;">
                                        ${branch.totalAppointments}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        </div>
        
        <div class="table-container" style="margin-top: 30px;">
            <h4><i class="fas fa-table"></i> Ətraflı Müqayisə</h4>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Filial</th>
                            <th>Ümumi Randevu</th>
                            <th>Tamamlanan</th>
                            <th>Ləğv Edilən</th>
                            <th>Ümumi Gəlir (₼)</th>
                            <th>Orta Gəlir/Randevu (₼)</th>
                            <th>Tamamlanma Oranı</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${comparison.map(branch => {
                            const cancelled = branch.totalAppointments - branch.completedAppointments;
                            const avgRevenue = branch.totalAppointments > 0 ? 
                                branch.totalRevenue / branch.totalAppointments : 0;
                            const completionRate = branch.totalAppointments > 0 ? 
                                (branch.completedAppointments / branch.totalAppointments) * 100 : 0;
                            
                            return `
                                <tr>
                                    <td><strong>${branch.branchName}</strong></td>
                                    <td>${branch.totalAppointments}</td>
                                    <td>${branch.completedAppointments}</td>
                                    <td>${cancelled}</td>
                                    <td>${branch.totalRevenue.toFixed(2)}</td>
                                    <td>${avgRevenue.toFixed(2)}</td>
                                    <td>${completionRate.toFixed(1)}%</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// Fərdi hesabat
async function generateCustomReport() {
    const startDate = document.getElementById('report-start-date').value;
    const endDate = document.getElementById('report-end-date').value;
    const reportType = document.getElementById('report-type').value;
    
    if (!startDate || !endDate) {
        alert('Zəhmət olmasa tarix aralığını seçin');
        return;
    }
    
    try {
        // Bütün randevuları al
        const response = await fetch('/api/appointments');
        const appointments = await response.json();
        
        // Tarix filteri
        const filtered = appointments.filter(apt => {
            const aptDate = apt.date.split('T')[0];
            return aptDate >= startDate && aptDate <= endDate;
        });
        
        displayCustomReport(filtered, startDate, endDate, reportType);
    } catch (error) {
        console.error('Fərdi hesabat yaradılarkən xəta:', error);
        alert('Xəta baş verdi');
    }
}

function displayCustomReport(appointments, startDate, endDate, reportType) {
    const container = document.getElementById('custom-report-content');
    
    if (appointments.length === 0) {
        container.innerHTML = '<div class="alert alert-info">Seçilmiş tarix aralığında məlumat yoxdur</div>';
        return;
    }
    
    const completed = appointments.filter(a => a.status === 'completed');
    const revenue = completed.reduce((sum, apt) => sum + (apt.price || 0), 0);
    
    let detailedTable = '';
    if (reportType === 'detailed') {
        detailedTable = `
            <div class="table-container" style="margin-top: 20px;">
                <h4><i class="fas fa-list"></i> Ətraflı Siyahı</h4>
                <div class="table-responsive" style="max-height: 400px; overflow-y: auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Tarix</th>
                                <th>Müştəri</th>
                                <th>Filial</th>
                                <th>Xidmət</th>
                                <th>Status</th>
                                <th>Qiymət (₼)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${appointments.map(apt => `
                                <tr>
                                    <td>${new Date(apt.date).toLocaleDateString('az-AZ')}</td>
                                    <td>${apt.customerName || 'Müştəri'}</td>
                                    <td>${apt.branchName || 'Filial'}</td>
                                    <td>${apt.serviceName || 'Xidmət'}</td>
                                    <td><span class="badge status-${apt.status}">${getStatusText(apt.status)}</span></td>
                                    <td>${apt.price ? apt.price.toFixed(2) : '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
    
    container.innerHTML = `
        <div class="quick-stats">
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #4CAF50;">
                    <i class="fas fa-calendar-alt"></i>
                </div>
                <div class="stat-info">
                    <h3>${appointments.length}</h3>
                    <p>Ümumi Randevu</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #2196F3;">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="stat-info">
                    <h3>${completed.length}</h3>
                    <p>Tamamlanan</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #FF9800;">
                    <i class="fas fa-money-bill-wave"></i>
                </div>
                <div class="stat-info">
                    <h3>${revenue.toFixed(2)} ₼</h3>
                    <p>Ümumi Gəlir</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon" style="background-color: #9C27B0;">
                    <i class="fas fa-chart-line"></i>
                </div>
                <div class="stat-info">
                    <h3>${appointments.length > 0 ? 
                        ((completed.length / appointments.length) * 100).toFixed(1) : 
                        '0.0'}%</h3>
                    <p>Uğur Oranı</p>
                </div>
            </div>
        </div>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 20px;">
            <h4><i class="fas fa-info-circle"></i> Hesabat Məlumatları</h4>
            <p><strong>Tarix Aralığı:</strong> ${new Date(startDate).toLocaleDateString('az-AZ')} - ${new Date(endDate).toLocaleDateString('az-AZ')}</p>
            <p><strong>Yaradılma Tarixi:</strong> ${new Date().toLocaleString('az-AZ')}</p>
            <p><strong>Hesabat Növü:</strong> ${reportType === 'summary' ? 'Xülasə' : 'Ətraflı'}</p>
        </div>
        
        ${detailedTable}
        
        <div style="margin-top: 20px; text-align: center;">
            <button onclick="exportCustomReport('${startDate}', '${endDate}')" class="btn btn-primary">
                <i class="fas fa-file-export"></i> Export et
            </button>
            <button onclick="printCustomReport()" class="btn btn-success">
                <i class="fas fa-print"></i> Çap et
            </button>
        </div>
    `;
}

// Status mətnini al (appointments.js-dən)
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

// Export funksiyaları
function exportCustomReport(startDate, endDate) {
    alert(`Export edilir: ${startDate} - ${endDate}`);
    // Burada CSV export kodu olacaq
}

function printCustomReport() {
    const printContent = document.getElementById('custom-report-content').innerHTML;
    const originalContent = document.body.innerHTML;
    
    document.body.innerHTML = `
        <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .quick-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px; }
            .stat-card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; }
            .table-responsive { overflow-x: auto; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .badge { padding: 3px 8px; border-radius: 12px; font-size: 0.8rem; }
            .status-completed { background-color: #d4edda; color: #155724; }
            .status-pending { background-color: #fff3cd; color: #856404; }
            .status-cancelled { background-color: #f8d7da; color: #721c24; }
        </style>
        <h2>Avtoyuma Pro Hesabatı</h2>
        <p><strong>Çap tarixi:</strong> ${new Date().toLocaleString('az-AZ')}</p>
        <hr>
        ${printContent}
    `;
    
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}