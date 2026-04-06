import { Request, Response } from 'express';
import db from '../../db/db';
import { users, roles, userRolesMapping, stores, storeUsers, mediaLibrary } from '../../db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { SignInInput, SignUpInput, JWTPayload } from '../types/auth.types';
import { AuthRequest } from '../types';

const strToMd5 = (str: string): string => {
    return crypto.createHash('md5').update(String(str)).digest('hex');
}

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

export const signIn = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { email, password, role }: SignInInput = req.body;

        // validate input
        if (!email || !password) {
            return res.status(400).json({ status: false, message: 'Missing required fields' });
        }

        // check email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ status: false, message: 'Invalid email format' });
        }

        // validate user details
        const userData = await db.select({
            id: users.id,
            password: users.password,
            firstName: users.firstName,
            lastName: users.lastName,
            userName: users.userName
        }).from(users).where(eq(users.email, email)).limit(1);

        if (!userData || userData.length <= 0) {
            return res.status(409).json({ status: false, message: 'User is not existing' });
        }

        if (userData[0].password !== strToMd5(password)) {
            return res.status(401).json({ status: false, message: 'Incorrect password' });
        }

        // Fetch all roles for the user
        const userRoles = await db.select({
            roleId: userRolesMapping.roleId
        }).from(userRolesMapping).where(eq(userRolesMapping.userId, userData[0].id));

        let userRoleNames: string[] = [];
        if (userRoles && userRoles.length > 0) {
            const roleIds = userRoles.map(r => r.roleId);
            const rolesData = await db.select({
                roleName: roles.roleName
            }).from(roles).where(inArray(roles.id, roleIds));
            userRoleNames = rolesData.map(r => r.roleName);
        }

        // No longer require a specific role to login

        // generate JWT token
        const tokenExpiry = Math.floor(Date.now() / 1000) + (2 * 60 * 60); // 2 hours from now
        const payload: JWTPayload = {
            userId: userData[0].id,
            email: email,
            firstName: userData[0].firstName,
            lastName: userData[0].lastName,
            userName: userData[0].userName,
            roles: userRoleNames // send all roles (may be empty)
        };


        const jwtSecret = process.env.JWT_SECRET_KEY || process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('JWT secret is not defined in environment variables.');
            return res.status(500).json({ status: false, message: 'JWT secret is not configured on the server.' });
        }
        const token = jwt.sign(payload,
            jwtSecret,
            { expiresIn: tokenExpiry }
        );

        return res.json({ status: true, message: 'User signed in successfully', token });
    } catch (error) {
        console.error('Error during sign-in:', error);
        return res.status(500).json({
            status: false,
            message: error instanceof Error ? error.message : 'Internal server error'
        });
    }
}

export const signUp = async (req: Request, res: Response): Promise<Response> => {
    try {
        let { user_name, email, password, first_name, last_name, role, phone_number, store_name, store_description, logo_image, banner_image }: any = req.body;

        // validate input
        if (!user_name || !email || !password || !role || !phone_number) {
            return res.status(400).json({ status: false, message: 'Missing required fields' });
        }

        // check email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ status: false, message: 'Invalid email format' });
        }

        // check if role exists
        const roleData = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, role)).limit(1);
        if (!roleData || roleData.length === 0) {
            return res.status(400).json({ status: false, message: 'Role does not exist' });
        }
        const roleId = roleData[0].id;

        // check if user exists
        const userData = await db.select({
            id: users.id,
            userName: users.userName,
            email: users.email
        }).from(users).where(eq(users.email, email));

        let userId;
        let newUser = [];
        if (userData.length > 0) {
            // User exists, check if role mapping exists
            userId = userData[0].id;
            const existingRoleMapping = await db.select({
                userId: userRolesMapping.userId,
                roleId: userRolesMapping.roleId
            }).from(userRolesMapping).where(and(eq(userRolesMapping.userId, userId), eq(userRolesMapping.roleId, roleId)));
            if (existingRoleMapping.length > 0) {
                return res.status(409).json({ status: false, message: 'User already has this role' });
            }
            // Add new role mapping for existing user
            const userRoleResult = await db.insert(userRolesMapping).values({
                userId: userId,
                roleId: roleId
            });
            return res.json({ status: true, message: 'Role added to existing user', userId });
        } else {
            // User does not exist, create new user
            newUser = await db.insert(users).values({
                userName: user_name,
                email: email,
                password: strToMd5(password),
                firstName: first_name,
                lastName: last_name,
                phoneNumber: phone_number,
                status: true // Set status to true on signup
            }).returning();

            if (newUser.length === 0) {
                return res.status(500).json({ status: false, message: 'Failed to create user' });
            }

            // assign role to user
            const userRoleResult = await db.insert(userRolesMapping).values({
                userId: newUser[0].id,
                roleId: roleId
            });

            // Handle vendor role - create store and associate user
            if (role === 'vendor') {
                if (!store_name || !logo_image || !banner_image) {
                    return res.status(400).json({ status: false, message: 'Store name, logo, and banner images are required for vendors' });
                }

                const logoMedia = await handleMediaUpload(logo_image, newUser[0].id);
                const bannerMedia = await handleMediaUpload(banner_image, newUser[0].id);

                const slug = store_name.toLowerCase().replace(/\s+/g, '-');
                const newStore = await db.insert(stores).values({
                    storeName: store_name,
                    slug: slug,
                    description: store_description,
                    logoImageId: logoMedia.id,
                    bannerImageId: bannerMedia.id,
                    status: true
                }).returning();

                if (newStore.length === 0) {
                    return res.status(500).json({ status: false, message: 'Failed to create store' });
                }

                const storeuserrole = "owner"; // Default role for the user in the store
                const storeuserid = await db.select({ id: roles.id }).from(roles).where(eq(roles.roleName, storeuserrole)).limit(1);
                if (!roleData || roleData.length === 0) {
                    return res.status(400).json({ status: false, message: 'Role does not exist' });
                }

                await db.insert(storeUsers).values({
                    storeId: newStore[0].id,
                    userId: newUser[0].id,
                    roleId: storeuserid[0].id // Assign the same role to the user for the store
                });
            }

            return res.json({ status: true, message: 'User signed up successfully', userData: newUser });
        }
    } catch (error) {
        console.error('Error during sign-up:', error);
        return res.status(500).json({
            status: false,
            message: error instanceof Error ? error.message : 'Internal server error'
        });
    }
}

// FIXED forgotPassword controller (Render-safe)
export const forgotPassword = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { email, token, password } = req.body as {
            email?: string;
            token?: string;
            password?: string;
        };

        const jwtSecret = process.env.JWT_SECRET_KEY || process.env.JWT_SECRET;
        if (!jwtSecret) {
            return res.status(500).json({ status: false, message: 'Server configuration error' });
        }

        /* ================= RESET PASSWORD ================= */
        if (token) {
            if (!password) {
                return res.status(400).json({ status: false, message: 'Password is required' });
            }

            try {
                const payload = jwt.verify(token, jwtSecret) as JWTPayload & { purpose: string };

                if (payload.purpose !== 'password_reset' || !payload.userId) {
                    return res.status(400).json({ status: false, message: 'Invalid token' });
                }

                await db
                    .update(users)
                    .set({ password: strToMd5(password) })
                    .where(eq(users.id, payload.userId));

                return res.json({ status: true, message: 'Password updated successfully' });
            } catch {
                return res.status(400).json({ status: false, message: 'Invalid or expired token' });
            }
        }

        /* ================= FORGOT PASSWORD ================= */
        if (!email) {
            return res.status(400).json({ status: false, message: 'Email is required' });
        }

        const userRows = await db
            .select({ id: users.id, firstName: users.firstName })
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

        // Prevent email enumeration
        if (!userRows.length) {
            return res.json({ status: true, message: 'If the email exists, a reset link has been sent' });
        }

        const user = userRows[0];

        const resetToken = jwt.sign(
            { userId: user.id, purpose: 'password_reset' },
            jwtSecret,
            { expiresIn: '10m' }
        );

        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const resetLink = `${frontendUrl.replace(/\/$/, '')}/reset-password?token=${resetToken}`;

        /* ================= EMAIL (FIXED) ================= */

        const nodemailer = (await import('nodemailer')).default;

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,          // Brevo SMTP host
            port: Number(process.env.SMTP_PORT),  // Brevo SMTP port
            secure: process.env.SMTP_SECURE === 'true', // Use STARTTLS (false for Brevo)
            auth: {
                user: process.env.SMTP_USER,      // Brevo SMTP user
                pass: process.env.SMTP_PASS,      // Brevo SMTP password
            },
            connectionTimeout: 20000,             // Timeout for connection
        });

        // ❌ DO NOT use transporter.verify() on Render

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.SMTP_USER,
            to: email,
            subject: 'Password Reset',
            text: `Hi ${user.firstName || ''},

Reset your password using the link below:
${resetLink}

This link expires in 10 minutes.`,
            html: `
                <p>Hi ${user.firstName || ''},</p>
                <p>Click the link below to reset your password:</p>
                <p><a href="${resetLink}">${resetLink}</a></p>
                <p>This link expires in 10 minutes.</p>
            `,
        });

        return res.json({ status: true, message: 'If the email exists, a reset link has been sent' });

    } catch (error) {
        console.error('forgotPassword error:', error);
        return res.status(500).json({ status: false, message: 'Internal server error' });
    }
};

