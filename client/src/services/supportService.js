import api from './api';

export async function submitSupportTicket(payload) {
  const { data } = await api.post('/support', payload);
  return data.data;
}

export async function fetchMySupportTickets() {
  const { data } = await api.get('/support/my');
  return data.data || [];
}

export async function replyToSupportTicket(ticketId, message) {
  const { data } = await api.post(`/support/${ticketId}/reply`, { message });
  return data.data;
}
