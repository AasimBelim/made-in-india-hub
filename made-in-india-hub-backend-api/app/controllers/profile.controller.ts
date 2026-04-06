
import { Response } from 'express';
import db from '../../db/db';
import { users } from '../../db/schema';
import { userRolesMapping, roles } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { verifyEmailFormat } from '../helpers/helpers';
import { AuthRequest } from '../types/express.types';

// Get the authenticated user's profile
export const getProfile = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ status: false, message: 'Unauthorized: User ID missing' });
        }
        // Fetch user basic info
        const userArr = await db.select({
            id: users.id,
            userName: users.userName,
            email: users.email,
            firstName: users.firstName,
            lastName: users.lastName,
            phoneNumber: users.phoneNumber,
            createdAt: users.createdAt,
            status: users.status
        }).from(users).where(eq(users.id, userId)).limit(1);
        if (!userArr || userArr.length === 0) {
            return res.status(404).json({ status: false, message: 'Profile not found' });
        }

        // Fetch roles for the user
        const rolesArr = await db
            .select({ roleName: roles.roleName })
            .from(userRolesMapping)
            .leftJoin(roles, eq(userRolesMapping.roleId, roles.id))
            .where(eq(userRolesMapping.userId, userId));
        const roleNames = rolesArr.map(r => r.roleName).filter(Boolean);

        return res.json({
            status: true,
            message: 'Profile retrieved successfully',
            userData: {
                ...userArr[0],
                roles: roleNames
            }
        });
    } catch (error) {
        return res.status(500).json({ status: false, message: error instanceof Error ? error.message : 'Internal server error' });
    }
};

// Update the authenticated user's profile
export const updateProfile = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ status: false, message: 'Unauthorized: User ID missing' });
        }
        const { email, first_name, last_name, phone_number } = req.body;
        const updateData: any = {};
        if (email) {
            if (!verifyEmailFormat(email)) {
                return res.status(400).json({ status: false, message: 'Invalid email format' });
            }
            updateData.email = email;
        }
        if (first_name) updateData.firstName = first_name;
        if (last_name) updateData.lastName = last_name;
        if (phone_number) updateData.phoneNumber = phone_number;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ status: false, message: 'No valid fields to update' });
        }

        const updatedUser = await db.update(users).set(updateData).where(eq(users.id, userId)).returning();
        if (!updatedUser || updatedUser.length === 0) {
            return res.status(404).json({ status: false, message: 'Profile not found' });
        }
        // Remove sensitive fields from response
        const { password, ...safeUser } = updatedUser[0];
        return res.json({ status: true, message: 'Profile updated successfully', userData: safeUser });
    } catch (error) {
        return res.status(500).json({ status: false, message: error instanceof Error ? error.message : 'Internal server error' });
    }
};
