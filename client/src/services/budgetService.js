
import api from "./api";

// Get all budgets
export const getBudgets = async () => {
    const response = await api.get("/budgets");
    return response.data;
};

// Add a new budget
export const addBudget = async (budget) => {
    const response = await api.post("/budgets", budget);
    return response.data;
};

// Delete a budget
export const deleteBudget = async (id) => {
    const response = await api.delete(`/budgets/${id}`);
    return response.data;
};
