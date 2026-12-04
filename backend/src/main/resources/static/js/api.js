
const API_BASE_URL = "/api";

const DevLensAPI = {

    // Generate a test plan
    async generateTestPlan(websiteUrl, instruction) {

        const response = await fetch(`${API_BASE_URL}/tests/plan`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                websiteUrl,
                instruction
            })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => null);

            throw new Error(
                error?.message || `Test plan request failed (${response.status})`
            );
        }

        return await response.json();
    },
	    // Generate a test plan using multiple requirement documents
    async generateTestPlanWithDocuments(websiteUrl, instruction, files) {

        const formData = new FormData();

        formData.append("websiteUrl", websiteUrl);
        formData.append("instruction", instruction);

        Array.from(files).forEach(file => {
            formData.append("files", file);
        });

        const response = await fetch(
            `${API_BASE_URL}/tests/plan-with-documents`,
            {
                method: "POST",
                body: formData
            }
        );

        if (!response.ok) {
            const error = await response.json().catch(() => null);

            throw new Error(
                error?.message ||
                `Document-based test plan request failed (${response.status})`
            );
        }

        return await response.json();
    },

    // Create an execution request
    // Create an execution request using approved test cases
async createExecution(websiteUrl, approvedTestCases) {

    const approvedSteps = approvedTestCases.map(
        testCase => `${testCase.id} - ${testCase.name}`
    );

    const response = await fetch(`${API_BASE_URL}/executions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            websiteUrl,
            approvedSteps,
            approvedTestCases
        })
    });

    if (!response.ok) {
        const error = await response.json().catch(() => null);

        throw new Error(
            error?.message || `Execution request failed (${response.status})`
        );
    }

    return await response.json();},

    // Retrieve all executions
    async getAllExecutions() {

        const response = await fetch(`${API_BASE_URL}/executions`);

        if (!response.ok) {
            throw new Error(`Unable to retrieve executions (${response.status})`);
        }

        return await response.json();
    },

    // Retrieve one execution by ID
    async getExecution(executionId) {

        const response = await fetch(
            `${API_BASE_URL}/executions/${encodeURIComponent(executionId)}`
        );

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error("Execution not found.");
            }

            throw new Error(`Unable to retrieve execution (${response.status})`);
        }

        return await response.json();
    },

    // Retrieve all bug reports
    async getAllBugReports() {

        const response = await fetch(`${API_BASE_URL}/bugs`);

        if (!response.ok) {
            throw new Error(`Unable to retrieve bug reports (${response.status})`);
        }

        return await response.json();
    },

    // Retrieve one bug report
    async getBugReport(bugId) {

        const response = await fetch(
            `${API_BASE_URL}/bugs/${encodeURIComponent(bugId)}`
        );

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error("Bug report not found.");
            }

            throw new Error(`Unable to retrieve bug report (${response.status})`);
        }

        return await response.json();
    },

    // Update bug injected phase
    async updateBugInjectedPhase(bugId, injectedPhase) {

        const response = await fetch(
            `${API_BASE_URL}/bugs/${encodeURIComponent(bugId)}/injected-phase`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    injectedPhase
                })
            }
        );

        if (!response.ok) {
            const errorMessage = await response.text();

            throw new Error(
                errorMessage || `Unable to update bug phase (${response.status})`
            );
        }

        return await response.json();
    },

    // Get screenshot evidence URL
getBugScreenshotUrl(bugId) {
    return `${API_BASE_URL}/bugs/${encodeURIComponent(bugId)}/screenshot`;
},

// Get trace evidence URL
getBugTraceUrl(bugId) {
    return `${API_BASE_URL}/bugs/${encodeURIComponent(bugId)}/trace`;
}

};
