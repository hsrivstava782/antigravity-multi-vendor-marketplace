const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded static files
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Swagger API Documentation Config
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Antigravity Multi-Vendor Marketplace API',
      version: '1.0.0',
      description: 'API Documentation for the 5% Commission Multi-Vendor E-Commerce Platform'
    },
    servers: [
      {
        url: 'http://localhost:5000'
      }
    ]
  },
  apis: [path.join(__dirname, './routes/*.js')]
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date() });
});
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Marketplace Backend is Live 🚀"
  });
});

// API Routes
app.use('/api', routes);

// Catch-all for unknown routes
app.use((req, res, next) => {
  const error = new Error(`Cannot find requested route ${req.originalUrl} on this server`);
  error.statusCode = 404;
  next(error);
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
