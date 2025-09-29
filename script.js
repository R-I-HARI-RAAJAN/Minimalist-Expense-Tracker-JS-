const balanceEl = document.getElementById('balance');
const incomeEl = document.getElementById('income');
const expensesEl = document.getElementById('expenses');
const historyList = document.getElementById('history-list');
const form = document.getElementById('transaction-form');
const textInput = document.getElementById('text');
const amountInput = document.getElementById('amount');
const darkModeToggle = document.getElementById('dark-mode-toggle');

let transactions = [];
let chartInstance = null;

// --- Chart Data Structure (Simplified Categories for Pie Chart) ---
const expenseCategories = {
    'Food': 0,
    'Housing': 0,
    'Transport': 0,
    'Entertainment': 0,
    'Other': 0
};

// --- Initialization ---

// Load data from LocalStorage
function init() {
    const storedTransactions = JSON.parse(localStorage.getItem('transactions'));
    if (storedTransactions) {
        transactions = storedTransactions;
    }
    updateDOM();
    updateChart();
    
    // Check for dark mode preference
    if (localStorage.getItem('darkMode') === 'enabled') {
        document.body.classList.add('dark-mode');
        darkModeToggle.textContent = '☀️';
    }
}

// --- Transaction Logic ---

function addTransaction(e) {
    e.preventDefault();

    const text = textInput.value.trim();
    const amount = +amountInput.value; // Convert to number

    if (text === '' || amount === 0 || isNaN(amount)) {
        alert('Please enter a valid description and amount.');
        return;
    }

    const transaction = {
        id: generateID(),
        text,
        amount
    };

    transactions.push(transaction);
    updateLocalStorage();
    updateDOM();
    updateChart();

    textInput.value = '';
    amountInput.value = '';
}

function generateID() {
    return Math.floor(Math.random() * 1000000);
}

function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    updateLocalStorage();
    updateDOM();
    updateChart();
}

// --- UI & State Update ---

// Update the Balance, Income, and Expense totals
function updateValues() {
    const amounts = transactions.map(t => t.amount);

    const totalBalance = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);
    const totalIncome = amounts.filter(item => item > 0).reduce((acc, item) => (acc += item), 0).toFixed(2);
    const totalExpenses = (amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) * -1).toFixed(2);

    balanceEl.innerText = `$${totalBalance}`;
    incomeEl.innerText = `$${totalIncome}`;
    expensesEl.innerText = `$${totalExpenses}`;
}

// Update Transaction History and Summary
function updateDOM() {
    // Clear history list
    historyList.innerHTML = ''; 

    transactions.forEach(transaction => {
        const sign = transaction.amount < 0 ? '-' : '+';
        const item = document.createElement('li');
        const isExpense = transaction.amount < 0;

        item.classList.add(isExpense ? 'negative' : 'positive');

        item.innerHTML = `
            ${transaction.text}
            <span>${sign}$${Math.abs(transaction.amount).toFixed(2)}</span>
            <button onclick="deleteTransaction(${transaction.id})">x</button>
        `;

        historyList.appendChild(item);
    });

    updateValues();
}

// --- Chart Logic (Chart.js) ---

function calculateExpenseCategories() {
    // Reset categories
    for (const key in expenseCategories) {
        expenseCategories[key] = 0;
    }

    const expenses = transactions.filter(t => t.amount < 0);

    // Simple categorization logic (can be expanded)
    expenses.forEach(t => {
        const text = t.text.toLowerCase();
        const amount = Math.abs(t.amount);

        if (text.includes('rent') || text.includes('mortgage')) {
            expenseCategories['Housing'] += amount;
        } else if (text.includes('bus') || text.includes('gas') || text.includes('fuel')) {
            expenseCategories['Transport'] += amount;
        } else if (text.includes('movie') || text.includes('game') || text.includes('concert')) {
            expenseCategories['Entertainment'] += amount;
        } else if (text.includes('groceries') || text.includes('restaurant') || text.includes('coffee')) {
            expenseCategories['Food'] += amount;
        } else {
            expenseCategories['Other'] += amount;
        }
    });

    return {
        labels: Object.keys(expenseCategories),
        data: Object.values(expenseCategories)
    };
}

function updateChart() {
    const { labels, data } = calculateExpenseCategories();
    const ctx = document.getElementById('expense-pie-chart').getContext('2d');

    // If a chart instance exists, destroy it before creating a new one (important for updates)
    if (chartInstance) {
        chartInstance.destroy();
    }
    
    // Only show categories that have expenses
    const filteredLabels = labels.filter((_, i) => data[i] > 0);
    const filteredData = data.filter(d => d > 0);
    
    // Define colors for the chart
    const chartColors = [
        '#e74c3c', // Food (Red)
        '#3498db', // Housing (Blue)
        '#f1c40f', // Transport (Yellow)
        '#9b59b6', // Entertainment (Purple)
        '#bdc3c7'  // Other (Grey)
    ];


    chartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: filteredLabels,
            datasets: [{
                data: filteredData,
                backgroundColor: chartColors.slice(0, filteredLabels.length),
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: getComputedStyle(document.body).getPropertyValue('--text-color'), // Use CSS variable for color
                    }
                },
                title: {
                    display: false,
                }
            }
        }
    });
}

// --- Local Storage and Dark Mode ---

function updateLocalStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    
    const isDarkMode = document.body.classList.contains('dark-mode');
    
    // Save preference to local storage
    localStorage.setItem('darkMode', isDarkMode ? 'enabled' : 'disabled');
    
    // Update button text
    darkModeToggle.textContent = isDarkMode ? '☀️' : '🌙';
    
    // Force chart re-render to apply new text color for legend
    if (chartInstance) {
         updateChart();
    }
}

// --- Event Listeners ---
form.addEventListener('submit', addTransaction);
darkModeToggle.addEventListener('click', toggleDarkMode);

// Run initialization
init();