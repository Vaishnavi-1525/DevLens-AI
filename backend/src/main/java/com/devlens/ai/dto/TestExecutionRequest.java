
package com.devlens.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public class TestExecutionRequest {

    @NotBlank(message = "Website URL is required")
    private String websiteUrl;

    @NotEmpty(message = "At least one approved test case is required")
    @Size(max = 20, message = "Maximum 20 test cases are allowed")
    private List<TestCase> approvedTestCases;

    // Retained for displaying approved test case names
    private List<String> approvedSteps;

    public TestExecutionRequest() {
    }

    public String getWebsiteUrl() {
        return websiteUrl;
    }

    public void setWebsiteUrl(String websiteUrl) {
        this.websiteUrl = websiteUrl;
    }

    public List<TestCase> getApprovedTestCases() {
        return approvedTestCases;
    }

    public void setApprovedTestCases(List<TestCase> approvedTestCases) {
        this.approvedTestCases = approvedTestCases;
    }

    public List<String> getApprovedSteps() {
        return approvedSteps;
    }

    public void setApprovedSteps(List<String> approvedSteps) {
        this.approvedSteps = approvedSteps;
    }
}
