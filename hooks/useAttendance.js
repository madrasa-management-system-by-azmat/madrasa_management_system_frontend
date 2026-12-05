"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getDailyStudentAttendance,
  getDailyStaffAttendance,
  appendManualAttendanceEvents,
  getStudentAttendance,
  getStudentAttendanceReport,
  saveStudentAttendance,
  getAttendanceAlerts,
  getAttendanceAlertRules,
  updateAttendanceAlertRules,
  refreshAttendanceAlerts,
  updateAttendanceAlertStatus,
} from "@/lib/api/attendance";

export function useDailyStudentAttendance(params, enabled = true) {
  const active = Boolean(enabled && params.date_from && params.date_to);
  const query = useQuery({
    queryKey: ["student-attendance-daily", params],
    queryFn: () => getDailyStudentAttendance(params),
    enabled: active,
    refetchInterval: 15000,
    refetchOnWindowFocus: "always",
  });
  const { refetch } = query;
  useEffect(() => {
    if (!active) return;
    const refresh = () => {
      refetch();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [active, refetch]);
  return query;
}

export function useDailyStaffAttendance(params, enabled = true) {
  const active = Boolean(enabled && params.date_from && params.date_to);
  const query = useQuery({
    queryKey: ["staff-attendance-daily", params],
    queryFn: () => getDailyStaffAttendance(params),
    enabled: active,
    refetchInterval: 15000,
    refetchOnWindowFocus: "always",
  });
  const { refetch } = query;
  useEffect(() => {
    if (!active) return;
    const refresh = () => {
      refetch();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [active, refetch]);
  return query;
}

export function useAppendManualAttendanceEvents() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: appendManualAttendanceEvents,
    // A failed/uncertain write may have committed; always reload before retrying.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["student-attendance-daily"],
        }),
        queryClient.invalidateQueries({ queryKey: ["student-attendance"] }),
        queryClient.invalidateQueries({
          queryKey: ["student-attendance-report"],
        }),
      ]),
  });
}

export function useStudentAttendance(date, academicClass) {
  return useQuery({
    queryKey: ["student-attendance", date, academicClass],
    queryFn: () => getStudentAttendance({ date, academicClass }),
    enabled: Boolean(date && academicClass),
  });
}

export function useSaveStudentAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveStudentAttendance,
    onSuccess: (_data, records) => {
      queryClient.invalidateQueries({ queryKey: ["student-attendance-daily"] });
      queryClient.invalidateQueries({
        queryKey: ["student-attendance-report"],
      });
      const first = records[0];
      if (first)
        queryClient.invalidateQueries({
          queryKey: ["student-attendance", first.date],
        });
    },
  });
}

export function useStudentAttendanceReport(
  academicClass,
  period,
  endDate,
  enabled,
) {
  return useQuery({
    queryKey: ["student-attendance-report", academicClass, period, endDate],
    queryFn: () =>
      getStudentAttendanceReport({ academicClass, period, endDate }),
    enabled: Boolean(enabled && academicClass && endDate),
  });
}

export function useAttendanceAlerts(params = {}) {
  return useQuery({
    queryKey: ["attendance-alerts", params],
    queryFn: () => getAttendanceAlerts(params),
  });
}

export function useAttendanceAlertRules() {
  return useQuery({
    queryKey: ["attendance-alert-rules"],
    queryFn: getAttendanceAlertRules,
  });
}

export function useUpdateAttendanceAlertRules() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAttendanceAlertRules,
    onSuccess: (data) =>
      queryClient.setQueryData(["attendance-alert-rules"], data),
  });
}

export function useRefreshAttendanceAlerts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: refreshAttendanceAlerts,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["attendance-alerts"] }),
  });
}

export function useUpdateAttendanceAlertStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAttendanceAlertStatus,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["attendance-alerts"] }),
  });
}
