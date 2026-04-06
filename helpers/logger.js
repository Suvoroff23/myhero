import winston from "winston";

import { fileURLToPath } from 'url';
import path, { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const { combine, timestamp, printf } = winston.format;

const myFormat = printf(({ message, timestamp }) => {
    return `${timestamp}::::::${message}`;
});

export const logger = winston.createLogger({
    format: combine(
        timestamp(),
        myFormat
      ),
    defaultMeta: { service: 'platform' },
    transports: [
      new winston.transports.File({ filename: 'error.log', level: 'error', dirname: path.join(__dirname, '..', 'logs') }),
      new winston.transports.File({ filename: 'info.log', level: 'info', dirname: path.join(__dirname, '..', 'logs') }),
    ],
  });
  
  //
  // If we're not in production then log to the `console` with the format:
  // `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
  //
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

export const registrationLogger = winston.createLogger({
  format: combine(
    timestamp(),
    myFormat
  ),
  defaultMeta: { service: 'platform' },
  transports: [
    new winston.transports.File({ filename: 'registration.log', level: 'info', dirname: path.join(__dirname, '..', 'logs') }),
  ],
});

export const registrationWithdrawLogger = winston.createLogger({
  format: combine(
    timestamp(),
    myFormat
  ),
  defaultMeta: { service: 'platform' },
  transports: [
    new winston.transports.File({ filename: 'registration_withdraw.log', level: 'info', dirname: path.join(__dirname, '..', 'logs') }),
  ],
});