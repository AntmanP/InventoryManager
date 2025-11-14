import axios from "axios";

const API_BASE = "http://10.0.0.162:5000/api"; 
// ⚠️ On a real device, replace localhost with your computer’s IP (e.g. http://192.168.1.10:5000)

export const getItems = async (query = "") => {
  const res = await axios.get(`${API_BASE}/items?q=${query}`);
  return res.data;
};

export const addItem = async (data) => {
  const formData = new FormData();
  Object.keys(data).forEach((key) => formData.append(key, data[key]));
  if (data.image) {
    formData.append("image", {
      uri: data.image,
      type: "image/jpeg",
      name: "item.jpg",
    });
  }

  const res = await axios.post(`${API_BASE}/items`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateItem = async (id, data) => {
  const formData = new FormData();
  Object.keys(data).forEach((key) => formData.append(key, data[key]));
  if (data.image && !data.image.startsWith("http")) {
    formData.append("image", {
      uri: data.image,
      type: "image/jpeg",
      name: "item.jpg",
    });
  }

  const res = await axios.put(`${API_BASE}/items/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const deleteItem = async (id) => {
  await axios.delete(`${API_BASE}/items/${id}`);
};
