import multer from "multer";
import path from "path";
import fs from "fs";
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

export const storeUpload = multer({ storage });
/**
 * Controller to create a store with proper image upload flow (multipart/form-data)
 * Expects image files in req.files (fields: 'logoImage', 'bannerImage') and store data in req.body
 */

import { Request, Response } from "express";
import { stores, storeUsers, mediaLibrary, roles, products, categories, users } from "../../db/schema";
import { and, eq, desc, sql, inArray } from "drizzle-orm";
import db from "@/db/db";
import { handleMediaUpload } from "../helpers/media.helper";


export const createStore = async (req: Request, res: Response) => {
    let { storeName, slug, description, status, roleName, ownerUserIds } = req.body;

    // Normalize ownerUserIds to always be an array
    if (typeof ownerUserIds === 'string') {
        try {
            // Try to parse as JSON array string
            const parsed = JSON.parse(ownerUserIds);
            if (Array.isArray(parsed)) {
                ownerUserIds = parsed;
            } else {
                ownerUserIds = [ownerUserIds];
            }
        } catch {
            ownerUserIds = [ownerUserIds];
        }
    }

    if (!storeName || !roleName || !Array.isArray(ownerUserIds) || ownerUserIds.length === 0) {
        return res.status(400).json({ error: "Store name, role name, and at least one owner user ID are required" });
    }

    try {
        // Handle logo image (multipart/form-data or base64/binary)
        let logoImageId: number | null = null;
        if (req.files && (req.files as any).logoImage && (req.files as any).logoImage[0]) {
            // Multer file upload (form-data)
            const logoFile = (req.files as any).logoImage[0];
            const existingLogo = await db.select().from(mediaLibrary).where(eq(mediaLibrary.fileName, logoFile.originalname)).limit(1);
            if (existingLogo.length > 0) {
                logoImageId = existingLogo[0].id;
                try { fs.unlinkSync(logoFile.path); } catch {}
            } else {
                const [media] = await db.insert(mediaLibrary).values({
                    fileName: logoFile.originalname,
                    fileUrl: `/uploads/${logoFile.filename}`,
                    mimeType: logoFile.mimetype,
                    fileSize: logoFile.size,
                    uploadedBy: ownerUserIds[0] ? Number(ownerUserIds[0]) : null,
                }).returning();
                logoImageId = media.id;
            }
        } else if (req.body.logoImage && typeof req.body.logoImage === 'object' && req.body.logoImage.data && req.body.logoImage.fileName) {
            // Binary/base64 image in JSON body: { fileName, data (base64), mimeType }
            const { fileName, data, mimeType } = req.body.logoImage;
            const existingLogo = await db.select().from(mediaLibrary).where(eq(mediaLibrary.fileName, fileName)).limit(1);
            if (existingLogo.length > 0) {
                logoImageId = existingLogo[0].id;
            } else {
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
                    uploadedBy: ownerUserIds[0] ? Number(ownerUserIds[0]) : null,
                }).returning();
                logoImageId = media.id;
            }
        }

        // Handle banner image (multipart/form-data or base64/binary)
        let bannerImageId: number | null = null;
        if (req.files && (req.files as any).bannerImage && (req.files as any).bannerImage[0]) {
            // Multer file upload (form-data)
            const bannerFile = (req.files as any).bannerImage[0];
            const existingBanner = await db.select().from(mediaLibrary).where(eq(mediaLibrary.fileName, bannerFile.originalname)).limit(1);
            if (existingBanner.length > 0) {
                bannerImageId = existingBanner[0].id;
                try { fs.unlinkSync(bannerFile.path); } catch {}
            } else {
                const [media] = await db.insert(mediaLibrary).values({
                    fileName: bannerFile.originalname,
                    fileUrl: `/uploads/${bannerFile.filename}`,
                    mimeType: bannerFile.mimetype,
                    fileSize: bannerFile.size,
                    uploadedBy: ownerUserIds[0] ? Number(ownerUserIds[0]) : null,
                }).returning();
                bannerImageId = media.id;
            }
        } else if (req.body.bannerImage && typeof req.body.bannerImage === 'object' && req.body.bannerImage.data && req.body.bannerImage.fileName) {
            // Binary/base64 image in JSON body: { fileName, data (base64), mimeType }
            const { fileName, data, mimeType } = req.body.bannerImage;
            const existingBanner = await db.select().from(mediaLibrary).where(eq(mediaLibrary.fileName, fileName)).limit(1);
            if (existingBanner.length > 0) {
                bannerImageId = existingBanner[0].id;
            } else {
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
                    uploadedBy: ownerUserIds[0] ? Number(ownerUserIds[0]) : null,
                }).returning();
                bannerImageId = media.id;
            }
        }

        // Fetch roleId from roles table
        const roleData = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, roleName)).limit(1);
        if (!roleData || roleData.length === 0) {
            return res.status(400).json({ error: "Invalid role name" });
        }
        const roleId = roleData[0].id;

        const newStore = await db.insert(stores).values({
            storeName,
            slug,
            description,
            logoImageId,
            bannerImageId,
            status,
        }).returning();

        if (newStore.length > 0) {
            // Add entries to store_users table for all ownerUserIds
            for (const userId of ownerUserIds) {
                await db.insert(storeUsers).values({
                    storeId: newStore[0].id,
                    userId,
                    roleId,
                });
            }
        }

        res.status(201).json(newStore);
    } catch (error) {
        res.status(500).json({ error: "Failed to create store with images" });
    }
};

// Get all stores
// Updated getAllStores to include users for each store
export const getAllStores = async (req: Request, res: Response) => {
    try {
        const { page, limit, offset }: { page?: string; limit?: string; offset?: string } = req.query;

        const limitValue = limit ? parseInt(limit) : 10;
        const pageValue = page ? parseInt(page) : 1;
        const offsetValue = offset ? parseInt(offset) : (pageValue - 1) * (limitValue > 0 ? limitValue : 0);

        let totalCount = 0;
        const countResult = await db.select({ id: stores.id }).from(stores);
        totalCount = countResult.length;

        const pagedStores = await db
            .select({
                id: stores.id,
                storeName: stores.storeName,
                slug: stores.slug,
                description: stores.description,
                logoImageId: stores.logoImageId,
                bannerImageId: stores.bannerImageId,
                status: stores.status,
                createdAt: stores.createdAt,
            })
            .from(stores)
            .orderBy(desc(stores.id))
            .limit(limitValue)
            .offset(offsetValue);

        if (!pagedStores || pagedStores.length === 0) {
            return res.status(404).json({ status: false, message: "No stores found" });
        }

        // Fetch image names for logo and banner
        const imageIds = pagedStores
            .flatMap(store => [store.logoImageId, store.bannerImageId])
            .filter((id): id is number => typeof id === 'number');
        const images = imageIds.length > 0
            ? await db
                .select({ id: mediaLibrary.id, fileName: mediaLibrary.fileName })
                .from(mediaLibrary)
                .where(inArray(mediaLibrary.id, imageIds))
            : [];

        const host = req.get('host');
        const protocol = req.protocol;
        const imageMap = Object.fromEntries(images.map(image => [image.id, image.fileName]));

        // Fetch users for each store
        const storeIds = pagedStores.map(store => store.id);
        const storeUsersData = await db
            .select({
                storeId: storeUsers.storeId,
                userId: storeUsers.userId,
                roleName: roles.roleName,
            })
            .from(storeUsers)
            .leftJoin(roles, eq(storeUsers.roleId, roles.id))
            .where(inArray(storeUsers.storeId, storeIds));

        // Map users to their respective stores
        const usersByStore: Record<number, any[]> = {};
        for (const storeId of storeIds) {
            usersByStore[storeId] = storeUsersData.filter(user => user.storeId === storeId);
        }

        const storesWithUsers = pagedStores.map(store => {
            const logoFile = store.logoImageId != null ? imageMap[store.logoImageId] || null : null;
            const bannerFile = store.bannerImageId != null ? imageMap[store.bannerImageId] || null : null;
            return {
                ...store,
                logoImageUrl: logoFile ? `${protocol}://${host}/uploads/${logoFile}` : null,
                bannerImageUrl: bannerFile ? `${protocol}://${host}/uploads/${bannerFile}` : null,
                users: usersByStore[store.id] || [],
            };
        });

        const responseData: any = {
            status: true,
            message: "Store list retrieved successfully",
            stores: storesWithUsers,
        };

        const totalPages = Math.ceil(totalCount / (limitValue > 0 ? limitValue : 1));
        const pagesArray = Array.from({ length: totalPages }, (_, i) => i + 1);
        responseData.pagination = {
            currentPage: pageValue,
            limit: limitValue,
            totalStores: totalCount,
            totalPages,
            pages: pagesArray,
            hasNextPage: pageValue < totalPages,
            hasPreviousPage: pageValue > 1,
        };

        return res.json(responseData);
    } catch (error) {
        console.error("Error during store retrieval:", error);
        return res.status(500).json({ status: false, message: "Failed to fetch stores" });
    }
};

// Get a single store by ID
// Updated getStoreById to include users of the store
export const getStoreById = async (req: Request, res: Response) => {
    const { id  } = req.params;
    // Check if user is assigned to this store
    const userId = req.userId;
    const currentrole = req.body.currentrole || req.query.currentrole;
    if (userId && currentrole !== 'admin') {
        const assigned = await db.select().from(storeUsers).where(and(eq(storeUsers.storeId, Number(id)), eq(storeUsers.userId, userId))).limit(1);
        if (assigned.length === 0) {
            return res.status(403).json({ status: false, message: "Forbidden: User is not assigned to this store" });
        }
    }
    try {
        // Fetch store details
        const store = await db
            .select({
                id: stores.id,
                storeName: stores.storeName,
                slug: stores.slug,
                description: stores.description,
                logoImageId: stores.logoImageId,
                bannerImageId: stores.bannerImageId,
                status: stores.status,
                createdAt: stores.createdAt,
            })
            .from(stores)
            .where(eq(stores.id, Number(id)));

        if (store.length === 0) {
            return res.status(404).json({ error: "Store not found" });
        }
        const storeData = store[0];

        // Fetch image names for logo and banner
        const imageIds = [storeData.logoImageId, storeData.bannerImageId].filter(Boolean);
        const validImageIds = imageIds.filter((imgId): imgId is number => typeof imgId === 'number');
        const images = validImageIds.length > 0
            ? await db
                .select({ id: mediaLibrary.id, fileName: mediaLibrary.fileName })
                .from(mediaLibrary)
                .where(inArray(mediaLibrary.id, validImageIds))
            : [];
        const host = req.get('host');
        const protocol = req.protocol;
        const imageMap = Object.fromEntries(images.map(image => [image.id, image.fileName]));

        // Fetch users associated with the store
        const storeUsersData = await db
            .select({
                userId: storeUsers.userId,
                roleName: roles.roleName,
            })
            .from(storeUsers)
            .leftJoin(roles, eq(storeUsers.roleId, roles.id))
            .where(eq(storeUsers.storeId, Number(id)));

        const storeUserDetails = await db
            .select()
            .from(users)
            .where(inArray(users.id, storeUsersData.map(su => su.userId)));

         const userMap = Object.fromEntries(storeUserDetails.map(user => [user.id, user]));    
        const storeUsersWithDetails = storeUsersData.map(su => ({
            userId: su.userId,
            roleName: su.roleName,
            userDetails: userMap[su.userId] || null,
        }));

        // Fetch products for this store (all fields)
        const productsArr = await db.select().from(products).where(eq(products.storeId, Number(id)));
        const productIds = productsArr.map(p => p.id);

        // Fetch media and categories for products
        const featuredImageIds = productsArr.map(p => p.featuredImageId).filter(id => id != null);
        const categoryIds = productsArr.map(p => p.categoryId).filter(id => id != null);

        const [mediaArr, categoryArr] = await Promise.all([
            featuredImageIds.length > 0 ? db.select().from(mediaLibrary).where(inArray(mediaLibrary.id, featuredImageIds)) : [],
            categoryIds.length > 0 ? db.select().from(categories).where(inArray(categories.id, categoryIds)) : []
        ]);
        const mediaMap = Object.fromEntries(mediaArr.map(m => [m.id, m.fileName]));
        const categoryMap = Object.fromEntries(categoryArr.map(c => [c.id, c.name]));

        // Fetch product attributes
        let attributeAssignments: any[] = [];
        if (productIds.length > 0) {
            const { productAttributeAssignments, productAttributes, productAttributeOptions } = await import("../../db/schema");
            attributeAssignments = await db.select().from(productAttributeAssignments).where(inArray(productAttributeAssignments.productId, productIds));

            const attributeIds = attributeAssignments.map(a => a.attributeId);
            const optionIds = attributeAssignments.map(a => a.optionId).filter((id: any) => id != null);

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
                            // Fetch store-level attributes (attributes assigned to this store)
                            let storeAttributes: any[] = [];
                            const storeAttributeMeta = await db.select().from(productAttributes).where(and(eq(productAttributes.storeId, Number(id))));
                            if (storeAttributeMeta.length > 0) {
                                // For each attribute, fetch its options
                                const storeAttributeIds = storeAttributeMeta.map(a => a.id);
                                let storeAttributeOptions: any[] = [];
                                if (storeAttributeIds.length > 0) {
                                    storeAttributeOptions = await db.select().from(productAttributeOptions).where(inArray(productAttributeOptions.attributeId, storeAttributeIds));
                                }
                                // Group options by attributeId
                                const optionsByAttribute: Record<number, any[]> = {};
                                for (const option of storeAttributeOptions) {
                                    if (!optionsByAttribute[option.attributeId]) optionsByAttribute[option.attributeId] = [];
                                    optionsByAttribute[option.attributeId].push({
                                        id: option.id,
                                        value: option.value,
                                        slug: option.slug,
                                        sortOrder: option.sortOrder
                                    });
                                }
                                // Build storeAttributes array
                                storeAttributes = storeAttributeMeta.map(attr => ({
                                    id: attr.id,
                                    name: attr.name,
                                    slug: attr.slug,
                                    dataType: attr.dataType,
                                    defaultValue: attr.defaultValue,
                                    isRequired: attr.isRequired,
                                    options: optionsByAttribute[attr.id] || []
                                }));
                            }
            for (const assign of attributeAssignments) {
                if (!assignmentsByProduct[assign.productId]) assignmentsByProduct[assign.productId] = [];
                const attrMeta = attrMetaMap[assign.attributeId] || {};
                let value: any = null;
                let option: any = null;
                if (attrMeta.dataType === "select") {
                    option = assign.optionId ? optionMetaMap[assign.optionId] : null;
                    value = option ? option.value : null;
                                storeAttributes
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

            // Attach media/category/attributes to products
            const productsWithDetails = productsArr.map(p => ({
                ...p,
                featuredImage: p.featuredImageId ? mediaMap[p.featuredImageId] || null : null,
                category: p.categoryId ? categoryMap[p.categoryId] || null : null,
                attributes: assignmentsByProduct[p.id] || []
            }));

            // Fetch categories for this store (categories assigned to products in that store)
            const storeCategoryIds = Array.from(new Set(productsWithDetails.map(p => p.categoryId).filter((id: any) => id != null)));
            let storeCategories: any[] = [];
            if (storeCategoryIds.length > 0) {
                // Filter out nulls to satisfy inArray type requirements
                const validStoreCategoryIds = storeCategoryIds.filter((id: any) => id != null);
                if (validStoreCategoryIds.length > 0) {
                    // Filter out nulls to satisfy inArray type requirements
                    const filteredCategoryIds = validStoreCategoryIds.filter((id: any) => id != null);
                    // Filter out nulls and ensure only numbers are passed
                    const cats = filteredCategoryIds.length > 0
                        ? await db.select().from(categories).where(inArray(categories.id, filteredCategoryIds.filter((id: any): id is number => typeof id === 'number')))
                        : [];
                    storeCategories = cats.map(c => ({ id: c.id, name: c.name }));
                }
            }

            const logoFile = (storeData.logoImageId != null && imageMap[storeData.logoImageId]) ? imageMap[storeData.logoImageId] : null;
            const bannerFile = (storeData.bannerImageId != null && imageMap[storeData.bannerImageId]) ? imageMap[storeData.bannerImageId] : null;
            const response = {
                ...storeData,
                logoImageUrl: logoFile ? `${protocol}://${host}/uploads/${logoFile}` : null,
                bannerImageUrl: bannerFile ? `${protocol}://${host}/uploads/${bannerFile}` : null,
                users: storeUsersData,
                storeUserDetails: storeUsersWithDetails,
                categories: storeCategories,
                products: productsWithDetails,
            };
            return res.status(200).json(response);
        } else {
            // No products, fallback to original response
            const response = {
                ...storeData,
                logoImageName: (storeData.logoImageId != null && imageMap[storeData.logoImageId]) ? imageMap[storeData.logoImageId] : null,
                bannerImageName: (storeData.bannerImageId != null && imageMap[storeData.bannerImageId]) ? imageMap[storeData.bannerImageId] : null,
                users: storeUsersData,
                categories: [],
                products: [],
            };
            return res.status(200).json(response);
        }
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch store" });
    }
};


// Updated updateStore function to handle existing and new owners in the store_users table
export const updateStore = async (req: Request, res: Response) => {
    const { id } = req.params;
    let { storeName, slug, description, ownerUserIds, status } = req.body;    

    // Normalize ownerUserIds to always be an array
    if (typeof ownerUserIds === 'string') {
        try {
            const parsed = JSON.parse(ownerUserIds);
            if (Array.isArray(parsed)) {
                ownerUserIds = parsed;
            } else {
                ownerUserIds = [ownerUserIds];
            }
        } catch {
            ownerUserIds = [ownerUserIds];
        }
    }

    try {
        if (!storeName || !slug || !description ) {
            return res.status(400).json({ error: "Store name, slug, description, and at least one owner user ID are required" });
        }

        // Handle logo image (reuse if exists by original name)
        let logoImageId: number | null = null;
        if (req.files && (req.files as any).logoImage && (req.files as any).logoImage[0]) {
            const logoFile = (req.files as any).logoImage[0];
            const existingLogo = await db.select().from(mediaLibrary).where(eq(mediaLibrary.fileName, logoFile.originalname)).limit(1);
            if (existingLogo.length > 0) {
                logoImageId = existingLogo[0].id;
                try { fs.unlinkSync(logoFile.path); } catch {}
            } else {
                const [media] = await db.insert(mediaLibrary).values({
                    fileName: logoFile.originalname,
                    fileUrl: `/uploads/${logoFile.filename}`,
                    mimeType: logoFile.mimetype,
                    fileSize: logoFile.size,
                    uploadedBy: ownerUserIds[0] ? Number(ownerUserIds[0]) : null,
                }).returning();
                logoImageId = media.id;
            }
        }

        // Handle banner image (reuse if exists by original name)
        let bannerImageId: number | null = null;
        if (req.files && (req.files as any).bannerImage && (req.files as any).bannerImage[0]) {
            const bannerFile = (req.files as any).bannerImage[0];
            const existingBanner = await db.select().from(mediaLibrary).where(eq(mediaLibrary.fileName, bannerFile.originalname)).limit(1);
            if (existingBanner.length > 0) {
                bannerImageId = existingBanner[0].id;
                try { fs.unlinkSync(bannerFile.path); } catch {}
            } else {
                const [media] = await db.insert(mediaLibrary).values({
                    fileName: bannerFile.originalname,
                    fileUrl: `/uploads/${bannerFile.filename}`,
                    mimeType: bannerFile.mimetype,
                    fileSize: bannerFile.size,
                    uploadedBy: ownerUserIds[0] ? Number(ownerUserIds[0]) : null,
                }).returning();
                bannerImageId = media.id;
            }
        }

        const updates: any = { storeName, slug, description, status };
        if (logoImageId !== null) updates.logoImageId = logoImageId;
        if (bannerImageId !== null) updates.bannerImageId = bannerImageId;

        // Update the existing store record
        const updatedStore = await db.update(stores).set(updates).where(eq(stores.id, Number(id))).returning();

        if (updatedStore.length === 0) {
            return res.status(404).json({ error: "Store not found" });
        }

        // Fetch the owner's roleId from roles table
        const ownerRole = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, 'owner')).limit(1);
        if (!ownerRole || ownerRole.length === 0) {
            return res.status(400).json({ error: "Owner role not found" });
        }
        const ownerRoleId = ownerRole[0].id;

        // Fetch existing owners for the store
        const existingOwners = await db.select({ userId: storeUsers.userId }).from(storeUsers).where(
            and(eq(storeUsers.storeId, Number(id)), eq(storeUsers.roleId, ownerRoleId))
        );
        const existingOwnerIds = existingOwners.map(owner => owner.userId);

        // Determine owners to add and remove
        const ownersToAdd = ownerUserIds.filter((userId: any) => !existingOwnerIds.includes(userId));
        const ownersToRemove = existingOwnerIds.filter((userId: any) => !ownerUserIds.includes(userId));

        // Remove owners not in the new array
        if (ownersToRemove.length > 0) {
            const { inArray } = await import('drizzle-orm');
            await db.delete(storeUsers).where(
                and(
                    eq(storeUsers.storeId, Number(id)),
                    eq(storeUsers.roleId, ownerRoleId),
                    inArray(storeUsers.userId, ownersToRemove)
                )
            );
        }

        // Add new owners to the store_users table
        for (const userId of ownersToAdd) {
            await db.insert(storeUsers).values({
                storeId: Number(id),
                userId,
                roleId: ownerRoleId,
            });
        }

        res.status(200).json({
            message: "Store updated successfully with multiple owners",
            store: updatedStore[0],
        });
    } catch (error) {
        console.error("Error during store update:", error);
        res.status(500).json({ error: "Failed to update store" });
    }
};

// Delete a store by ID
export const deleteStore = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        // Find the store by ID
        const store = await db.select().from(stores).where(eq(stores.id, Number(id))).limit(1);
        if (store.length === 0) {
            return res.status(404).json({ error: "Store not found" });
        }

        // Fetch the owner's roleId from roles table
        const ownerRole = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, 'owner')).limit(1);
        if (!ownerRole || ownerRole.length === 0) {
            return res.status(400).json({ error: "Owner role not found" });
        }
        const ownerRoleId = ownerRole[0].id;

        // Find and delete the owner of the store from store_users table
        await db.delete(storeUsers).where(
            and(
                eq(storeUsers.storeId, Number(id)),
                eq(storeUsers.roleId, ownerRoleId)
            )
        );

        // Delete the store from the stores table
        const deletedStore = await db.delete(stores).where(eq(stores.id, Number(id))).returning();

        if (deletedStore.length === 0) {
            return res.status(404).json({ error: "Failed to delete store" });
        }

        res.status(200).json({ message: "Store deleted successfully" });
    } catch (error) {
        console.error("Error deleting store", error);
        res.status(500).json({ error: "Failed to delete store" });
    }
};

// Get all store users
export const getAllStoreUsers = async (req: Request, res: Response) => {
    try {
        const allStoreUsers = await db
            .select({
                id: storeUsers.id,
                storeId: storeUsers.storeId,
                userId: storeUsers.userId,
                roleName: roles.roleName, // Join roles table to fetch roleName
                createdAt: storeUsers.createdAt,
            })
            .from(storeUsers)
            .leftJoin(roles, eq(storeUsers.roleId, roles.id));

        res.status(200).json(allStoreUsers);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch store users" });
    }
};

// Get a single store user by ID
export const getStoreUserById = async (req: Request, res: Response) => {
    const { id } = req.params ;
    
    try {
        const storeUser = await db.select().from(storeUsers).where(eq(storeUsers.storeId, Number(id)));
        if (storeUser.length === 0) {
            return res.status(404).json({ error: "Store user not found" });
        }
        res.status(200).json(storeUser[0]);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch store user" });
    }
};
