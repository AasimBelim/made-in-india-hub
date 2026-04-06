import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ShoppingCart,
  Heart,
  Grid,
  List,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "react-toastify";
import { getProductsPublicApi } from "../../api/customer.api";

type Product = {
  id: number;
  name: string;
  storeName: string | null;
  categoryName: string | null;
  featuredImage: string | null;
  imageUrl: string | null;
  attributes: any[];
};

type Pagination = {
  currentPage: number;
  limit: number;
  totalProducts: number;
  totalPages: number;
  pages: number[];
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

const CustomerProducts = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const categoryParam = searchParams.get("category");

  const [displayProducts, setDisplayProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch products whenever page, search, or category changes
  useEffect(() => {
    fetchProducts(currentPage);
  }, [currentPage, searchQuery, categoryParam]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryParam]);

  const fetchProducts = async (page: number) => {
    try {
      setLoading(true);

      const hasFilters = !!(searchQuery || categoryParam);

      const queryParams: any = { page };

      if (categoryParam) queryParams.categoryId = categoryParam;

      const res = await getProductsPublicApi(queryParams);

      if (res.status) {
        setDisplayProducts(res.products || []);

        if (!hasFilters) {
          setPagination(res.pagination || null);
        } else {
          setPagination(null); // hide pagination when filtering
        }
      }

    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getImageUrl = (product: Product) => {
    const url = product.imageUrl;
    if (url && !url.includes("image (") && !url.includes("Screenshot")) {
      return url;
    }
    return null;
  };

  // Derive the active category name from the products already in hand —
  // no separate categories API call needed.
  const activeCategoryName = categoryParam
    ? displayProducts.find((p) => p.categoryName)?.categoryName ?? "Browse Products"
    : null;
  console.log(displayProducts);
  // Client-side search filtering (since backend doesn't support search yet)
  const filteredProducts = displayProducts.filter((p) => {
    if (!searchQuery.trim()) return true;

    const query = searchQuery.toLowerCase();

    return (
      p.name?.toLowerCase().includes(query) ||
      (p.storeName ?? "").toLowerCase().includes(query) ||
      (p.categoryName ?? "").toLowerCase().includes(query) ||
      p.attributes?.some((attr: any) =>
        (attr.value || attr.customValue || "")
          .toString()
          .toLowerCase()
          .includes(query)
      )
    );
  });

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Header row: title+count on left, view toggle on right */}
      <div className="flex items-center justify-between gap-2 -mt-2 md:-mt-5 lg:-mt-5">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-semibold text-gray-900 truncate">
            {searchQuery
              ? `Results for "${searchQuery}"`
              : activeCategoryName ?? "Browse Products"}
          </h1>
          {pagination && (
            <p className="text-xs sm:text-sm text-gray-500">
              Showing {(currentPage - 1) * pagination.limit + 1}–
              {Math.min(currentPage * pagination.limit, pagination.totalProducts)} of&nbsp;
              {pagination.totalProducts} products
            </p>
          )}
        </div>

        <div className="flex gap-1 flex-shrink-0">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-lg transition-colors ${viewMode === "grid" ? "bg-green-100 text-green-600" : "text-gray-600 hover:bg-gray-100"
              }`}
            title="Grid View"
          >
            <Grid size={18} />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-lg transition-colors ${viewMode === "list" ? "bg-green-100 text-green-600" : "text-gray-600 hover:bg-gray-100"
              }`}
            title="List View"
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {/* Products */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-green-600 border-r-transparent"></div>
            <p className="mt-4 text-sm text-gray-500">Loading products...</p>
          </div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm p-12 text-center">
          <ShoppingCart size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
          <p className="text-sm text-gray-500">
            {searchQuery || categoryParam
              ? "Try adjusting your search or browse all products"
              : "No products available at the moment"}
          </p>
        </div>
      ) : (
        <>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.map((product) => {
                const imageUrl = getImageUrl(product);
                return (
                  <Link
                    key={product.id}
                    to={`/customer/products/${product.id}`}
                    className="bg-white rounded-xl border shadow-sm hover:shadow-lg transition-all overflow-hidden group flex flex-col h-full"
                  >
                    <div className="relative h-56 bg-gray-100 flex-shrink-0">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingCart size={48} className="text-gray-300" />
                        </div>
                      )}

                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            toast.info("Added to wishlist!");
                          }}
                          className="p-2 bg-white rounded-full shadow-md hover:bg-gray-50"
                        >
                          <Heart size={16} className="text-gray-600" />
                        </button>
                      </div>

                      {product.categoryName && (
                        <div className="absolute bottom-2 left-2">
                          <span className="px-2 py-1 bg-white/90 backdrop-blur-sm rounded text-xs font-medium text-gray-700">
                            {product.categoryName}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex flex-col flex-grow">
                      <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-green-600 transition-colors min-h-[2.5rem]">
                        {product.name}
                      </h3>

                      <div className="min-h-[1.25rem] mb-2">
                        {product.storeName && (
                          <p className="text-xs text-gray-500">by {product.storeName}</p>
                        )}
                      </div>

                      <div className="mb-3 min-h-[1.5rem]">
                        {product.attributes && product.attributes.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {product.attributes.slice(0, 2).map((attr, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-green-50 text-green-600 rounded text-xs">
                                {attr.value || attr.customValue}
                              </span>
                            ))}
                            {product.attributes.length > 2 && (
                              <span className="text-xs text-gray-500">+{product.attributes.length - 2}</span>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={(e) => e.stopPropagation()}
                        className="w-full px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors mt-auto"
                      >
                        View Details
                      </button>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {filteredProducts.map((product) => {
                const imageUrl = getImageUrl(product);
                return (
                  <Link
                    key={product.id}
                    to={`/customer/products/${product.id}`}
                    className="bg-white rounded-xl border shadow-sm hover:shadow-md transition-all p-4 block"
                  >
                    <div className="flex gap-4">
                      <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={product.name}
                            loading="lazy"
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ShoppingCart size={32} className="text-gray-300" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex items-start justify-between min-w-0">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 text-base sm:text-lg mb-1 hover:text-green-600 transition-colors">
                            {product.name}
                          </h3>
                          {product.storeName && (
                            <p className="text-sm text-gray-500 mb-2">by {product.storeName}</p>
                          )}
                          {product.categoryName && (
                            <span className="inline-block px-2 py-1 bg-gray-100 rounded text-xs font-medium text-gray-700 mb-2">
                              {product.categoryName}
                            </span>
                          )}
                          {product.attributes && product.attributes.length > 0 && (
                            <div className="flex flex-wrap gap-1 sm:gap-2">
                              {product.attributes.slice(0, 3).map((attr, idx) => (
                                <span key={idx} className="px-2 py-1 bg-green-50 text-green-600 rounded text-xs">
                                  {attr.attributeName}: {attr.value || attr.customValue}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 ml-3 flex-shrink-0">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              toast.info("Added to wishlist!");
                            }}
                            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            <Heart size={18} className="text-gray-600" />
                          </button>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="px-3 py-2 text-xs sm:text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Pagination - Only show when no search query (backend pagination) */}
          {!searchQuery && pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-1 sm:gap-2 mt-4 sm:mt-8">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={!pagination.hasPreviousPage}
                className="p-2 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>

              <div className="flex items-center gap-1">
                {pagination.pages
                  .slice(Math.max(0, currentPage - 3), Math.min(pagination.totalPages, currentPage + 2))
                  .map((page) => (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg font-medium text-sm transition-colors ${page === currentPage
                        ? "bg-green-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      {page}
                    </button>
                  ))}
              </div>

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!pagination.hasNextPage}
                className="p-2 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CustomerProducts;