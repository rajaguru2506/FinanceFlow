
package com.finance.finance_tracker.repository;

import com.finance.finance_tracker.model.Budget;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends MongoRepository<Budget, String> {

    List<Budget> findByUserEmail(String userEmail);

    Optional<Budget> findByUserEmailAndCategoryAndMonth(
            String userEmail,
            String category,
            String month
    );
}
