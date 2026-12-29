
package com.careerpilot.api.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.careerpilot.api.entity.Resume;
import com.careerpilot.api.entity.User;
import com.careerpilot.api.repository.ResumeRepository;

@Service
public class ResumeService {

    private final ResumeRepository resumeRepository;
    private final UserService userService;
    private final Path uploadDirectory;

    public ResumeService(
            ResumeRepository resumeRepository,
            UserService userService,
            @Value("${app.resume.upload-dir}") String uploadDir) {

        this.resumeRepository = resumeRepository;
        this.userService = userService;
        this.uploadDirectory = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize();
    }

    @Transactional
    public Resume uploadResume(String email, MultipartFile file)
            throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a resume file");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException("File size must not exceed 10 MB");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException("Invalid filename");
        }

        String extension = originalName.substring(
                originalName.lastIndexOf('.') + 1
        ).toLowerCase();

        if (!extension.equals("pdf") && !extension.equals("docx")) {
            throw new IllegalArgumentException(
                    "Only PDF and DOCX files are allowed"
            );
        }

        try (InputStream input = file.getInputStream()) {
            byte[] signature = input.readNBytes(4);

            boolean validPdf = extension.equals("pdf")
                    && signature.length >= 4
                    && signature[0] == '%'
                    && signature[1] == 'P'
                    && signature[2] == 'D'
                    && signature[3] == 'F';

            boolean validDocx = extension.equals("docx")
                    && signature.length >= 4
                    && signature[0] == 'P'
                    && signature[1] == 'K';

            if (!validPdf && !validDocx) {
                throw new IllegalArgumentException(
                        "File content does not match the selected file type"
                );
            }
        }

        User user = userService.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Files.createDirectories(uploadDirectory);

        String storedName = UUID.randomUUID() + "." + extension;
        Path destination = uploadDirectory.resolve(storedName).normalize();

        if (!destination.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException("Invalid file path");
        }

        Files.copy(file.getInputStream(), destination);

        try {
            Resume resume = new Resume();
            resume.setUser(user);
            resume.setOriginalFileName(Paths.get(originalName)
                    .getFileName().toString());
            resume.setStoredFileName(storedName);
            resume.setFileType(extension.toUpperCase());
            resume.setFileSize(file.getSize());
            resume.setFilePath(destination.toString());

            return resumeRepository.save(resume);

        } catch (RuntimeException exception) {
            Files.deleteIfExists(destination);
            throw exception;
        }
    }

    public List<Resume> getMyResumes(String email) {

        User user = userService.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return resumeRepository.findByUserOrderByUploadedAtDesc(user);
    }
    public Resume getResumeByIdForUser(Long resumeId, String email) {

    User user = userService.findByEmail(email)
            .orElseThrow(() -> new IllegalArgumentException("User not found"));

    return resumeRepository.findByIdAndUser(resumeId, user)
            .orElseThrow(() -> new IllegalArgumentException(
                    "Resume not found or access denied"
            ));
}
}
