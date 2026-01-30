// Finance App Class
class FinanceApp {
    constructor() {
        this.currentUser = null;
        this.currentMonth = this.getCurrentMonthKey();
        this.currency = this.loadCurrency();
        this.theme = this.loadTheme();
        this.editingExpenseId = null;
        
        // Currency symbols
        this.currencySymbols = {
            'USD': '$',
            'INR': '₹',
            'SOS': 'Sh.So'
        };

        // Category emojis
        this.categoryEmojis = {
            'Guriga': '🏠',
            'Utilities': '💡',
            'Raashinka': '🛒',
            'Gaadiidka': '🚗',
            'Caafimaadka': '🏥',
            'Maadhinta': '🎬',
            'Waxbarashada': '📚',
            'Dharka': '👔',
            'Kale': '📦'
        };

        this.charts = {
            category: null,
            trend: null
        };
    }

    // Get current month key
    getCurrentMonthKey() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    // Storage methods
    getUserData() {
        if (!this.currentUser) return null;
        const users = JSON.parse(localStorage.getItem('financeUsers') || '{}');
        return users[this.currentUser] || null;
    }

    saveUserData(data) {
        if (!this.currentUser) return;
        const users = JSON.parse(localStorage.getItem('financeUsers') || '{}');
        users[this.currentUser] = {
            ...users[this.currentUser],
            ...data
        };
        localStorage.setItem('financeUsers', JSON.stringify(users));
    }

    getMonthData(monthKey = this.currentMonth) {
        const userData = this.getUserData();
        if (!userData || !userData.months) return null;
        return userData.months[monthKey] || null;
    }

    saveMonthData(monthKey, data) {
        const userData = this.getUserData();
        if (!userData) return;
        
        if (!userData.months) {
            userData.months = {};
        }
        
        userData.months[monthKey] = {
            ...userData.months[monthKey],
            ...data
        };
        
        this.saveUserData(userData);
    }

    // Currency methods
    loadCurrency() {
        return localStorage.getItem('currency') || 'USD';
    }

    saveCurrency(currency) {
        this.currency = currency;
        localStorage.setItem('currency', currency);
    }

    formatCurrency(amount) {
        const symbol = this.currencySymbols[this.currency];
        return `${symbol}${parseFloat(amount).toFixed(2)}`;
    }

    // Theme methods
    loadTheme() {
        return localStorage.getItem('theme') || 'light';
    }

    saveTheme(theme) {
        this.theme = theme;
        localStorage.setItem('theme', theme);
        document.documentElement.setAttribute('data-theme', theme);
    }

    // Auth methods
    showError(message) {
        const errorDiv = document.getElementById('authError');
        errorDiv.textContent = message;
        errorDiv.classList.add('show');
        setTimeout(() => errorDiv.classList.remove('show'), 5000);
    }

    signup(name, email, password) {
        const users = JSON.parse(localStorage.getItem('financeUsers') || '{}');
        
        if (users[email]) {
            this.showError('This email is already registered');
            return false;
        }

        users[email] = {
            name: name,
            email: email,
            password: password,
            months: {},
            createdAt: new Date().toISOString()
        };

        localStorage.setItem('financeUsers', JSON.stringify(users));
        return true;
    }

    login(email, password) {
        const users = JSON.parse(localStorage.getItem('financeUsers') || '{}');
        
        if (!users[email]) {
            this.showError('Email not found');
            return false;
        }

        if (users[email].password !== password) {
            this.showError('Incorrect password');
            return false;
        }

        this.currentUser = email;
        localStorage.setItem('currentUser', email);
        return true;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        document.getElementById('authScreen').style.display = 'flex';
        document.getElementById('appScreen').classList.remove('active');
    }

    loadSession() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = savedUser;
            this.showApp();
        }
    }

    showApp() {
        const userData = this.getUserData();
        if (!userData) return;

        document.getElementById('authScreen').style.display = 'none';
        document.getElementById('appScreen').classList.add('active');
        
        // Set user info
        const initials = userData.name.split(' ').map(n => n[0]).join('').toUpperCase();
        document.getElementById('userAvatar').textContent = initials;
        document.getElementById('userName').textContent = userData.name;

        // Set currency
        document.getElementById('currencySelector').value = this.currency;

        // Set theme
        this.saveTheme(this.theme);
        document.getElementById('themeToggle').textContent = this.theme === 'dark' ? '☀️' : '🌙';

        // Initialize month selector
        this.initializeMonthSelector();

        // Load data
        this.loadMonthData();
    }

    // Month selector
    initializeMonthSelector() {
        const userData = this.getUserData();
        const monthsData = userData?.months || {};
        const availableMonths = Object.keys(monthsData).sort().reverse();
        
        if (availableMonths.length === 0) {
            availableMonths.push(this.currentMonth);
        }

        const container = document.getElementById('monthSelector');
        container.innerHTML = '';

        availableMonths.forEach(monthKey => {
            const btn = document.createElement('button');
            btn.className = 'month-btn' + (monthKey === this.currentMonth ? ' active' : '');
            btn.textContent = this.formatMonthDisplay(monthKey);
            btn.onclick = () => this.switchMonth(monthKey);
            container.appendChild(btn);
        });
    }

    formatMonthDisplay(monthKey) {
        const [year, month] = monthKey.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    }

    switchMonth(monthKey) {
        this.currentMonth = monthKey;
        this.initializeMonthSelector();
        this.loadMonthData();
    }

    // Data operations
    loadMonthData() {
        const monthData = this.getMonthData() || {
            budget: 0,
            income: [],
            expenses: []
        };

        // Update budget input
        document.getElementById('monthlyBudget').value = monthData.budget || '';

        // Update month labels
        const monthLabel = this.formatMonthDisplay(this.currentMonth);
        document.getElementById('currentMonthLabel').textContent = monthLabel;
        document.getElementById('currentMonthLabel2').textContent = monthLabel;

        // Calculate totals
        this.updateDashboard();
        this.renderIncome();
        this.renderExpenses();
        this.renderCharts();
        this.checkAlerts();
    }

    setMonthlyBudget() {
        const budget = parseFloat(document.getElementById('monthlyBudget').value) || 0;
        
        if (budget < 0) {
            alert('Budget-ku ma noqon karo tiro negative ah');
            return;
        }

        const monthData = this.getMonthData() || { income: [], expenses: [] };
        monthData.budget = budget;
        this.saveMonthData(this.currentMonth, monthData);
        this.updateDashboard();
        this.checkAlerts();
    }

    addIncome() {
        const name = document.getElementById('incomeName').value.trim();
        const amount = parseFloat(document.getElementById('incomeAmount').value);

        if (!name || !amount || amount <= 0) {
            alert('Fadlan buuxi macluumaadka saxda ah');
            return;
        }

        const monthData = this.getMonthData() || { budget: 0, income: [], expenses: [] };
        
        if (!monthData.income) monthData.income = [];
        
        monthData.income.push({
            id: Date.now(),
            name: name,
            amount: amount,
            date: new Date().toISOString()
        });

        this.saveMonthData(this.currentMonth, monthData);
        
        // Clear inputs
        document.getElementById('incomeName').value = '';
        document.getElementById('incomeAmount').value = '';

        this.loadMonthData();
    }

    addExpense() {
        const monthData = this.getMonthData();
        const totalIncome = this.calculateTotalIncome();

        if (!monthData || !monthData.income || monthData.income.length === 0 || totalIncome === 0) {
            alert('⚠️ Ma heli kartid inaad kharash ku darto ilaa aad dakhli ku dariso!');
            return;
        }

        const name = document.getElementById('expenseName').value.trim();
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        const category = document.getElementById('expenseCategory').value;
        const type = document.getElementById('expenseType').value;

        if (!name || !amount || amount <= 0) {
            alert('Fadlan buuxi macluumaadka saxda ah');
            return;
        }

        if (!monthData.expenses) monthData.expenses = [];
        
        monthData.expenses.push({
            id: Date.now(),
            name: name,
            amount: amount,
            category: category,
            type: type,
            date: new Date().toISOString()
        });

        this.saveMonthData(this.currentMonth, monthData);
        
        // Clear inputs
        document.getElementById('expenseName').value = '';
        document.getElementById('expenseAmount').value = '';

        this.loadMonthData();
    }

    deleteExpense(id) {
        if (!confirm('Ma hubtaa inaad tirtireyso kharashkan?')) return;

        const monthData = this.getMonthData();
        if (!monthData || !monthData.expenses) return;

        monthData.expenses = monthData.expenses.filter(e => e.id !== id);
        this.saveMonthData(this.currentMonth, monthData);
        this.loadMonthData();
    }

    editExpense(id) {
        const monthData = this.getMonthData();
        if (!monthData || !monthData.expenses) return;

        const expense = monthData.expenses.find(e => e.id === id);
        if (!expense) return;

        this.editingExpenseId = id;
        document.getElementById('editExpenseName').value = expense.name;
        document.getElementById('editExpenseAmount').value = expense.amount;
        document.getElementById('editExpenseCategory').value = expense.category;
        document.getElementById('editExpenseType').value = expense.type;
        
        document.getElementById('editModal').classList.add('active');
    }

    saveEditExpense() {
        const monthData = this.getMonthData();
        if (!monthData || !monthData.expenses) return;

        const name = document.getElementById('editExpenseName').value.trim();
        const amount = parseFloat(document.getElementById('editExpenseAmount').value);
        const category = document.getElementById('editExpenseCategory').value;
        const type = document.getElementById('editExpenseType').value;

        if (!name || !amount || amount <= 0) {
            alert('Fadlan buuxi macluumaadka saxda ah');
            return;
        }

        const expenseIndex = monthData.expenses.findIndex(e => e.id === this.editingExpenseId);
        if (expenseIndex === -1) return;

        monthData.expenses[expenseIndex] = {
            ...monthData.expenses[expenseIndex],
            name: name,
            amount: amount,
            category: category,
            type: type
        };

        this.saveMonthData(this.currentMonth, monthData);
        this.closeEditModal();
        this.loadMonthData();
    }

    closeEditModal() {
        document.getElementById('editModal').classList.remove('active');
        this.editingExpenseId = null;
    }

    // Calculations
    calculateTotalIncome() {
        const monthData = this.getMonthData();
        if (!monthData || !monthData.income) return 0;
        return monthData.income.reduce((sum, item) => sum + item.amount, 0);
    }

    calculateTotalExpenses() {
        const monthData = this.getMonthData();
        if (!monthData || !monthData.expenses) return 0;
        return monthData.expenses.reduce((sum, item) => sum + item.amount, 0);
    }

    calculateBalance() {
        return this.calculateTotalIncome() - this.calculateTotalExpenses();
    }

    calculateRemainingBudget() {
        const monthData = this.getMonthData();
        const budget = monthData?.budget || 0;
        return budget - this.calculateTotalExpenses();
    }

    // Render methods
    updateDashboard() {
        const totalIncome = this.calculateTotalIncome();
        const totalExpenses = this.calculateTotalExpenses();
        const balance = this.calculateBalance();
        const remainingBudget = this.calculateRemainingBudget();

        document.getElementById('totalBalance').textContent = this.formatCurrency(balance);
        document.getElementById('totalIncome').textContent = this.formatCurrency(totalIncome);
        document.getElementById('totalExpenses').textContent = this.formatCurrency(totalExpenses);
        document.getElementById('remainingBudget').textContent = this.formatCurrency(Math.abs(remainingBudget));

        // Update budget status
        const budgetStatusEl = document.getElementById('budgetStatus');
        const remainingBudgetEl = document.getElementById('remainingBudget');
        
        if (remainingBudget < 0) {
            budgetStatusEl.textContent = 'Kharash ka batay Budget (Deficit)';
            remainingBudgetEl.className = 'stat-value mono status-deficit';
        } else if (remainingBudget < (this.getMonthData()?.budget || 0) * 0.2) {
            budgetStatusEl.textContent = 'Digniin: Budget way dhammaatay';
            remainingBudgetEl.className = 'stat-value mono status-warning';
        } else {
            budgetStatusEl.textContent = 'Budget-ka - Kharashka';
            remainingBudgetEl.className = 'stat-value mono status-healthy';
        }
    }

    renderIncome() {
        const monthData = this.getMonthData();
        const container = document.getElementById('incomeList');

        if (!monthData || !monthData.income || monthData.income.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📈</div><div class="empty-state-text">Dakhli ma jiro</div></div>';
            return;
        }

        container.innerHTML = monthData.income.map(item => `
            <div class="income-item">
                <span class="income-name">${item.name}</span>
                <span class="income-amount">${this.formatCurrency(item.amount)}</span>
            </div>
        `).join('');
    }

    renderExpenses() {
        const monthData = this.getMonthData();
        const container = document.getElementById('expenseList');

        if (!monthData || !monthData.expenses || monthData.expenses.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📉</div><div class="empty-state-text">Kharash ma jiro</div></div>';
            return;
        }

        container.innerHTML = monthData.expenses.map(expense => `
            <div class="expense-item">
                <div class="expense-info">
                    <div class="expense-emoji">${this.categoryEmojis[expense.category] || '📦'}</div>
                    <div class="expense-details">
                        <div class="expense-name">${expense.name}</div>
                        <div class="expense-meta">${expense.category} • ${expense.type === 'Fixed' ? 'Joogto ah' : 'Maalinti'}</div>
                    </div>
                </div>
                <span class="expense-amount">${this.formatCurrency(expense.amount)}</span>
                <div class="expense-actions">
                    <button class="btn-icon btn-edit" onclick="app.editExpense(${expense.id})">✏️</button>
                    <button class="btn-icon btn-delete" onclick="app.deleteExpense(${expense.id})">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    renderCharts() {
        this.renderCategoryChart();
        this.renderTrendChart();
    }

    renderCategoryChart() {
        const monthData = this.getMonthData();
        const ctx = document.getElementById('categoryChart');

        if (this.charts.category) {
            this.charts.category.destroy();
        }

        if (!monthData || !monthData.expenses || monthData.expenses.length === 0) {
            ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
            return;
        }

        // Group by category
        const categoryTotals = {};
        monthData.expenses.forEach(expense => {
            if (!categoryTotals[expense.category]) {
                categoryTotals[expense.category] = 0;
            }
            categoryTotals[expense.category] += expense.amount;
        });

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = [
            '#667eea', '#764ba2', '#f093fb', '#4facfe',
            '#43e97b', '#fa709a', '#fee140', '#30cfd0'
        ];

        this.charts.category = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors.slice(0, labels.length),
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary'),
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${context.label}: ${this.formatCurrency(context.raw)}`;
                            }
                        }
                    }
                }
            }
        });
    }

    renderTrendChart() {
        const userData = this.getUserData();
        const ctx = document.getElementById('trendChart');

        if (this.charts.trend) {
            this.charts.trend.destroy();
        }

        if (!userData || !userData.months) {
            ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
            return;
        }

        // Get last 6 months
        const months = Object.keys(userData.months).sort().slice(-6);
        const incomeData = [];
        const expenseData = [];
        const labels = [];

        months.forEach(monthKey => {
            const monthData = userData.months[monthKey];
            const income = monthData.income?.reduce((sum, item) => sum + item.amount, 0) || 0;
            const expenses = monthData.expenses?.reduce((sum, item) => sum + item.amount, 0) || 0;
            
            incomeData.push(income);
            expenseData.push(expenses);
            labels.push(this.formatMonthDisplay(monthKey));
        });

        this.charts.trend = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Dakhliga',
                        data: incomeData,
                        backgroundColor: 'rgba(16, 185, 129, 0.8)',
                        borderRadius: 8
                    },
                    {
                        label: 'Kharashka',
                        data: expenseData,
                        backgroundColor: 'rgba(239, 68, 68, 0.8)',
                        borderRadius: 8
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary'),
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${context.dataset.label}: ${this.formatCurrency(context.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary'),
                            callback: (value) => this.formatCurrency(value)
                        },
                        grid: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--border-color')
                        }
                    },
                    x: {
                        ticks: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary')
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    checkAlerts() {
        const container = document.getElementById('alertsContainer');
        container.innerHTML = '';

        const monthData = this.getMonthData();
        const totalIncome = this.calculateTotalIncome();
        const budget = monthData?.budget || 0;
        const expenses = this.calculateTotalExpenses();
        const remaining = budget - expenses;

        // Check if no income
        if (totalIncome === 0) {
            container.innerHTML += `
                <div class="alert alert-warning">
                    <span class="alert-icon">⚠️</span>
                    <span>Digniin: Dakhli ma haysatid bisha ${this.formatMonthDisplay(this.currentMonth)}. Ku dar dakhli si aad u sameyso kharash.</span>
                </div>
            `;
        }

        // Check if budget exceeded
        if (budget > 0 && expenses > budget) {
            container.innerHTML += `
                <div class="alert alert-danger">
                    <span class="alert-icon">🚨</span>
                    <span>Kharashkaagu wuu ka badan yahay budget-kaaga! Ka badan ${this.formatCurrency(Math.abs(remaining))}.</span>
                </div>
            `;
        } else if (budget > 0 && remaining < budget * 0.2 && remaining > 0) {
            container.innerHTML += `
                <div class="alert alert-warning">
                    <span class="alert-icon">⚠️</span>
                    <span>Digniin: Budget-kaagu way dhammaatay. Waxaa ku haray ${this.formatCurrency(remaining)}.</span>
                </div>
            `;
        }
    }
}

// Initialize app
const app = new FinanceApp();

// Auth functions
function toggleAuthMode() {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const errorDiv = document.getElementById('authError');
    
    errorDiv.classList.remove('show');
    
    if (loginForm.style.display === 'none') {
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
    } else {
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
    }
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        app.showError('Fadlan buuxi dhammaan goobaha');
        return;
    }

    if (app.login(email, password)) {
        app.showApp();
    }
}

function handleSignup() {
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;

    if (!name || !email || !password) {
        app.showError('Fadlan buuxi dhammaan goobaha');
        return;
    }

    if (password.length < 6) {
        app.showError('Password-ku waa inuu ka badan yahay 6 xaraf');
        return;
    }

    if (app.signup(name, email, password)) {
        app.showError('✅ Diiwaangelintii waa guulaysatay! Fadlan gal');
        setTimeout(() => toggleAuthMode(), 1500);
    }
}

function handleLogout() {
    if (confirm('Ma hubtaa inaad ka baxeyso?')) {
        app.logout();
    }
}

// Theme toggle
function toggleTheme() {
    const newTheme = app.theme === 'light' ? 'dark' : 'light';
    app.saveTheme(newTheme);
    document.getElementById('themeToggle').textContent = newTheme === 'dark' ? '☀️' : '🌙';
    
    // Re-render charts with new colors
    if (app.currentUser) {
        app.renderCharts();
    }
}

// Currency change
function handleCurrencyChange() {
    const currency = document.getElementById('currencySelector').value;
    app.saveCurrency(currency);
    app.loadMonthData();
}

// Month navigation
function goToCurrentMonth() {
    app.switchMonth(app.getCurrentMonthKey());
}

// Modal functions
function closeEditModal() {
    app.closeEditModal();
}

// Expense functions
function setMonthlyBudget() {
    app.setMonthlyBudget();
}

function addIncome() {
    app.addIncome();
}

function addExpense() {
    app.addExpense();
}

// Close modal on outside click
document.getElementById('editModal').addEventListener('click', (e) => {
    if (e.target.id === 'editModal') {
        closeEditModal();
    }
});

// Enter key support
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const activeElement = document.activeElement;
        
        // Auth screen
        if (document.getElementById('authScreen').style.display !== 'none') {
            if (document.getElementById('loginForm').style.display !== 'none') {
                handleLogin();
            } else {
                handleSignup();
            }
        }
        
        // Edit modal
        if (document.getElementById('editModal').classList.contains('active')) {
            app.saveEditExpense();
        }
    }
});

// Load session on page load
window.addEventListener('load', () => {
    app.loadSession();
});