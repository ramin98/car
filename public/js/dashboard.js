// Dashboard JavaScript faylı

document.addEventListener('DOMContentLoaded', function() {
    // Dashboard tarixini göstər
    const dashboardDate = document.getElementById('dashboard-date');
    if (dashboardDate) {
        const now = new Date();
        dashboardDate.textContent = now.toLocaleDateString('az-AZ', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // Dashboard statistikalarını yüklə
    loadDashboardStats();
    
    // Performans cədvəlini yüklə
    loadPerformanceTable();
    
    // Filial müqayisəsini yüklə
    loadBranchComparison();
});

// Dashboard statistikalarını yüklə
async function loadDashboardStats() {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        // Bugünkü hesabat
        const dailyRes = await fetch(`/api/reports/daily/${today}`);
        const dailyReport = await dailyRes.json();
        
        // Aylıq hesabat
        const now = new Date();
        const monthlyRes = await fetch(`/api/reports/monthly/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`);
        const monthlyReport = await monthlyRes.json();
        
        // Filial müqayisəsi
        const comparisonRes = await fetch('/api/reports/branch-comparison');
        const comparison = await comparisonRes.json();
        
        const statsContainer = document.getElementById('dashboard-stats');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #4CAF50;">
                        <i class="fas fa-calendar-day"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${dailyReport.totalAppointments}</h3>
                        <p>Bugünkü Randevu</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #2196F3;">
                        <i class="fas fa-money-bill-wave"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${dailyReport.totalIncome.toFixed(2)} ₼</h3>
                        <p>Bugünkü Gəlir</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #FF9800;">
                        <i class="fas fa-chart-line"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${monthlyReport.totalRevenue.toFixed(2)} ₼</h3>
                        <p>Aylıq Gəlir</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #9C27B0;">
                        <i class="fas fa-trophy"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${comparison.length > 0 ? 
                            comparison.sort((a, b) => b.totalRevenue - a.totalRevenue)[0].branchName : 
                            'Yoxdur'}</h3>
                        <p>Ən Yaxşı Filial</p>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Dashboard statistikalarını yükləyərkən xəta:', error);
    }
}

// Performans cədvəlini yüklə
async function loadPerformanceTable() {
    try {
        const employeesRes = await fetch('/api/employees');
        const employees = await employeesRes.json();
        
        const appointmentsRes = await fetch('/api/appointments?status=completed');
        const appointments = await appointmentsRes.json();
        
        // İşçilərin performans məlumatlarını hesabla
        const performanceData = employees
            .filter(emp => emp.isActive)
            .map(emp => {
                const empAppointments = appointments.filter(apt => apt.employeeId === emp.id);
                const totalRevenue = empAppointments.reduce((sum, apt) => sum + (apt.price || 0), 0);
                const avgPrice = empAppointments.length > 0 ? totalRevenue / empAppointments.length : 0;
                
                // Performans reytinqi
                let performance = 'Orta';
                if (empAppointments.length >= 20) performance = 'Əla';
                else if (empAppointments.length >= 10) performance = 'Yaxşı';
                else if (empAppointments.length < 5) performance = 'Zəif';
                
                return {
                    name: emp.name,
                    branch: emp.branch,
                    completedJobs: empAppointments.length,
                    totalRevenue: totalRevenue,
                    avgPrice: avgPrice,
                    performance: performance
                };
            })
            .sort((a, b) => b.completedJobs - a.completedJobs);
        
        const tableBody = document.getElementById('performance-data');
        if (tableBody) {
            tableBody.innerHTML = performanceData.map((emp, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td><strong>${emp.name}</strong></td>
                    <td>${emp.branch || 'Əsas'}</td>
                    <td>${emp.completedJobs}</td>
                    <td>${emp.totalRevenue.toFixed(2)} ₼</td>
                    <td>${emp.avgPrice.toFixed(2)} ₼</td>
                    <td>
                        <span class="badge" style="background-color: ${
                            emp.performance === 'Əla' ? '#27ae60' :
                            emp.performance === 'Yaxşı' ? '#3498db' :
                            emp.performance === 'Orta' ? '#f39c12' : '#e74c3c'
                        }; color: white;">
                            ${emp.performance}
                        </span>
                    </td>
                </tr>
            `).join('');
        }
    } catch (error) {
        console.error('Performans cədvəlini yükləyərkən xəta:', error);
    }
}

// Maliyyə hesabatını yüklə
async function loadFinancialReport() {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    
    if (!startDate || !endDate) {
        alert('Zəhmət olmasa tarix aralığını seçin');
        return;
    }
    
    try {
        // Bütün randevuları al
        const appointmentsRes = await fetch('/api/appointments');
        const appointments = await appointmentsRes.json();
        
        // Seçilmiş tarix aralığındakı randevuları filterlə
        const filteredAppointments = appointments.filter(apt => {
            const aptDate = apt.date.split('T')[0];
            return aptDate >= startDate && aptDate <= endDate;
        });
        
        // Ümumi məlumatları hesabla
        const totalAppointments = filteredAppointments.length;
        const completedAppointments = filteredAppointments.filter(a => a.status === 'completed').length;
        const cancelledAppointments = filteredAppointments.filter(a => a.status === 'cancelled').length;
        
        const totalRevenue = filteredAppointments
            .filter(a => a.status === 'completed')
            .reduce((sum, apt) => sum + (apt.price || 0), 0);
        
        // Xidmət statistikası
        const serviceStats = {};
        filteredAppointments.forEach(apt => {
            if (apt.serviceName) {
                serviceStats[apt.serviceName] = (serviceStats[apt.serviceName] || 0) + 1;
            }
        });
        
        const topServices = Object.entries(serviceStats)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
        
        // Nəticələri göstər
        const resultsContainer = document.getElementById('financial-results');
        resultsContainer.innerHTML = `
            <div class="quick-stats" style="margin-top: 20px;">
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #4CAF50;">
                        <i class="fas fa-calendar-alt"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${totalAppointments}</h3>
                        <p>Ümumi Randevu</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #2196F3;">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${completedAppointments}</h3>
                        <p>Tamamlanan</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #e74c3c;">
                        <i class="fas fa-times-circle"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${cancelledAppointments}</h3>
                        <p>Ləğv Edilən</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background-color: #9C27B0;">
                        <i class="fas fa-money-bill"></i>
                    </div>
                    <div class="stat-info">
                        <h3>${totalRevenue.toFixed(2)} ₼</h3>
                        <p>Ümumi Gəlir</p>
                    </div>
                </div>
            </div>
            
            <div class="table-container" style="margin-top: 30px;">
                <h4 style="padding: 15px; margin: 0;">Ən Çox Satılan Xidmətlər (${startDate} - ${endDate})</h4>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Xidmət Adı</th>
                                <th>Sayı</th>
                                <th>Pay (%)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${topServices.map(service => `
                                <tr>
                                    <td>${service.name}</td>
                                    <td>${service.count}</td>
                                    <td>${((service.count / totalAppointments) * 100).toFixed(1)}%</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div style="margin-top: 20px; text-align: center;">
                <button onclick="exportFinancialReport('${startDate}', '${endDate}')" class="btn btn-primary">
                    <i class="fas fa-file-export"></i> Hesabatı Export et
                </button>
            </div>
        `;
    } catch (error) {
        console.error('Maliyyə hesabatını yükləyərkən xəta:', error);
        alert('Hesabat yüklənərkən xəta baş verdi');
    }
}

// Filial müqayisəsini yüklə
async function loadBranchComparison() {
    try {
        const period = document.getElementById('comparison-period')?.value || 'month';
        
        // Hazırda bütün filiallar üçün ümumi müqayisə göstərir
        const comparisonRes = await fetch('/api/reports/branch-comparison');
        const comparison = await comparisonRes.json();
        
        const resultsContainer = document.getElementById('comparison-results');
        if (!resultsContainer) return;
        
        if (comparison.length === 0) {
            resultsContainer.innerHTML = '<p>Filial məlumatı tapılmadı</p>';
            return;
        }
        
        // Ən yaxşı performansı tap
        const bestBranch = [...comparison].sort((a, b) => b.totalRevenue - a.totalRevenue)[0];
        
        resultsContainer.innerHTML = `
            <div class="quick-stats" style="margin-top: 20px;">
                ${comparison.map(branch => `
                    <div class="stat-card" style="${branch.branchId === bestBranch.branchId ? 'border: 2px solid #27ae60;' : ''}">
                        <div class="stat-icon" style="background-color: ${branch.branchId === bestBranch.branchId ? '#27ae60' : '#3498db'};">
                            <i class="fas fa-store"></i>
                        </div>
                        <div class="stat-info">
                            <h4>${branch.branchName}</h4>
                            <p><strong>Randevu:</strong> ${branch.totalAppointments}</p>
                            <p><strong>Gəlir:</strong> ${branch.totalRevenue.toFixed(2)} ₼</p>
                            <p><strong>Tamamlanma:</strong> ${((branch.completedAppointments / branch.totalAppointments) * 100 || 0).toFixed(1)}%</p>
                            ${branch.branchId === bestBranch.branchId ? 
                                '<span class="badge" style="background-color: #27ae60; color: white;">Ən Yaxşı</span>' : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div class="chart-container" style="margin-top: 30px;">
                <h4><i class="fas fa-chart-bar"></i> Filialların Gəlir Müqayisəsi</h4>
                <div class="chart-placeholder" style="height: 200px; display: flex; align-items: flex-end; gap: 10px; padding: 20px;">
                    ${comparison.map(branch => {
                        const maxRevenue = Math.max(...comparison.map(b => b.totalRevenue));
                        const height = maxRevenue > 0 ? (branch.totalRevenue / maxRevenue) * 150 : 10;
                        return `
                            <div style="text-align: center; flex: 1;">
                                <div style="height: ${height}px; background-color: ${branch.branchId === bestBranch.branchId ? '#27ae60' : '#3498db'}; 
                                    border-radius: 5px 5px 0 0;"></div>
                                <div style="margin-top: 10px; font-size: 0.9rem;">
                                    <div><strong>${branch.branchName}</strong></div>
                                    <div>${branch.totalRevenue.toFixed(2)} ₼</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Filial müqayisəsini yükləyərkən xəta:', error);
    }
}

// Maliyyə hesabatını export et
function exportFinancialReport(startDate, endDate) {
    alert('Export funksiyası hazırlanır...');
    // Burada məlumatları CSV və ya Excel formatında export edən kod olacaq
}

// Dashboard məlumatlarını export et
function exportDashboardData() {
    try {
        // Bütün məlumatları topla
        const dashboardData = {
            exportedAt: new Date().toISOString(),
            stats: {
                date: new Date().toLocaleDateString('az-AZ'),
                // Digər statistikalar burada toplanacaq
            }
        };
        
        const dataStr = JSON.stringify(dashboardData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `avtoyuma-dashboard-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    } catch (error) {
        console.error('Export edərkən xəta:', error);
        alert('Export edərkən xəta baş verdi');
    }
}

// Dashboard-u yenilə
function refreshDashboard() {
    loadDashboardStats();
    loadPerformanceTable();
    loadBranchComparison();
    alert('Dashboard yeniləndi!');
}