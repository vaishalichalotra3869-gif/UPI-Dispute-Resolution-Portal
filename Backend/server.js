require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const protect = require("./middleware/authMiddleware");
const authorizeRoles = require("./middleware/roleMiddleware");
const disputeRoutes = require("./routes/disputeRoutes");

const app = express();

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/disputes", disputeRoutes);


const PORT = 5000;

connectDB();

app.get("/", (req, res) => {
  res.send("UPI Dispute Resolution API is running");
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend is working",
  });
});

app.get("/api/auth/protected", protect, (req,res) => {
  res.status(200).json({
    success: true,
    message: "You accessed a protected route",
    user: req.user,
  });
});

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

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});