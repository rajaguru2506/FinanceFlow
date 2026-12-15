
import { useEffect, useState } from "react";
import api from "./services/api";
import {
    getBudgets,
    addBudget,
    deleteBudget,
} from "./services/budgetService";

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
} from "recharts";

function App() {
    const [userName] = useState(() => {
        try {
            const savedUser = JSON.parse(
                localStorage.getItem("user") || "{}"
            );

            return (
                savedUser.name ||
                savedUser.username ||
                savedUser.email?.split("@")[0] ||
                "there"
            );
        } catch {
            return "there";
        }
    });
    const [transactions, setTransactions] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [filterType, setFilterType] = useState("all");
    const [filterCategory, setFilterCategory] = useState("all");
    const [filterDate, setFilterDate] = useState("");

    const [name, setName] = useState("");
    const [category, setCategory] = useState("Food");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState(
        new Date().toISOString().split("T")[0]
    );
    const [type, setType] = useState("expense");

    const [backendStatus, setBackendStatus] = useState("Checking...");

    // Budget Management States
    const [budgets, setBudgets] = useState([]);
    const [budgetCategory, setBudgetCategory] = useState("Food");
    const [budgetAmount, setBudgetAmount] = useState("");
    const [budgetMonth, setBudgetMonth] = useState(
        new Date().toISOString().slice(0, 7)
    );
    const [showBudgetForm, setShowBudgetForm] = useState(false);

    // Calculate income, expenses and balance
    const income = transactions
        .filter((item) => item.type === "income")
        .reduce((total, item) => total + Number(item.amount), 0);

    const expense = transactions
        .filter((item) => item.type === "expense")
        .reduce((total, item) => total + Number(item.amount), 0);

    const balance = income - expense;

    const savingsRate =
        income > 0 ? (balance / income) * 100 : 0;

    const filteredTransactions = transactions.filter((item) => {
        const matchesType =
            filterType === "all" || item.type === filterType;

        const matchesCategory =
            filterCategory === "all" || item.category === filterCategory;

        const matchesDate =
            filterDate === "" || item.date === filterDate;

        return matchesType && matchesCategory && matchesDate;
    });

    // Monthly chart data
    const monthlyData = Object.values(
        filteredTransactions.reduce((result, item) => {
            const month = item.date.substring(0, 7);

            if (!result[month]) {
                result[month] = {
                    month,
                    income: 0,
                    expense: 0,
                };
            }

            if (item.type === "income") {
                result[month].income += Number(item.amount);
            } else {
                result[month].expense += Number(item.amount);
            }

            return result;
        }, {})
    ).sort((a, b) => a.month.localeCompare(b.month));

    // Expense breakdown data
    const expenseData = Object.values(
        filteredTransactions
            .filter((item) => item.type === "expense")
            .reduce((result, item) => {
                if (!result[item.category]) {
                    result[item.category] = {
                        name: item.category,
                        value: 0,
                    };
                }

                result[item.category].value += Number(item.amount);

                return result;
            }, {})
    );

    // Currency formatting
    const formatCurrency = (value) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(value);

    // Reset form
    function resetForm() {
        setName("");
        setAmount("");
        setCategory("Food");
        setType("expense");
        setDate(new Date().toISOString().split("T")[0]);
        setEditingId(null);
        setShowForm(false);
    }

    // Add or update transaction
    async function handleSubmit(event) {
        event.preventDefault();

        if (!name.trim() || Number(amount) <= 0 || !date) {
            alert("Please enter valid transaction details.");
            return;
        }

        const transactionData = {
            name: name.trim(),
            category,
            date,
            amount: Number(amount),
            type: type.toUpperCase(),
        };

        try {
            let response;

            if (editingId) {
                // Update existing transaction
                response = await api.put(
                    `/transactions/${editingId}`,
                    transactionData
                );

                const updatedTransaction = {
                    ...response.data,
                    type: response.data.type.toLowerCase(),
                };

                setTransactions((previous) =>
                    previous.map((item) =>
                        item.id === editingId ? updatedTransaction : item
                    )
                );

                alert("Transaction updated successfully!");
            } else {
                // Add new transaction
                response = await api.post(
                    "/transactions",
                    transactionData
                );

                const savedTransaction = {
                    ...response.data,
                    type: response.data.type.toLowerCase(),
                };

                setTransactions((previous) => [
                    savedTransaction,
                    ...previous,
                ]);

                alert("Transaction saved successfully!");
            }

            resetForm();
        } catch (error) {
            console.error("Error saving transaction:", error);
            alert("Failed to save transaction. Please try again.");
        }
    }

    // Open form with selected transaction details
    function handleEdit(item) {
        setEditingId(item.id);
        setName(item.name);
        setAmount(String(item.amount));
        setCategory(item.category);
        setType(item.type.toLowerCase());
        setDate(item.date);
        setShowForm(true);
    }

    // Delete transaction
    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (!confirmDelete) {
            return;
        }

        try {
            await api.delete(`/transactions/${id}`);

            setTransactions((previous) =>
                previous.filter((item) => item.id !== id)
            );

            alert("Transaction deleted successfully!");
        } catch (error) {
            console.error("Error deleting transaction:", error);
            alert("Failed to delete transaction. Please try again.");
        }
    }


    // Add a new budget
    async function handleBudgetSubmit(event) {
        event.preventDefault();

        if (!budgetAmount || Number(budgetAmount) <= 0) {
            alert("Please enter a valid budget amount.");
            return;
        }

        const budgetData = {
            category: budgetCategory,
            amount: Number(budgetAmount),
            month: budgetMonth,
        };

        try {
            const savedBudget = await addBudget(budgetData);

            setBudgets((previous) => [
                ...previous,
                savedBudget,
            ]);

            setBudgetAmount("");
            setShowBudgetForm(false);

            alert("Budget saved successfully!");
        } catch (error) {
            console.error("Error saving budget:", error);

            alert(
                error.response?.data ||
                "Failed to save budget. Please try again."
            );
        }
    }

    // Delete a budget
    async function handleBudgetDelete(id) {
        if (!window.confirm("Are you sure you want to delete this budget?")) {
            return;
        }

        try {
            await deleteBudget(id);

            setBudgets((previous) =>
                previous.filter((budget) => budget.id !== id)
            );

            alert("Budget deleted successfully!");
        } catch (error) {
            console.error("Error deleting budget:", error);
            alert("Failed to delete budget.");
        }
    }


    // Fetch transactions
    useEffect(() => {
        api.get("/transactions")
            .then((response) => {
                const formattedTransactions = response.data.map((item) => ({
                    ...item,
                    type: item.type.toLowerCase(),
                }));

                setTransactions(formattedTransactions);
            })
            .catch((error) => {
                console.error("Error fetching transactions:", error);
            });
    }, []);

    // Fetch budgets
    useEffect(() => {
        getBudgets()
            .then((data) => {
                setBudgets(data);
            })
            .catch((error) => {
                console.error("Error fetching budgets:", error);
            });
    }, []);

    // Check backend connection
    useEffect(() => {
        api.get("/health")
            .then((response) => {
                setBackendStatus(response.data);
            })
            .catch(() => {
                setBackendStatus("Backend connection failed");
            });
    }, []);

    return (
        <div className="min-h-screen md:flex">

            {/* Sidebar */}
            <aside className="w-full bg-slate-900 p-5 text-white md:min-h-screen md:w-64 md:shrink-0 md:p-6">
                <h1 className="mb-10 text-2xl font-bold">
                    Finance<span className="text-emerald-400">Flow</span>
                </h1>

                <p className="text-sm text-green-400">
                    Backend Status: {backendStatus}
                </p>

                <nav className="mt-6 flex flex-wrap gap-2 md:flex-col md:space-y-3 md:gap-0">
                    {["Dashboard", "Transactions", "Budgets", "Settings"].map(
                        (item) => (
                            <button
                                key={item}
                                className="w-auto flex-1 rounded-xl px-4 py-3 text-center text-sm text-slate-300 hover:bg-slate-800 md:w-full md:flex-none md:text-left md:text-base"
                            >
                                {item}
                            </button>
                        )
                    )}
                </nav>

                <div className="mt-10 rounded-xl bg-slate-800 p-4">
                    <p className="text-sm text-slate-400">Your money</p>
                    <p className="mt-2 text-lg font-semibold">
                        Manage it wisely.
                    </p>
                </div>
            </aside>

            {/* Main Content */}
            <main className="min-w-0 flex-1 p-4 sm:p-5 md:p-8 lg:p-10">

                {/* Header */}
                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm text-slate-500">
                            Personal Finance Tracker
                        </p>

                        <h2 className="mt-1 text-3xl font-bold">
                            Welcome back, {userName}! 👋
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            Here's an overview of your finances.
                        </p>
                    </div>


                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => {
                                resetForm();
                                setShowForm(true);
                            }}
                            className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white hover:bg-emerald-600"
                        >
                            + Add Transaction
                        </button>

                        <button
                            onClick={() => {
                                localStorage.removeItem("token");
                                localStorage.removeItem("user");
                                window.location.href = "/login";
                            }}
                            className="rounded-xl bg-rose-500 px-5 py-3 font-semibold text-white hover:bg-rose-600"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {/* Summary Cards */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <div className="rounded-2xl bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Total Balance</p>

                        <h3 className="mt-3 text-3xl font-bold">
                            {formatCurrency(balance)}
                        </h3>

                        <p className="mt-2 text-sm text-emerald-600">
                            Available balance
                        </p>
                    </div>

                    <div className="rounded-2xl bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Total Income</p>

                        <h3 className="mt-3 text-3xl font-bold text-emerald-600">
                            {formatCurrency(income)}
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Money received
                        </p>
                    </div>

                    <div className="rounded-2xl bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Total Expenses</p>

                        <h3 className="mt-3 text-3xl font-bold text-rose-500">
                            {formatCurrency(expense)}
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Money spent
                        </p>
                    </div>

                    <div className="rounded-2xl bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Savings Rate</p>

                        <h3 className="mt-3 text-3xl font-bold text-blue-600">
                            {savingsRate.toFixed(1)}%
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Percentage of income saved
                        </p>
                    </div>

                </section>


                {/* Budget Management */}
                <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h3 className="text-xl font-bold">Budget Management</h3>
                            <p className="mt-1 text-sm text-slate-500">
                                Track your monthly spending limits.
                            </p>
                        </div>

                        <button
                            onClick={() => setShowBudgetForm(!showBudgetForm)}
                            className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white hover:bg-emerald-600"
                        >
                            + Add Budget
                        </button>
                    </div>

                    {/* Budget Form */}
                    {showBudgetForm && (
                        <form
                            onSubmit={handleBudgetSubmit}
                            className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-5 sm:grid-cols-2"
                        >
                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Category
                                </label>

                                <select
                                    value={budgetCategory}
                                    onChange={(e) => setBudgetCategory(e.target.value)}
                                    className="w-full rounded-xl border p-3"
                                >
                                    <option value="Food">Food</option>
                                    <option value="Transport">Transport</option>
                                    <option value="Housing">Housing</option>
                                    <option value="Bills">Bills</option>
                                    <option value="Shopping">Shopping</option>
                                    <option value="Entertainment">Entertainment</option>
                                    <option value="Health">Health</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Monthly Budget (₹)
                                </label>

                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={budgetAmount}
                                    onChange={(e) => setBudgetAmount(e.target.value)}
                                    placeholder="Enter budget amount"
                                    className="w-full rounded-xl border p-3"
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Month
                                </label>

                                <input
                                    type="month"
                                    value={budgetMonth}
                                    onChange={(e) => setBudgetMonth(e.target.value)}
                                    className="w-full rounded-xl border p-3"
                                    required
                                />
                            </div>

                            <div className="flex items-end gap-3">
                                <button
                                    type="submit"
                                    className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white"
                                >
                                    Save Budget
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowBudgetForm(false)}
                                    className="rounded-xl bg-slate-200 px-5 py-3"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Budget List */}
                    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">

                        {budgets.length > 0 ? (
                            budgets.map((budget) => {

                                const spent = transactions
                                    .filter((item) =>
                                        item.type === "expense" &&
                                        item.category === budget.category &&
                                        item.date.startsWith(budget.month)
                                    )
                                    .reduce(
                                        (total, item) => total + Number(item.amount),
                                        0
                                    );

                                const remaining = Number(budget.amount) - spent;

                                const percentage =
                                    (spent / Number(budget.amount)) * 100;

                                return (
                                    <div
                                        key={budget.id}
                                        className="rounded-xl border border-slate-200 p-5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h4 className="font-bold text-lg">
                                                    {budget.category}
                                                </h4>

                                                <p className="text-sm text-slate-500">
                                                    {budget.month}
                                                </p>
                                            </div>

                                            <button
                                                onClick={() => handleBudgetDelete(budget.id)}
                                                className="rounded-lg bg-rose-100 px-3 py-2 text-sm text-rose-600 hover:bg-rose-200"
                                            >
                                                Delete
                                            </button>
                                        </div>

                                        <div className="mt-5 flex justify-between text-sm">
                                            <span>Spent</span>
                                            <span className="font-semibold">
                                                {formatCurrency(spent)}
                                            </span>
                                        </div>

                                        <div className="mt-2 flex justify-between text-sm">
                                            <span>Budget</span>
                                            <span className="font-semibold">
                                                {formatCurrency(budget.amount)}
                                            </span>
                                        </div>

                                        <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
                                            <div
                                                className={`h-full rounded-full ${percentage > 100
                                                    ? "bg-rose-500"
                                                    : "bg-emerald-500"
                                                    }`}
                                                style={{
                                                    width: `${Math.min(percentage, 100)}%`
                                                }}
                                            />
                                        </div>

                                        <div className="mt-3 flex justify-between text-sm">
                                            <span
                                                className={
                                                    remaining < 0
                                                        ? "font-semibold text-rose-600"
                                                        : "text-emerald-600"
                                                }
                                            >
                                                {remaining < 0
                                                    ? "Exceeded by"
                                                    : "Remaining"}
                                            </span>

                                            <span className="font-bold">
                                                {formatCurrency(Math.abs(remaining))}
                                            </span>
                                        </div>

                                        {percentage > 100 && (
                                            <p className="mt-3 text-sm font-semibold text-rose-600">
                                                Budget exceeded!
                                            </p>
                                        )}

                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-slate-500 md:col-span-2">
                                No budgets added yet. Click Add Budget to get started.
                            </p>
                        )}

                    </div>
                </section>


                {/* Add / Edit Transaction Form */}
                {showForm && (
                    <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

                        <h3 className="mb-6 text-xl font-bold">
                            {editingId ? "Edit Transaction" : "Add Transaction"}
                        </h3>

                        <form onSubmit={handleSubmit}>

                            <div className="grid gap-5 sm:grid-cols-2">

                                {/* Transaction Name */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-600">
                                        Transaction Name
                                    </label>

                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Enter transaction name"
                                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-emerald-500"
                                        required
                                    />
                                </div>

                                {/* Amount */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-600">
                                        Amount (₹)
                                    </label>

                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder="Enter amount"
                                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-emerald-500"
                                        required
                                    />
                                </div>

                                {/* Category */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-600">
                                        Category
                                    </label>

                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-emerald-500"
                                    >
                                        <option value="Food">Food</option>
                                        <option value="Transport">Transport</option>
                                        <option value="Housing">Housing</option>
                                        <option value="Bills">Bills</option>
                                        <option value="Shopping">Shopping</option>
                                        <option value="Entertainment">Entertainment</option>
                                        <option value="Health">Health</option>
                                        <option value="Salary">Salary</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                {/* Type */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-600">
                                        Transaction Type
                                    </label>

                                    <select
                                        value={type}
                                        onChange={(e) => setType(e.target.value)}
                                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-emerald-500"
                                    >
                                        <option value="income">Income</option>
                                        <option value="expense">Expense</option>
                                    </select>
                                </div>

                                {/* Date */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-600">
                                        Date
                                    </label>

                                    <input
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-emerald-500"
                                        required
                                    />
                                </div>

                            </div>

                            {/* Form Buttons */}
                            <div className="mt-6 flex flex-wrap gap-3">

                                <button
                                    type="submit"
                                    className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-600"
                                >
                                    {editingId ? "Update Transaction" : "Save Transaction"}
                                </button>

                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="rounded-xl bg-slate-200 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-300"
                                >
                                    Cancel
                                </button>

                            </div>

                        </form>
                    </section>
                )}

                {/* Expense Breakdown Chart */}
                <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

                    <h3 className="mb-6 text-xl font-bold">
                        Expense Breakdown
                    </h3>

                    {expenseData.length > 0 ? (
                        <div className="h-72 w-full sm:h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={expenseData}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={110}
                                        label={({ name, percent }) =>
                                            `${name} ${(percent * 100).toFixed(0)}%`
                                        }
                                        labelLine
                                    >
                                        {expenseData.map((item, index) => {
                                            const colors = [
                                                "#10b981",
                                                "#f43f5e",
                                                "#f59e0b",
                                                "#6366f1",
                                                "#06b6d4",
                                                "#8b5cf6",
                                            ];

                                            return (
                                                <Cell
                                                    key={item.name}
                                                    fill={colors[index % colors.length]}
                                                />
                                            );
                                        })}
                                    </Pie>

                                    <Tooltip
                                        formatter={(value, name) => [
                                            formatCurrency(value),
                                            name,
                                        ]}
                                        contentStyle={{
                                            borderRadius: "12px",
                                            border: "1px solid #e2e8f0",
                                            padding: "10px",
                                        }}
                                    />

                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <p className="text-slate-500">
                            No expenses available to display.
                        </p>
                    )}

                </section>

                {/* Monthly Income vs Expenses */}
                <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

                    <h3 className="mb-6 text-xl font-bold">
                        Monthly Income vs. Expenses
                    </h3>

                    {monthlyData.length > 0 ? (
                        <div className="h-80 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={monthlyData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="month"
                                        tickFormatter={(value) => {
                                            const [year, month] = value.split("-");
                                            return new Date(Number(year), Number(month) - 1)
                                                .toLocaleString("en-IN", {
                                                    month: "short",
                                                    year: "2-digit",
                                                });
                                        }}
                                    />
                                    <YAxis
                                        tickFormatter={(value) =>
                                            value >= 1000
                                                ? `₹${(value / 1000).toFixed(0)}k`
                                                : `₹${value}`
                                        }
                                    />

                                    <Tooltip
                                        formatter={(value) => formatCurrency(value)}
                                        contentStyle={{
                                            borderRadius: "12px",
                                            border: "1px solid #e2e8f0",
                                            padding: "10px",
                                        }}
                                        labelStyle={{
                                            fontWeight: "bold",
                                            color: "#0f172a",
                                        }}

                                        labelFormatter={(value) => {
                                            const [year, month] = value.split("-");
                                            return new Date(Number(year), Number(month) - 1)
                                                .toLocaleString("en-IN", {
                                                    month: "short",
                                                    year: "2-digit",
                                                });
                                        }}
                                    />

                                    <Legend />

                                    <Bar
                                        dataKey="income"
                                        name="Income"
                                        fill="#10b981"
                                        radius={[6, 6, 0, 0]}
                                    />

                                    <Bar
                                        dataKey="expense"
                                        name="Expenses"
                                        fill="#f43f5e"
                                        radius={[6, 6, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <p className="text-slate-500">
                            No monthly data available.
                        </p>
                    )}

                </section>

                {/* Recent Transactions */}
                <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

                    <div className="mb-6">
                        <h3 className="text-xl font-bold">
                            Recent Transactions
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            View and manage your income and expenses.
                        </p>
                    </div>

                    <p className="mb-4 text-sm font-medium text-emerald-600">
                        {filteredTransactions.length} transactions found
                    </p>

                    <div className="flex flex-wrap gap-3">
                        {/* Type Filter */}
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="rounded-xl border border-slate-300 px-4 py-2 outline-none focus:border-emerald-500"
                        >
                            <option value="all">All Transactions</option>
                            <option value="income">Income Only</option>
                            <option value="expense">Expenses Only</option>
                        </select>

                        {/* Date Filter */}
                        <input
                            type="date"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                            className="rounded-xl border border-slate-300 px-4 py-2 outline-none focus:border-emerald-500"
                        />

                        {/* Category Filter */}
                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            className="rounded-xl border border-slate-300 px-4 py-2 outline-none focus:border-emerald-500"
                        >
                            <option value="all">All Categories</option>
                            <option value="Food">Food</option>
                            <option value="Transport">Transport</option>
                            <option value="Housing">Housing</option>
                            <option value="Bills">Bills</option>
                            <option value="Shopping">Shopping</option>
                            <option value="Entertainment">Entertainment</option>
                            <option value="Health">Health</option>
                            <option value="Salary">Salary</option>
                            <option value="Other">Other</option>
                        </select>

                        <button
                            onClick={() => {
                                setFilterType("all");
                                setFilterCategory("all");
                                setFilterDate("");
                            }}
                            className="rounded-xl bg-slate-200 px-4 py-2 font-medium text-slate-700 hover:bg-slate-300"
                        >
                            Clear Filters
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">

                            <thead>
                                <tr className="border-b text-sm text-slate-500">
                                    <th className="pb-4">Transaction</th>
                                    <th className="pb-4">Category</th>
                                    <th className="pb-4">Date</th>
                                    <th className="pb-4 text-right">Amount</th>
                                    <th className="pb-4 text-center">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredTransactions.map((item) => (
                                    <tr key={item.id} className="border-b last:border-0">

                                        <td className="py-5 font-medium">
                                            {item.name}
                                        </td>

                                        <td className="py-5 text-slate-500">
                                            {item.category}
                                        </td>

                                        <td className="py-5 text-slate-500">
                                            {item.date}
                                        </td>

                                        <td
                                            className={`py-5 text-right font-semibold ${item.type === "income"
                                                ? "text-emerald-600"
                                                : "text-rose-500"
                                                }`}
                                        >
                                            {item.type === "income" ? "+" : "-"}
                                            {formatCurrency(item.amount)}
                                        </td>

                                        <td className="py-5 text-center">
                                            <div className="flex justify-center gap-2">

                                                <button
                                                    onClick={() => handleEdit(item)}
                                                    className="rounded-lg bg-blue-100 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-200"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() => handleDelete(item.id)}
                                                    className="rounded-lg bg-rose-100 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-200"
                                                >
                                                    Delete
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))}

                                {filteredTransactions.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="py-8 text-center text-slate-500"
                                        >
                                            {filterType === "all"
                                                ? "No transactions available."
                                                : "No transactions found for this filter."}
                                        </td>
                                    </tr>
                                )}

                            </tbody>
                        </table>
                    </div>

                </section>

            </main>
        </div>
    );
}

export default App;
