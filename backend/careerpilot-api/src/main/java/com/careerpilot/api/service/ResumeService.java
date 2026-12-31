package com.careerpilot.api.service;

import java.io.IOException;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.careerpilot.api.entity.Resume;
import com.careerpilot.api.entity.User;
import com.careerpilot.api.exception.ResourceNotFoundException;
import com.careerpilot.api.repository.ResumeRepository;

@Service
public class ResumeService {

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;

    private final ResumeRepository resumeRepository;
    private final UserService userService;

    public ResumeService(
            ResumeRepository resumeRepository,
            UserService userService) {

        this.resumeRepository = resumeRepository;
        this.userService = userService;
    }

    @Transactional
    public Resume uploadResume(String email, MultipartFile file)
            throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a resume file.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size must not exceed 10 MB.");
        }

        String originalName = file.getOriginalFilename();
        if (originalName == null || originalName.isBlank() || !originalName.contains(".")) {
            throw new IllegalArgumentException("Only PDF and DOCX files are allowed.");
        }

        String safeFileName = Paths.get(originalName).getFileName().toString();
        String extension = safeFileName.substring(
                safeFileName.lastIndexOf('.') + 1
        ).toLowerCase();

        if (!extension.equals("pdf") && !extension.equals("docx")) {
            throw new IllegalArgumentException("Only PDF and DOCX files are allowed.");
        }

        byte[] fileBytes = file.getBytes();
        if (fileBytes.length == 0) {
            throw new IllegalArgumentException("The uploaded file is empty.");
        }

        boolean validPdf = extension.equals("pdf")
                && fileBytes.length >= 4
                && fileBytes[0] == '%'
                && fileBytes[1] == 'P'
                && fileBytes[2] == 'D'
                && fileBytes[3] == 'F';

        boolean validDocx = extension.equals("docx")
                && fileBytes.length >= 4
                && fileBytes[0] == 'P'
                && fileBytes[1] == 'K';

        if (!validPdf && !validDocx) {
            throw new IllegalArgumentException(
                    "File content does not match the selected file type."
            );
        }

        User user = userService.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Resume resume = new Resume();
        resume.setUser(user);
        resume.setOriginalFileName(safeFileName);
        resume.setStoredFileName(UUID.randomUUID() + "." + extension);
        resume.setFileType(extension.toUpperCase());
        resume.setFileSize((long) fileBytes.length);
        resume.setFileData(fileBytes);
        resume.setFilePath(null);

        return resumeRepository.save(resume);
    }

    @Transactional(readOnly = true)
    public List<Resume> getMyResumes(String email) {
        User user = userService.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        return resumeRepository.findByUserOrderByUploadedAtDesc(user);
    }

    @Transactional(readOnly = true)
    public Resume getResumeByIdForUser(Long resumeId, String email) {
        User user = userService.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        return resumeRepository.findByIdAndUser(resumeId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found."));
    }

    @Transactional
    public void deleteResume(Long resumeId, String email) {
        Resume resume = getResumeByIdForUser(resumeId, email);
        resumeRepository.delete(resume);
    }
}
