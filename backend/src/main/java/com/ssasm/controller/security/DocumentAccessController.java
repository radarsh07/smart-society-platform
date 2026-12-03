package com.ssasm.controller.security;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.ssasm.dto.security.DocumentAccessRequestResponse;
import com.ssasm.entity.security.DocumentAccessRequest;
import com.ssasm.entity.society.Resident;
import com.ssasm.exception.ResourceNotFoundException;
import com.ssasm.repository.security.DocumentAccessRequestRepository;
import com.ssasm.repository.society.ResidentRepository;
import com.ssasm.response.ApiResponse;
import com.ssasm.security.UserPrincipal;
import com.ssasm.util.ResponseUtil;

@RestController
@RequestMapping("/api/document-access")
public class DocumentAccessController {

  private final DocumentAccessRequestRepository requestRepository;
  private final ResidentRepository residentRepository;

  public DocumentAccessController(
      DocumentAccessRequestRepository requestRepository,
      ResidentRepository residentRepository) {
    this.requestRepository = requestRepository;
    this.residentRepository = residentRepository;
  }

  @PostMapping("/request/{residentId}")
  @PreAuthorize("hasAnyAuthority('ROLE_SOCIETY_ADMIN', 'ROLE_SECURITY_GUARD')")
  @Transactional
  public ResponseEntity<ApiResponse<DocumentAccessRequestResponse>> requestAccess(
      @PathVariable Long residentId,
      @RequestParam String documentType,
      @AuthenticationPrincipal UserPrincipal principal) {
    Resident resident = residentRepository.findById(residentId)
        .filter(r -> !r.isDeleted())
        .orElseThrow(() -> new ResourceNotFoundException("Resident not found"));

    DocumentAccessRequest req = new DocumentAccessRequest();
    req.setResident(resident);
    req.setRequestedBy(principal != null ? principal.getUsername() : "admin");
    req.setDocumentType(documentType);
    req.setStatus("PENDING");
    req.setCreatedBy(principal != null ? principal.getUsername() : "admin");
    req.setUpdatedBy(principal != null ? principal.getUsername() : "admin");

    DocumentAccessRequest saved = requestRepository.save(req);
    return ResponseEntity.ok(ResponseUtil.success("Document access request sent to resident", toResponse(saved)));
  }

  @PutMapping("/{id}/respond")
  @PreAuthorize("hasAnyAuthority('ROLE_SOCIETY_ADMIN', 'ROLE_RESIDENT')")
  @Transactional
  public ResponseEntity<ApiResponse<DocumentAccessRequestResponse>> respondToAccessRequest(
      @PathVariable Long id,
      @RequestParam boolean approve) {
    DocumentAccessRequest req = requestRepository.findById(id)
        .filter(r -> !r.isDeleted())
        .orElseThrow(() -> new ResourceNotFoundException("Request not found"));

    if (approve) {
      req.setStatus("APPROVED");
      req.setTemporaryToken("DOC_TEMP_TOKEN_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
      req.setExpiresAt(LocalDateTime.now().plusHours(24));
    } else {
      req.setStatus("REJECTED");
    }

    DocumentAccessRequest saved = requestRepository.save(req);
    return ResponseEntity.ok(ResponseUtil.success("Response recorded", toResponse(saved)));
  }

  @GetMapping
  @PreAuthorize("hasAnyAuthority('ROLE_SOCIETY_ADMIN', 'ROLE_RESIDENT', 'ROLE_SECURITY_GUARD')")
  @Transactional(readOnly = true)
  public ResponseEntity<ApiResponse<List<DocumentAccessRequestResponse>>> listRequests(
      @AuthenticationPrincipal UserPrincipal principal) {
    String username = principal != null ? principal.getUsername() : "admin";
    List<DocumentAccessRequestResponse> items = requestRepository.findByRequestedByAndDeletedFalse(username)
        .stream()
        .map(this::toResponse)
        .toList();
    return ResponseEntity.ok(ResponseUtil.success("Document access requests fetched", items));
  }

  private DocumentAccessRequestResponse toResponse(DocumentAccessRequest req) {
    Resident res = req.getResident();
    return DocumentAccessRequestResponse.builder()
        .id(req.getId())
        .residentId(res != null ? res.getId() : null)
        .residentName(res != null ? res.getFullName() : null)
        .requestedBy(req.getRequestedBy())
        .documentType(req.getDocumentType())
        .status(req.getStatus())
        .temporaryToken(req.getTemporaryToken())
        .expiresAt(req.getExpiresAt())
        .createdAt(req.getCreatedAt())
        .build();
  }
}
