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
};

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}