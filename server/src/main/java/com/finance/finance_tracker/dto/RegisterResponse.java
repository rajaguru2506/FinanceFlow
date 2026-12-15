package com.finance.finance_tracker.dto;

public class RegisterResponse {

    private String id;
    private String name;
    private String email;
    private String message;

    public RegisterResponse(String id, String name, String email, String message) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.message = message;
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getMessage() {
        return message;
    }
}