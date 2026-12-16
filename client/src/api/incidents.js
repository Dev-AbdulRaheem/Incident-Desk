import api from './client';

function cleanParams(params) {
  const query = {};
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value !== '' && value !== undefined && value !== null) {
      query[key] = value;
    }
  });
  return query;
}

export function fetchStats() {
  return api.get('/incidents/stats').then((res) => res.data);
}

export function fetchIncidents(params) {
  return api.get('/incidents', { params: cleanParams(params) }).then((res) => res.data);
}

export function fetchIncident(id) {
  return api.get(`/incidents/${id}`).then((res) => res.data);
}

export function createIncident(body) {
  return api.post('/incidents', body).then((res) => res.data);
}

export function updateIncident(id, body) {
  return api.put(`/incidents/${id}`, body).then((res) => res.data);
}

export function updateIncidentStatus(id, body) {
  return api.patch(`/incidents/${id}/status`, body).then((res) => res.data);
}

export function addIncidentUpdate(id, body) {
  return api.post(`/incidents/${id}/updates`, body).then((res) => res.data);
}

export function deleteIncident(id) {
  return api.delete(`/incidents/${id}`).then((res) => res.data);
}
