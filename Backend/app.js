
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const errorMiddleware = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const protect = require("./middleware/authMiddleware");
const authorizeRoles = require("./middleware/roleMiddleware");
const disputeRoutes = require("./routes/disputeRoutes");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();

app.set("trust proxy", 1);

// ======================================
// CORS CONFIGURATION
// ======================================

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""));

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header
    // (Postman, server-to-server requests, etc.)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.error("CORS blocked origin:", origin);

    return callback(
      new Error(`Origin ${origin} is not allowed by CORS`)
    );
  },

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
  ],

  // Enable this if your authentication uses cookies.
  // If using Bearer tokens in Authorization headers,
  // credentials are generally not required.
  credentials: true,

  optionsSuccessStatus: 204,
};

// ======================================
// SECURITY MIDDLEWARE
// ======================================

app.use(helmet());

// CORS must run before API routes and rate limiters.
app.use(cors(corsOptions));

// Handle preflight requests explicitly.
app.options(/.*/, cors(corsOptions));

// ======================================
// BODY PARSER
// ======================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ======================================
// RATE LIMITING
// ======================================

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again after 15 minutes.",
  },
});

// Authentication rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

// ======================================
// API ROUTES
// ======================================

app.use("/api/auth", authLimiter);
app.use("/api", apiLimiter);

// Authentication routes
app.use("/api/auth", authRoutes);

// Dispute routes
app.use("/api/disputes", disputeRoutes);

// ======================================
// HOME ROUTE
// ======================================

app.get("/", (req, res) => {
  res.status(200).send("UPI Dispute Resolution API is running");
});

// ======================================
// HEALTH CHECK
// ======================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is working",
  });
});

// ======================================
// PROTECTED ROUTE
// ======================================

app.get("/api/auth/protected", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You accessed a protected route",
    user: req.user,
  });
});

// ======================================
// ADMIN TEST ROUTE
// ======================================

app.get(
  "/api/admin/test",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome, admin",
      user: req.user,
    });
  }
);

// ======================================
// SWAGGER API DOCUMENTATION
// ======================================

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

// ======================================
// GLOBAL ERROR MIDDLEWARE
// Keep this at the bottom.
// ======================================

app.use(errorMiddleware);

module.exports = app;
