# Attendance movements UI

- Read access requires `attendance.view` or `attendance.manage`; all writes require `attendance.manage`.
- The daily screen uses `student-attendance/daily/` with 25 rows per page, optional class filter, and matching `date_from`/`date_to`. It never downloads all students or defaults unmarked rows to present.
- Daily data refreshes every 15 seconds while visible and on focus. The existing session-only authentication transfer to the new scanner tab is preserved.
- Classes are queried only with `academics.view` or `academics.manage`. Without this access, the daily screen still shows the all-class roster; the existing class-specific period report cannot be generated until a class can be selected.
- Four movements are entry, exit, entry, exit. Existing event times are readonly. Manual times start blank; only a contiguous prefix of newly supplied times is sent with `expected_count` and a required reason to `student-attendance/manual-events/`.
- Chronological validation is performed locally; the backend remains authoritative for institution timezone, future times, conflicts, authorization, and concurrent writes. A 409 or uncertain network/server write blocks resubmission until the operator closes the dialog and reopens the refreshed row.
- Daily status is a separate, explicit one-student `bulk-save/` operation. The UI disables status changes on days with movements to avoid contradictory marks; concurrent conflicts must also be rejected by the backend.
- Period reports retain their summary and paginate `report.movements` locally (25 rows), so the register uses exactly the generated report's class/date range. Print and CSV include all returned rows, not only the visible page. The server's 10,000-row limit is surfaced; use a shorter period when reached.
- Print opens `about:blank` synchronously, embeds the logo, escapes all values, uses light-only standalone HTML, and waits for image/font readiness before the native print dialog. Logo embedding requires a fetchable/CORS-enabled media URL; failures are shown rather than printing a broken image.
- CSV quotes all cells and neutralizes leading spreadsheet formula characters. It includes event sources and timezone.
- Times use the response timezone; `Asia/Karachi` (the documented deployment timezone) is the fallback. Duration comes from backend `completed_minutes`, never an estimate for an open entry. Location is explicitly the last recorded movement, not a live location assertion for historical days.

No camera integration or offline write queue is added. Scanner implementation and backend validation are maintained separately. Builds and tests are intentionally left to the coordinating agent.
