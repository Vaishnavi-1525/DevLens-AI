
package com.devlens.ai.automation;

import com.devlens.ai.dto.TestAction;
import com.devlens.ai.dto.TestCase;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.WaitForSelectorState;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class TestCasePlaywrightExecutor {

    @Value("${devlens.screenshots.directory:${user.home}/.devlens-ai/screenshots}")
    private String screenshotDirectory;

    @Value("${devlens.traces.directory:${user.home}/.devlens-ai/traces}")
    private String traceDirectory;

    public Map<String, Object> executeTestCases(
            String websiteUrl,
            List<TestCase> testCases) {

        List<Map<String, String>> checks = new ArrayList<>();

        try (Playwright playwright = Playwright.create()) {

            Browser browser = playwright.chromium().launch(
                    new BrowserType.LaunchOptions().setHeadless(true)
            );

            try {
                for (TestCase testCase : testCases) {

                    Map<String, String> check = executeSingleTestCase(
                            browser,
                            websiteUrl,
                            testCase
                    );

                    checks.add(check);
                }

            } finally {
                browser.close();
            }

        } catch (Exception exception) {

            Map<String, String> check = new LinkedHashMap<>();
            check.put("name", "Browser execution");
            check.put("status", "FAILED");
            check.put("details", describeFailure(exception));

            checks.add(check);
        }

        int passed = 0;
        int failed = 0;

        for (Map<String, String> check : checks) {
            if ("PASSED".equals(check.get("status"))) {
                passed++;
            } else if ("FAILED".equals(check.get("status"))) {
                failed++;
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("totalTests", testCases.size());
        result.put("passedTests", passed);
        result.put("failedTests", failed);
        result.put("checks", checks);

        return result;
    }

    private Map<String, String> executeSingleTestCase(
            Browser browser,
            String websiteUrl,
            TestCase testCase) {

        String testName = testCase.getId() + " - " + testCase.getName();

        Map<String, String> check = new LinkedHashMap<>();
        check.put("name", testName);

        BrowserContext context = null;
        Page page = null;

        boolean tracingStarted = false;
        boolean failed = false;

        Path traceFile = null;

        try {
            context = browser.newContext();
            page = context.newPage();

            Tracing tracing = context.tracing();

            try {
                Path directory = Path.of(traceDirectory)
                        .toAbsolutePath()
                        .normalize();

                Files.createDirectories(directory);

                traceFile = directory.resolve(
                        UUID.randomUUID() + ".zip"
                );

                tracing.start(
                        new Tracing.StartOptions()
                                .setScreenshots(true)
                                .setSnapshots(true)
                                .setSources(true)
                );

                tracingStarted = true;

            } catch (Exception exception) {
                check.put("traceError", exception.getMessage());
            }

            List<TestAction> actions = testCase.getActions();

            if (actions == null || actions.isEmpty()) {
                throw new IllegalArgumentException(
                        "Test case contains no actions."
                );
            }

            for (int i = 0; i < actions.size(); i++) {

                TestAction action = actions.get(i);

                try {
                    executeAction(page, websiteUrl, action);

                } catch (Exception exception) {

                    failed = true;

                    throw new RuntimeException(
                            "Action " + (i + 1)
                                    + " [" + action.getType() + "] failed: "
                                    + describeFailure(exception),
                            exception
                    );
                }
            }

            check.put("status", "PASSED");
            check.put(
                    "details",
                    "All " + actions.size()
                            + " test actions executed successfully."
            );

        } catch (Exception exception) {

            failed = true;

            check.put("status", "FAILED");
            check.put("details", describeFailure(exception));

            if (page != null) {
                captureFailureScreenshot(page, check);
            }

        } finally {

            if (tracingStarted) {
                try {
                    if (failed) {
                        tracingStop(context, traceFile);

                        if (traceFile != null && Files.exists(traceFile)) {
                            check.put(
                                    "tracePath",
                                    traceFile.getFileName().toString()
                            );
                        }
                    } else {
                        context.tracing().stop();
                    }

                } catch (Exception exception) {
                    check.put("traceError", exception.getMessage());
                }
            }

            if (context != null) {
                context.close();
            }
        }

        return check;
    }

    private void executeAction(
            Page page,
            String websiteUrl,
            TestAction action) {

        if (action == null || action.getType() == null) {
            throw new IllegalArgumentException(
                    "Action type is missing."
            );
        }

        int timeout = action.getTimeoutMs() > 0
                ? action.getTimeoutMs()
                : 10000;

        page.setDefaultTimeout(timeout);

        String type = action.getType().trim().toUpperCase();
        String selector = action.getSelector();
        String value = action.getValue();

               switch (type) {

            case "ASSERT_TITLE" -> {
                String expected = action.getExpectedText();

                if (expected == null || expected.isBlank()) {
                    expected = requireValue(value, type);
                }

                String actual = page.title();

                if (actual == null ||
                        !actual.toLowerCase().contains(
                                expected.toLowerCase())) {

                    throw new AssertionError(
                            "Expected page title to contain '"
                                    + expected + "' but found '"
                                    + actual + "'."
                    );
                }
            }

            case "NAVIGATE" -> {
                String target = value == null || value.isBlank()
                        ? websiteUrl
                        : URI.create(
                                websiteUrl.endsWith("/")
                                        ? websiteUrl
                                        : websiteUrl + "/"
                        ).resolve(value).toString();

                page.navigate(
                        target,
                        new Page.NavigateOptions().setTimeout(timeout)
                );
            }

            case "FILL" -> {
                requireSelector(selector, type);
                page.locator(selector).fill(
                        requireValue(value, type)
                );
            }

            case "CLICK" -> {
                requireSelector(selector, type);
                page.locator(selector).click();
            }

            case "ASSERT_TEXT_CONTAINS" -> {
                requireSelector(selector, type);

                String expected = action.getExpectedText();

                if (expected == null || expected.isBlank()) {
                    expected = requireValue(value, type);
                }

                String actual = page.locator(selector).textContent();

                if (actual == null ||
                        !actual.toLowerCase().contains(
                                expected.toLowerCase())) {

                    throw new AssertionError(
                            "Expected text '" + expected
                                    + "' but found '" + actual + "'."
                    );
                }
            }

            case "SET_CHECKED" -> {
                requireSelector(selector, type);

                boolean checked = Boolean.parseBoolean(
                        requireValue(value, type)
                );

                page.locator(selector).setChecked(checked);
            }

            case "ASSERT_CHECKED" -> {
                requireSelector(selector, type);

                boolean expected = Boolean.parseBoolean(
                        requireValue(value, type)
                );

                boolean actual = page.locator(selector).isChecked();

                if (actual != expected) {
                    throw new AssertionError(
                            "Expected checked=" + expected
                                    + " but found checked=" + actual
                    );
                }
            }

            case "SELECT_OPTION" -> {
                requireSelector(selector, type);

                page.locator(selector).selectOption(
                        requireValue(value, type)
                );
            }

            case "ASSERT_SELECTED_OPTION" -> {
                requireSelector(selector, type);

                String expected = requireValue(value, type);
                String actual = page.locator(selector).inputValue();

                if (!expected.equals(actual)) {
                    throw new AssertionError(
                            "Expected selected option '" + expected
                                    + "' but found '" + actual + "'."
                    );
                }
            }

		            case "ASSERT_VISIBLE" -> {
                requireSelector(selector, type);

                Locator locator = page.locator(selector);

                locator.waitFor(
                        new Locator.WaitForOptions()
                                .setState(WaitForSelectorState.VISIBLE)
                                .setTimeout(timeout)
                );
            }

            case "WAIT_VISIBLE" -> {
                requireSelector(selector, type);

                page.locator(selector).waitFor(
                        new Locator.WaitForOptions()
                                .setState(WaitForSelectorState.VISIBLE)
                                .setTimeout(timeout)
                );
            }

            case "ACCEPT_DIALOG_CLICK" -> {
                requireSelector(selector, type);

                page.onDialog(dialog -> dialog.accept());

                page.locator(selector).click();
            }

                        default -> throw new IllegalArgumentException(
                    "Unsupported action type: " + type
            );
        }
    }

    private void requireSelector(String selector, String actionType) {
        if (selector == null || selector.isBlank()) {
            throw new IllegalArgumentException(
                    "Selector is required for " + actionType
            );
        }
    }

    private String requireValue(String value, String actionType) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(
                    "Value is required for " + actionType
            );
        }
        return value;
    }

    private void tracingStop(BrowserContext context, Path traceFile) {
        context.tracing().stop(
                new Tracing.StopOptions().setPath(traceFile)
        );
    }

    private void captureFailureScreenshot(
            Page page,
            Map<String, String> check) {

        try {
            Path directory = Path.of(screenshotDirectory)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(directory);

            String fileName = UUID.randomUUID() + ".png";
            Path screenshotFile = directory.resolve(fileName);

            page.screenshot(
                    new Page.ScreenshotOptions()
                            .setPath(screenshotFile)
                            .setFullPage(true)
                            .setTimeout(15000)
            );

            check.put("screenshotPath", "/screenshots/" + fileName);
            check.put("screenshotFor", check.get("name"));
            check.put(
                    "screenshotCapturedAt",
                    LocalDateTime.now().toString()
            );

        } catch (Exception exception) {
            check.put(
                    "screenshotError",
                    exception.getMessage()
            );
        }
    }

    private String describeFailure(Exception exception) {

        if (exception instanceof TimeoutError) {
            return "Playwright timeout: " + exception.getMessage();
        }

        if (exception instanceof PlaywrightException) {
            return "Browser automation error: "
                    + exception.getMessage();
        }

        return "Execution error: " + exception.getMessage();
    }
}
