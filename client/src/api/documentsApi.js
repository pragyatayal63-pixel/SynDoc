const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path) {
  const res = await fetch(`${API_URL}${path}`, {
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

// MongoDB uses _id, so convert it to the id the UI expects
function withId(item) {
  return { ...item, id: item.id ?? item._id };
}

export async function fetchDocuments() {
  const docs = await request("/documents");
  return docs.map((doc) => ({
    ...withId(doc),
    updatedAt: String(doc.updatedAt ?? "").slice(0, 10),
  }));
}

export async function fetchDocument(id) {
  const doc = await request(`/documents/${id}`);
  return { ...withId(doc), blocks: (doc.blocks ?? []).map(withId) };
}
