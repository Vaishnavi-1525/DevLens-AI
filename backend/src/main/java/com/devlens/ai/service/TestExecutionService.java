package com.devlens.ai.service;

import com.devlens.ai.automation.TestCasePlaywrightExecutor;
import com.devlens.ai.automation.TestExecutionResult;
import com.devlens.ai.automation.TestExecutionStatus;
import com.devlens.ai.bug.BugReportService;
import com.devlens.ai.dto.TestExecutionRequest;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.Map;
import java.util.List;
import java.util.ArrayList;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TestExecutionService {

    private final Map<String, TestExecutionResult> executions =
            new ConcurrentHashMap<>();

    private final TestCasePlaywrightExecutor playwrightExecutor;
    private final BugReportService bugReportService;

    public TestExecutionService(
            TestCasePlaywrightExecutor playwrightExecutor,
            BugReportService bugReportService) {

        this.playwrightExecutor = playwrightExecutor;
        this.bugReportService = bugReportService;
    }

    public TestExecutionResult createExecution(
            TestExecutionRequest request) {

        // Block test cases that are not mapped to the target application
        List<String> blockedTestCases = new ArrayList<>();

        if (request.getApprovedTestCases() != null) {
            for (var testCase : request.getApprovedTestCases()) {
                if (testCase != null && !testCase.isExecutionReady()) {
                    blockedTestCases.add(
                            testCase.getId() + " - " + testCase.getName()
                    );
                }
            }
        }

        if (!blockedTestCases.isEmpty()) {
            throw new IllegalArgumentException(
                    "Execution blocked. Map these test cases to the target "
                    + "application before execution: "
                    + String.join(", ", blockedTestCases)
            );
        }

        TestExecutionResult result = new TestExecutionResult();

        result.setExecutionId(UUID.randomUUID().toString());
        result.setWebsiteUrl(request.getWebsiteUrl());
        result.setApprovedSteps(request.getApprovedSteps());
        result.setApprovedTestCases(request.getApprovedTestCases());
        result.setStatus(TestExecutionStatus.RUNNING);
        result.setStartedAt(LocalDateTime.now());

        executions.put(result.getExecutionId(), result);

        try {
            Map<String, Object> browserResult =
                    playwrightExecutor.executeTestCases(
                            request.getWebsiteUrl(),
                            request.getApprovedTestCases()
                    );

            int total = (int) browserResult.get("totalTests");
            int passed = (int) browserResult.get("passedTests");
            int failed = (int) browserResult.get("failedTests");

            result.setTotalTests(total);
            result.setPassedTests(passed);
            result.setFailedTests(failed);

            @SuppressWarnings("unchecked")
            List<Map<String, String>> checks =
                    (List<Map<String, String>>) browserResult.get("checks");

            result.setChecks(checks);

            if (checks != null && !checks.isEmpty()) {
                bugReportService.createReports(
                        result.getExecutionId(),
                        request.getWebsiteUrl(),
                        checks
                );
            }

            result.setStatus(
                    failed == 0
                            ? TestExecutionStatus.PASSED
                            : TestExecutionStatus.FAILED
            );

            result.setSummary(
                    "Test case execution completed. "
                            + passed + " test cases passed, "
                            + failed + " test cases failed."
            );

        } catch (Exception exception) {
            result.setStatus(TestExecutionStatus.FAILED);
            result.setFailedTests(1);
            result.setSummary(
                    "Test case execution failed: "
                            + exception.getMessage()
            );
        }

        result.setCompletedAt(LocalDateTime.now());
        return result;
    }

    public List<TestExecutionResult> getAllExecutions() {
        return new ArrayList<>(executions.values());
    }

    public TestExecutionResult getExecution(String executionId) {
        return executions.get(executionId);
    }
}
