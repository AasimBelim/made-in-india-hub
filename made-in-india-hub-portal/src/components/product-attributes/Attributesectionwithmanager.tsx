import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext"; // ✅ ADD
import { useProductAttributes } from "../../hooks/useProductAttributes";
import AttributeFieldRenderer from "./AttributeFieldRenderer";
import AttributeQuickAddModal from "./Attributequickaddmodal";
import { ChevronDown, ChevronUp, Plus, Settings } from "lucide-react";
import { updateAttributeApi } from "../../api/productAttributes.api"; // ✅ ADD
import { toast } from "react-toastify";

interface Props {
  storeId?: number;
  initialValues?: Record<number, any>;
  onChange: (values: Record<number, any>) => void;
}

const AttributeSectionWithManager = ({ storeId, initialValues = {}, onChange }: Props) => {
  const { activeRole } = useAuth(); // ✅ ADD
  const { attributes, loading, refetch } = useProductAttributes();
  const [values, setValues] = useState<Record<number, any>>(initialValues);
  const [isExpanded, setIsExpanded] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedAttributeIds, setSelectedAttributeIds] = useState<number[]>([]);
  const [optionInputs, setOptionInputs] = useState<Record<number, string>>({});
  const [addingOptionIds, setAddingOptionIds] = useState<Record<number, boolean>>({});
  useEffect(() => {
    if (Object.keys(initialValues).length > 0) {
      setValues(initialValues);
      setSelectedAttributeIds(Object.keys(initialValues).map(Number));
    }
  }, [initialValues]);

  const handleChange = (attributeId: number, value: any) => {
    const updated = { ...values, [attributeId]: value };
    setValues(updated);
    onChange(updated);
  };

  const handleInlineAddOption = async (attributeId: number) => {
    const value = (optionInputs[attributeId] || "").trim();
    if (!value) return toast.error("Option value is required");

    const attr = attributes.find(a => a.id === attributeId);
    if (!attr) return toast.error("Attribute not found");

    try {
      setAddingOptionIds(s => ({ ...s, [attributeId]: true }));

      const updatedOptions = [
        ...(attr.options || []),
        {
          value,
          slug: value.toLowerCase().replace(/\s+/g, "-"),
          sortOrder: (attr.options?.length || 0) + 1,
        },
      ];

      await updateAttributeApi(attributeId, {
        ...attr,
        options: updatedOptions,
        currentrole: activeRole?.toLowerCase(),
      });

      toast.success("Option added");
      setOptionInputs(s => ({ ...s, [attributeId]: "" }));
      await refetch();

    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to add option");
    } finally {
      setAddingOptionIds(s => ({ ...s, [attributeId]: false }));
    }
  };

  const handleAttributeAdded = () => {
    refetch();
    setShowAddModal(false);
  };

  const handleAttributeSelect = (attributeId: string) => {
    const id = Number(attributeId);
    if (!attributeId || selectedAttributeIds.includes(id)) return;
    setSelectedAttributeIds([...selectedAttributeIds, id]);
  };

  const handleRemoveAttribute = (attributeId: number) => {
    setSelectedAttributeIds(selectedAttributeIds.filter((id) => id !== attributeId));
    const updated = { ...values };
    delete updated[attributeId];
    setValues(updated);
    onChange(updated);
  };

  // ✅ Determine attributes route based on role
  const handleManageClick = () => {
    const role = activeRole?.toLowerCase();
    const attributesRoute = role === "admin" ? "/admin/attributes" : "/vendor/attributes";
    window.open(attributesRoute, "_blank");
  };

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

  const availableAttributes = attributes.filter(
    (attr) => !selectedAttributeIds.includes(attr.id)
  );

  return (
    <>
      <div className="border-t-2 border-gray-200 pt-4 mt-4">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2"
          >
            <div>
              <h3 className="text-base font-semibold text-gray-900 text-left">
                Product Attributes
              </h3>
              <p className="text-xs text-gray-500 mt-0.5 text-left">
                {selectedAttributeIds.length} attribute{selectedAttributeIds.length !== 1 ? "s" : ""} selected
              </p>
            </div>
            {isExpanded ? (
              <ChevronUp size={20} className="text-gray-400" />
            ) : (
              <ChevronDown size={20} className="text-gray-400" />
            )}
          </button>

          <div className="flex gap-2">
            {/* ✅ FIXED: Route based on activeRole */}
            {activeRole?.toLowerCase() !== "vendor" && (
              <button
                type="button"
                onClick={handleManageClick}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                title="Manage attributes"
              >
                <Settings size={14} />
                <span className="hidden sm:inline">Manage</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-indigo-600 border border-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              <Plus size={16} />
              Add Attribute
            </button>
          </div>
        </div>

        {isExpanded && (
          <>
            {attributes.length === 0 ? (
              <div className="bg-gray-50 rounded-lg p-8 border border-gray-200 text-center">
                <p className="text-sm text-gray-600 mb-3">
                  No attributes available yet
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  <Plus size={16} />
                  Create First Attribute
                </button>
              </div>
            ) : (
              <div className="space-y-4 bg-gray-50 rounded-lg p-4 border border-gray-200">
                {availableAttributes.length > 0 && (
                  <div className="bg-white rounded-lg p-3 border-2 border-dashed border-indigo-200">
                    <label className="block mb-2 text-sm font-medium text-gray-700">
                      Select Attribute to Add
                    </label>
                    <select
                      onChange={(e) => handleAttributeSelect(e.target.value)}
                      value=""
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
                    >
                      <option value="">Choose an attribute...</option>
                      {availableAttributes.map((attr) => (
                        <option key={attr.id} value={attr.id}>
                          {attr.name} ({attr.dataType})
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1.5">
                      Select attributes you want to add to this product
                    </p>
                  </div>
                )}

                {selectedAttributeIds.length === 0 ? (
                  <div className="text-center py-6">
                    <p className="text-sm text-gray-500">
                      No attributes selected. Use the dropdown above to add attributes.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedAttributeIds.map((attrId) => {
                      const attr = attributes.find((a) => a.id === attrId);
                      if (!attr) return null;

                      return (
                        <div
                          key={attr.id}
                          className="bg-white rounded-lg p-4 border border-gray-200"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <label className="block text-sm font-medium text-gray-700">
                                {attr.name}
                                {attr.isRequired && (
                                  <span className="text-red-500"> *</span>
                                )}
                                <span className="ml-2 text-xs text-gray-500 font-normal">
                                  ({attr.dataType})
                                </span>
                              </label>

                              {attr.helpText && (
                                <p className="text-xs text-gray-500 mt-1">
                                  {attr.helpText}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveAttribute(attr.id)}
                              className="text-red-600 hover:text-red-700 text-sm font-medium ml-2"
                            >
                              Remove
                            </button>
                          </div>

                          <AttributeFieldRenderer
                            attribute={attr}
                            value={values[attr.id]}
                            onChange={(val) => handleChange(attr.id, val)}
                          />
                          {activeRole?.toLowerCase() === "vendor" &&
                            ["select", "multiselect"].includes(attr.dataType) && (

                              <div className="mt-3 pt-3 border-t">
                                <label className="block mb-2 text-xs font-medium text-gray-700">
                                  Add option
                                </label>

                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={optionInputs[attr.id] || ""}
                                    onChange={(e) =>
                                      setOptionInputs(s => ({ ...s, [attr.id]: e.target.value }))
                                    }
                                    placeholder={`Add option for ${attr.name}`}
                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleInlineAddOption(attr.id);
                                      }
                                    }}
                                  />

                                  <button
                                    type="button"
                                    onClick={() => handleInlineAddOption(attr.id)}
                                    disabled={!!addingOptionIds[attr.id]}
                                    className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm disabled:opacity-50"
                                  >
                                    {addingOptionIds[attr.id] ? "Adding..." : "Add"}
                                  </button>
                                </div>
                              </div>
                            )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {showAddModal && (
        <AttributeQuickAddModal
          storeId={storeId}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleAttributeAdded}
        />
      )}
    </>
  );
};

export default AttributeSectionWithManager;