const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Data fayllarının yolları
const DATA_DIR = path.join(__dirname, 'data');
const dataFiles = {
    branches: 'branches.json',
    customers: 'customers.json',
    employees: 'employees.json',
    services: 'services.json',
    appointments: 'appointments.json',
    transactions: 'transactions.json'
};

// Data fayllarını yoxlamaq və yaratmaq
function initializeDataFiles() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR);
    }

    Object.keys(dataFiles).forEach(key => {
        const filePath = path.join(DATA_DIR, dataFiles[key]);
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, JSON.stringify([], null, 2));
        }
    });
}

// Data oxuma funksiyası
function readData(fileName) {
    try {
        const filePath = path.join(DATA_DIR, dataFiles[fileName]);
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${fileName}:`, error);
        return [];
    }
}

// Data yazma funksiyası
function writeData(fileName, data) {
    try {
        const filePath = path.join(DATA_DIR, dataFiles[fileName]);
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error(`Error writing ${fileName}:`, error);
        return false;
    }
}

// ID generator
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// API Routes

// Ana səhifə
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Filiallar üçün API
app.get('/api/branches', (req, res) => {
    const branches = readData('branches');
    res.json(branches);
});

app.post('/api/branches', (req, res) => {
    const branches = readData('branches');
    const newBranch = {
        id: generateId(),
        ...req.body,
        createdAt: new Date().toISOString(),
        isActive: true
    };
    branches.push(newBranch);
    writeData('branches', branches);
    res.json(newBranch);
});

// Müştərilər üçün API
app.get('/api/customers', (req, res) => {
    const customers = readData('customers');
    res.json(customers);
});

app.post('/api/customers', (req, res) => {
    const customers = readData('customers');
    const newCustomer = {
        id: generateId(),
        ...req.body,
        createdAt: new Date().toISOString(),
        points: 0
    };
    customers.push(newCustomer);
    writeData('customers', customers);
    res.json(newCustomer);
});

// Xidmətlər üçün API
app.get('/api/services', (req, res) => {
    const services = readData('services');
    res.json(services);
});

app.post('/api/services', (req, res) => {
    const services = readData('services');
    const newService = {
        id: generateId(),
        ...req.body,
        createdAt: new Date().toISOString(),
        isActive: true
    };
    services.push(newService);
    writeData('services', newService);
    res.json(newService);
});

// İşçilər üçün API
app.get('/api/employees', (req, res) => {
    const employees = readData('employees');
    res.json(employees);
});

app.post('/api/employees', (req, res) => {
    const employees = readData('employees');
    const newEmployee = {
        id: generateId(),
        ...req.body,
        createdAt: new Date().toISOString(),
        isActive: true,
        totalJobs: 0,
        totalRevenue: 0
    };
    employees.push(newEmployee);
    writeData('employees', employees);
    res.json(newEmployee);
});

// Randevular üçün API
app.get('/api/appointments', (req, res) => {
    const appointments = readData('appointments');
    
    // Tarixə görə filter
    const { date, branchId, status } = req.query;
    let filtered = appointments;
    
    if (date) {
        filtered = filtered.filter(apt => apt.date.startsWith(date));
    }
    
    if (branchId) {
        filtered = filtered.filter(apt => apt.branchId === branchId);
    }
    
    if (status) {
        filtered = filtered.filter(apt => apt.status === status);
    }
    
    res.json(filtered);
});

app.post('/api/appointments', (req, res) => {
    const appointments = readData('appointments');
    const transactions = readData('transactions');
    
    const newAppointment = {
        id: generateId(),
        ...req.body,
        createdAt: new Date().toISOString(),
        status: 'pending',
        appointmentNumber: `APT${Date.now().toString().slice(-6)}`
    };
    
    appointments.push(newAppointment);
    writeData('appointments', appointments);
    
    // Əgər ödəniş varsa, transaksiya yarat
    if (req.body.amountPaid > 0) {
        const newTransaction = {
            id: generateId(),
            appointmentId: newAppointment.id,
            customerId: req.body.customerId,
            branchId: req.body.branchId,
            amount: req.body.amountPaid,
            type: 'income',
            date: new Date().toISOString(),
            description: `Xidmət: ${req.body.serviceName}`
        };
        transactions.push(newTransaction);
        writeData('transactions', transactions);
    }
    
    res.json(newAppointment);
});

// Randevu statusunu dəyişmək
app.put('/api/appointments/:id/status', (req, res) => {
    const appointments = readData('appointments');
    const { id } = req.params;
    const { status } = req.body;
    
    const index = appointments.findIndex(apt => apt.id === id);
    if (index !== -1) {
        appointments[index].status = status;
        appointments[index].updatedAt = new Date().toISOString();
        
        // Əgər tamamlandısa, işçi statistikasını yenilə
        if (status === 'completed') {
            updateEmployeeStats(appointments[index].employeeId, appointments[index].price);
        }
        
        writeData('appointments', appointments);
        res.json(appointments[index]);
    } else {
        res.status(404).json({ error: 'Randevu tapılmadı' });
    }
});

// İşçi statistikasını yenilə
function updateEmployeeStats(employeeId, amount) {
    const employees = readData('employees');
    const index = employees.findIndex(emp => emp.id === employeeId);
    
    if (index !== -1) {
        employees[index].totalJobs += 1;
        employees[index].totalRevenue += amount;
        employees[index].lastJobDate = new Date().toISOString();
        writeData('employees', employees);
    }
}

// Hesabatlar üçün API
app.get('/api/reports/daily/:date', (req, res) => {
    const { date } = req.params;
    const appointments = readData('appointments');
    const transactions = readData('transactions');
    
    // Günlük randevular
    const dailyAppointments = appointments.filter(apt => apt.date.startsWith(date));
    
    // Günlük gəlir
    const dailyTransactions = transactions.filter(t => t.date.startsWith(date) && t.type === 'income');
    const dailyIncome = dailyTransactions.reduce((sum, t) => sum + t.amount, 0);
    
    // Xidmət statistikası
    const serviceStats = {};
    dailyAppointments.forEach(apt => {
        if (apt.serviceName) {
            serviceStats[apt.serviceName] = (serviceStats[apt.serviceName] || 0) + 1;
        }
    });
    
    // Filial statistikası
    const branchStats = {};
    dailyAppointments.forEach(apt => {
        if (apt.branchId) {
            branchStats[apt.branchId] = (branchStats[apt.branchId] || 0) + 1;
        }
    });
    
    res.json({
        date,
        totalAppointments: dailyAppointments.length,
        completedAppointments: dailyAppointments.filter(a => a.status === 'completed').length,
        totalIncome: dailyIncome,
        serviceStats,
        branchStats,
        appointments: dailyAppointments
    });
});

app.get('/api/reports/monthly/:year/:month', (req, res) => {
    const { year, month } = req.params;
    const datePrefix = `${year}-${month.padStart(2, '0')}`;
    
    const appointments = readData('appointments');
    const transactions = readData('transactions');
    
    // Aylıq məlumatlar
    const monthlyAppointments = appointments.filter(apt => apt.date.startsWith(datePrefix));
    const monthlyTransactions = transactions.filter(t => t.date.startsWith(datePrefix) && t.type === 'income');
    
    // Günlük analiz
    const dailyAnalysis = {};
    monthlyAppointments.forEach(apt => {
        const day = apt.date.split('T')[0];
        if (!dailyAnalysis[day]) {
            dailyAnalysis[day] = { appointments: 0, revenue: 0 };
        }
        dailyAnalysis[day].appointments += 1;
        dailyAnalysis[day].revenue += (apt.price || 0);
    });
    
    // İşçi performansı
    const employeePerformance = {};
    monthlyAppointments.filter(a => a.status === 'completed').forEach(apt => {
        if (apt.employeeId) {
            if (!employeePerformance[apt.employeeId]) {
                employeePerformance[apt.employeeId] = { jobs: 0, revenue: 0 };
            }
            employeePerformance[apt.employeeId].jobs += 1;
            employeePerformance[apt.employeeId].revenue += (apt.price || 0);
        }
    });
    
    res.json({
        period: datePrefix,
        totalAppointments: monthlyAppointments.length,
        completedAppointments: monthlyAppointments.filter(a => a.status === 'completed').length,
        totalRevenue: monthlyTransactions.reduce((sum, t) => sum + t.amount, 0),
        dailyAnalysis,
        employeePerformance,
        topServices: getTopServices(monthlyAppointments)
    });
});

// Ən çox satılan xidmətlər
function getTopServices(appointments) {
    const serviceCount = {};
    appointments.forEach(apt => {
        if (apt.serviceName) {
            serviceCount[apt.serviceName] = (serviceCount[apt.serviceName] || 0) + 1;
        }
    });
    
    return Object.entries(serviceCount)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
}

// Filial müqayisəsi
app.get('/api/reports/branch-comparison', (req, res) => {
    const branches = readData('branches');
    const appointments = readData('appointments');
    const transactions = readData('transactions');
    
    const comparison = branches.map(branch => {
        const branchAppointments = appointments.filter(apt => apt.branchId === branch.id);
        const branchTransactions = transactions.filter(t => t.branchId === branch.id && t.type === 'income');
        
        return {
            branchId: branch.id,
            branchName: branch.name,
            totalAppointments: branchAppointments.length,
            completedAppointments: branchAppointments.filter(a => a.status === 'completed').length,
            totalRevenue: branchTransactions.reduce((sum, t) => sum + t.amount, 0),
            activeEmployees: branchAppointments.reduce((employees, apt) => {
                if (apt.employeeId && !employees.includes(apt.employeeId)) {
                    employees.push(apt.employeeId);
                }
                return employees;
            }, []).length
        };
    });
    
    res.json(comparison);
});

// Boş vaxtların yoxlanılması
app.get('/api/availability/:branchId/:date', (req, res) => {
    const { branchId, date } = req.params;
    const appointments = readData('appointments');
    
    // Bu filialda bu tarixdəki randevular
    const dayAppointments = appointments.filter(apt => 
        apt.branchId === branchId && 
        apt.date.startsWith(date) &&
        apt.status !== 'cancelled'
    );
    
    // Mövcud vaxtlar (9:00 - 18:00 arası 30 dəqiqə interval)
    const availableSlots = [];
    const startHour = 9;
    const endHour = 18;
    
    for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
            const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
            const slotDateTime = `${date}T${timeString}`;
            
            // Bu vaxtda randevu var?
            const isBooked = dayAppointments.some(apt => 
                apt.date === slotDateTime
            );
            
            if (!isBooked) {
                availableSlots.push({
                    time: timeString,
                    datetime: slotDateTime,
                    available: true
                });
            }
        }
    }
    
    res.json(availableSlots);
});

// Serveri başlat
initializeDataFiles();
app.listen(PORT, () => {
    console.log(`Server http://localhost:${PORT} ünvanında işləyir`);
    console.log('Dashboard: http://localhost:3000/dashboard.html');
});