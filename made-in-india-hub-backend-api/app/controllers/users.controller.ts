import { Response } from 'express';
import db from '../../db/db';
import { users, mediaLibrary, stores, userRolesMapping, storeUsers } from '../../db/schema';
import { eq, desc, and, SQL, inArray } from 'drizzle-orm';
import { strToMd5, verifyEmailFormat } from '../helpers/helpers';
import { AuthRequest } from '../types/express.types';
import { UserQueryParams, CreateUserInput, UpdateUserInput } from '../types/user.types';
import { roles } from '../../db/schema';

export const getAllUsers = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const { email, role, userName, status, page, limit, offset }: UserQueryParams = req.query;
        const whereConditions: SQL[] = [];
        if (email) whereConditions.push(eq(users.email, email));
        if (userName) whereConditions.push(eq(users.userName, userName));
        if (status !== undefined) {
            // Convert status to boolean if it's a string
            let statusValue: boolean;
            if (typeof status === 'string') {
                statusValue = status === 'true';
            } else {
                statusValue = Boolean(status);
            }
            whereConditions.push(eq(users.status, statusValue)); // Filter by status
        }

        const limitValue = limit ? parseInt(limit) : 10;
        const pageValue = page ? parseInt(page) : 1;
        const offsetValue = offset ? parseInt(offset) : (pageValue - 1) * (limitValue > 0 ? limitValue : 0);

        let userData: any[] = [];
        let totalCount = 0;
        if (limitValue !== -1) {
            const countResult = await db.select({ id: users.id }).from(users).where(whereConditions.length > 0 ? and(...whereConditions) : undefined);
            totalCount = countResult.length;

            const pagedUsers = await db.select({
                id: users.id,
                userName: users.userName,
                email: users.email,
                firstName: users.firstName,
                lastName: users.lastName,
                phoneNumber: users.phoneNumber,
                createdAt: users.createdAt,
                status: users.status // Include status field
            }).from(users).where(whereConditions.length > 0 ? and(...whereConditions) : undefined).orderBy(desc(users.id)).limit(limitValue).offset(offsetValue);

            if (!pagedUsers || pagedUsers.length === 0) {
                return res.status(404).json({ status: false, message: 'No users found' });
            }

            const userIds = pagedUsers.map(u => u.id);
            const { inArray } = await import('drizzle-orm');
            const rolesData = await db.select({ userId: userRolesMapping.userId, roleName: roles.roleName }).from(userRolesMapping).leftJoin(roles, eq(userRolesMapping.roleId, roles.id)).where(inArray(userRolesMapping.userId, userIds));

            // Fetch store names for users
            const storesData = await db
                .select({ userId: storeUsers.userId, storeName: stores.storeName })
                .from(storeUsers)
                .leftJoin(stores, eq(storeUsers.storeId, stores.id))
                .where(inArray(storeUsers.userId, userIds));

            const userMap: Record<number, any> = {};
            pagedUsers.forEach(u => {
                userMap[u.id] = {
                    userId: u.id,
                    userName: u.userName,
                    email: u.email,
                    firstName: u.firstName,
                    lastName: u.lastName,
                    phoneNumber: u.phoneNumber,
                    createdAt: u.createdAt,
                    status: u.status, // Include status field
                    roles: [],
                    stores: []
                };
            });
            rolesData.forEach(r => {
                if (userMap[r.userId]) {
                    userMap[r.userId].roles.push(r.roleName);
                }
            });
            storesData.forEach(s => {
                if (userMap[s.userId] && s.storeName) {
                    userMap[s.userId].stores.push(s.storeName);
                }
            });
            userData = Object.values(userMap);
        } else {
            const rawData = await db.select({
                userId: users.id,
                userName: users.userName,
                email: users.email,
                firstName: users.firstName,
                lastName: users.lastName,
                phoneNumber: users.phoneNumber,
                createdAt: users.createdAt,
                status: users.status, // Include status field
                role: roles.roleName
            }).from(users).leftJoin(userRolesMapping, eq(users.id, userRolesMapping.userId)).leftJoin(roles, eq(userRolesMapping.roleId, roles.id)).where(whereConditions.length > 0 ? and(...whereConditions) : undefined).orderBy(desc(users.id));

            if (!rawData || rawData.length <= 0) {
                return res.status(404).json({ status: false, message: 'No users found' });
            }

            const userMap: Record<number, any> = {};
            rawData.forEach(row => {
                if (!userMap[row.userId]) {
                    userMap[row.userId] = {
                        userId: row.userId,
                        userName: row.userName,
                        email: row.email,
                        firstName: row.firstName,
                        lastName: row.lastName,
                        phoneNumber: row.phoneNumber,
                        createdAt: row.createdAt,
                        status: row.status, // Include status field
                        roles: []
                    };
                }
                if (row.role) {
                    userMap[row.userId].roles.push(row.role);
                }
            });
            userData = Object.values(userMap);
        }

        const responseData: any = {
            status: true,
            message: 'User list retrieved successfully',
            userData
        };

        if (limitValue !== -1) {
            const totalPages = Math.ceil(totalCount / (limitValue > 0 ? limitValue : 1));
            const pagesArray = Array.from({ length: totalPages }, (_, i) => i + 1);
            responseData.pagination = {
                currentPage: pageValue,
                limit: limitValue,
                totalUsers: totalCount,
                totalPages,
                pages: pagesArray,
                hasNextPage: pageValue < totalPages,
                hasPreviousPage: pageValue > 1
            };
        } else {
            responseData.totalCount = userData.length;
        }

        return res.json(responseData);
    } catch (error) {
        console.error('Error during user retrieval:', error);
        return res.status(500).json({ status: false, message: error instanceof Error ? error.message : 'Internal server error' });
    }
};

// Removed incomplete getSingleUser function declaration
export const getUserById = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const userId = parseInt(req.params.id as string) || req.userId;
        if (!userId) {
            return res.status(400).json({ status: false, message: 'User ID is required' });
        }

        // Fetch user basic info
        const userDataArr = await db.select({
            id: users.id,
            userName: users.userName,
            email: users.email,
            firstName: users.firstName,
            lastName: users.lastName,
            phoneNumber: users.phoneNumber,
            createdAt: users.createdAt,
            status: users.status
        }).from(users).where(eq(users.id, userId)).limit(1);
        if (!userDataArr || userDataArr.length === 0) {
            return res.status(404).json({ status: false, message: 'User not found' });
        }
        const userData = userDataArr[0];

        // Fetch all stores for user (basic details)
        const userStoresArr = await db.select({
            id: stores.id,
            storeName: stores.storeName,
            slug: stores.slug,
            description: stores.description,
            logoImageId: stores.logoImageId,
            bannerImageId: stores.bannerImageId,
            status: stores.status,
            createdAt: stores.createdAt
        }).from(storeUsers).leftJoin(stores, eq(storeUsers.storeId, stores.id)).where(eq(storeUsers.userId, userId));

        // For each store, fetch products (only id, name, storeId, categoryId)
        const storeIds = userStoresArr.map(s => s.id).filter(id => id != null);
        let storeProductsMap: Record<number, any[]> = {};
        if (storeIds.length > 0) {
            const { products } = await import('../../db/schema');
            const productsArr = await db
                .select({
                    id: products.id,
                    name: products.name,
                    storeId: products.storeId,
                    categoryId: products.categoryId,
                    status: products.status
                })
                .from(products)
                .where(inArray(products.storeId, storeIds));
            storeProductsMap = {};
            for (const storeId of storeIds) {
                storeProductsMap[storeId] = productsArr.filter(p => p.storeId === storeId);
            }
        }

        // For each store, fetch store user data (userId, roleName)
        let storeUsersMap: Record<number, any[]> = {};
        if (storeIds.length > 0) {
            const { storeUsers, roles } = await import('../../db/schema');
            const storeUsersArr = await db
                .select({
                    storeId: storeUsers.storeId,
                    userId: storeUsers.userId,
                    roleName: roles.roleName
                })
                .from(storeUsers)
                .leftJoin(roles, eq(storeUsers.roleId, roles.id))
                .where(inArray(storeUsers.storeId, storeIds));
            for (const storeId of storeIds) {
                storeUsersMap[storeId] = storeUsersArr.filter(su => su.storeId === storeId).map(su => ({ userId: su.userId, roleName: su.roleName }));
            }
        }

        // Attach products and store user data to each store
        const storesWithProducts = userStoresArr.map(store => {
            const storeId = store.id;
            return {
                id: store.id,
                storeName: store.storeName,
                slug: store.slug,
                description: store.description,
                logoImageId: store.logoImageId,
                bannerImageId: store.bannerImageId,
                status: store.status,
                createdAt: store.createdAt,
                products: storeId != null ? (storeProductsMap[storeId] || []) : [],
                users: storeId != null ? (storeUsersMap[storeId] || []) : []
            };
        });

        return res.json({
            status: true,
            message: 'User retrieved successfully',
            userData: {
                ...userData,
                stores: storesWithProducts
            }
        });
    } catch (error) {
        console.error('Error during user retrieval:', error);
        return res.status(500).json({ status: false, message: error instanceof Error ? error.message : 'Internal server error' });
    }
};

const handleMediaUpload = async (mediaData: any, uploadedBy?: number): Promise<any> => {
    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const fileUrl = `${baseUrl}/uploads/${mediaData.fileName}`;

    const existingMedia = await db
        .select()
        .from(mediaLibrary)
        .where(eq(mediaLibrary.fileUrl, fileUrl))
        .limit(1);

    if (existingMedia.length > 0) {
        return existingMedia[0];
    }

    const newMedia = await db
        .insert(mediaLibrary)
        .values({
            fileName: mediaData.fileName,
            fileUrl: fileUrl,
            mimeType: mediaData.mimeType,
            fileSize: Math.round(mediaData.fileSize),
            width: mediaData.width ? Math.round(mediaData.width) : null,
            height: mediaData.height ? Math.round(mediaData.height) : null,
            altText: mediaData.altText || mediaData.fileName,
            title: mediaData.title || mediaData.fileName,
            uploadedBy: uploadedBy,
        })
        .returning();

    return newMedia[0];
};

export const addUser = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const { user_name, email, password, first_name, last_name, phone_number, roles: rolesArray, status, logo_image, banner_image, store_name, store_description, store_id }: CreateUserInput & { roles?: string[], logo_image?: any, banner_image?: any, store_name?: string, store_description?: string, store_id?: number } = req.body;

        if (!user_name || !email || !password || !phone_number) {
            return res.status(400).json({ status: false, message: 'Missing required fields' });
        }

        if (!verifyEmailFormat(email)) {
            return res.status(400).json({ status: false, message: 'Invalid email format' });
        }

        const userData = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
        if (userData.length > 0) {
            return res.status(409).json({ status: false, message: 'Email already in use' });
        }

        let statusValue: boolean = true;
        if (status !== undefined) {
            if (typeof status === 'string') {
                statusValue = status === 'true';
            } else {
                statusValue = Boolean(status);
            }
        }

        const newUser = await db.insert(users).values({
            userName: user_name,
            email: email,
            password: strToMd5(password),
            firstName: first_name,
            lastName: last_name,
            phoneNumber: phone_number,
            status: statusValue
        }).returning();

        const userId = newUser[0].id;
        if (Array.isArray(rolesArray) && rolesArray.length > 0) {
            for (const roleName of rolesArray) {
                const roleData = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, roleName)).limit(1);
                if (!roleData || roleData.length === 0) {
                    console.warn(`Role does not exist: ${roleName}`);
                    continue;
                }
                const roleId = roleData[0].id;
                await db.insert(userRolesMapping).values({ userId, roleId });
            }
        }

        // Vendor/store logic
        if (Array.isArray(rolesArray) && rolesArray.includes('vendor')) {
            let storeId: number | undefined;
            // If store_id is provided, assign existing store
            if (store_id) {
                // Check if store exists
                const existingStore = await db.select({ id: stores.id }).from(stores).where(eq(stores.id, store_id)).limit(1);
                if (existingStore.length === 0) {
                    return res.status(400).json({ status: false, message: 'Store ID does not exist' });
                }
                storeId = store_id;
            } else if (store_name && logo_image && banner_image) {
                // Store data provided
                const slug = req.body.slug || store_name.toLowerCase().replace(/\s+/g, '-');
                const existingStore = await db.select({ id: stores.id }).from(stores).where(eq(stores.slug, slug)).limit(1);
                if (existingStore.length > 0) {
                    storeId = existingStore[0].id;
                } else {
                    const logoMedia = await handleMediaUpload(logo_image, userId);
                    const bannerMedia = await handleMediaUpload(banner_image, userId);
                    const newStore = await db.insert(stores).values({
                        storeName: store_name,
                        slug: slug,
                        description: store_description,
                        logoImageId: logoMedia.id,
                        bannerImageId: bannerMedia.id,
                        status: true
                    }).returning();
                    if (newStore.length === 0) {
                        console.error('Failed to create store for user:', userId);
                        return res.status(500).json({ status: false, message: 'Failed to create store' });
                    }
                    storeId = newStore[0].id;
                }
            } else {
                return res.status(400).json({ status: false, message: 'Store data or store ID is required for vendors' });
            }

            // Get the vendor roleId (owner)
            const vendorRoleData = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, 'owner')).limit(1);
            if (!vendorRoleData || vendorRoleData.length === 0) {
                console.error('Vendor role does not exist');
                return res.status(400).json({ status: false, message: 'Vendor role does not exist' });
            }
            const vendorRoleId = vendorRoleData[0].id;

            // Insert into storeUsers table
            await db.insert(storeUsers).values({
                storeId: storeId,
                userId: userId,
                roleId: vendorRoleId
            });
        }

        return res.json({ status: true, message: 'User added successfully', userData: newUser });
    } catch (error) {
        console.error('Error during user addition:', error);
        return res.status(500).json({ status: false, message: error instanceof Error ? error.message : 'Internal server error' });
    }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const userId = parseInt(req.params.id as string) || req.userId;
        if (!userId) {
            return res.status(400).json({ status: false, message: 'User ID is required' });
        }

        const { email, first_name, last_name, phone_number, status, roles: rolesArray, store_id, store_name, logo_image, banner_image, store_description } = req.body;
        const updateData: any = {};
        if (email) updateData.email = email;
        if (first_name) updateData.firstName = first_name;
        if (last_name) updateData.lastName = last_name;
        if (phone_number) updateData.phoneNumber = phone_number;
        if (status !== undefined) updateData.status = status; // Allow admin to update status

        const updatedUser = await db.update(users).set(updateData).where(eq(users.id, userId)).returning();
        if (updatedUser.length === 0) {
            return res.status(404).json({ status: false, message: 'User not found' });
        }

        if (Array.isArray(rolesArray)) {
            const currentMappings = await db.select({ roleId: userRolesMapping.roleId, roleName: roles.roleName }).from(userRolesMapping).leftJoin(roles, eq(userRolesMapping.roleId, roles.id)).where(eq(userRolesMapping.userId, userId));
            const currentRoleNames = currentMappings.map(r => r.roleName);
            const rolesToAdd = rolesArray.filter(role => !currentRoleNames.includes(role));
            const rolesToRemove = currentRoleNames.filter(role => !rolesArray.includes(role));

            if (rolesToRemove.length > 0) {
                const { inArray } = await import('drizzle-orm');
                const filteredRolesToRemove = rolesToRemove.filter((role): role is string => role !== null && role !== undefined);
                const rolesToRemoveIds = await db.select({ id: roles.id }).from(roles).where(inArray(roles.roleName, filteredRolesToRemove));
                const roleIdsToRemove = rolesToRemoveIds.map(r => r.id);
                if (roleIdsToRemove.length > 0) {
                    await db.delete(userRolesMapping).where(and(eq(userRolesMapping.userId, userId), inArray(userRolesMapping.roleId, roleIdsToRemove)));
                }
            }

            for (const roleName of rolesToAdd) {
                const roleData = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, roleName)).limit(1);
                if (!roleData || roleData.length === 0) {
                    console.warn(`Role does not exist: ${roleName}`);
                    continue;
                }
                const roleId = roleData[0].id;
                await db.insert(userRolesMapping).values({ userId, roleId });
            }
        }

        // Vendor/store logic for update
        if (Array.isArray(rolesArray) && rolesArray.includes('vendor')) {
            let storeId: number | undefined;
            // If store_id is provided, assign existing store
            if (store_id) {
                const existingStore = await db.select({ id: stores.id }).from(stores).where(eq(stores.id, store_id)).limit(1);
                if (existingStore.length === 0) {
                    return res.status(400).json({ status: false, message: 'Store ID does not exist' });
                }
                storeId = store_id;
            } else if (store_name && logo_image && banner_image) {
                const slug = req.body.slug || store_name.toLowerCase().replace(/\s+/g, '-');
                const existingStore = await db.select({ id: stores.id }).from(stores).where(eq(stores.slug, slug)).limit(1);
                if (existingStore.length > 0) {
                    storeId = existingStore[0].id;
                } else {
                    const logoMedia = await handleMediaUpload(logo_image, userId);
                    const bannerMedia = await handleMediaUpload(banner_image, userId);
                    const newStore = await db.insert(stores).values({
                        storeName: store_name,
                        slug: slug,
                        description: store_description,
                        logoImageId: logoMedia.id,
                        bannerImageId: bannerMedia.id,
                        status: true
                    }).returning();
                    if (newStore.length === 0) {
                        console.error('Failed to create store for user:', userId);
                        return res.status(500).json({ status: false, message: 'Failed to create store' });
                    }
                    storeId = newStore[0].id;
                }
            }

            if (storeId) {
                // Get the vendor roleId (owner)
                const vendorRoleData = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, 'owner')).limit(1);
                if (!vendorRoleData || vendorRoleData.length === 0) {
                    console.error('Vendor role does not exist');
                    return res.status(400).json({ status: false, message: 'Vendor role does not exist' });
                }
                const vendorRoleId = vendorRoleData[0].id;

                // Check if user already assigned to store
                const existingStoreUser = await db.select({ id: storeUsers.id }).from(storeUsers).where(and(eq(storeUsers.storeId, storeId), eq(storeUsers.userId, userId))).limit(1);
                if (existingStoreUser.length === 0) {
                    await db.insert(storeUsers).values({
                        storeId: storeId,
                        userId: userId,
                        roleId: vendorRoleId
                    });
                }
            }
        }

        return res.json({ status: true, message: 'User updated successfully', userData: updatedUser[0] });
    } catch (error) {
        console.error('Error during user update:', error);
        return res.status(500).json({ status: false, message: error instanceof Error ? error.message : 'Internal server error' });
    }
};

export const deleteUser = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const userId = parseInt(req.params.id as string);
        if (!userId) {
            return res.status(400).json({ status: false, message: 'User ID is required' });
        }

        // Log the userId for debugging

        // Check if the user exists
        const userExists = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
        if (userExists.length === 0) {
            return res.status(404).json({ status: false, message: 'User not found' });
        }

        // Set uploadedBy to NULL in media_library for the user being deleted
        await db.update(mediaLibrary).set({ uploadedBy: null }).where(eq(mediaLibrary.uploadedBy, userId));

        // Delete the user (cascading deletes will handle related data)
        const deletedCount = await db.delete(users).where(eq(users.id, userId)).returning().then(result => result.length);
        if (deletedCount === 0) {
            return res.status(404).json({ status: false, message: 'User not found' });
        }

        return res.json({ status: true, message: 'User and associated data deleted successfully' });
    } catch (error) {
        console.error('Error during user deletion:', error);
        return res.status(500).json({ 
            status: false, 
            message: error instanceof Error ? error.message : 'Internal server error' 
        });
    }
};