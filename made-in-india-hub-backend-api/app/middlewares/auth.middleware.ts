import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { JWTPayload } from '../types/auth.types';

export const verifyToken = (req: Request, res: Response, next: NextFunction): void | Response => {
    try {
        const token = req.headers['authorization']?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ status: false, message: 'No token provided' });
        }

        const jwtSecret = process.env.JWT_SECRET_KEY || process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('JWT secret is not defined in environment variables.');
            return res.status(500).json({ status: false, message: 'JWT secret is not configured on the server.' });
        }

        jwt.verify(token, jwtSecret, (err, decoded) => {
            if (err) {
                console.error('JWT verification error:', err);
                return res.status(401).json({ status: false, message: 'Failed to authenticate token' });
            }
            const payload = decoded as JWTPayload;
            req.userId = payload.userId;
            req.userRole = Array.isArray(payload.roles) ? payload.roles.join(',') : payload.roles;
            next();
        });
    } catch (error) {
        return res.status(500).json({ 
            status: false, 
            message: error instanceof Error ? error.message : 'Internal server error' 
        });
    }
};

export const isAdmin = (req: Request, res: Response, next: NextFunction): void | Response => {
    let roles: string[] = [];
    if (Array.isArray(req.userRole)) {
        roles = req.userRole.map(r => String(r).trim().toLowerCase());
    } else if (typeof req.userRole === 'string') {
        roles = req.userRole.split(',').map(r => r.trim().toLowerCase());
    }
    if (roles.includes('admin')) {
        return next() ;
    } else {
        return res.status(403).json({ status: false, message: 'Access denied: Admins only'});
    }
};
