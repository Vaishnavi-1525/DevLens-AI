
package com.devlens.ai.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.io.File;
import java.io.FileInputStream;

import static org.junit.jupiter.api.Assertions.*;

class DocumentExtractionServiceTest {

    private final DocumentExtractionService service =
            new DocumentExtractionService();

    private final String[] paths = {
        "D:/DevLens-AI/documents/01_Functional_Requirements.txt",
        "D:/DevLens-AI/documents/02_Business_Rules.txt",
        "D:/DevLens-AI/documents/03_User_Stories_and_Acceptance_Criteria.txt",
        "D:/DevLens-AI/documents/Functional Requirements.docx"
    };

    @Test
    void shouldExtractAllFourDocuments() throws Exception {

        MockMultipartFile[] files =
                new MockMultipartFile[paths.length];

        System.out.println("\n========== INDIVIDUAL EXTRACTION ==========");

        for (int i = 0; i < paths.length; i++) {

            File source = new File(paths[i]);

            assertTrue(source.exists(),
                    "File not found: " + source.getName());

            try (FileInputStream input =
                         new FileInputStream(source)) {

                files[i] = new MockMultipartFile(
                        "files",
                        source.getName(),
                        "application/octet-stream",
                        input
                );
            }

            String extracted = service.extractText(files[i]);

            assertNotNull(extracted);
            assertFalse(extracted.isBlank());

            System.out.println(
                    "PASS: " + source.getName()
                    + " | Characters: " + extracted.length()
            );
        }

        System.out.println("\n========== MULTI-DOCUMENT EXTRACTION ==========");

        String combined =
                service.extractMultipleDocuments(files);

        assertNotNull(combined);
        assertFalse(combined.isBlank());

        for (String path : paths) {

            String filename = new File(path).getName();

            assertTrue(combined.contains(filename),
                    "Missing document: " + filename);

            System.out.println("FOUND: " + filename);
        }

        System.out.println(
                "Combined characters: " + combined.length()
        );

        System.out.println(
                "\nFINAL RESULT: ALL EXTRACTION TESTS PASSED"
        );
    }
}
