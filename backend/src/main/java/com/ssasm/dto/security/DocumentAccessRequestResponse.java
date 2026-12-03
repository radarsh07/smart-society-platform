package com.ssasm.dto.security;

import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DocumentAccessRequestResponse {

  private Long id;
  private Long residentId;
  private String residentName;
  private String requestedBy;
  private String documentType;
  private String status;
  private String temporaryToken;
  private LocalDateTime expiresAt;
  private LocalDateTime createdAt;
}
