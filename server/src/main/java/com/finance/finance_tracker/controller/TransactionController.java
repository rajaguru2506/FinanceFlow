
package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.model.Transaction;
import com.finance.finance_tracker.repository.TransactionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "http://localhost:5173")
public class TransactionController {

    private final TransactionRepository repository;

    public TransactionController(TransactionRepository repository) {
        this.repository = repository;
    }

    // Add a new transaction
    @PostMapping
    public Transaction addTransaction(
            @RequestBody Transaction transaction,
            Authentication authentication) {

        String userEmail = authentication.getName();

        transaction.setUserEmail(userEmail);

        return repository.save(transaction);
    }

    // Get transactions belonging to the logged-in user
    @GetMapping
    public List<Transaction> getAllTransactions(
            Authentication authentication) {

        String userEmail = authentication.getName();

        return repository.findByUserEmail(userEmail);
    }

    // Update a transaction only if it belongs to the logged-in user
    @PutMapping("/{id}")
    public Transaction updateTransaction(
            @PathVariable String id,
            @RequestBody Transaction updatedTransaction,
            Authentication authentication) {

        String userEmail = authentication.getName();

        Transaction existingTransaction = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Transaction not found"
                ));

        if (!userEmail.equals(existingTransaction.getUserEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Transaction not found"
            );
        }

        existingTransaction.setName(updatedTransaction.getName());
        existingTransaction.setAmount(updatedTransaction.getAmount());
        existingTransaction.setType(updatedTransaction.getType());
        existingTransaction.setCategory(updatedTransaction.getCategory());
        existingTransaction.setDate(updatedTransaction.getDate());

        return repository.save(existingTransaction);
    }

    // Delete a transaction only if it belongs to the logged-in user
    @DeleteMapping("/{id}")
    public String deleteTransaction(
            @PathVariable String id,
            Authentication authentication) {

        String userEmail = authentication.getName();

        Transaction transaction = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Transaction not found"
                ));

        if (!userEmail.equals(transaction.getUserEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Transaction not found"
            );
        }

        repository.delete(transaction);

        return "Transaction deleted successfully!";
    }
}
