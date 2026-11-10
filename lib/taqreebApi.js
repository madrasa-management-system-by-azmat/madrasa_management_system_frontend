import apiClient from "@/lib/apiClient";

export async function getTaqreebEvents(params = {}) {
  const { data } = await apiClient.get("taqreeb/events/", { params });
  return data;
}

export async function getTaqreebEvent(id) {
  const { data } = await apiClient.get(`taqreeb/events/${id}/`);
  return data;
}

export async function createTaqreebEvent(payload) {
  const { data } = await apiClient.post("taqreeb/events/", payload);
  return data;
}

export async function updateTaqreebEvent(id, payload) {
  const { data } = await apiClient.put(`taqreeb/events/${id}/`, payload);
  return data;
}

export async function deleteTaqreebEvent(id) {
  await apiClient.delete(`taqreeb/events/${id}/`);
}

export async function getTaqreebStats() {
  const { data } = await apiClient.get("taqreeb/events/stats/");
  return data;
}

export async function seedTaqreebCategories() {
  const { data } = await apiClient.post("taqreeb/events/seed-categories/");
  return data;
}

export async function getDutyCategories(params = {}) {
  const { data } = await apiClient.get("taqreeb/categories/", { params });
  return data;
}

export async function createDutyCategory(payload) {
  const { data } = await apiClient.post("taqreeb/categories/", payload);
  return data;
}

export async function updateDutyCategory(id, payload) {
  const { data } = await apiClient.put(`taqreeb/categories/${id}/`, payload);
  return data;
}

export async function deleteDutyCategory(id) {
  await apiClient.delete(`taqreeb/categories/${id}/`);
}

export async function getDutyAssignments(params = {}) {
  const { data } = await apiClient.get("taqreeb/duties/", { params });
  return data;
}

export async function createDutyAssignment(payload) {
  const { data } = await apiClient.post("taqreeb/duties/", payload);
  return data;
}

export async function updateDutyAssignment(id, payload) {
  const { data } = await apiClient.put(`taqreeb/duties/${id}/`, payload);
  return data;
}

export async function deleteDutyAssignment(id) {
  await apiClient.delete(`taqreeb/duties/${id}/`);
}

export async function bulkAssignDuties(payload) {
  const { data } = await apiClient.post("taqreeb/duties/bulk-assign/", payload);
  return data;
}

export async function getGuestInvitations(params = {}) {
  const { data } = await apiClient.get("taqreeb/invitations/", { params });
  return data;
}

export async function createGuestInvitation(payload) {
  const { data } = await apiClient.post("taqreeb/invitations/", payload);
  return data;
}

export async function updateGuestInvitation(id, payload) {
  const { data } = await apiClient.put(`taqreeb/invitations/${id}/`, payload);
  return data;
}

export async function deleteGuestInvitation(id) {
  await apiClient.delete(`taqreeb/invitations/${id}/`);
}

