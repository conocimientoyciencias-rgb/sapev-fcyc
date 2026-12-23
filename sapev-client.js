const SAPEV_API_URL =
  "https://script.google.com/macros/s/AKfycbwb_H-nofPnVSOfSzFsmSqd7ghpZEsOYfYpzY9iRndVobo9ewCrPr9B7TTLZ-Llh6xu/exec";

export const SapevAPI = {
  async verifyToken(token) {
    const url = `${SAPEV_API_URL}?action=verify&token=${encodeURIComponent(token)}`;
    const res = await fetch(url, { redirect: "follow" });
    return res.json();
  },

  async getStatus(query) {
    const url = `${SAPEV_API_URL}?action=status&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { redirect: "follow" });
    return res.json();
  },

  async listApplicants(pin) {
    const url = `${SAPEV_API_URL}?action=list&pin=${encodeURIComponent(pin)}`;
    const res = await fetch(url, { redirect: "follow" });
    return res.json();
  },

  async apply(payload) {
    return this._post({ action: "apply", ...payload });
  },

  async updateStatus(pin, id, estado) {
    return this._post({ action: "update_status", pin, id, estado });
  },

  async sendMessage(idPostulante, emisor, mensaje) {
    return this._post({ action: "message", idPostulante, emisor, mensaje });
  },

  async _post(body) {
    const res = await fetch(SAPEV_API_URL, {
      method: "POST",
      mode: "cors",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    return res.json();
  },
export const SapevAPI = {
  // ...tus métodos existentes (verifyToken, getStatus, listApplicants, apply, updateStatus, sendMessage, _post)...

  async login({ role, identifier, secret }) {
    return this._post({ action: "login", role, identifier, secret });
  },

  async getApplicantSession(codeOrEmail) {
    const q = encodeURIComponent(codeOrEmail);
    const res = await fetch(`${SAPEV_API_URL}?action=applicant_session&q=${q}`, { redirect: "follow" });
    return res.json();
  },

  async getVolunteerSession(token) {
    const t = encodeURIComponent(token);
    const res = await fetch(`${SAPEV_API_URL}?action=volunteer_session&token=${t}`, { redirect: "follow" });
    return res.json();
  },

  async listRrhhMembers(pin) {
    const p = encodeURIComponent(pin);
    const res = await fetch(`${SAPEV_API_URL}?action=rrhh_members&pin=${p}`, { redirect: "follow" });
    return res.json();
  },
};

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
