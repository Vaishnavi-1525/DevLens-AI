
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. DOM ELEMENTS
    // ==========================================

    const pageTitle = document.getElementById("page-title");

    const pages = {
        dashboard: document.getElementById("dashboard-page"),
        "new-test": document.getElementById("new-test-page"),
        executions: document.getElementById("executions-page"),
        bugs: document.getElementById("bugs-page")
    };

    const navLinks = document.querySelectorAll("[data-page]");
    const navigateButtons = document.querySelectorAll("[data-navigate]");

    const testPlanForm = document.getElementById("test-plan-form");
// Requirement document upload elements
const requirementFilesInput = document.getElementById("requirement-files");
const selectedFilesList = document.getElementById("selected-files-list");
    const generatePlanBtn = document.getElementById("generate-plan-btn");
    const testPlanResult = document.getElementById("test-plan-result");
    const testPlanSteps = document.getElementById("test-plan-steps");
    const approvePlanBtn = document.getElementById("approve-plan-btn");
    const executePlanBtn = document.getElementById("execute-plan-btn");

    const executionList = document.getElementById("execution-list");
    const recentExecutions = document.getElementById("recent-executions");
    const refreshExecutionsBtn = document.getElementById("refresh-executions-btn");

    const executionDetails = document.getElementById("execution-details");
    const detailStatus = document.getElementById("detail-status");
    const detailWebsite = document.getElementById("detail-website");
    const detailId = document.getElementById("detail-id");
    const detailSummary = document.getElementById("detail-summary");
    const detailStarted = document.getElementById("detail-started");
    const detailCompleted = document.getElementById("detail-completed");
    const detailSteps = document.getElementById("detail-steps");

    // ==========================================
    // 2. APPLICATION STATE
    // ==========================================

    let currentTestPlan = null;
let approvedSteps = [];
let executions = [];
let bugReports = [];
let selectedBugId = null;
let selectedRequirementFiles = [];

// ==========================================
// REQUIREMENT DOCUMENT UPLOAD
// ==========================================

function renderSelectedFiles() {

    if (!selectedFilesList) return;

    selectedFilesList.replaceChildren();

    selectedRequirementFiles.forEach((file, index) => {

        const item = document.createElement("div");
        item.className = "selected-file-item";

        const info = document.createElement("div");
        info.className = "selected-file-info";

        const fileName = document.createElement("strong");
        fileName.textContent = file.name;

        const fileSize = document.createElement("small");
        fileSize.textContent =
            `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

        fileSize.className = "d-block text-muted";

        info.append(fileName, fileSize);

        const actions = document.createElement("div");
        actions.className = "selected-file-actions";

        const viewButton = document.createElement("button");
        viewButton.type = "button";
        viewButton.className = "preview-file-btn";
        viewButton.textContent = "View";

        viewButton.addEventListener("click", () => {
            previewRequirementFile(file);
        });

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-file-btn";
        removeButton.textContent = "×";
        removeButton.title = "Remove file";

        removeButton.addEventListener("click", () => {

            selectedRequirementFiles.splice(index, 1);

            syncRequirementFileInput();
            renderSelectedFiles();
        });

        actions.append(viewButton, removeButton);
        item.append(info, actions);

        selectedFilesList.appendChild(item);
    });
}

// ==========================================
// DOCUMENT PREVIEW
// ==========================================

let previewObjectUrl = null;

const previewModal =
    document.getElementById("document-preview-modal");

const previewContent =
    document.getElementById("document-preview-content");

const previewFileName =
    document.getElementById("preview-file-name");

const previewFileInfo =
    document.getElementById("preview-file-info");


async function previewRequirementFile(file) {

    if (!previewModal || !previewContent) return;

    previewContent.replaceChildren();

    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }

    previewFileName.textContent = file.name;

    previewFileInfo.textContent =
        `${file.type || "Document"} | ${(file.size / 1024).toFixed(2)} KB`;

    previewModal.classList.remove("d-none");

    const extension = file.name.split(".").pop().toLowerCase();

    try {

        // PDF preview
        if (extension === "pdf") {

            previewObjectUrl = URL.createObjectURL(file);

            const iframe = document.createElement("iframe");
            iframe.src = previewObjectUrl;
            iframe.title = file.name;

            previewContent.appendChild(iframe);
            return;
        }

        // TXT and CSV preview
        if (["txt", "csv"].includes(extension)) {

            const text = await file.text();

            const pre = document.createElement("pre");
            pre.className = "preview-text";
            pre.textContent = text;

            previewContent.appendChild(pre);
            return;
        }

        // DOCX preview
        if (extension === "docx") {

            if (!window.mammoth || !window.DOMPurify) {
                throw new Error("DOCX preview libraries could not be loaded.");
            }

            const buffer = await file.arrayBuffer();

            const result = await mammoth.convertToHtml({
                arrayBuffer: buffer
            });

            const safeHtml = DOMPurify.sanitize(result.value);

            const documentContent = document.createElement("div");
            documentContent.innerHTML = safeHtml;

            previewContent.appendChild(documentContent);
            return;
        }

        // XLSX preview
        if (extension === "xlsx") {

            if (!window.XLSX) {
                throw new Error("Excel preview library could not be loaded.");
            }

            const buffer = await file.arrayBuffer();

            const workbook = XLSX.read(buffer, {
                type: "array"
            });

            const sheetName = workbook.SheetNames[0];

            if (!sheetName) {
                throw new Error("No worksheet found.");
            }

            const worksheet = workbook.Sheets[sheetName];

            const rows = XLSX.utils.sheet_to_json(
                worksheet,
                {
                    header: 1,
                    defval: ""
                }
            );

            const table = document.createElement("table");
            table.className = "preview-document-table";

            rows.forEach((row, rowIndex) => {

                const tr = document.createElement("tr");

                row.forEach(cell => {

                    const td = document.createElement(
                        rowIndex === 0 ? "th" : "td"
                    );

                    td.textContent = String(cell ?? "");
                    tr.appendChild(td);
                });

                table.appendChild(tr);
            });

            previewContent.appendChild(table);
            return;
        }

        throw new Error("This file format is not supported for preview.");

    } catch (error) {

        console.error("Document preview error:", error);

        const message = document.createElement("p");
        message.className = "text-danger";
        message.textContent =
            error.message || "Unable to preview this document.";

        previewContent.replaceChildren(message);
    }
}


// Close preview
function closeDocumentPreview() {

    previewModal?.classList.add("d-none");

    if (previewContent) {
        previewContent.replaceChildren();
    }

    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }
}

document.getElementById("close-document-preview")
    ?.addEventListener("click", closeDocumentPreview);

previewModal?.addEventListener("click", event => {

    if (event.target === previewModal) {
        closeDocumentPreview();
    }
});

document.addEventListener("keydown", event => {

    if (event.key === "Escape" &&
        previewModal &&
        !previewModal.classList.contains("d-none")) {

        closeDocumentPreview();
    }
});

function syncRequirementFileInput() {

    if (!requirementFilesInput) return;

    const dataTransfer = new DataTransfer();

    selectedRequirementFiles.forEach(file => {
        dataTransfer.items.add(file);
    });

    requirementFilesInput.files = dataTransfer.files;
}


if (requirementFilesInput) {

    requirementFilesInput.addEventListener("change", event => {

        const newFiles = Array.from(event.target.files);
        let rejectedCount = 0;

        newFiles.forEach(file => {

            const extension = file.name
                .split(".")
                .pop()
                .toLowerCase();

            if (!ALLOWED_EXTENSIONS.includes(extension)) {
                rejectedCount++;
                return;
            }

            if (file.size > MAX_FILE_SIZE) {
                rejectedCount++;
                return;
            }

            const alreadySelected = selectedRequirementFiles.some(
                existingFile =>
                    existingFile.name === file.name &&
                    existingFile.size === file.size &&
                    existingFile.lastModified === file.lastModified
            );

            if (alreadySelected) {
                return;
            }

            if (selectedRequirementFiles.length >= MAX_FILES) {
                rejectedCount++;
                return;
            }

            selectedRequirementFiles.push(file);
        });

        syncRequirementFileInput();
        renderSelectedFiles();

        if (rejectedCount > 0) {
            showMessage(
                `${rejectedCount} file(s) rejected. Allowed: PDF, DOCX, TXT, CSV, XLSX. Maximum 5 files, 10 MB each.`,
                "warning"
            );
        }
    });
}

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = [
    "pdf",
    "docx",
    "txt",
    "csv",
    "xlsx"
];

    // ==========================================
    // 3. HELPER FUNCTIONS
    // ==========================================

    function getResponseData(response) {
        return response && response.data !== undefined
            ? response.data
            : response;
    }

    function showMessage(message, type = "info") {
        const alert = document.createElement("div");

        alert.className = `alert alert-${type} mt-3`;
        alert.textContent = message;

        const activePage = document.querySelector(".page-section:not(.d-none)");

        if (activePage) {
            activePage.prepend(alert);

            setTimeout(() => {
                alert.remove();
            }, 4000);
        }
    }

    function formatDate(dateValue) {
        if (!dateValue) {
            return "Not available";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return dateValue;
        }

        return date.toLocaleString();
    }

    function createStatusBadge(status) {
        const badge = document.createElement("span");

        badge.className = "badge rounded-pill";

        const normalizedStatus = (status || "UNKNOWN").toUpperCase();

        const statusClasses = {
            PENDING: "text-bg-warning",
            RUNNING: "text-bg-info",
            PASSED: "text-bg-success",
            FAILED: "text-bg-danger",
            CANCELLED: "text-bg-secondary",
            DRAFT: "text-bg-secondary"
        };

        badge.classList.add(
            statusClasses[normalizedStatus] || "text-bg-secondary"
        );

        badge.textContent = normalizedStatus;

        return badge;
    }

    // ==========================================
    // 4. PAGE NAVIGATION
    // ==========================================

    function navigateTo(pageName) {

        if (!pages[pageName]) {
            return;
        }

        Object.values(pages).forEach(page => {
            page.classList.add("d-none");
        });

        pages[pageName].classList.remove("d-none");

        navLinks.forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.page === pageName
            );
        });

        const titles = {
            dashboard: "Dashboard",
            "new-test": "Create Test Plan",
            executions: "Test Executions",
            bugs: "Bug Reports"
        };

        pageTitle.textContent = titles[pageName];

        if (pageName === "executions") {
    loadExecutions();
}

if (pageName === "bugs") {
    loadBugReports();
}
    }

    navLinks.forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            navigateTo(link.dataset.page);
        });
    });

    navigateButtons.forEach(button => {
        button.addEventListener("click", () => {
            navigateTo(button.dataset.navigate);
        });
    });

    document.getElementById("create-test-btn")
        ?.addEventListener("click", () => {
            navigateTo("new-test");
        });
// ==========================================
    // 6. RENDER GENERATED TEST CASES
    // ==========================================

    
testPlanForm.addEventListener("submit", async event => {

    event.preventDefault();

    const websiteUrl = document.getElementById("website-url").value.trim();
    const instruction = document.getElementById("test-instruction").value.trim();

    if (!websiteUrl || !instruction) {
        showMessage("Please enter website URL and testing instructions.", "warning");
        return;
    }

    generatePlanBtn.disabled = true;
    generatePlanBtn.textContent = "Generating...";

    testPlanResult.classList.add("d-none");
    currentTestPlan = null;
    approvedSteps = [];

    try {

        let response;

        if (selectedRequirementFiles.length > 0) {

            response = await DevLensAPI.generateTestPlanWithDocuments(
                websiteUrl,
                instruction,
                selectedRequirementFiles
            );

        } else {

            response = await DevLensAPI.generateTestPlan(
                websiteUrl,
                instruction
            );
        }

        const plan = getResponseData(response);

        if (!plan || !Array.isArray(plan.testCases) || plan.testCases.length === 0) {
            throw new Error("Invalid test plan response from backend.");
        }

        currentTestPlan = plan;

        renderTestPlan(plan);

        testPlanResult.classList.remove("d-none");

        approvePlanBtn.disabled = true;
        executePlanBtn.disabled = true;

        showMessage(
            selectedRequirementFiles.length > 0
                ? `${plan.testCases.length} test cases generated from ${selectedRequirementFiles.length} documents. Review the results.`
                : "Test cases generated successfully. Review the test cases.",
            "success"
        );

    } catch (error) {

        console.error("Test plan error:", error);

        showMessage(
            error.message || "Unable to generate test plan.",
            "danger"
        );

    } finally {

        generatePlanBtn.disabled = false;
        generatePlanBtn.textContent = "Generate Test Plan";
    }
});

    // ==========================================
    // 6A. RENDER GENERATED TEST PLAN
    // ==========================================

    function renderTestPlan(plan) {

        if (!testPlanSteps) {
            throw new Error("Test plan container not found.");
        }

        testPlanSteps.replaceChildren();

        approvedSteps = [];

        const status = testPlanResult.querySelector(".plan-status");

        if (status) {
            status.textContent = "DRAFT";
        }

        if (!Array.isArray(plan.testCases) || plan.testCases.length === 0) {
            testPlanSteps.textContent = "No test cases were generated.";
            return;
        }

        plan.testCases.forEach(testCase => {

            const card = document.createElement("div");
            card.className = "border rounded p-3 mb-3";

            const header = document.createElement("div");
            header.className = "d-flex justify-content-between align-items-start flex-wrap gap-2";

            const heading = document.createElement("div");
            heading.className = "form-check";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "form-check-input";
            checkbox.value = `${testCase.id} - ${testCase.name}`;
            checkbox.id = `test-case-${testCase.id}`;

            checkbox.addEventListener("change", updateApprovalState);

            const label = document.createElement("label");
            label.className = "form-check-label fw-bold";
            label.htmlFor = checkbox.id;
            label.textContent = `${testCase.id} - ${testCase.name}`;

            heading.append(checkbox, label);

            const mappingStatus = document.createElement("span");
            const executionReady = testCase.executionReady !== false;

            mappingStatus.className = executionReady
                ? "badge bg-success"
                : "badge bg-warning text-dark";

            mappingStatus.textContent = testCase.mappingStatus ||
                (executionReady ? "READY" : "NEEDS_APPLICATION_MAPPING");

            header.append(heading, mappingStatus);
            card.appendChild(header);

            if (testCase.description) {
                const description = document.createElement("p");
                description.className = "mt-2 mb-2";
                description.textContent = testCase.description;
                card.appendChild(description);
            }

            if (testCase.expectedResult) {
                const expected = document.createElement("p");
                expected.className = "mb-2";
                expected.textContent = `Expected Result: ${testCase.expectedResult}`;
                card.appendChild(expected);
            }

            const requirementIds = Array.isArray(testCase.requirementIds)
                ? testCase.requirementIds
                : [];

            const requirements = document.createElement("p");
            requirements.className = "small text-muted mb-2";
            requirements.textContent = requirementIds.length > 0
                ? `Mapped Requirements: ${requirementIds.join(", ")}`
                : "Mapped Requirements: None";
            card.appendChild(requirements);

            const actions = Array.isArray(testCase.actions)
                ? testCase.actions
                : [];

            const actionInfo = document.createElement("p");
            actionInfo.className = "small mb-0";

            if (actions.length > 0) {

                actionInfo.textContent = `Automation Actions: ${actions.length}`;
                card.appendChild(actionInfo);

                const actionList = document.createElement("ul");
                actionList.className = "small mt-2";

                actions.forEach(action => {
                    const item = document.createElement("li");

                    item.textContent = [
                        action.type,
                        action.selector,
                        action.value,
                        action.expectedText
                    ].filter(Boolean).join(" | ");

                    actionList.appendChild(item);
                });

                card.appendChild(actionList);

            } else {

                actionInfo.textContent =
                    "Automation Actions: Not mapped yet. Target application mapping is required.";

                card.appendChild(actionInfo);
            }

            testPlanSteps.appendChild(card);
        });

        updateApprovalState();
    }
    // ==========================================
    // 7. APPROVE TEST PLAN
    // ==========================================

    // ==========================================
// 7. APPROVE TEST PLAN
// ==========================================

function updateApprovalState() {

    const checkboxes = testPlanSteps.querySelectorAll(
        'input[type="checkbox"]:checked'
    );

    approvedSteps = Array.from(checkboxes).map(
        checkbox => checkbox.value
    );

    const selectedTestCases = currentTestPlan
        ? currentTestPlan.testCases.filter(testCase =>
            approvedSteps.includes(
                `${testCase.id} - ${testCase.name}`
            )
        )
        : [];

    // Any selection change resets the approval status.
    const status = testPlanResult.querySelector(".plan-status");

    if (status) {
        status.textContent = "DRAFT";
    }

    // Allow review and approval attempt when cases are selected.
    approvePlanBtn.disabled = selectedTestCases.length === 0;

    // Execution is never enabled merely by selecting cases.
    executePlanBtn.disabled = true;

    const blockedTestCases = selectedTestCases.filter(testCase =>
        testCase.executionReady !== true ||
        !Array.isArray(testCase.actions) ||
        testCase.actions.length === 0
    );

    if (blockedTestCases.length > 0) {
        console.warn(
            "These test cases require application mapping:",
            blockedTestCases.map(testCase => testCase.id)
        );
    }
}

approvePlanBtn.addEventListener("click", () => {

    if (!currentTestPlan || approvedSteps.length === 0) {
        showMessage(
            "Select at least one test case.",
            "warning"
        );
        return;
    }

    const selectedTestCases = currentTestPlan.testCases.filter(
        testCase => approvedSteps.includes(
            `${testCase.id} - ${testCase.name}`
        )
    );

    const blockedTestCases = selectedTestCases.filter(testCase =>
        testCase.executionReady !== true ||
        !Array.isArray(testCase.actions) ||
        testCase.actions.length === 0
    );

    if (blockedTestCases.length > 0) {

        executePlanBtn.disabled = true;

        const status = testPlanResult.querySelector(".plan-status");

        if (status) {
            status.textContent = "DRAFT";
        }

        showMessage(
            `${blockedTestCases.length} selected test case(s) require application mapping before approval.`,
            "warning"
        );

        return;
    }

    const status = testPlanResult.querySelector(".plan-status");

    if (status) {
        status.textContent = "APPROVED";
    }

    approvePlanBtn.disabled = true;
    executePlanBtn.disabled = false;

    showMessage(
        `${selectedTestCases.length} test cases approved successfully.`,
        "success"
    );
});
    // ==========================================
    // 8. CREATE TEST EXECUTION
    // ==========================================


    // ==========================================
    // 8. CREATE TEST EXECUTION
    // ==========================================

    executePlanBtn.addEventListener("click", async () => {

        if (!currentTestPlan || approvedSteps.length === 0) {
            showMessage(
                "Please generate and approve a test plan first.",
                "warning"
            );
            return;
        }

        const approvedTestCases = currentTestPlan.testCases.filter(
            testCase => approvedSteps.includes(
                `${testCase.id} - ${testCase.name}`
            )
        );

        if (approvedTestCases.length === 0) {
            showMessage("No approved test cases found.", "warning");
            return;
        }

        const blockedTestCases = approvedTestCases.filter(testCase =>
            testCase.executionReady !== true ||
            !Array.isArray(testCase.actions) ||
            testCase.actions.length === 0
        );

        if (blockedTestCases.length > 0) {
            executePlanBtn.disabled = true;
            showMessage(
                "Execution blocked. Map all selected test cases to the target application first.",
                "warning"
            );
            return;
        }

        executePlanBtn.disabled = true;
        executePlanBtn.textContent = "Creating Execution...";

        try {

            const response = await DevLensAPI.createExecution(
                currentTestPlan.websiteUrl,
                approvedTestCases
            );

            const execution = getResponseData(response);

            if (!execution || !execution.executionId) {
                throw new Error("Execution could not be created.");
            }

            showMessage(
                "Execution request created successfully.",
                "success"
            );

            await loadExecutions();
            navigateTo("executions");
            showExecutionDetails(execution);

        } catch (error) {

            console.error("Execution creation error:", error);

            showMessage(
                error.message || "Unable to create execution.",
                "danger"
            );

        } finally {

            const stillExecutable = approvedTestCases.every(testCase =>
                testCase.executionReady === true &&
                Array.isArray(testCase.actions) &&
                testCase.actions.length > 0
            );

            executePlanBtn.disabled = !stillExecutable;
            executePlanBtn.textContent = "Execute Tests";
        }
    });

    // ==========================================
    // 9. LOAD EXECUTION HISTORY
    // ==========================================

    async function loadExecutions() {

        if (!executionList) {
            return;
        }

        executionList.replaceChildren();

        const loadingRow = document.createElement("tr");
        const loadingCell = document.createElement("td");

        loadingCell.colSpan = 7;
        loadingCell.className = "text-center";
        loadingCell.textContent = "Loading execution history...";

        loadingRow.appendChild(loadingCell);
        executionList.appendChild(loadingRow);

        try {

            const response = await DevLensAPI.getAllExecutions();

            const data = getResponseData(response);

            executions = Array.isArray(data) ? data : [];

            renderExecutions();
            updateDashboard();

        } catch (error) {

            console.error("Execution history error:", error);

            executionList.replaceChildren();

            const errorRow = document.createElement("tr");
            const errorCell = document.createElement("td");

            errorCell.colSpan = 7;
            errorCell.className = "text-center text-danger";
            errorCell.textContent = "Unable to load execution history.";

            errorRow.appendChild(errorCell);
            executionList.appendChild(errorRow);
        }
    }

    // ==========================================
    // 10. RENDER EXECUTION HISTORY
    // ==========================================

    function renderExecutions() {

        executionList.replaceChildren();
        recentExecutions.replaceChildren();

        if (executions.length === 0) {

            const emptyRow = document.createElement("tr");
            const emptyCell = document.createElement("td");

            emptyCell.colSpan = 7;
            emptyCell.className = "text-center text-muted";
            emptyCell.textContent = "No executions found.";

            emptyRow.appendChild(emptyCell);
            executionList.appendChild(emptyRow);

            recentExecutions.className = "empty-state";

            const message = document.createElement("p");
            message.textContent = "No executions yet. Create your first test plan.";

            recentExecutions.appendChild(message);

            return;
        }

        executions.forEach(execution => {
            executionList.appendChild(createExecutionRow(execution));
        });

        recentExecutions.className = "";

        executions.slice(0, 5).forEach(execution => {
            recentExecutions.appendChild(
                createRecentExecutionElement(execution)
            );
        });
    }

    // ==========================================
    // 11. CREATE EXECUTION TABLE ROW
    // ==========================================

    function createExecutionRow(execution) {

        const row = document.createElement("tr");

        const websiteCell = document.createElement("td");
        websiteCell.textContent = execution.websiteUrl || "Unknown";

        const idCell = document.createElement("td");
        idCell.textContent = execution.executionId
            ? execution.executionId.substring(0, 12) + "..."
            : "N/A";
        idCell.title = execution.executionId || "";

        const totalCell = document.createElement("td");
        totalCell.textContent = execution.totalTests ?? 0;

        const passedCell = document.createElement("td");
        passedCell.textContent = execution.passedTests ?? 0;

        const failedCell = document.createElement("td");
        failedCell.textContent = execution.failedTests ?? 0;

        const statusCell = document.createElement("td");
        statusCell.appendChild(createStatusBadge(execution.status));

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");
        viewButton.className = "btn btn-sm btn-outline-primary";
        viewButton.textContent = "View Details";

        viewButton.addEventListener("click", () => {
            showExecutionDetails(execution);
        });

        actionCell.appendChild(viewButton);

        row.append(
            websiteCell,
            idCell,
            totalCell,
            passedCell,
            failedCell,
            statusCell,
            actionCell
        );

        return row;
    }

    // ==========================================
    // 12. RECENT EXECUTION CARD
    // ==========================================

    function createRecentExecutionElement(execution) {

        const card = document.createElement("div");
        card.className = "execution-item d-flex justify-content-between align-items-center border-bottom py-3";

        const info = document.createElement("div");

        const website = document.createElement("strong");
        website.textContent = execution.websiteUrl || "Unknown website";

        const id = document.createElement("small");
        id.className = "d-block text-muted";
        id.textContent = execution.executionId || "N/A";

        info.append(website, id);

        const status = createStatusBadge(execution.status);

        card.append(info, status);

        return card;
    }

    // ==========================================
    // 13. SHOW EXECUTION DETAILS
    // ==========================================

    
async function showExecutionDetails(execution) {

    if (!execution) {
        return;
    }

    executionDetails.classList.remove("d-none");

    detailStatus.replaceChildren();
    detailStatus.appendChild(
        createStatusBadge(execution.status)
    );

    detailWebsite.textContent = execution.websiteUrl || "N/A";
    detailId.textContent = execution.executionId || "N/A";
    detailSummary.textContent = execution.summary || "No summary available.";
    detailStarted.textContent = formatDate(execution.startedAt);
    detailCompleted.textContent = formatDate(execution.completedAt);

    // Display approved test cases.
    detailSteps.replaceChildren();

    const steps = Array.isArray(execution.approvedSteps)
        ? execution.approvedSteps
        : [];

    if (steps.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "text-muted";
        emptyItem.textContent = "No approved test cases available.";
        detailSteps.appendChild(emptyItem);
    } else {
        steps.forEach(step => {
            const listItem = document.createElement("li");
            listItem.className = "mb-2";
            listItem.textContent = step;
            detailSteps.appendChild(listItem);
        });
    }

    // Load bug reports for screenshot and trace evidence.
    try {
        const response = await DevLensAPI.getAllBugReports();
        bugReports = Array.isArray(response) ? response : [];
    } catch (error) {
        console.error("Unable to load bug evidence:", error);
    }

    // Display individual Playwright results.
    const checksContainer = document.getElementById("detail-checks");

    if (checksContainer) {
        checksContainer.replaceChildren();

        const checks = Array.isArray(execution.checks)
            ? execution.checks
            : [];

        if (checks.length === 0) {
            checksContainer.textContent = "No check results available.";
        } else {
            checks.forEach(check => {

                const checkCard = document.createElement("div");
                checkCard.className = "border rounded p-3 mb-3";

                const header = document.createElement("div");
                header.className =
                    "d-flex justify-content-between align-items-center mb-2";

                const checkName = document.createElement("strong");
                checkName.textContent = check.name || "Unnamed Test";

                const status = (check.status || "UNKNOWN").toUpperCase();

                const statusBadge = document.createElement("span");
                statusBadge.className =
                    status === "PASSED"
                        ? "badge bg-success"
                        : status === "FAILED"
                            ? "badge bg-danger"
                            : "badge bg-secondary";

                statusBadge.textContent = status;

                header.appendChild(checkName);
                header.appendChild(statusBadge);

                const details = document.createElement("p");
                details.className = "text-muted mb-2";
                details.textContent = check.details || "No details available.";

                checkCard.appendChild(header);
                checkCard.appendChild(details);

                // Match failed test with its bug report.
                if (status === "FAILED") {

                    const relatedBug = bugReports.find(bug =>
                        bug.executionId === execution.executionId &&
                        bug.failedTestName === check.name
                    );

                    if (relatedBug) {

                        const bugInfo = document.createElement("div");
                        bugInfo.className = "mt-3 border-top pt-3";

                        const bugTitle = document.createElement("p");
                        bugTitle.className = "mb-2";

                        const bugStrong = document.createElement("strong");
                        bugStrong.textContent = "Bug ID: ";

                        bugTitle.appendChild(bugStrong);
                        bugTitle.appendChild(
                            document.createTextNode(relatedBug.bugId)
                        );

                        bugInfo.appendChild(bugTitle);

                        // Screenshot evidence.
                        if (relatedBug.screenshotPath) {

                            const screenshotHeading =
                                document.createElement("p");

                            screenshotHeading.className = "fw-semibold mb-2";
                            screenshotHeading.textContent = "Failure Screenshot";

                            const screenshot = document.createElement("img");

                            screenshot.src =
                                DevLensAPI.getBugScreenshotUrl(relatedBug.bugId);

                            screenshot.alt = "Failed test screenshot";
                            screenshot.className =
                                "img-fluid border rounded mb-3";

                            screenshot.style.maxHeight = "350px";
                            screenshot.style.cursor = "pointer";

                            screenshot.addEventListener("click", () => {
                                window.open(screenshot.src, "_blank");
                            });

                            screenshot.onerror = () => {
                                screenshot.alt = "Screenshot unavailable";
                            };

                            bugInfo.appendChild(screenshotHeading);
                            bugInfo.appendChild(screenshot);
                        }

                        // Trace ZIP evidence.
                        if (relatedBug.tracePath) {

                            const traceLink = document.createElement("a");

                            traceLink.href =
                                DevLensAPI.getBugTraceUrl(relatedBug.bugId);

                            traceLink.className =
                                "btn btn-sm btn-outline-primary";

                            traceLink.textContent = "Download Playwright Trace";
                            traceLink.target = "_blank";

                            bugInfo.appendChild(traceLink);
                        }

                        checkCard.appendChild(bugInfo);

                    } else {

                        const noBug = document.createElement("p");
                        noBug.className = "text-warning mb-0";
                        noBug.textContent =
                            "No matching bug report or evidence found.";

                        checkCard.appendChild(noBug);
                    }
                }

                checksContainer.appendChild(checkCard);
            });
        }
    }

    executionDetails.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


    // ==========================================
    // 14. UPDATE DASHBOARD COUNTS
    // ==========================================

    function updateDashboard() {

        const total = executions.length;

        const passed = executions.reduce(
            (sum, execution) => sum + (execution.passedTests || 0),
            0
        );

        const failed = executions.reduce(
            (sum, execution) => sum + (execution.failedTests || 0),
            0
        );

        const pending = executions.filter(
            execution => execution.status === "PENDING"
        ).length;

        document.getElementById("total-runs").textContent = total;
        document.getElementById("passed-tests").textContent = passed;
        document.getElementById("failed-tests").textContent = failed;

        document.getElementById("execution-total").textContent = total;
        document.getElementById("execution-passed").textContent = passed;
        document.getElementById("execution-failed").textContent = failed;
        document.getElementById("execution-pending").textContent = pending;
    }

    // ==========================================
    // 15. BUG REPORT MANAGEMENT
    // ==========================================

    async function loadBugReports() {

        const bugList = document.getElementById("bug-list");

        if (!bugList) {
            return;
        }

        bugList.replaceChildren();

        const loadingRow = document.createElement("tr");
        const loadingCell = document.createElement("td");

        loadingCell.colSpan = 7;
        loadingCell.className = "text-center";
        loadingCell.textContent = "Loading bug reports...";

        loadingRow.appendChild(loadingCell);
        bugList.appendChild(loadingRow);

        try {

            const response = await DevLensAPI.getAllBugReports();
            const data = getResponseData(response);

            bugReports = Array.isArray(data) ? data : [];

            renderBugReports();
            updateBugStatistics();

        } catch (error) {

            console.error("Bug reports error:", error);

            bugList.replaceChildren();

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.className = "text-center text-danger";
            cell.textContent = "Unable to load bug reports.";

            row.appendChild(cell);
            bugList.appendChild(row);
        }
    }

    // ==========================================
    // 16. RENDER BUG REPORTS
    // ==========================================

    function renderBugReports() {

        const bugList = document.getElementById("bug-list");
        const emptyState = document.getElementById("bug-empty-state");

        if (!bugList) {
            return;
        }

        bugList.replaceChildren();

        const searchValue =
            document.getElementById("bug-search")?.value.trim().toLowerCase() || "";

        const statusValue =
            document.getElementById("bug-status-filter")?.value || "";

        const priorityValue =
            document.getElementById("bug-priority-filter")?.value || "";

        const filteredBugs = bugReports.filter(bug => {

            const matchesSearch =
                (bug.bugId || "").toLowerCase().includes(searchValue) ||
                (bug.title || "").toLowerCase().includes(searchValue);

            const matchesStatus =
                !statusValue || bug.status === statusValue;

            const matchesPriority =
                !priorityValue || bug.priority === priorityValue;

            return matchesSearch && matchesStatus && matchesPriority;
        });

        if (filteredBugs.length === 0) {

            if (emptyState) {
                emptyState.classList.remove("d-none");
            }

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.className = "text-center text-muted";
            cell.textContent = "No matching bug reports found.";

            row.appendChild(cell);
            bugList.appendChild(row);

            return;
        }

        if (emptyState) {
            emptyState.classList.add("d-none");
        }

        filteredBugs.forEach(bug => {

            const row = document.createElement("tr");

            const values = [
                bug.bugId,
                bug.title,
                bug.bugType,
                bug.severity,
                bug.priority,
                bug.status
            ];

            values.forEach((value, index) => {

                const cell = document.createElement("td");

                if (index === 0) {
                    const strong = document.createElement("strong");
                    strong.textContent = value || "N/A";
                    cell.appendChild(strong);
                } else if (index === 5) {
                    cell.appendChild(createStatusBadge(value));
                } else {
                    cell.textContent = value || "N/A";
                }

                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            const viewButton = document.createElement("button");

            viewButton.className = "btn btn-sm btn-outline-primary";
            viewButton.textContent = "View";

            viewButton.addEventListener("click", () => {
                showBugDetails(bug);
            });

            actionCell.appendChild(viewButton);
            row.appendChild(actionCell);

            bugList.appendChild(row);
        });
    }

    // ==========================================
    // 17. BUG REPORT STATISTICS
    // ==========================================

    function updateBugStatistics() {

        const total = bugReports.length;

        const open = bugReports.filter(
            bug => bug.status === "OPEN"
        ).length;

        const critical = bugReports.filter(
            bug => bug.severity === "CRITICAL"
        ).length;

        const high = bugReports.filter(
            bug => bug.priority === "HIGH"
        ).length;

        document.getElementById("bug-total").textContent = total;
        document.getElementById("bug-open").textContent = open;
        document.getElementById("bug-critical").textContent = critical;
        document.getElementById("bug-high").textContent = high;

        const dashboardBugCount = document.getElementById("total-bugs");

        if (dashboardBugCount) {
            dashboardBugCount.textContent = total;
        }
    }

    // ==========================================
    // 18. BUG REPORT DETAILS
    // ==========================================


function showBugDetails(bug) {

    const details = document.getElementById("bug-details");

    if (!details || !bug) {
        return;
    }

    details.classList.remove("d-none");

    selectedBugId = bug.bugId;

    document.getElementById("bug-detail-status").textContent =
        bug.status || "UNKNOWN";

    document.getElementById("bug-detail-id").textContent =
        bug.bugId || "N/A";

    document.getElementById("bug-detail-title").textContent =
        bug.title || "N/A";

    document.getElementById("bug-detail-description").textContent =
        bug.description || "N/A";

    document.getElementById("bug-detail-test").textContent =
        bug.failedTestName || "N/A";

    document.getElementById("bug-detail-error").textContent =
        bug.errorDetails || "N/A";

    document.getElementById("bug-detail-website").textContent =
        bug.websiteUrl || "N/A";

    document.getElementById("bug-detail-execution").textContent =
        bug.executionId || "N/A";

    document.getElementById("bug-detail-priority").textContent =
        bug.priority || "N/A";

    document.getElementById("bug-detail-severity").textContent =
        bug.severity || "N/A";

    document.getElementById("bug-detail-type").textContent =
        bug.bugType || "N/A";

    // Display injected phase
    document.getElementById("bug-detail-phase").textContent =
        bug.injectedPhase || "Not Assigned";

    document.getElementById("bug-detail-browser").textContent =
        bug.browser || "N/A";

    document.getElementById("bug-detail-page").textContent =
        bug.pageUrl || "N/A";

    document.getElementById("bug-detail-date").textContent =
        formatDate(bug.reportedAt);

    // Screenshot evidence
    const screenshotContainer =
        document.getElementById("bug-screenshot-container");

    screenshotContainer.replaceChildren();

    if (bug.screenshotPath && bug.bugId) {

        const image = document.createElement("img");

        image.src = DevLensAPI.getBugScreenshotUrl(bug.bugId);
        image.alt = "Bug screenshot evidence";
        image.className = "img-fluid rounded border";
        image.style.maxHeight = "500px";

        image.onerror = () => {
            screenshotContainer.textContent =
                "Screenshot evidence is unavailable.";
        };

        screenshotContainer.appendChild(image);

    } else {

        screenshotContainer.textContent =
            "No screenshot evidence available.";
    }

    details.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

    // ==========================================
    // 19. BUG REPORT FILTERS AND ACTIONS
    // ==========================================



    document.getElementById("refresh-bugs-btn")
        ?.addEventListener("click", loadBugReports);

    document.getElementById("bug-search")
        ?.addEventListener("input", renderBugReports);

    document.getElementById("bug-status-filter")
        ?.addEventListener("change", renderBugReports);

    document.getElementById("bug-priority-filter")
        ?.addEventListener("change", renderBugReports);

    document.getElementById("clear-bug-filters-btn")
        ?.addEventListener("click", () => {

            document.getElementById("bug-search").value = "";
            document.getElementById("bug-status-filter").value = "";
            document.getElementById("bug-priority-filter").value = "";

            renderBugReports();
        });

    // ==========================================
    // 15. REFRESH EXECUTION HISTORY
    // ==========================================

    refreshExecutionsBtn?.addEventListener("click", () => {
        loadExecutions();
    });

    // ==========================================
    // 16. INITIAL DASHBOARD LOAD
    // ==========================================

    loadExecutions();

});
