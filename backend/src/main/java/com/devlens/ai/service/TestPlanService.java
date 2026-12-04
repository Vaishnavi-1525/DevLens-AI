
package com.devlens.ai.service;

import com.devlens.ai.dto.TestAction;
import com.devlens.ai.dto.TestCase;
import com.devlens.ai.dto.TestPlanResponse;
import com.devlens.ai.dto.TestRequest;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class TestPlanService {

    private static final Pattern REQUIREMENT_PATTERN =
            Pattern.compile("\\b(?:FR|BR|US)-\\d{3}\\b",
                    Pattern.CASE_INSENSITIVE);

    public TestPlanResponse generatePlan(TestRequest request) {

        String instruction = request.getInstruction()
                .toLowerCase(Locale.ROOT);

        List<TestCase> testCases = new ArrayList<>();

        if (containsAny(instruction, "homepage", "home page",
                "website loads", "website loading", "open the website")) {
            testCases.add(createHomePageTest());
        }

        if (containsAny(instruction, "login", "log in",
                "authentication", "invalid username", "invalid password")) {
            testCases.add(createLoginTest());
        }

        if (containsAny(instruction, "checkbox", "check box")) {
            testCases.add(createCheckboxTest());
        }

        if (containsAny(instruction, "dropdown", "drop-down",
                "select option")) {
            testCases.add(createDropdownTest());
        }

        if (containsAny(instruction, "javascript alert",
                "javascript alerts", "js alert", "alert")) {
            testCases.add(createAlertTest());
        }

        if (containsAny(instruction, "dynamic loading",
                "loading process", "hello world")) {
            testCases.add(createDynamicLoadingTest());
        }

        if (testCases.isEmpty()) {
            testCases.add(createHomePageTest());
        }

        return new TestPlanResponse(
                request.getWebsiteUrl(),
                request.getInstruction(),
                "DRAFT",
                testCases
        );
    }

    /**
     * Generates requirement-linked draft test cases from extracted documents.
     * This is deterministic rule-based analysis, not LLM generation.
     */
    public TestPlanResponse generatePlanFromDocuments(
            String websiteUrl,
            String instruction,
            String documentText) {

        if (websiteUrl == null || websiteUrl.isBlank()) {
            throw new IllegalArgumentException("Website URL is required.");
        }

        if (documentText == null || documentText.isBlank()) {
            throw new IllegalArgumentException(
                    "No readable requirement content was provided.");
        }

        String text = documentText.toLowerCase(Locale.ROOT);

        List<TestCase> testCases = new ArrayList<>();

        addRegistrationTests(text, testCases);
        addLoginTests(text, testCases);
	mapSauceDemoLoginTest(websiteUrl, testCases);
        addCatalogueTests(text, testCases);
        addCartTests(text, testCases);
        addCheckoutTests(text, testCases);

        if (testCases.isEmpty()) {
            throw new IllegalArgumentException(
                    "No supported application requirements were identified "
                    + "in the uploaded documents.");
        }

        String responseInstruction =
                (instruction == null ? "" : instruction.trim())
                + " | Generated from uploaded requirement documents.";

        return new TestPlanResponse(
                websiteUrl,
                responseInstruction,
                "DRAFT",
                testCases
        );
    }
	private void mapSauceDemoLoginTest(
        String websiteUrl,
        List<TestCase> testCases) {

    if (websiteUrl == null ||
            !websiteUrl.toLowerCase(Locale.ROOT)
                    .matches("^https?://(www\\.)?saucedemo\\.com/?$")) {
        return;
    }

    for (TestCase testCase : testCases) {

        if (!"TC-DOC-006".equals(testCase.getId())) {
            continue;
        }

        List<TestAction> actions = List.of(
                action("NAVIGATE", null, null, null, 30000),
                action("FILL", "[data-test='username']",
                        "standard_user", null, 10000),
                action("FILL", "[data-test='password']",
                        "secret_sauce", null, 10000),
                action("CLICK", "[data-test='login-button']",
                        null, null, 10000),
                action("ASSERT_VISIBLE",
                        "[data-test='inventory-container']",
                        null, null, 15000),
                action("ASSERT_TEXT_CONTAINS",
                        ".title", null, "Products", 10000)
        );

        testCase.setActions(actions);
        testCase.setExecutionReady(true);
        testCase.setMappingStatus("READY_WITH_DEMO_ADAPTATION");

        testCase.setDescription(
                "Demo adaptation: SauceDemo authenticates using username "
                + "and password rather than the email and password "
                + "specified in the uploaded requirement."
        );

        testCase.setExpectedResult(
                "Valid SauceDemo credentials allow login and display "
                + "the Products page."
        );

        break;
    }
}
    private void addRegistrationTests(
            String text, List<TestCase> cases) {

        if (!containsAny(text, "register", "registration",
                "create an account", "sign up")) {
            return;
        }

        addDocumentCase(cases,
                "TC-DOC-001",
                "Valid Registration",
                "Verify that a user can register with the required name, email and password.",
                "A valid registration creates a user account.",
                text, "FR-001", "US-001");

        addDocumentCase(cases,
                "TC-DOC-002",
                "Duplicate Email Registration",
                "Verify that an email address already registered cannot be registered again.",
                "The application rejects duplicate email registration.",
                text, "FR-002", "BR-004", "US-001");

        addDocumentCase(cases,
                "TC-DOC-003",
                "Invalid Email Registration",
                "Verify that registration rejects an email address with an invalid format.",
                "The application rejects an invalid email address.",
                text, "BR-003", "US-001");

        addDocumentCase(cases,
                "TC-DOC-004",
                "Password Minimum Length",
                "Verify that a password shorter than 8 characters is rejected.",
                "The application enforces the minimum password length of 8 characters.",
                text, "BR-001");

        addDocumentCase(cases,
                "TC-DOC-005",
                "Password Complexity",
                "Verify that a password must contain at least one uppercase letter and one number.",
                "The application rejects passwords that do not satisfy the stated complexity rules.",
                text, "BR-002");
    }

    private void addLoginTests(
            String text, List<TestCase> cases) {

        if (!containsAny(text, "login", "log in",
                "sign in", "authentication")) {
            return;
        }

        addDocumentCase(cases,
                "TC-DOC-006",
                "Valid Login",
                "Verify that registered users can log in using their email and password.",
                "Correct credentials allow the registered user to log in.",
                text, "FR-003", "US-002");

        addDocumentCase(cases,
                "TC-DOC-007",
                "Invalid Login",
                "Verify that incorrect login credentials display an error message.",
                "The application displays an error for incorrect credentials.",
                text, "FR-004", "US-002");
    }

    private void addCatalogueTests(
            String text, List<TestCase> cases) {

        if (!containsAny(text, "catalogue", "catalog",
                "product catalogue", "product catalog")) {
            return;
        }

        addDocumentCase(cases,
                "TC-DOC-008",
                "Product Catalogue Visibility",
                "Verify that users can view the product catalogue.",
                "The product catalogue is displayed to users.",
                text, "FR-005");

        addDocumentCase(cases,
                "TC-DOC-009",
                "Product Information Display",
                "Verify that each product displays its name, price and image.",
                "Each displayed product contains its name, price and image.",
                text, "FR-006");
    }

    private void addCartTests(
            String text, List<TestCase> cases) {

        if (!containsAny(text, "shopping cart", "cart")) {
            return;
        }

        addDocumentCase(cases,
                "TC-DOC-010",
                "Add Product to Cart",
                "Verify that a selected product is added to the shopping cart.",
                "The selected product appears in the shopping cart.",
                text, "FR-007", "US-003");

        addDocumentCase(cases,
                "TC-DOC-011",
                "Remove Product from Cart",
                "Verify that a product can be removed from the shopping cart.",
                "The removed product no longer appears in the cart.",
                text, "FR-008");

        addDocumentCase(cases,
                "TC-DOC-012",
                "Cart Total Calculation",
                "Verify that the cart total updates when products are added or removed.",
                "The cart total reflects the products currently in the cart.",
                text, "FR-009", "BR-007", "US-003");

        addDocumentCase(cases,
                "TC-DOC-013",
                "Minimum Product Quantity",
                "Verify that product quantity cannot be less than 1.",
                "The application enforces a minimum product quantity of 1.",
                text, "BR-005");

        addDocumentCase(cases,
                "TC-DOC-014",
                "Product Stock Limit",
                "Verify that product quantity cannot exceed available stock.",
                "The application prevents quantities greater than available stock.",
                text, "BR-006");
    }

    private void addCheckoutTests(
            String text, List<TestCase> cases) {

        if (!containsAny(text, "checkout", "check out")) {
            return;
        }

        addDocumentCase(cases,
                "TC-DOC-015",
                "Guest Checkout Restriction",
                "Verify that users must log in before completing checkout.",
                "Unauthenticated users cannot complete checkout.",
                text, "FR-010", "BR-008", "US-004");

        addDocumentCase(cases,
                "TC-DOC-016",
                "Empty Cart Checkout Restriction",
                "Verify that checkout is blocked when the shopping cart is empty.",
                "The application prevents checkout with an empty cart.",
                text, "BR-009", "US-004");

        addDocumentCase(cases,
                "TC-DOC-017",
                "Valid Checkout Eligibility",
                "Verify that a logged-in user with a non-empty cart can proceed to checkout.",
                "An authenticated user with products in the cart can proceed to checkout.",
                text, "FR-010", "BR-008", "US-004");
    }

    private void addDocumentCase(
            List<TestCase> cases,
            String id,
            String name,
            String description,
            String expectedResult,
            String documentText,
            String... candidateIds) {

        Set<String> foundIds = extractRequirementIds(documentText);

        List<String> linkedIds = new ArrayList<>();

        for (String candidate : candidateIds) {
            if (foundIds.contains(candidate.toUpperCase(Locale.ROOT))) {
                linkedIds.add(candidate.toUpperCase(Locale.ROOT));
            }
        }

        if (linkedIds.isEmpty()) {
            return;
        }

        TestCase testCase = new TestCase(
                id,
                name,
                description,
                new ArrayList<>(),
                expectedResult
        );

        testCase.setRequirementIds(linkedIds);
        testCase.setExecutionReady(false);
        testCase.setMappingStatus("NEEDS_APPLICATION_MAPPING");

        cases.add(testCase);
    }

    private Set<String> extractRequirementIds(String text) {

        Set<String> ids = new TreeSet<>();
        Matcher matcher = REQUIREMENT_PATTERN.matcher(text);

        while (matcher.find()) {
            ids.add(matcher.group().toUpperCase(Locale.ROOT));
        }

        return ids;
    }

    private TestCase createHomePageTest() {
        return new TestCase(
                "TC-001",
                "Homepage Verification",
                "Verify that the website homepage loads successfully.",
                List.of(
                        action("NAVIGATE", null, "/", null, 30000),
                        action("ASSERT_TITLE", null, null, "The Internet", 10000),
                        action("ASSERT_VISIBLE", "body", null, null, 10000)
                ),
                "Homepage loads and displays the expected title and content."
        );
    }

    private TestCase createLoginTest() {
        return new TestCase(
                "TC-002",
                "Invalid Login Verification",
                "Verify that invalid login credentials display an error.",
                List.of(
                        action("NAVIGATE", null, "/login", null, 30000),
                        action("FILL", "#username", "tomsmith", null, 10000),
                        action("FILL", "#password", "invalid-password", null, 10000),
                        action("CLICK", "button[type='submit']", null, null, 10000),
                        action("ASSERT_TEXT_CONTAINS", "#flash", null,
                                "Your password is invalid!", 10000)
                ),
                "An appropriate invalid-password error message is displayed."
        );
    }

    private TestCase createCheckboxTest() {
        return new TestCase(
                "TC-003",
                "Checkbox Verification",
                "Verify checkbox selection and deselection.",
                List.of(
                        action("NAVIGATE", null, "/checkboxes", null, 30000),
                        action("SET_CHECKED", "input[type='checkbox']:nth-of-type(1)",
                                "true", null, 10000),
                        action("ASSERT_CHECKED", "input[type='checkbox']:nth-of-type(1)",
                                "true", null, 10000),
                        action("SET_CHECKED", "input[type='checkbox']:nth-of-type(2)",
                                "false", null, 10000),
                        action("ASSERT_CHECKED", "input[type='checkbox']:nth-of-type(2)",
                                "false", null, 10000)
                ),
                "First checkbox is selected and second checkbox is unchecked."
        );
    }

    private TestCase createDropdownTest() {
        return new TestCase(
                "TC-004",
                "Dropdown Verification",
                "Verify that Option 2 can be selected.",
                List.of(
                        action("NAVIGATE", null, "/dropdown", null, 30000),
                        action("SELECT_OPTION", "#dropdown", "2", null, 10000),
                        action("ASSERT_SELECTED_OPTION", "#dropdown", "2", null, 10000)
                ),
                "Option 2 is selected successfully."
        );
    }

    private TestCase createAlertTest() {
        return new TestCase(
                "TC-005",
                "JavaScript Alert Verification",
                "Verify that the JavaScript alert can be accepted.",
                List.of(
                        action("NAVIGATE", null, "/javascript_alerts", null, 30000),
                        action("ACCEPT_DIALOG_CLICK",
                                "button[onclick='jsAlert()']", null, null, 10000),
                        action("ASSERT_TEXT_CONTAINS", "#result", null,
                                "You successfully clicked an alert", 10000)
                ),
                "JavaScript alert is accepted and the success message appears."
        );
    }

    private TestCase createDynamicLoadingTest() {
        return new TestCase(
                "TC-006",
                "Dynamic Loading Verification",
                "Verify that dynamically loaded text becomes visible.",
                List.of(
                        action("NAVIGATE", null, "/dynamic_loading/1", null, 30000),
                        action("CLICK", "#start button", null, null, 10000),
                        action("WAIT_VISIBLE", "#finish h4", null, null, 15000),
                        action("ASSERT_TEXT_CONTAINS", "#finish h4", null,
                                "Hello World!", 10000)
                ),
                "Hello World text becomes visible after loading completes."
        );
    }

    private TestAction action(String type, String selector, String value,
                              String expectedText, int timeoutMs) {
        return new TestAction(type, selector, value, expectedText, timeoutMs);
    }

    private boolean containsAny(String text, String... keywords) {
        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }
        return false;
    }
}
