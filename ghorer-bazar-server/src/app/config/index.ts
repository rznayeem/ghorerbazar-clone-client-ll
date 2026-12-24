import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export default {
  NODE_ENV: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  database_url: process.env.DATABASE_URL || '',
  client_url: process.env.CLIENT_URL || 'http://localhost:3000',
  frontend_url: process.env.FRONTEND_URL || 'http://localhost:3000',
  allowed_origins: process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:3001',
  revalidation_url: process.env.REVALIDATION_URL || 'http://localhost:3000/api/revalidate',
  revalidation_secret: process.env.REVALIDATION_SECRET || 'ghorer-bazar-revalidate-2026',
  bcrypt_salt_rounds: Number(process.env.BCRYPT_SALT_ROUNDS || 10),
  jwt_access_secret:
    process.env.JWT_ACCESS_SECRET ||
    'ghorer-bazar-super-secret-access-key-change-in-production-2026',
  jwt_refresh_secret:
    process.env.JWT_REFRESH_SECRET ||
    'ghorer-bazar-super-secret-refresh-key-change-in-production-2026',
  jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN || '10d',
  jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN || '365d',
};
