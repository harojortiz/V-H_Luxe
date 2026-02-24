import * as Sentry from "@sentry/node";
import { nodeProfilingIntegration } from "@sentry/profiling-node";
import { config } from '../config/env';

// Solo inicializar Sentry en producción o si está explícitamente configurado
const shouldInitializeSentry = process.env.SENTRY_DSN && config.nodeEnv !== 'test';

if (shouldInitializeSentry) {
    Sentry.init({
        dsn: process.env.SENTRY_DSN,
        environment: config.nodeEnv,

        // Capturar el 100% de las transacciones en producción
        // Reducir en producción si hay mucho tráfico (ej: 0.1 = 10%)
        tracesSampleRate: config.nodeEnv === 'production' ? 1.0 : 1.0,

        // Profiling para análisis de rendimiento
        profilesSampleRate: 1.0,

        integrations: [
            nodeProfilingIntegration(),
        ],

        // Filtrar información sensible
        beforeSend(event) {
            // Remover información sensible de los eventos
            if (event.request) {
                delete event.request.cookies;
                if (event.request.headers) {
                    delete event.request.headers['authorization'];
                }
            }
            return event;
        },
    });

    console.log('✅ Sentry inicializado correctamente');
} else {
    console.log('ℹ️  Sentry no inicializado (SENTRY_DSN no configurado o ambiente de test)');
}

export default Sentry;
