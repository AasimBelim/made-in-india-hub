import multer from "multer";
import path from "path";
import fs from "fs";
// Multer storage config for image uploads
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, "../../public/uploads");
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    }
});

export const upload = multer({ storage });

import { Request, Response } from "express";
import { eq, and } from "drizzle-orm";
import db from "@/db/db";
import { categories, mediaLibrary, productAttributeAssignments, productAttributeOptions, productAttributes, products, stores, storeUsers } from "@/db/schema";
import { handleMediaUpload } from "../helpers/media.helper";



/**
 * Common function to verify if the user is authorized as admin or vendor.
 * @param req - Express request object
 * @param storeId - Store ID to verify for vendors
 * @returns {Promise<{ status: boolean; error?: string }>} - Verification result
 */
export const verifyAdminOrVendor = async (req: Request, storeId?: number): Promise<{ status: boolean; error?: string }> => {
    let currentrole = req.body.currentrole;
    
    // Check currentrole in params if not found in body
    if (!currentrole) {
        currentrole = req.query.currentrole as string;
    }
    
    if (currentrole !== "admin" && currentrole !== "vendor") {
        return { status: false, error: "Unauthorized: Only admin or vendor can perform this action" };
    }

    if (currentrole === "vendor") {
        const userId = req.userId; // Use userId from verifyToken middleware

        if (!userId) {
            return { status: false, error: "Unauthorized: Invalid token" };
        }
        
        if (storeId) {
            const store = await db
                .select()
                .from(storeUsers)
                .where(and(eq(storeUsers.storeId, storeId), eq(storeUsers.userId, userId)))
                .limit(1);

            if (store.length === 0) {
                return { status: false, error: "Unauthorized: You are not assigned to this store" };
            }
        }
    }

    return { status: true };
};



/**
 * Controller to create a product with proper image upload flow (multipart/form-data)
 * Expects image file in req.file (field: 'featuredImage') and product data in req.body
 */
export const createProduct = async (req: Request, res: Response) => {    

    try {
        let { storeId, attributes = [] } = req.body;
        // Parse attributes if sent as a string (e.g., from form-data)
        if (typeof attributes === "string") {
            try {
                attributes = JSON.parse(attributes);
            } catch {
                attributes = [];
            }
        }

        // 1️⃣ Verify admin/vendor
        const verification = await verifyAdminOrVendor(req, storeId);
        if (!verification.status) {
            return res.status(403).json({ error: verification.error });
        }

        let featuredImageId: number | null = null;

        // 2️⃣ Handle image upload via multer (form-data) or base64/binary in req.body
        if (req.file) {
            // Multer file upload (form-data)
            const existingMedia = await db
                .select()
                .from(mediaLibrary)
                .where(eq(mediaLibrary.fileName, req.file.originalname))
                .limit(1);
            if (existingMedia.length > 0) {
                featuredImageId = existingMedia[0].id;
                try { fs.unlinkSync(req.file.path); } catch {}
            } else {
                const [media] = await db.insert(mediaLibrary).values({
                    fileName: req.file.originalname,
                    fileUrl: `/uploads/${req.file.filename}`,
                    mimeType: req.file.mimetype,
                    fileSize: req.file.size,
                    uploadedBy: req.body.createdBy ? Number(req.body.createdBy) : null,
                }).returning();
                featuredImageId = media.id;
            }
        } else if (req.body.featuredImage && typeof req.body.featuredImage === 'object' && req.body.featuredImage.data && req.body.featuredImage.fileName) {
            // Binary/base64 image in JSON body: { fileName, data (base64), mimeType }
            const { fileName, data, mimeType } = req.body.featuredImage;
            const existingMedia = await db
                .select()
                .from(mediaLibrary)
                .where(eq(mediaLibrary.fileName, fileName))
                .limit(1);
            if (existingMedia.length > 0) {
                featuredImageId = existingMedia[0].id;
            } else {
                // Save file to disk
                const uploadPath = path.join(__dirname, "../../public/uploads");
                if (!fs.existsSync(uploadPath)) {
                    fs.mkdirSync(uploadPath, { recursive: true });
                }
                const filePath = path.join(uploadPath, fileName);
                const buffer = Buffer.from(data, 'base64');
                fs.writeFileSync(filePath, buffer);
                const stats = fs.statSync(filePath);
                const [media] = await db.insert(mediaLibrary).values({
                    fileName,
                    fileUrl: `/uploads/${fileName}`,
                    mimeType: mimeType || 'application/octet-stream',
                    fileSize: stats.size,
                    uploadedBy: req.body.createdBy ? Number(req.body.createdBy) : null,
                }).returning();
                featuredImageId = media.id;
            }
        }

        // 3️⃣ Create Product
        const [newProduct] = await db.insert(products).values({
            name: req.body.name,
            slug: req.body.slug,
            description: req.body.description,
            shortDescription: req.body.shortDescription,
            storeId,
            categoryId: req.body.categoryId,
            createdBy: req.body.createdBy,
            price: req.body.price,
            compareAtPrice: req.body.compareAtPrice,
            stock: req.body.stock,
            sku: req.body.sku,
            featuredImageId,
            productStatus: req.body.productStatus,
            status: req.body.status,
            metaTitle: req.body.metaTitle,
            metaDescription: req.body.metaDescription,
        }).returning();

        const productId = newProduct.id;

        // 4️⃣ Handle Attribute Assignments (same as before)
        if (attributes.length > 0) {
            const attributeRows = [];
            for (const attr of attributes) {
                const attributeResult = await db
                    .select()
                    .from(productAttributes)
                    .where(eq(productAttributes.id, attr.attributeId))
                    .limit(1);
                const attribute = attributeResult[0];
                if (!attribute) throw new Error(`Attribute not found`);
                if (attribute.dataType === "select") {
                    if (!attr.optionId) throw new Error(`Option required for attribute ${attribute.name}`);
                    if (attr.customValue) throw new Error(`Custom value not allowed for select attribute ${attribute.name}`);
                    const optionResult = await db
                        .select()
                        .from(productAttributeOptions)
                        .where(and(
                            eq(productAttributeOptions.id, attr.optionId),
                            eq(productAttributeOptions.attributeId, attr.attributeId)
                        ))
                        .limit(1);
                    const option = optionResult[0];
                    if (!option) throw new Error(`Invalid option for attribute ${attribute.name}`);
                    attributeRows.push({
                        productId,
                        attributeId: attr.attributeId,
                        optionId: attr.optionId,
                        customValue: null,
                    });
                } else {
                    if (
                        attr.customValue === undefined ||
                        attr.customValue === null ||
                        attr.customValue === ""
                    ) throw new Error(`Value required for attribute ${attribute.name}`);
                    if (attr.optionId) throw new Error(`Option not allowed for non-select attribute ${attribute.name}`);
                    attributeRows.push({
                        productId,
                        attributeId: attr.attributeId,
                        optionId: null,
                        customValue: String(attr.customValue),
                    });
                }
            }
            await db.insert(productAttributeAssignments).values(attributeRows);
        }

        res.status(201).json(newProduct);
    } catch (error: any) {
        console.error(error);
        res.status(500).json({
            error: error.message || "Failed to create product with image"
        });
    }
};

// Get all products
export const getAllProducts = async (req: Request, res: Response) => {
    try {
        // 1️⃣ Parse pagination and role
        const { page, limit, offset }: { page?: string; limit?: string; offset?: string } = req.query;
        const limitValue = limit ? parseInt(limit) : 10;
        const pageValue = page ? parseInt(page) : 1;
        const offsetValue = offset ? parseInt(offset) : (pageValue - 1) * (limitValue > 0 ? limitValue : 0);

        // 2️⃣ Determine role and store filtering
        let currentRole = req.body.currentrole || req.query.currentrole;
        if (!currentRole && req.user) currentRole = req.user.currentrole;
        let storeIdParam: number | undefined = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;

        let totalCount = 0;
        let countResult;
        let pagedProducts;

        // 3️⃣ Vendor: filter by assigned stores
        if (currentRole === 'vendor') {
            const userId = req.userId;
            if (!userId) {
                return res.status(403).json({ status: false, message: 'Unauthorized: Invalid token' });
            }
            const assignedStores = await db
                .select({ storeId: storeUsers.storeId })
                .from(storeUsers)
                .where(eq(storeUsers.userId, userId));
            const storeIds = assignedStores.map(s => s.storeId);
            if (storeIds.length === 0) {
                return res.status(200).json({
                    status: true,
                    message: 'No products found',
                    products: [],
                    pagination: {
                        currentPage: pageValue,
                        limit: limitValue,
                        totalProducts: 0,
                        totalPages: 0,
                        pages: [],
                        hasNextPage: false,
                        hasPreviousPage: false
                    }
                });
            }
            const { inArray } = await import('drizzle-orm');
            countResult = await db
                .select({ id: products.id })
                .from(products)
                .where(inArray(products.storeId, storeIds));
            totalCount = countResult.length;
            pagedProducts = await db
                .select()
                .from(products)
                .where(inArray(products.storeId, storeIds))
                .limit(limitValue)
                .offset(offsetValue);

        // 4️⃣ Admin: filter by storeId if provided, else all
        } else {
            if (storeIdParam) {
                countResult = await db
                    .select({ id: products.id })
                    .from(products)
                    .where(eq(products.storeId, storeIdParam));
                totalCount = countResult.length;
                pagedProducts = await db
                    .select()
                    .from(products)
                    .where(eq(products.storeId, storeIdParam))
                    .limit(limitValue)
                    .offset(offsetValue);
            } else {
                countResult = await db
                    .select({ id: products.id })
                    .from(products);
                totalCount = countResult.length;
                pagedProducts = await db
                    .select()
                    .from(products)
                    .limit(limitValue)
                    .offset(offsetValue);
            }
        }

        if (!pagedProducts || pagedProducts.length === 0) {
            return res.status(404).json({ status: false, message: "No products found" });
        }

        // Fetch all product IDs in this page
        const productIds = pagedProducts.map(p => p.id);

        // Fetch all attribute assignments for these products
        let attributeAssignments: any[] = [];
        if (productIds.length > 0) {
            attributeAssignments = await db
                .select()
                .from(productAttributeAssignments)
                .where((await import("drizzle-orm")).inArray(productAttributeAssignments.productId, productIds));
        }

        // Fetch all attribute and option IDs needed
        const attributeIds = attributeAssignments.map(a => a.attributeId);
        const optionIds = attributeAssignments.map(a => a.optionId).filter((id): id is number => id !== null && id !== undefined);

        // Fetch attribute metadata
        let attributesMeta: any[] = [];
        if (attributeIds.length > 0) {
            attributesMeta = await db
                .select()
                .from(productAttributes)
                .where((await import("drizzle-orm")).inArray(productAttributes.id, attributeIds));
        }

        // Fetch option values
        let optionsMeta: any[] = [];
        if (optionIds.length > 0) {
            optionsMeta = await db
                .select()
                .from(productAttributeOptions)
                .where((await import("drizzle-orm")).inArray(productAttributeOptions.id, optionIds));
        }

        // Build lookup maps
        const attrMetaMap = Object.fromEntries(attributesMeta.map(a => [a.id, a]));
        const optionMetaMap = Object.fromEntries(optionsMeta.map(o => [o.id, o]));

        // Group assignments by productId
        const assignmentsByProduct: Record<number, any[]> = {};
        for (const assign of attributeAssignments) {
            if (!assignmentsByProduct[assign.productId]) assignmentsByProduct[assign.productId] = [];
            // Compose attribute detail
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


        // Filter out null/undefined from IDs
        const storeIds = pagedProducts.map(product => product.storeId).filter((id): id is number => id !== null && id !== undefined);
        const categoryIds = pagedProducts.map(product => product.categoryId).filter((id): id is number => id !== null && id !== undefined);
        const featuredImageIds = pagedProducts.map(product => product.featuredImageId).filter((id): id is number => id !== null && id !== undefined);

        // Use 'inArray' for multiple IDs
        const { inArray } = await import("drizzle-orm");

        const storesData = storeIds.length > 0
            ? await db
                .select({ id: stores.id, storeName: stores.storeName })
                .from(stores)
                .where(inArray(stores.id, storeIds))
            : [];

        const categoriesData = categoryIds.length > 0
            ? await db
                .select({ id: categories.id, name: categories.name, parentCategoryId: categories.parentCategoryId })
                .from(categories)
                .where(inArray(categories.id, categoryIds))
            : [];

        const parentCategoryIds = categoriesData.map(category => category.parentCategoryId).filter((id): id is number => id !== null && id !== undefined);

        const parentCategoriesData = parentCategoryIds.length > 0
            ? await db
                .select({ id: categories.id, name: categories.name })
                .from(categories)
                .where(inArray(categories.id, parentCategoryIds))
            : [];

        // Fetch featured image file names
        const featuredImagesData = featuredImageIds.length > 0
            ? await db
                .select({ id: mediaLibrary.id, fileName: mediaLibrary.fileName })
                .from(mediaLibrary)
                .where(inArray(mediaLibrary.id, featuredImageIds))
            : [];

        const storeMap: Record<number, string> = {};
        for (const store of storesData) {
            storeMap[store.id] = store.storeName;
        }

        const categoryMap: Record<number, { name: string; parentCategoryId: number | null }> = {};
        for (const category of categoriesData) {
            categoryMap[category.id] = { name: category.name, parentCategoryId: category.parentCategoryId };
        }

        const parentCategoryMap: Record<number, string> = {};
        for (const parentCategory of parentCategoriesData) {
            parentCategoryMap[parentCategory.id] = parentCategory.name;
        }

        const featuredImageMap: Record<number, string> = {};
        for (const img of featuredImagesData) {
            featuredImageMap[img.id] = img.fileName;
        }


        const productsWithNames = pagedProducts.map(product => {
            let category: { name: string | null; parentCategoryId: number | null } = { name: null, parentCategoryId: null };
            if (product.categoryId !== null && product.categoryId !== undefined) {
                category = categoryMap[product.categoryId] || { name: null, parentCategoryId: null };
            }
            return {
                ...product,
                storeName: product.storeId != null ? storeMap[product.storeId] || null : null,
                category: category.name,
                parentCategory: (category.parentCategoryId !== null && category.parentCategoryId !== undefined)
                    ? parentCategoryMap[category.parentCategoryId] || null
                    : null,
                featuredImage: product.featuredImageId != null ? featuredImageMap[product.featuredImageId] || null : null,
                attributes: assignmentsByProduct[product.id] || [],
            };
        });

        const responseData: any = {
            status: true,
            message: "Products retrieved successfully",
            products: productsWithNames,
        };

        const totalPages = Math.ceil(totalCount / (limitValue > 0 ? limitValue : 1));
        const pagesArray = Array.from({ length: totalPages }, (_, i) => i + 1);
        responseData.pagination = {
            currentPage: pageValue,
            limit: limitValue,
            totalProducts: totalCount,
            totalPages,
            pages: pagesArray,
            hasNextPage: pageValue < totalPages,
            hasPreviousPage: pageValue > 1,
        };

        return res.json(responseData);
    } catch (error) {
        console.error("Error fetching products:", error);
        return res.status(500).json({ status: false, message: "Failed to fetch products" });
    }
};

// Get a single product by ID
export const getProductById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const [product] = await db.select().from(products).where(eq(products.id, Number(id)));

        if (!product) {
            return res.status(404).json({ error: "Product not found" });
        }

        // Fetch store name
        let storeName = null;
        if (product.storeId != null) {
            const [store] = await db.select({ storeName: stores.storeName }).from(stores).where(eq(stores.id, product.storeId));
            storeName = store ? store.storeName : null;
        }

        // Fetch category name
        let categoryName = null;
        if (product.categoryId != null) {
            const [category] = await db.select({ name: categories.name }).from(categories).where(eq(categories.id, product.categoryId));
            categoryName = category ? category.name : null;
        }

        // Fetch product attributes
        let attributes: { assignmentId: number; attributeId: number; attributeName: any; attributeSlug: any; dataType: any; value: any; option: { id: any; value: any; slug: any; } | null; customValue: string | null; }[] = [];
        if (product.id != null) {
            // Get assignments
            const attributeAssignments = await db
                .select()
                .from(productAttributeAssignments)
                .where(eq(productAttributeAssignments.productId, product.id));

            // Get attribute IDs and option IDs
            const attributeIds = attributeAssignments.map(a => a.attributeId);
            const optionIds = attributeAssignments.map(a => a.optionId).filter(id => id != null);

            // Get attribute metadata
            let attributesMeta: any[] = [];
            if (attributeIds.length > 0) {
                attributesMeta = await db
                    .select()
                    .from(productAttributes)
                    .where((await import("drizzle-orm")).inArray(productAttributes.id, attributeIds));
            }

            // Get option metadata
            let optionsMeta: any[] = [];
            if (optionIds.length > 0) {
                optionsMeta = await db
                    .select()
                    .from(productAttributeOptions)
                    .where((await import("drizzle-orm")).inArray(productAttributeOptions.id, optionIds));
            }

            // Build lookup maps
            const attrMetaMap = Object.fromEntries(attributesMeta.map(a => [a.id, a]));
            const optionMetaMap = Object.fromEntries(optionsMeta.map(o => [o.id, o]));

            // Compose attributes array
            attributes = attributeAssignments.map(assign => {
                const attrMeta = attrMetaMap[assign.attributeId] || {};
                let value = null;
                let option = null;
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
        }

        res.status(200).json({
            ...product,
            storeName,
            categoryName,
            attributes
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch product" });
    }
};

// Update a product by ID
export const updateProduct = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const productId = Number(id);
        let { storeId, attributes = [] } = req.body;
        // Parse attributes if sent as a string (e.g., from form-data)
        if (typeof attributes === "string") {
            try {
                attributes = JSON.parse(attributes);
            } catch {
                attributes = [];
            }
        }
     
        let featuredImageId: number | null | undefined = undefined;
        // Handle image upload via multer (reuse if exists by original name)
        if (req.file) {
            // Ensure uploadPath exists before handling file
            const uploadPath = path.join(__dirname, "../../public/uploads");
            if (!fs.existsSync(uploadPath)) {
                fs.mkdirSync(uploadPath, { recursive: true });
            }
            const existingMedia = await db
                .select()
                .from(mediaLibrary)
                .where(eq(mediaLibrary.fileName, req.file.originalname))
                .limit(1);
            if (existingMedia.length > 0) {
                featuredImageId = existingMedia[0].id;
                try { fs.unlinkSync(req.file.path); } catch {}
            } else {
                const [media] = await db.insert(mediaLibrary).values({
                    fileName: req.file.originalname,
                    fileUrl: `/uploads/${req.file.filename}`,
                    mimeType: req.file.mimetype,
                    fileSize: req.file.size,
                    uploadedBy: req.body.createdBy ? Number(req.body.createdBy) : null,
                }).returning();
                featuredImageId = media.id;
            }
        } else if (req.body.featuredImage && typeof req.body.featuredImage === 'object' && req.body.featuredImage.data && req.body.featuredImage.fileName) {
            // Binary/base64 image in JSON body: { fileName, data (base64), mimeType }
            const { fileName, data, mimeType } = req.body.featuredImage;
            const existingMedia = await db
                .select()
                .from(mediaLibrary)
                .where(eq(mediaLibrary.fileName, fileName))
                .limit(1);
            if (existingMedia.length > 0) {
                featuredImageId = existingMedia[0].id;
            } else {
                // Save file to disk
                const uploadPath = path.join(__dirname, "../../public/uploads");
                if (!fs.existsSync(uploadPath)) {
                    fs.mkdirSync(uploadPath, { recursive: true });
                }
                const filePath = path.join(uploadPath, fileName);
                const buffer = Buffer.from(data, 'base64');
                fs.writeFileSync(filePath, buffer);
                const stats = fs.statSync(filePath);
                const [media] = await db.insert(mediaLibrary).values({
                    fileName,
                    fileUrl: `/uploads/${fileName}`,
                    mimeType: mimeType || 'application/octet-stream',
                    fileSize: stats.size,
                    uploadedBy: req.body.createdBy ? Number(req.body.createdBy) : null,
                }).returning();
                featuredImageId = media.id;
            }
        }

        const result = await db.transaction(async (tx) => {
            // Prepare update data with type conversion
            const updateData: any = {
                name: req.body.name,
                slug: req.body.slug,
                description: req.body.description,
                shortDescription: req.body.shortDescription,
                storeId: req.body.storeId !== undefined ? Number(req.body.storeId) : undefined,
                categoryId: req.body.categoryId !== undefined ? Number(req.body.categoryId) : undefined,
                createdBy: req.body.createdBy !== undefined ? Number(req.body.createdBy) : undefined,
                price: req.body.price !== undefined ? Number(req.body.price) : undefined,
                compareAtPrice: req.body.compareAtPrice !== undefined ? Number(req.body.compareAtPrice) : undefined,
                stock: req.body.stock !== undefined ? Number(req.body.stock) : undefined,
                sku: req.body.sku,
                featuredImageId: featuredImageId !== undefined ? featuredImageId : req.body.featuredImageId,
                productStatus: req.body.productStatus,
                status: typeof req.body.status === 'boolean' ? req.body.status : req.body.status === 'true' ? true : req.body.status === 'false' ? false : req.body.status,
                metaTitle: req.body.metaTitle,
                metaDescription: req.body.metaDescription,
            };

            // Remove undefined fields (so we don't try to set them in the DB)
            Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

            // Update product
            const [updatedProduct] = await tx
                .update(products)
                .set(updateData)
                .where(eq(products.id, productId))
                .returning();

            if (!updatedProduct) {
                throw new Error("Product not found");
            }

            

            // Partial Attribute Update: Only update or insert provided attributes
            if (attributes.length > 0) {
                for (const attr of attributes) {
                    const attributeResult = await tx
                        .select()
                        .from(productAttributes)
                        .where(eq(productAttributes.id, attr.attributeId))
                        .limit(1);
                    const attribute = attributeResult[0];
                    if (!attribute) throw new Error(`Attribute ID ${attr.attributeId} not found`);
                    // Remove existing assignment for this attribute
                    await tx
                        .delete(productAttributeAssignments)
                        .where(
                            and(
                                eq(productAttributeAssignments.productId, productId),
                                eq(productAttributeAssignments.attributeId, attr.attributeId)
                            )
                        );
                    if (attribute.dataType === "select") {
                        if (!attr.optionId) throw new Error(`Option required for ${attribute.name}`);
                        await tx.insert(productAttributeAssignments).values({
                            productId,
                            attributeId: attr.attributeId,
                            optionId: attr.optionId,
                            customValue: null,
                        });
                    } else {
                        if (attr.customValue === undefined || attr.customValue === null || attr.customValue === "") {
                            throw new Error(`Value required for ${attribute.name}`);
                        }
                        await tx.insert(productAttributeAssignments).values({
                            productId,
                            attributeId: attr.attributeId,
                            optionId: null,
                            customValue: String(attr.customValue),
                        });
                    }
                }
            }
            return updatedProduct;
        });
        res.status(200).json(result);
    } catch (error: any) {
        console.error(error);
        res.status(500).json({
            error: error.message || "Failed to update product"
        });
    }
};

// Delete a product by ID
export const deleteProduct = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        
        // currentrole should come from req.body, not params
        // Fetch the storeId from the products table based on productId
        const product = await db.select({ storeId: products.storeId }).from(products).where(eq(products.id, Number(id))).limit(1);

        if (!product.length) {
            return res.status(404).json({ error: "Product not found" });
        }

        const storeId = product[0].storeId;

        // Pass req directly, currentrole is expected in req.body
        const verification = await verifyAdminOrVendor(req, storeId);
        if (!verification.status) {
            return res.status(403).json({ error: verification.error });
        }

        const deletedProduct = await db.delete(products).where(eq(products.id, Number(id))).returning();

        if (!deletedProduct.length) {
            return res.status(404).json({ error: "Product not found" });
        }

        res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to delete product" });
    }
};
