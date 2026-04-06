import { useState, useEffect } from "react";
import { useProductAttributes } from "../../hooks/useProductAttributes";
import AttributeFieldRenderer from "./AttributeFieldRenderer";
import { ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  storeId?: number;
  initialValues?: Record<number, any>;
  onChange: (values: Record<number, any>) => void;
}

const AttributeSection = ({ initialValues = {}, onChange }: Props) => {
  const { attributes, loading } = useProductAttributes();
  const [values, setValues] = useState<Record<number, any>>(initialValues);
  const [isExpanded, setIsExpanded] = useState(true);

  // Update values when initialValues change (for edit mode)
  useEffect(() => {
    if (Object.keys(initialValues).length > 0) {
      setValues(initialValues);
    }
  }, [initialValues]);

  const handleChange = (attributeId: number, value: any) => {
    const updated = { ...values, [attributeId]: value };
    setValues(updated);
    onChange(updated);
  };

  // if (!storeId) {
  //   return null;
  // }

  if (loading) {
    return (
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-indigo-600 border-r-transparent"></div>
          <span className="text-sm text-gray-600">Loading attributes...</span>
        </div>
      </div>
    );
  }

  // ⚠️ Don't show error if attributes just aren't available yet
  // This prevents breaking the form during development

  // if (error && attributes.length === 0) {
  //   return null; // Silently skip if API not ready
  // }

  if (!attributes || attributes.length === 0) {
    return null; // No attributes for this store - perfectly fine
    // console.log("ATTRIBUTES RESPONSE:", res.data);
    // console.log("PARSED ATTRIBUTES:", attrs);
  }

  return (
    <div className="border-t-2 border-gray-200 pt-4 mt-4">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full mb-4"
      >
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            Product Attributes
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {attributes.length} attribute{attributes.length !== 1 ? "s" : ""} available
          </p>
        </div>
        {isExpanded ? (
          <ChevronUp size={20} className="text-gray-400" />
        ) : (
          <ChevronDown size={20} className="text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="space-y-4 bg-gray-50 rounded-lg p-4 border border-gray-200">
          {attributes.map((attr) => (
            <div key={attr.id}>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">
                {attr.name}
                {attr.isRequired && <span className="text-red-500"> *</span>}
              </label>

              {attr.helpText && (
                <p className="text-xs text-gray-500 mb-2">{attr.helpText}</p>
              )}

              <AttributeFieldRenderer
                attribute={attr}
                value={values[attr.id]}
                onChange={(val) => handleChange(attr.id, val)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AttributeSection;