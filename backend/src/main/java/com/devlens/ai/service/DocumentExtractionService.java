
package com.devlens.ai.service;

import org.apache.tika.Tika;
import org.apache.tika.exception.TikaException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Set;

@Service
public class DocumentExtractionService {

    private static final int MAX_FILE_SIZE = 10 * 1024 * 1024;
    private static final int MAX_FILES = 5;
    private static final int MAX_EXTRACTED_CHARACTERS = 100_000;

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf", "docx", "txt", "csv", "xlsx"
    );

    private final Tika tika = new Tika();

    public String extractText(MultipartFile file) {

        validateFile(file);

        try {
            String extractedText = tika.parseToString(file.getInputStream());

            if (extractedText == null || extractedText.isBlank()) {
                throw new IllegalArgumentException(
                        "No readable text found in file: " + file.getOriginalFilename()
                );
            }

            if (extractedText.length() > MAX_EXTRACTED_CHARACTERS) {
                extractedText = extractedText.substring(
                        0, MAX_EXTRACTED_CHARACTERS
                );
            }

            return extractedText.trim();

       } catch (IOException | TikaException exception) {
            throw new IllegalArgumentException(
                    "Unable to read document: " + file.getOriginalFilename(),
                    exception
            );
        }
    }

    public String extractMultipleDocuments(MultipartFile[] files) {

        if (files == null || files.length == 0) {
            throw new IllegalArgumentException(
                    "Please upload at least one requirement document."
            );
        }

        if (files.length > MAX_FILES) {
            throw new IllegalArgumentException(
                    "Maximum 5 documents are allowed."
            );
        }

        StringBuilder combinedText = new StringBuilder();

        for (MultipartFile file : files) {

            String extractedText = extractText(file);

            combinedText.append("\n\n")
                    .append("========== DOCUMENT: ")
                    .append(file.getOriginalFilename())
                    .append(" ==========\n\n")
                    .append(extractedText);
        }

        if (combinedText.length() > MAX_EXTRACTED_CHARACTERS) {
            throw new IllegalArgumentException(
                    "Combined document content is too large. Please reduce the document size."
            );
        }

        return combinedText.toString().trim();
    }

    private void validateFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file is empty.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "File exceeds the 10 MB limit: " + file.getOriginalFilename()
            );
        }

        String filename = file.getOriginalFilename();

        if (filename == null || !filename.contains(".")) {
            throw new IllegalArgumentException("Invalid file name.");
        }

        String extension = filename.substring(
                filename.lastIndexOf('.') + 1
        ).toLowerCase(Locale.ROOT);

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "Unsupported file format: " + extension
            );
        }
    }
}
