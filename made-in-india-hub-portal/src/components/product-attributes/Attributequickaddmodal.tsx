import { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext"; // ✅ ADD
import { createAttributeApi, createAttributeOptionApi } from "../../api/productAttributes.api";

const DATA_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "select", label: "Dropdown Select" },
  { value: "multiselect", label: "Multi Select" },
  { value: "textarea", label: "Text Area" },
  { value: "date", label: "Date" },
  { value: "boolean", label: "Yes/No" },
  { value: "url", label: "URL" },
  { value: "email", label: "Email" },
  { value: "color", label: "Color" },
];

interface AttributeOption {
  value: string;
  slug: string;
}

interface Props {
  storeId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

const AttributeQuickAddModal = ({ storeId, onClose, onSuccess }: Props) => {
  const { activeRole } = useAuth(); // ✅ ADD
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    dataType: "",
    isRequired: false,
    helpText: "",
    defaultValue: "",
    options: [] as AttributeOption[],
  });

  const needsOptions = ["select", "multiselect"].includes(form.dataType);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: generateSlug(value),
    }));
  };

  const addOption = () => {
    setForm((prev) => ({
      ...prev,
      options: [...prev.options, { value: "", slug: "" }],
    }));
  };

  const updateOption = (index: number, key: keyof AttributeOption, value: string) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((opt, i) =>
        i === index
          ? key === "value"
            ? { ...opt, value, slug: generateSlug(value) }
            : { ...opt, [key]: value }
          : opt
      ),
    }));
  };

  const removeOption = (index: number) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async () => {
    // Validation
    if (!form.name.trim()) {
      toast.error("Attribute name is required");
      return;
    }

    if (!form.dataType) {
      toast.error("Please select a field type");
      return;
    }

    if (needsOptions && form.options.length === 0) {
      toast.error("Please add at least one option");
      return;
    }

    if (needsOptions) {
      const invalidOptions = form.options.filter(
        (opt) => !opt.value.trim()
      );
      if (invalidOptions.length > 0) {
        toast.error("All options must have a value");
        return;
      }
    }

    try {
      setLoading(true);

      // ✅ Step 1: Create the attribute first
      const attributePayload: any = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        dataType: form.dataType,
        storeId: storeId ?? null,
        isRequired: form.isRequired,
        helpText: form.helpText.trim() || null,
        defaultValue: form.defaultValue.trim() || null,
        currentrole: activeRole?.toLowerCase(), // ✅ ADD
      };

      const attrResponse = await createAttributeApi(attributePayload);
      const createdAttributeId = attrResponse.data?.attribute?.id;
      if (!createdAttributeId) {
        throw new Error("Failed to get attribute ID");
      }

      // ✅ Step 2: If needs options, create them separately
      if (needsOptions && form.options.length > 0) {
        for (let i = 0; i < form.options.length; i++) {
          const opt = form.options[i];
          await createAttributeOptionApi(
            createdAttributeId,
            {
              value: opt.value.trim(),
              slug: opt.slug || generateSlug(opt.value),
              sortOrder: i,
              currentrole: activeRole?.toLowerCase(),
            }
          );
        }
      }

      toast.success(`Attribute "${form.name}" created successfully!`);
      onSuccess();
    } catch (error: any) {
      console.error("Create attribute error:", error);
      toast.error(error?.response?.data?.error || "Failed to create attribute");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Add New Attribute
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Create a custom attribute for your products
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-5">
              {/* Attribute Name */}
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Attribute Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Size, Color, Material"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Slug <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="size-color-material"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
                />
                <p className="mt-1.5 text-xs text-gray-500">Auto-generated from name</p>
              </div>

              {/* Field Type */}
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Field Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.dataType}
                  onChange={(e) => setForm({ ...form, dataType: e.target.value, options: [] })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
                >
                  <option value="">Select field type...</option>
                  {DATA_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Help Text */}
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Help Text
                </label>
                <textarea
                  value={form.helpText}
                  onChange={(e) => setForm({ ...form, helpText: e.target.value })}
                  placeholder="Additional guidance for users"
                  rows={2}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none text-sm"
                />
              </div>

              {/* Required Checkbox */}
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isRequired}
                    onChange={(e) => setForm({ ...form, isRequired: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-sm text-gray-700">Required field</span>
                </label>
              </div>

              {/* Options Section */}
              {needsOptions && (
                <div className="border-t pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-gray-700">
                      Options <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={addOption}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 border border-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
                    >
                      <Plus size={14} />
                      Add Option
                    </button>
                  </div>

                  {form.options.length === 0 ? (
                    <div className="bg-gray-50 rounded-lg p-6 border-2 border-dashed border-gray-300 text-center">
                      <p className="text-sm text-gray-600 mb-2">
                        No options added yet
                      </p>
                      <button
                        type="button"
                        onClick={addOption}
                        className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                      >
                        Click "Add Option" to start
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {form.options.map((option, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
                        >
                          <div className="flex-1">
                            <input
                              type="text"
                              value={option.value}
                              onChange={(e) =>
                                updateOption(index, "value", e.target.value)
                              }
                              placeholder="e.g. Small, Red, Cotton"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Slug: {option.slug || generateSlug(option.value)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeOption(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove option"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-r-transparent"></div>
                      Creating...
                    </span>
                  ) : (
                    "Create Attribute"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AttributeQuickAddModal;