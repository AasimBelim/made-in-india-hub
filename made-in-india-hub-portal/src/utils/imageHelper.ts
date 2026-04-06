/**
 * Constructs image URL using Vite proxy
 */
export const getImageUrl = (product: any): string | null => {
  // Use relative paths - Vite proxy will handle forwarding to backend

  if (product.imageUrl) {
    // Already a full path like /public/uploads/image.png
    if (product.imageUrl.startsWith('/')) {
      return product.imageUrl;
    }
    // If it's already an absolute URL
    if (product.imageUrl.startsWith('http')) {
      return product.imageUrl;
    }
  }

  if (product.featuredImage) {
    if (product.featuredImage.startsWith('http')) {
      return product.featuredImage;
    }
    if (product.featuredImage.startsWith('/')) {
      return product.featuredImage;
    }
    // Construct relative path
    return `/public/uploads/${product.featuredImage}`;
  }

  if (product.fileName) {
    if (product.fileName.startsWith('http')) {
      return product.fileName;
    }
    return `/public/uploads/${product.fileName}`;
  }

  return null;
};

/**
 * Alias for backward compatibility
 */
export const getFullImageUrl = (product: any): string | null => {
  return getImageUrl(product);
};

/**
 * Image error handler
 */
export const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  console.warn('❌ Image failed to load from:', img.src);
  img.src = 'https://via.placeholder.com/300x300?text=Image+Not+Found';
  img.style.opacity = '0.5';
};