package com.ssasm.repository.community;

import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import com.ssasm.entity.community.Complaint;
import com.ssasm.enums.ComplaintStatus;
import com.ssasm.repository.BaseRepository;

@Repository
public interface ComplaintRepository extends BaseRepository<Complaint, Long> {

  Page<Complaint> findByDeletedFalse(Pageable pageable);

  long countByStatusInAndDeletedFalse(Collection<ComplaintStatus> statuses);

  long countByAssignedStaffIdAndStatusInAndDeletedFalse(Long assignedStaffId, Collection<ComplaintStatus> statuses);

  List<Complaint> findByDeletedFalseAndAssignedStaffIsNullAndStatusIn(Collection<ComplaintStatus> statuses);
}
