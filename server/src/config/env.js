const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from the repository root .env file
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const databaseUrl =
  nodeEnv === 'test' ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;

if (!databaseUrl) {
  const varName = nodeEnv === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  throw new Error(`Missing required environment variable: ${varName}`);
}

if (!process.env.JWT_SECRET) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  databaseUrl,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

