import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { ArrowLeft, Package, Trash, Store, Tag, Eye } from "lucide-react";
import { toast } from "react-toastify";
import { getProductByIdApi, deleteProductApi } from "../../api/products.api";
import { useAuth } from "../../context/AuthContext";
import ConfirmDeleteModal from "../../components/common/ConfirmDeleteModal";

type ProductAttribute = {
  assignmentId: number;
  attributeId: number;
  attributeName: string;
  dataType: string;
  value: any;
  option: { id: number; value: string; slug: string } | null;
  customValue: any;
};

type ProductDetail = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  sku: string;
  featuredImage?: string | null;
  imageUrls?: string[];
  status: boolean;
  productStatus: string;
  createdAt: string;
  updatedAt: string;
  storeName?: string | null;
  storeId?: number | null;
  category?: string | null;
  categoryName?: string | null;
  parentCategory?: string | null;
  viewCount?: number;
  attributes?: ProductAttribute[];
};

const ProductDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeRole } = useAuth();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (!id || hasFetched.current) return;
    hasFetched.current = true;
    fetchProduct(Number(id));
  }, [id]);

  const fetchProduct = async (productId: number) => {
    try {
      setLoading(true);
      const res = await getProductByIdApi(productId);
      setProduct(res.data?.product || res.data || res);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to load product");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      setDeleteLoading(true);
      await deleteProductApi(Number(id), { currentrole: activeRole?.toLowerCase() });
      toast.success("Product deleted successfully");
      navigate("/admin/products");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to delete product");
    } finally {
      setDeleteLoading(false);
      setDeleteModalOpen(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Product Details">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" />
            <p className="mt-4 text-sm text-gray-500">Loading product...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!product) {
    return (
      <DashboardLayout title="Product Details">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Package size={64} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Product not found</h2>
            <button onClick={() => navigate("/admin/products")} className="text-indigo-600 hover:text-indigo-700 font-medium">
              ← Back
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const images = product.imageUrls?.length
    ? product.imageUrls
    : product.featuredImage
      ? [`/uploads/${product.featuredImage}`]
      : [];

  return (
    <DashboardLayout title="Product Details" subtitle={product.name}>
      <div className="space-y-6">

        {/* Breadcrumb */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <button
              onClick={() => navigate("/admin/products")}
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors flex items-center gap-1"
            >
              <ArrowLeft size={16} />
              Back
            </button>
            {(product.category || product.categoryName) && (
              <>
                <span className="text-gray-400">/</span>
                <span className="text-gray-600">{product.category || product.categoryName}</span>
              </>
            )}
          </div>
          <button
            onClick={() => setDeleteModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            <Trash size={15} /> Delete
          </button>
        </div>

        {/* Main card — exactly mirrors customer layout */}
        <div className="bg-white rounded-xl border shadow-sm p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

            {/* ── Images ── */}
            <div>
              <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden mb-4 max-w-sm mx-auto lg:max-w-none">
                {images.length > 0 ? (
                  <img
                    src={images[selectedImage]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package size={96} className="text-gray-300" />
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {images.map((url, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(index)}
                      className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImage === index ? "border-indigo-600" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <img src={url} alt={`${product.name} ${index + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ── Product Info ── */}
            <div className="space-y-5">

              {/* Category + views */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                {(product.category || product.categoryName) && (
                  <div className="flex items-center gap-1.5 text-sm text-gray-600">
                    <Tag size={15} />
                    <span>
                      {product.parentCategory && (
                        <span className="text-gray-400">{product.parentCategory} / </span>
                      )}
                      {product.category || product.categoryName}
                    </span>
                  </div>
                )}
                {(product.viewCount ?? 0) > 0 && (
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <Eye size={13} />
                    <span>{product.viewCount} views</span>
                  </div>
                )}
              </div>

              {/* Name */}
              <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>

              {/* Store */}
              {product.storeName && (
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                  <Store size={18} className="text-gray-500 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-500">Sold by</p>
                    <p className="text-sm font-medium text-gray-900">{product.storeName}</p>
                  </div>
                </div>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-3">
                <p className="text-4xl font-bold text-indigo-600">
                  ₹{Number(product.price).toLocaleString()}
                </p>
                {product.compareAtPrice && (
                  <p className="text-lg text-gray-400 line-through">
                    ₹{Number(product.compareAtPrice).toLocaleString()}
                  </p>
                )}
              </div>

              {/* Status + stock badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                  product.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                }`}>
                  {product.status ? "Active" : "Inactive"}
                </span>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                  product.stock > 10 ? "bg-blue-50 text-blue-700" :
                  product.stock > 0 ? "bg-amber-50 text-amber-700" :
                  "bg-red-50 text-red-700"
                }`}>
                  {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                </span>
                <span className="text-xs text-gray-400">SKU: {product.sku}</span>
              </div>

              {/* Description */}
              {product.description && (
                <div>
                  <h2 className="text-base font-semibold text-gray-900 mb-1">Description</h2>
                  <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
                </div>
              )}

              {/* Attributes */}
              {product.attributes && product.attributes.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold text-gray-900 mb-2">Product Details</h2>
                  <div className="space-y-1.5">
                    {product.attributes.map((attr) => (
                      <div key={attr.assignmentId} className="flex items-center  py-2 border-b border-gray-100 last:border-0">
                        <span className="text-sm font-medium text-gray-600">{attr.attributeName} : &nbsp; </span>
                        <span className="text-sm text-gray-900">
                          {attr.option?.value || attr.customValue || attr.value || "N/A"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        open={deleteModalOpen}
        title="Delete Product"
        description="Are you sure you want to delete this product? This action cannot be undone."
        loading={deleteLoading}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
      />
    </DashboardLayout>
  );
};

export default ProductDetailsPage;