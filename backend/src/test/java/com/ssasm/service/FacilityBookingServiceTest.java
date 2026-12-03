package com.ssasm.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.ssasm.audit.DomainAuditService;
import com.ssasm.dto.community.FacilityBookingRequest;
import com.ssasm.dto.community.FacilityBookingResponse;
import com.ssasm.entity.community.Facility;
import com.ssasm.entity.community.FacilityBooking;
import com.ssasm.entity.society.Resident;
import com.ssasm.exception.BadRequestException;
import com.ssasm.mapper.community.CommunityMapper;
import com.ssasm.repository.community.FacilityBookingRepository;
import com.ssasm.repository.community.FacilityRepository;
import com.ssasm.repository.society.ResidentRepository;
import com.ssasm.service.impl.CommunityServiceImpl;

@ExtendWith(MockitoExtension.class)
public class FacilityBookingServiceTest {

  @Mock
  private FacilityRepository facilityRepository;
  @Mock
  private FacilityBookingRepository facilityBookingRepository;
  @Mock
  private ResidentRepository residentRepository;
  @Mock
  private CommunityMapper communityMapper;
  @Mock
  private DomainAuditService domainAuditService;

  @InjectMocks
  private CommunityServiceImpl communityService;

  @Test
  public void testCreateFacilityBooking_SuccessWholeHours() {
    LocalDateTime start = LocalDateTime.now(ZoneOffset.UTC).plusHours(2).withMinute(0).withSecond(0).withNano(0);
    LocalDateTime end = start.plusHours(2);

    FacilityBookingRequest req = new FacilityBookingRequest();
    req.setFacilityId(1L);
    req.setResidentId(1L);
    req.setStartTime(start);
    req.setEndTime(end);

    Resident resident = new Resident();
    resident.setId(1L);
    resident.setFullName("Tejas");

    Facility facility = new Facility();
    facility.setId(1L);
    facility.setName("Clubhouse");

    FacilityBookingResponse mapped = FacilityBookingResponse.builder()
        .id(100L)
        .facilityId(1L)
        .facilityName("Clubhouse")
        .residentId(1L)
        .residentName("Tejas")
        .startTime(start)
        .endTime(end)
        .status("CONFIRMED")
        .build();

    when(residentRepository.findByUserUsernameIgnoreCaseAndDeletedFalse("tejas")).thenReturn(Optional.of(resident));
    when(facilityRepository.findById(1L)).thenReturn(Optional.of(facility));
    when(facilityBookingRepository.existsOverlappingBooking(1L, start, end)).thenReturn(false);
    when(facilityBookingRepository.save(any(FacilityBooking.class))).thenAnswer(inv -> {
      FacilityBooking b = inv.getArgument(0);
      b.setId(100L);
      return b;
    });
    when(communityMapper.toFacilityBookingResponse(any(FacilityBooking.class))).thenReturn(mapped);

    FacilityBookingResponse res = communityService.createFacilityBooking(req, "tejas", "127.0.0.1");
    assertNotNull(res);
    assertEquals("CONFIRMED", res.getStatus());
  }

  @Test
  public void testCreateFacilityBooking_RejectsOverlap() {
    LocalDateTime start = LocalDateTime.now(ZoneOffset.UTC).plusHours(2).withMinute(0).withSecond(0).withNano(0);
    LocalDateTime end = start.plusHours(1);

    FacilityBookingRequest req = new FacilityBookingRequest();
    req.setFacilityId(1L);
    req.setResidentId(1L);
    req.setStartTime(start);
    req.setEndTime(end);

    Resident resident = new Resident();
    resident.setId(1L);
    Facility facility = new Facility();
    facility.setId(1L);
    facility.setName("Clubhouse");

    when(residentRepository.findByUserUsernameIgnoreCaseAndDeletedFalse("abhishek")).thenReturn(Optional.of(resident));
    when(facilityRepository.findById(1L)).thenReturn(Optional.of(facility));
    when(facilityBookingRepository.existsOverlappingBooking(1L, start, end)).thenReturn(true);

    assertThrows(BadRequestException.class, () ->
        communityService.createFacilityBooking(req, "abhishek", "127.0.0.1"));
  }

  @Test
  public void testCreateFacilityBooking_RejectsMinutesAndPastSlots() {
    LocalDateTime start = LocalDateTime.now(ZoneOffset.UTC).plusHours(2);
    FacilityBookingRequest halfHourReq = new FacilityBookingRequest();
    halfHourReq.setFacilityId(1L);
    halfHourReq.setResidentId(1L);
    halfHourReq.setStartTime(start);
    halfHourReq.setEndTime(start.plusMinutes(90));

    assertThrows(BadRequestException.class, () ->
        communityService.createFacilityBooking(halfHourReq, "tejas", "127.0.0.1"));

    FacilityBookingRequest pastReq = new FacilityBookingRequest();
    pastReq.setFacilityId(1L);
    pastReq.setResidentId(1L);
    pastReq.setStartTime(LocalDateTime.now(ZoneOffset.UTC).minusHours(3));
    pastReq.setEndTime(LocalDateTime.now(ZoneOffset.UTC).minusHours(2));

    assertThrows(BadRequestException.class, () ->
        communityService.createFacilityBooking(pastReq, "tejas", "127.0.0.1"));
  }
}
