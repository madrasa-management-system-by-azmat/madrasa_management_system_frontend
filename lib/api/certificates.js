import apiClient from "@/lib/apiClient";
import axios from "axios";
import { API_BASE_URL } from "@/lib/apiClient";

const results = (r) => (Array.isArray(r.data) ? r.data : r.data.results);

export const getCertificateTemplates = (search = "") =>
  apiClient
    .get("certificates/templates/", {
      params: search.trim() ? { search: search.trim() } : {},
    })
    .then(results);

export const createCertificateTemplate = (data) =>
  apiClient.post("certificates/templates/", data).then((r) => r.data);

export const updateCertificateTemplate = (id, data) =>
  apiClient.patch(`certificates/templates/${id}/`, data).then((r) => r.data);

export const deleteCertificateTemplate = (id) =>
  apiClient.delete(`certificates/templates/${id}/`).then((r) => r.data);

export const getCertificateDashboard = () =>
  apiClient.get("certificates/dashboard/").then((r) => r.data);

export const getCertificates = (search = "") =>
  apiClient
    .get("certificates/records/", {
      params: search.trim() ? { search: search.trim() } : {},
    })
    .then(results);

export const createCertificate = (d) =>
  apiClient.post("certificates/records/", d).then((r) => r.data);

export const getOrCreateIssuedStudentCertificate = async ({
  student,
  certificateType,
  title,
  body,
  gender,
}) => {
  const effectiveGender = gender || student?.gender || "male";
  const sourceFingerprint = `student:${student.id}:${certificateType}:${effectiveGender}:print-v2`;
  const certificates = await apiClient
    .get("certificates/records/", {
      params: { source_fingerprint: sourceFingerprint },
    })
    .then(results);
  let certificate = certificates.find((item) => item.status === "issued");
  if (certificate) return certificate;
  certificate = certificates.find((item) => item.status === "approved");
  if (certificate)
    return certificateAction({ id: certificate.id, action: "issue" });
  certificate = certificates.find((item) => item.status === "draft");
  if (certificate) {
    certificate = await certificateAction({
      id: certificate.id,
      action: "approve",
    });
    return certificateAction({ id: certificate.id, action: "issue" });
  }
  certificate = await createCertificate({
    certificate_type: certificateType,
    recipient_kind: "student",
    student: student.id,
    recipient_name_snapshot: student.full_name,
    recipient_identifier_snapshot: student.registration_number,
    title,
    body_snapshot: body,
    credential_snapshot: {
      class_name: student.class_name || "",
      guardian_name: student.guardian_name || "",
      date_of_birth: student.date_of_birth || "",
      gender: effectiveGender,
    },
    source_type: "student_certificate_print",
    source_object_id: student.id,
    source_fingerprint: sourceFingerprint,
  });
  certificate = await certificateAction({
    id: certificate.id,
    action: "approve",
  });
  return certificateAction({ id: certificate.id, action: "issue" });
};

export const getCustomCertificates = (search = "") =>
  apiClient
    .get("certificates/records/", {
      params: {
        certificate_type: "manual",
        ...(search.trim() ? { search: search.trim() } : {}),
      },
    })
    .then(results);

export const createAndIssueCustomCertificate = async ({
  title,
  subtitle = "",
  recipientName,
  guardianName = "",
  recipientIdentifier = "",
  body,
  grade = "ممتاز",
  issueDate = "",
  signatures = [],
  dua = "",
}) => {
  const sourceFingerprint = `custom:${Date.now()}:${Math.random().toString(36).substring(2, 8)}`;
  let certificate = await createCertificate({
    certificate_type: "manual",
    recipient_kind: "external",
    recipient_name_snapshot: recipientName || "صاحبِ سند",
    recipient_identifier_snapshot: recipientIdentifier || "MANUAL",
    title: title || "شَهَادَةُ تَقْدِيرٍ",
    body_snapshot: body,
    credential_snapshot: {
      subtitle: subtitle || "",
      guardian_name: guardianName || "",
      grade: grade || "ممتاز",
      issue_date:
        issueDate || new Intl.DateTimeFormat("en-CA").format(new Date()),
      signatures: signatures || [],
      dua: dua || "",
    },
    source_type: "custom_certificate_studio",
    source_fingerprint: sourceFingerprint,
  });
  certificate = await certificateAction({
    id: certificate.id,
    action: "approve",
  });
  return certificateAction({ id: certificate.id, action: "issue" });
};

export const certificateAction = ({ id, action, data = {} }) =>
  apiClient
    .post(`certificates/records/${id}/${action}/`, data)
    .then((r) => r.data);

export const verifyPublicCertificate = (id) =>
  axios
    .get(`${API_BASE_URL}certificates/public/verify/${id}/`)
    .then((r) => r.data);
