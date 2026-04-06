export type AttributeDataType =
  | "text"
  | "number"
  | "boolean"
  | "select"
  | "multiselect"
   | "textarea"
  | "date"
  | "url"
  | "email"
  | "color";   // ✅ add missing types you use in renderer
  


export interface ProductAttributeOption {
  id: number;
  attributeId: number;
  value: string;
  slug?: string;
  sortOrder?: number;
  displayText?: string; // ✅ add this (you are using opt.displayText)
}

export interface ProductAttribute {
  id: number;
  name: string;
  slug: string;
  dataType: AttributeDataType;
  storeId?: number | null;
  isRequired: boolean;
  helpText?: string | null;   // ✅ THIS IS REQUIRED
  options?: ProductAttributeOption[];
  
}

export const ATTRIBUTE_DATA_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "boolean", label: "Boolean" },
  { value: "select", label: "Select (Dropdown)" },
  { value: "multiselect", label: "Multi-Select" },

];
