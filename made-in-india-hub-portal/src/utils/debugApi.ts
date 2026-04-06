/**
 * Debug helper to log API responses
 */
export const debugLogProducts = (products: any[]) => {
  console.clear();
  console.log('=== API RESPONSE DEBUG ===');
  console.log('Total products:', products.length);

  if (products.length > 0) {
    const firstProduct = products[0];
    console.log('\n📦 First Product:');
    console.log('ID:', firstProduct.id);
    console.log('Name:', firstProduct.name);
    console.log('All fields:', firstProduct);

    console.log('\n🖼️ Image-related fields:');
    console.log('imageUrl:', firstProduct.imageUrl);
    console.log('featuredImage:', firstProduct.featuredImage);
    console.log('fileName:', firstProduct.fileName);
    console.log('imageUrls:', firstProduct.imageUrls);

    console.log('\n🔗 Trying different paths:');
    if (firstProduct.featuredImage) {
      console.log('Path 1: /public/uploads/' + firstProduct.featuredImage);
      console.log('Path 2: /uploads/' + firstProduct.featuredImage);
      console.log('Path 3: http://localhost:5000/public/uploads/' + firstProduct.featuredImage);
    }
  }

  console.log('=== END DEBUG ===\n');
};