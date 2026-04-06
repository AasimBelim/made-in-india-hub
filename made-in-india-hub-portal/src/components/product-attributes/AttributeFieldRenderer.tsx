import type { ProductAttribute } from "../../types/productAttributes.types";

interface Props {
  attribute: ProductAttribute;
  value: any;
  onChange: (value: any) => void;
}

const AttributeFieldRenderer = ({ attribute, value, onChange }: Props) => {
  switch (attribute.dataType) {
    case "text":
      return (
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={attribute.helpText || `Enter ${attribute.name}`}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        />
      );

    case "number":
      return (
        <input
          type="number"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={attribute.helpText || `Enter ${attribute.name}`}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        />
      );

    case "textarea":
      return (
        <textarea
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={attribute.helpText || `Enter ${attribute.name}`}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none text-sm"
        />
      );

    case "boolean":
      return (
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={value || false}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
          />
          <span className="text-sm text-gray-700">
            {attribute.helpText || `Enable ${attribute.name}`}
          </span>
        </label>
      );

    case "select":
      return (
        <select
          value={value ?? ""}
          onChange={(e) =>
            onChange(e.target.value ? Number(e.target.value) : null)
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        >
          <option value="">Select {attribute.name}</option>
          {attribute.options?.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.value}
            </option>
          ))}
        </select>
      );

    case "multiselect":
      return (
        <div className="space-y-2">
          {attribute.options?.map((opt) => (
            <label key={opt.id} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Array.isArray(value) && value.includes(opt.id.toString())}
                onChange={(e) => {
                  const currentValues = Array.isArray(value) ? value : [];
                  const optionValue = opt.id.toString();
                  
                  if (e.target.checked) {
                    onChange([...currentValues, optionValue]);
                  } else {
                    onChange(currentValues.filter((v) => v !== optionValue));
                  }
                }}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">
                {opt.value}
              </span>
            </label>
          ))}
        </div>
      );

    case "date":
      return (
        <input
          type="date"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        />
      );

    case "url":
      return (
        <input
          type="url"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={attribute.helpText || "https://example.com"}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        />
      );

    case "email":
      return (
        <input
          type="email"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={attribute.helpText || "email@example.com"}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        />
      );

    case "color":
      return (
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={value || "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
          />
          <input
            type="text"
            value={value || "#000000"}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#000000"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
          />
        </div>
      );

    default:
      return (
        <p className="text-sm text-gray-500">
          Unsupported field type: {attribute.dataType}
        </p>
      );
  }
};

export default AttributeFieldRenderer;