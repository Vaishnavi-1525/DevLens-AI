
package com.devlens.ai.controller;

import com.devlens.ai.dto.ApiResponse;
import com.devlens.ai.dto.TestPlanResponse;
import com.devlens.ai.dto.TestRequest;
import com.devlens.ai.service.TestPlanService;
import com.devlens.ai.service.DocumentExtractionService;

import jakarta.validation.Valid;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/tests")
public class TestPlanController {

    private final TestPlanService testPlanService;
    private final DocumentExtractionService documentExtractionService;

    public TestPlanController(
            TestPlanService testPlanService,
            DocumentExtractionService documentExtractionService) {

        this.testPlanService = testPlanService;
        this.documentExtractionService = documentExtractionService;
    }

    // Existing JSON endpoint - preserved
    @PostMapping("/plan")
    public ApiResponse<TestPlanResponse> generateTestPlan(
            @Valid @RequestBody TestRequest request) {

        TestPlanResponse response =
                testPlanService.generatePlan(request);

        return new ApiResponse<>(
                true,
                "Test plan generated successfully",
                response
        );
    }

    // New multipart endpoint for multiple requirement documents
    @PostMapping(
            value = "/plan-with-documents",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ApiResponse<TestPlanResponse> generateTestPlanWithDocuments(
            @RequestParam("websiteUrl") String websiteUrl,
            @RequestParam("instruction") String instruction,
            @RequestParam("files") MultipartFile[] files) {

        String combinedDocumentText =
                documentExtractionService.extractMultipleDocuments(files);

        TestPlanResponse response =
                testPlanService.generatePlanFromDocuments(
                        websiteUrl,
                        instruction,
                        combinedDocumentText
                );

        return new ApiResponse<>(
                true,
                "Document-based test plan generated successfully",
                response
        );
    }
}
