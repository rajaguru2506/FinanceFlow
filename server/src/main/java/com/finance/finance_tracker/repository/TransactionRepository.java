
package com.finance.finance_tracker.repository;

import com.finance.finance_tracker.model.Transaction;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TransactionRepository
        extends MongoRepository<Transaction, String> {

    // Fetch transactions belonging to a specific user
    List<Transaction> findByUserEmail(String userEmail);

}
