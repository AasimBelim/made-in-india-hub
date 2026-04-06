import { Request } from 'express';

// Augment Express Request type globally
declare global {
  namespace Express {
    interface Request {
      user?: any;
      userId?: number;
      userRole?: string | string[];
    }
  }
}

// Extended Express Request with custom properties
export interface AuthRequest extends Request {
  user?: any;
  userId?: number;
  userRole?: string | string[];
}

// API Response types
export interface ApiResponse<T = any> {
  status: boolean;
  message: string;
  data?: T;
  userData?: T;
}

export interface ErrorResponse {
  status: false;
  message: string;
}
