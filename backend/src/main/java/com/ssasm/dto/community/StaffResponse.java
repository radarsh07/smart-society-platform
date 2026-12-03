package com.ssasm.dto.community;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffResponse {

  private Long id;
  private String fullName;
  private String specialization;
  private String phoneNumber;
  private String email;
  private String workStatus;
  private Long userId;
  private boolean active;
}
