import path from 'path';
import './config/config';
import express, { Application } from 'express';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import appRouter from './app/app';
import { CorsConfig } from './app/types/config.types';
import { env } from 'process';

const app: Application = express();
// Serve uploaded images statically
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Fix __dirname for ES module
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
const corsConfig: CorsConfig = {
    origin: env.FRONTEND_URL || env.PORTAL_URL || '', // <-- your frontend dev URL
    methods: 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    allowedHeaders: '',
    credentials: true,
    maxAge: 86400
};
app.use(cors(corsConfig));
app.use(helmet());

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use('/', appRouter);

export default app;
