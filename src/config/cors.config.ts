import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { ConfigService } from '@nestjs/config';

const sanitizeOrigin = (val: string): string =>
  val.replace(/^["']|["']$/g, '').trim().replace(/\/+$/, '');

export const getCorsConfig = (configService?: ConfigService): CorsOptions => {
  const nodeEnv =
    configService?.get<string>('environment') ||
    process.env.ENVIRONMENT ||
    'development';
  const isDevelopment = nodeEnv === 'development';

  const rawOrigins =
    configService?.get<string | string[]>('CORS_ALLOWED_ORIGINS') ||
    process.env.CORS_ALLOWED_ORIGINS ||
    ['http://localhost:3000', 'http://localhost:4200'];

  const allowedOrigins: string[] = (
    Array.isArray(rawOrigins) ? rawOrigins : String(rawOrigins).split(',')
  )
    .map(sanitizeOrigin)
    .filter(Boolean);

  return {
    origin: (origin, callback) => {
      // Autoriser les requêtes sans origine (mobile, curl, SSR)
      if (!origin) {
        return callback(null, true);
      }

      // En mode développement uniquement, autoriser toutes les origines
      if (isDevelopment) {
        return callback(null, true);
      }

      const normalizedOrigin = sanitizeOrigin(origin);

      const isAllowed = allowedOrigins.some((allowed) => {
        if (allowed.includes('*')) {
          const regex = new RegExp('^' + allowed.replace(/\*/g, '.*') + '$');
          return regex.test(normalizedOrigin);
        }
        return allowed === normalizedOrigin;
      });

      if (isAllowed) {
        callback(null, true);
      } else {
        console.warn(
          `[CORS] Origine bloquée : "${origin}" (non présente dans CORS_ALLOWED_ORIGINS: ${JSON.stringify(allowedOrigins)})`,
        );
        // callback(null, false) évite l'exception 500 dans Express sur OPTIONS
        callback(null, false);
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-Correlation-ID',
      'Cache-Control',
      'Pragma',
      'Expires',
    ],
    exposedHeaders: ['Content-Disposition', 'X-Total-Count'],
    credentials: true,
    maxAge: 86400,
  };
};

export const corsConfig: CorsOptions = getCorsConfig();