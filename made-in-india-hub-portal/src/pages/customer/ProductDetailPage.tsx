import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Store, Tag, Package, ShoppingCart, Heart, Eye } from "lucide-react";
import { getProductDetailByIdApi } from "../../api/customer.api";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import ProductInquiryForm from "./ProductInquiryForm";
import useProductView from "../../api/Useproductview";

type ProductDetail = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  imageUrls: string[];
  viewCount?: number;
  attributes: Array<{
    assignmentId: number;
    attributeId: number;
    attributeName: string;
    attributeSlug: string;
    dataType: string;
    value: any;
    option: any;
    customValue: any;
  }>;
  category: {
    id: number;
    name: string;
  } | null;
  store: {
    id: number;
    storeName: string;
    slug: string;
    description: string;
  } | null;
};

const ProductDetailPage = () => {
  const { productId } = useParams<{ productId: string }>();
  const { user } = useAuth();
  const userId = user?.id ? Number(user.id) : null;
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);

  useEffect(() => {
    if (productId) fetchProductDetail(Number(productId));
  }, [productId]);

  const fetchProductDetail = async (id: number) => {
    try {
      setLoading(true);
      const res = await getProductDetailByIdApi(id);
      if (res.status && res.product) {
        setProduct(res.product);
      } else {
        toast.error("Product not found");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to load product");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Record product view once product data is available
  useProductView({
    productId: product?.id ?? 0,
    storeId: product?.store?.id ?? 0,
    userId,
    enabled: !!product?.id && !!product?.store?.id,
  });
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-green-600 border-r-transparent"></div>
          <p className="mt-4 text-sm text-gray-500">Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Package size={64} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Product not found</h2>
          <Link to="/customer/products" className="text-green-600 hover:text-green-700 font-medium">
            ← Back
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <Link
          to="/customer/products"
          className="text-gray-600 hover:text-gray-900 font-medium transition-colors flex items-center gap-1"
        >
          <ArrowLeft size={16} />
          Back 
        </Link>
        {product.category && (
          <>
            <span className="text-gray-400">/</span>
            <span className="text-gray-600">{product.category.name}</span>
          </>
        )}
      </div>

      {/* Product Detail Card */}
      <div className="bg-white rounded-xl border shadow-sm p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* ── Images Section ── */}
          <div>
            <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden mb-4">
              {product.imageUrls && product.imageUrls.length > 0 ? (
                <img
                  src={product.imageUrls[selectedImage]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Package size={96} className="text-gray-300" />
                </div>
              )}
            </div>
            {product.imageUrls && product.imageUrls.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {product.imageUrls.map((url, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${selectedImage === index
                        ? "border-green-600"
                        : "border-gray-200 hover:border-gray-300"
                      }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Product Info ── */}
          <div className="space-y-5">
            {/* Category + view count row */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              {product.category && (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Tag size={15} />
                  <span>{product.category.name}</span>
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

            {/* Store Info */}
            {product.store && (
              <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                <Store size={18} className="text-gray-500 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Sold by</p>
                  <p className="text-sm font-medium text-gray-900">{product.store.storeName}</p>
                </div>
              </div>
            )}

            {/* Price */}
            <p className="text-4xl font-bold text-green-600">
              ₹{product.price.toLocaleString()}
            </p>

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
                    <div
                      key={attr.assignmentId}
                      className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                    >
                      <span className="text-sm font-medium text-gray-600">{attr.attributeName}</span>
                      <span className="text-sm text-gray-900">{attr.value || attr.customValue || "N/A"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Store Description */}
            {product.store?.description && (
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
                <h3 className="text-sm font-semibold text-blue-900 mb-1">About the Store</h3>
                <p className="text-sm text-blue-800">{product.store.description}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => toast.success("Added to cart!")}
                className="flex-1 bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingCart size={18} />
                Add to Cart
              </button>
              <button
                onClick={() => {
                  setWishlisted((v) => !v);
                  toast.info(wishlisted ? "Removed from wishlist" : "Added to wishlist!");
                }}
                className={`px-4 py-3 rounded-lg font-medium border-2 transition-colors flex items-center justify-center ${wishlisted
                    ? "bg-red-50 border-red-300 text-red-500"
                    : "border-green-600 text-green-600 hover:bg-green-50"
                  }`}
              >
                <Heart size={18} className={wishlisted ? "fill-red-500" : ""} />
              </button>
            </div>

            {/* ── Inquiry Form — replaces the plain "Contact Seller" button ── */}
            {product.store?.id && (
              <ProductInquiryForm
                productId={product.id}
                storeId={product.store.id}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;