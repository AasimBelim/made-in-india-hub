import { Request, Response } from "express";
import { products, categories, mediaLibrary, productAttributeAssignments, productAttributes, productAttributeOptions, stores } from "../../db/schema";
import { eq, inArray } from "drizzle-orm";
import db from "@/db/db";


// Get product detail by productId (public, no login required)
export const getProductDetailbyId = async (req: Request, res: Response) => {
    const { productId } = req.params;
    if (!productId) {
        return res.status(400).json({ status: false, message: "Missing productId" });
    }
    try {
        // Fetch product
        const productArr = await db.select().from(products).where(eq(products.id, Number(productId)));
        if (!productArr || productArr.length === 0) {
            return res.status(404).json({ status: false, message: "Product not found" });
        }
        const product = productArr[0];

        // Fetch all images for this product (assuming mediaLibrary has productId or use a join table if exists)
        // If only featuredImageId is available, just use that
        // Get host and port from request
        const host = req.get('host');
        const protocol = req.protocol;
        let imageUrls: string[] = [];
        if (product.featuredImageId) {
            const imageArr = await db.select({ fileName: mediaLibrary.fileName }).from(mediaLibrary).where(eq(mediaLibrary.id, product.featuredImageId));
            imageUrls = imageArr.map(img => `${protocol}://${host}/uploads/${img.fileName}`);
        }
        // If you have a product_images table, fetch all images here

        // Fetch attributes and their values/options
        const assignments = await db.select().from(productAttributeAssignments).where(eq(productAttributeAssignments.productId, product.id));
        const attributeIds = assignments.map(a => a.attributeId);
        const optionIds = assignments.map(a => a.optionId).filter(id => id != null);

        let attributesMeta: any[] = [];
        let optionsMeta: any[] = [];
        if (attributeIds.length > 0) {
            attributesMeta = await db.select().from(productAttributes).where(inArray(productAttributes.id, attributeIds));
        }
        if (optionIds.length > 0) {
            optionsMeta = await db.select().from(productAttributeOptions).where(inArray(productAttributeOptions.id, optionIds));
        }
        const attrMetaMap = Object.fromEntries(attributesMeta.map(a => [a.id, a]));
        const optionMetaMap = Object.fromEntries(optionsMeta.map(o => [o.id, o]));

        const attributes = assignments.map(assign => {
            const attrMeta = attrMetaMap[assign.attributeId] || {};
            let value: any = null;
            let option: any = null;
            if (attrMeta.dataType === "select") {
                option = assign.optionId ? optionMetaMap[assign.optionId] : null;
                value = option ? option.value : null;
            } else {
                value = assign.customValue;
            }
            return {
                assignmentId: assign.id,
                attributeId: assign.attributeId,
                attributeName: attrMeta.name,
                attributeSlug: attrMeta.slug,
                dataType: attrMeta.dataType,
                value,
                option: option ? { id: option.id, value: option.value, slug: option.slug } : null,
                customValue: assign.customValue,
            };
        });

        // Fetch category info
        let category = null;
        if (product.categoryId) {
            const categoryArr = await db.select({ id: categories.id, name: categories.name }).from(categories).where(eq(categories.id, product.categoryId));
            if (categoryArr.length > 0) category = categoryArr[0];
        }

        // Fetch important store info
        let store = null;
        if (product.storeId) {
            const storeArr = await db.select({ id: stores.id, storeName: stores.storeName, slug: stores.slug, description: stores.description }).from(stores).where(eq(stores.id, product.storeId));
            if (storeArr.length > 0) store = storeArr[0];
        }

        // Build response
        const response = {
            id: product.id,
            name: product.name,
            description: product.description,
            price: product.price,
            imageUrls,
            attributes,
            category,
            store,
        };
        res.status(200).json({ status: true, product: response });
    } catch (error) {
        res.status(500).json({ status: false, message: "Failed to fetch product detail" });
    }
};


// Get all categories (public, no login required)
export const getAllCategories = async (req: Request, res: Response) => {
    try {
        const categoryList = await db.select().from(categories);
        res.status(200).json({ status: true, categories: categoryList });
    } catch (error) {
        res.status(500).json({ status: false, message: "Failed to fetch categories" });
    }
};

// Get products by category (public, no login required)
export const getProducts = async (req: Request, res: Response) => {
    const { categoryId, page, limit, offset, attributeFilters }: { categoryId?: string; page?: string; limit?: string; offset?: string; attributeFilters?: string[] | string } = req.query;
    const limitValue = limit && parseInt(limit) > 0 ? parseInt(limit) : 10;
    const pageValue = page && parseInt(page) > 0 ? parseInt(page) : 1;
    const offsetValue = offset ? parseInt(offset) : (pageValue - 1) * limitValue;
    try {
        // Build base filter
        let filter = undefined;
        if (categoryId) {
            filter = eq(products.categoryId, Number(categoryId));
        }

        // Parse attribute filters
        let attributeFilterArr: string[] = [];
        if (attributeFilters) {
            if (Array.isArray(attributeFilters)) {
                attributeFilterArr = attributeFilters;
            } else if (typeof attributeFilters === "string") {
                attributeFilterArr = [attributeFilters];
            }
        }

        // Prepare attribute filter objects
        const parsedAttributeFilters: { attributeId: number; optionId?: number; customValue?: string }[] = [];
        for (const filterStr of attributeFilterArr) {
            const [attrIdStr, valueStr] = filterStr.split(":");
            const attributeId = Number(attrIdStr);
            if (!isNaN(attributeId) && valueStr !== undefined) {
                // Try to parse as number (optionId), else treat as custom value
                const optionId = Number(valueStr);
                if (!isNaN(optionId)) {
                    parsedAttributeFilters.push({ attributeId, optionId });
                } else {
                    parsedAttributeFilters.push({ attributeId, customValue: valueStr });
                }
            }
        }

        // Get all products matching category (if any)
        let baseProductQuery = db.select().from(products);
        const filteredProductQuery = filter ? baseProductQuery.where(filter) : baseProductQuery;

        let productList = await filteredProductQuery;

        // If attribute filters are present, filter products by attributes (AND logic)
        if (parsedAttributeFilters.length > 0 && productList.length > 0) {
            const productIds = productList.map(p => p.id);
            // Get all assignments for these products
            const assignments = await db.select().from(productAttributeAssignments).where(inArray(productAttributeAssignments.productId, productIds));
            // For each product, check if it matches all attribute filters
            const productIdSet = new Set<number>();
            for (const p of productList) {
                let matchesAll = true;
                for (const attrFilter of parsedAttributeFilters) {
                    const found = assignments.find(a => a.productId === p.id && a.attributeId === attrFilter.attributeId && (
                        (attrFilter.optionId !== undefined && a.optionId === attrFilter.optionId) ||
                        (attrFilter.customValue !== undefined && a.customValue === attrFilter.customValue)
                    ));
                    if (!found) {
                        matchesAll = false;
                        break;
                    }
                }
                if (matchesAll) productIdSet.add(p.id);
            }
            productList = productList.filter(p => productIdSet.has(p.id));
        }

        // Sort by price ascending
        productList = productList.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

        // Pagination
        const totalCount = productList.length;
        const totalPages = Math.ceil(totalCount / (limitValue > 0 ? limitValue : 1));
        const pagesArray = Array.from({ length: totalPages }, (_, i) => i + 1);
        const paginatedProducts = productList.slice(offsetValue, offsetValue + limitValue);

        if (!paginatedProducts || paginatedProducts.length === 0) {
            return res.status(200).json({ status: true, products: [], pagination: { currentPage: pageValue, limit: limitValue, totalProducts: 0, totalPages: 0, pages: [], hasNextPage: false, hasPreviousPage: false } });
        }

        // Collect IDs
        const storeIds = paginatedProducts.map(p => p.storeId).filter(id => id != null);
        const featuredImageIds = paginatedProducts.map(p => p.featuredImageId).filter(id => id != null);
        const categoryIds = paginatedProducts.map(p => p.categoryId).filter(id => id != null);
        const paginatedProductIds = paginatedProducts.map(p => p.id);

        // Fetch related names
        const storesArr = storeIds.length > 0 ? await db.select({ id: stores.id, storeName: stores.storeName }).from(stores).where(inArray(stores.id, storeIds)) : [];
        const storeMap = Object.fromEntries(storesArr.map(s => [s.id, s.storeName]));

        const categoriesArr = categoryIds.length > 0 ? await db.select({ id: categories.id, name: categories.name }).from(categories).where(inArray(categories.id, categoryIds)) : [];
        const categoryMap = Object.fromEntries(categoriesArr.map(c => [c.id, c.name]));

        const imagesArr = featuredImageIds.length > 0 ? await db.select({ id: mediaLibrary.id, fileName: mediaLibrary.fileName }).from(mediaLibrary).where(inArray(mediaLibrary.id, featuredImageIds)) : [];
        const imageMap = Object.fromEntries(imagesArr.map(i => [i.id, i.fileName]));

        // Fetch attributes
        let attributeAssignments: any[] = [];
        if (paginatedProductIds.length > 0) {
            attributeAssignments = await db.select().from(productAttributeAssignments).where(inArray(productAttributeAssignments.productId, paginatedProductIds));
        }
        const attributeIds = attributeAssignments.map(a => a.attributeId);
        const optionIds = attributeAssignments.map(a => a.optionId).filter(id => id != null);

        let attributesMeta: any[] = [];
        let optionsMeta: any[] = [];
        if (attributeIds.length > 0) {
            attributesMeta = await db.select().from(productAttributes).where(inArray(productAttributes.id, attributeIds));
        }
        if (optionIds.length > 0) {
            optionsMeta = await db.select().from(productAttributeOptions).where(inArray(productAttributeOptions.id, optionIds));
        }
        const attrMetaMap = Object.fromEntries(attributesMeta.map(a => [a.id, a]));
        const optionMetaMap = Object.fromEntries(optionsMeta.map(o => [o.id, o]));

        // Group assignments by productId
        const assignmentsByProduct: Record<number, any[]> = {};
        for (const assign of attributeAssignments) {
            if (!assignmentsByProduct[assign.productId]) assignmentsByProduct[assign.productId] = [];
            const attrMeta = attrMetaMap[assign.attributeId] || {};
            let value: any = null;
            let option: any = null;
            if (attrMeta.dataType === "select") {
                option = assign.optionId ? optionMetaMap[assign.optionId] : null;
                value = option ? option.value : null;
            } else {
                value = assign.customValue;
            }
            assignmentsByProduct[assign.productId].push({
                assignmentId: assign.id,
                attributeId: assign.attributeId,
                attributeName: attrMeta.name,
                attributeSlug: attrMeta.slug,
                dataType: attrMeta.dataType,
                value,
                option: option ? { id: option.id, value: option.value, slug: option.slug } : null,
                customValue: assign.customValue,
            });
        }

        // Build enriched product list
        const host = req.get('host');
        const protocol = req.protocol;
        const enrichedProducts = paginatedProducts.map(p => {
            const fileName = p.featuredImageId ? imageMap[p.featuredImageId] || null : null;
            const imageUrl = fileName ? `${protocol}://${host}/uploads/${fileName}` : null;
            return {
                id: p.id,
                name: p.name,
                storeName: p.storeId ? storeMap[p.storeId] || null : null,
                categoryName: p.categoryId ? categoryMap[p.categoryId] || null : null,
                featuredImage: fileName,
                imageUrl,
                attributes: assignmentsByProduct[p.id] || [],
            };
        });

        // Pagination info
        const pagination = {
            currentPage: pageValue,
            limit: limitValue,
            totalProducts: totalCount,
            totalPages,
            pages: pagesArray,
            hasNextPage: pageValue < totalPages,
            hasPreviousPage: pageValue > 1,
        };

        res.status(200).json({ status: true, products: enrichedProducts, pagination });
    } catch (error) {
        res.status(500).json({ status: false, message: "Failed to fetch products" });
    }
};
