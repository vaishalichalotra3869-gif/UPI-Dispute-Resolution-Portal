
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "UPI Dispute Resolution Portal API",
      version: "1.0.0",
      description:
        "REST API documentation for the UPI Dispute Resolution Portal built using Node.js, Express and MongoDB.",
    },

    servers: [
      {
        url: "http://localhost:5000/api",
        description: "Local development server",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT token",
        },
      },
    },
  },

  apis: ["./routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
