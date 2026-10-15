const express = require("express");

const { 
    createDispute,
    getMyDisputes,
    updateDisputeStatus,
 } = require("../controllers/disputeController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", protect, createDispute);

router.get("/my-disputes", protect, getMyDisputes);

router.patch(
    "/:id/status",
    protect,
    authorizeRoles("admin"),
    updateDisputeStatus
);


module.exports = router;