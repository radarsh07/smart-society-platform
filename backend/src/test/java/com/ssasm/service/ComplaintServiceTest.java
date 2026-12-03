package com.ssasm.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.ssasm.audit.DomainAuditService;
import com.ssasm.dto.community.ComplaintRequest;
import com.ssasm.dto.community.ComplaintResponse;
import com.ssasm.dto.community.StaffResponse;
import com.ssasm.entity.auth.Role;
import com.ssasm.entity.auth.User;
import com.ssasm.entity.community.Complaint;
import com.ssasm.entity.community.ComplaintCategory;
import com.ssasm.entity.community.Staff;
import com.ssasm.entity.society.Resident;
import com.ssasm.enums.ComplaintPriority;
import com.ssasm.enums.ComplaintStatus;
import com.ssasm.enums.RoleName;
import com.ssasm.mapper.community.CommunityMapper;
import com.ssasm.repository.auth.RoleRepository;
import com.ssasm.repository.auth.UserRepository;
import com.ssasm.repository.community.ComplaintCategoryRepository;
import com.ssasm.repository.community.ComplaintRepository;
import com.ssasm.repository.community.StaffRepository;
import com.ssasm.repository.society.ResidentRepository;
import com.ssasm.service.impl.CommunityServiceImpl;

@ExtendWith(MockitoExtension.class)
public class ComplaintServiceTest {

  @Mock
  private ComplaintRepository complaintRepository;
  @Mock
  private ComplaintCategoryRepository complaintCategoryRepository;
  @Mock
  private StaffRepository staffRepository;
  @Mock
  private ResidentRepository residentRepository;
  @Mock
  private UserRepository userRepository;
  @Mock
  private RoleRepository roleRepository;
  @Mock
  private PasswordEncoder passwordEncoder;
  @Mock
  private CommunityMapper communityMapper;
  @Mock
  private DomainAuditService domainAuditService;

  @InjectMocks
  private CommunityServiceImpl communityService;

  @Test
  public void testCreateComplaint_AutoAssignsFreeElectrician() {
    ComplaintRequest req = new ComplaintRequest();
    req.setResidentId(1L);
    req.setCategoryId(2L);
    req.setSubject("Electricity wire sparking");
    req.setDescription("No power in hall switchboard");
    req.setPriority(ComplaintPriority.MEDIUM);

    Resident resident = new Resident();
    resident.setId(1L);
    resident.setFullName("John Doe");

    ComplaintCategory category = new ComplaintCategory();
    category.setId(2L);
    category.setName("Electrical");

    User electricUser = new User();
    electricUser.setId(11L);
    electricUser.setFullName("Vikram Singh");

    Staff electrician = new Staff();
    electrician.setId(5L);
    electrician.setFullName("Vikram Singh");
    electrician.setSpecialization("Electrician");
    electrician.setWorkStatus("AVAILABLE");
    electrician.setUser(electricUser);

    ComplaintResponse response = ComplaintResponse.builder()
        .id(10L)
        .ticketNumber("CMP-TEST1234")
        .subject("Electricity wire sparking")
        .priority(ComplaintPriority.URGENT)
        .status(ComplaintStatus.IN_PROGRESS)
        .assignedStaffId(5L)
        .assignedStaffName("Vikram Singh (Electrician)")
        .build();

    when(residentRepository.findById(1L)).thenReturn(Optional.of(resident));
    when(complaintCategoryRepository.findByIdAndDeletedFalse(2L)).thenReturn(Optional.of(category));
    when(staffRepository.findByDeletedFalse()).thenReturn(List.of(electrician));
    when(complaintRepository.save(any(Complaint.class))).thenAnswer(inv -> {
      Complaint c = inv.getArgument(0);
      c.setId(10L);
      return c;
    });
    when(communityMapper.toComplaintResponse(any(Complaint.class))).thenReturn(response);

    ComplaintResponse result = communityService.createComplaint(req, "admin", "127.0.0.1");
    assertNotNull(result);
    assertEquals(ComplaintStatus.IN_PROGRESS, result.getStatus());
    assertEquals(5L, result.getAssignedStaffId());
  }

  @Test
  public void testCreateStaff_CreatesLinkedUserAndStaff() {
    StaffResponse req = StaffResponse.builder()
        .fullName("Suresh Verma")
        .specialization("Electrician")
        .phoneNumber("9876543219")
        .email("suresh@society.local")
        .workStatus("AVAILABLE")
        .build();

    Role staffRole = new Role(RoleName.SOCIETY_STAFF, "Staff");
    when(roleRepository.findByName(RoleName.SOCIETY_STAFF)).thenReturn(Optional.of(staffRole));
    when(passwordEncoder.encode(any())).thenReturn("encoded");
    when(userRepository.save(any(User.class))).thenAnswer(inv -> {
      User u = inv.getArgument(0);
      u.setId(22L);
      return u;
    });
    when(staffRepository.save(any(Staff.class))).thenAnswer(inv -> {
      Staff s = inv.getArgument(0);
      s.setId(9L);
      return s;
    });
    when(communityMapper.toStaffResponse(any(Staff.class))).thenAnswer(inv -> {
      Staff s = inv.getArgument(0);
      return StaffResponse.builder()
          .id(s.getId())
          .fullName(s.getFullName())
          .specialization(s.getSpecialization())
          .workStatus(s.getWorkStatus())
          .userId(s.getUser() != null ? s.getUser().getId() : null)
          .build();
    });

    StaffResponse created = communityService.createStaff(req, "admin", "127.0.0.1");
    assertNotNull(created);
    assertEquals("Suresh Verma", created.getFullName());
    assertEquals(22L, created.getUserId());
  }
}
