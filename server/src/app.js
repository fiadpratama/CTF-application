/**
 * Express application router and middleware pipeline.
 * 
 * Configures security headers, request parsing limits, distributed rate limiting,
 * client version gating, and modular stage route dispatchers.
 */
const express = require('express');
const rateLimitMiddleware = require('./middleware/rateLimit');
const versionGateMiddleware = require('./middleware/versionGate');
const errorHandler = require('./middleware/errorHandler');

const stage1Router = require('./routes/stage1');
const stage2Router = require('./routes/stage2');
const verifyFlagRouter = require('./routes/verifyFlag');

const app = express();

app.disable('x-powered-by');
if (process.env.VERCEL || process.env.TRUST_PROXY === '1') {
    app.set('trust proxy', 1);
}

app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    if (process.env.VERCEL) {
        res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
    }
    next();
});

app.use('/api/vault', rateLimitMiddleware, versionGateMiddleware);
app.use('/api/vault', express.json({ limit: '10kb' }));

app.use('/api/vault', stage1Router);
app.use('/api/vault', stage2Router);
app.use('/api/vault', verifyFlagRouter);

app.use((req, res) => {
    res.status(404).json({ status: 404, error: "Not Found", message: "Resource not found" });
});

app.use(errorHandler);

module.exports = app;
