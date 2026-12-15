
package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.model.Budget;
import com.finance.finance_tracker.repository.BudgetRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
@CrossOrigin(origins = "http://localhost:5173")
public class BudgetController {

    private final BudgetRepository repository;

    public BudgetController(BudgetRepository repository) {
        this.repository = repository;
    }

    // Get all budgets of the logged-in user
    @GetMapping
    public List<Budget> getBudgets(Authentication authentication) {
        String userEmail = authentication.getName();
        return repository.findByUserEmail(userEmail);
    }

    // Add a new budget
    @PostMapping
    public ResponseEntity<?> addBudget(
            @RequestBody Budget budget,
            Authentication authentication) {

        String userEmail = authentication.getName();

        if (budget.getAmount() <= 0 ||
            budget.getCategory() == null ||
            budget.getCategory().isBlank() ||
            budget.getMonth() == null ||
            !budget.getMonth().matches("\\d{4}-\\d{2}")) {
            return ResponseEntity.badRequest()
                    .body("Enter a valid category, positive amount and month (YYYY-MM).");
        }

        if (repository.findByUserEmailAndCategoryAndMonth(
                userEmail, budget.getCategory(), budget.getMonth()
        ).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("A budget already exists for this category and month.");
        }

        budget.setUserEmail(userEmail);

        return ResponseEntity.ok(repository.save(budget));
    }

    // Delete a budget
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBudget(
            @PathVariable String id,
            Authentication authentication) {

        String userEmail = authentication.getName();

        return repository.findById(id)
                .filter(budget -> userEmail.equals(budget.getUserEmail()))
                .map(budget -> {
                    repository.delete(budget);
                    return ResponseEntity.ok("Budget deleted successfully.");
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
