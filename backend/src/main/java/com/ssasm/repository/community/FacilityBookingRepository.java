package com.ssasm.repository.community;

import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.ssasm.entity.community.FacilityBooking;
import com.ssasm.repository.BaseRepository;

@Repository
public interface FacilityBookingRepository extends BaseRepository<FacilityBooking, Long> {

  Page<FacilityBooking> findByDeletedFalse(Pageable pageable);

  @Query("SELECT b FROM FacilityBooking b WHERE b.deleted = false "
      + "AND (b.status IS NULL OR UPPER(b.status) <> 'CANCELLED') "
      + "AND b.endTime > :now AND b.endTime > b.startTime")
  Page<FacilityBooking> findActiveUpcoming(@Param("now") LocalDateTime now, Pageable pageable);

  @Query("SELECT COUNT(b) FROM FacilityBooking b WHERE b.deleted = false "
      + "AND (b.status IS NULL OR UPPER(b.status) <> 'CANCELLED') "
      + "AND b.endTime > :now AND b.endTime > b.startTime")
  long countActiveUpcoming(@Param("now") LocalDateTime now);

  @Query("SELECT COUNT(b) > 0 FROM FacilityBooking b WHERE b.deleted = false "
      + "AND b.facility.id = :facilityId "
      + "AND (b.status IS NULL OR UPPER(b.status) <> 'CANCELLED') "
      + "AND b.endTime > b.startTime "
      + "AND b.startTime < :endTime AND b.endTime > :startTime")
  boolean existsOverlappingBooking(
      @Param("facilityId") Long facilityId,
      @Param("startTime") LocalDateTime startTime,
      @Param("endTime") LocalDateTime endTime);
}
