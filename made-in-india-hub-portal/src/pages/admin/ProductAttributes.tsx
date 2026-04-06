import api from "axios";

// ==================== ATTRIBUTES ====================

// Get all attributes (with optional store filter)
export const getAllAttributesApi = (params?: { storeId?: number }) => {
  return api.get("/attributes", { params });
};

// Get attribute by ID
export const getAttributeByIdApi = (id: number) => {
  return api.get(`/attributes/${id}`);
};

// Create new attribute
export const createAttributeApi = (data: any) => {
  return api.post("/attributes", data);
};

// Update attribute
export const updateAttributeApi = (id: number, data: any) => {
  return api.put(`/attributes/${id}`, data);
};

// Delete attribute
export const deleteAttributeApi = (id: number) => {
  return api.delete(`/attributes/${id}`);
};

// ==================== ATTRIBUTE OPTIONS ====================

// Get options for an attribute
export const getAttributeOptionsApi = (attributeId: number) => {
  return api.get(`/attributes/${attributeId}/options`);
};

// Create option for attribute
export const createAttributeOptionApi = (attributeId: number, data: any) => {
  return api.post(`/attributes/${attributeId}/options`, data);
};

// Update option
export const updateAttributeOptionApi = (
  attributeId: number,
  optionId: number,
  data: any
) => {
  return api.put(`/attributes/${attributeId}/options/${optionId}`, data);
};

// Delete option
export const deleteAttributeOptionApi = (attributeId: number, optionId: number) => {
  return api.delete(`/attributes/${attributeId}/options/${optionId}`);
};

// ==================== PRODUCT ATTRIBUTE ASSIGNMENTS ====================

// Get attribute values for a product
export const getProductAttributesApi = (productId: number) => {
  return api.get(`/products/${productId}/attributes`);
};

// Save attribute values for a product
export const saveProductAttributesApi = (productId: number, attributes: any) => {
  return api.post(`/products/${productId}/attributes`, { attributes });
};

// ==================== CONSTANTS ====================

export const ATTRIBUTE_DATA_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "boolean", label: "Boolean (Yes/No)" },
  { value: "select", label: "Dropdown (Single Select)" },
{ value: "multiselect", label: "Multi-Select" },
  { value: "date", label: "Date" },
  { value: "url", label: "URL" },
  { value: "email", label: "Email" },
  { value: "color", label: "Color Picker" },
];