
const express = require("express");

const validateDispute = require("../middleware/validateDispute");

const {
  createDispute,
  getMyDisputes,
  getAllDisputes,
  updateDisputeStatus,
  getDisputeStats,
} = require("../controllers/disputeController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Disputes
 *   description: UPI dispute management APIs
 */

/**
 * @swagger
 * /disputes:
 *   post:
 *     summary: Create a new dispute
 *     tags: [Disputes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - transactionId
 *               - amount
 *               - reason
 *             properties:
 *               transactionId:
 *                 type: string
 *                 example: UPI-TEST-1001
 *               amount:
 *                 type: number
 *                 example: 500
 *               reason:
 *                 type: string
 *                 example: failed_transaction
 *               description:
 *                 type: string
 *                 example: Amount debited but transaction failed
 *     responses:
 *       201:
 *         description: Dispute created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Duplicate dispute
 *       500:
 *         description: Internal server error
 */
router.post("/", protect, validateDispute, createDispute);

/**
 * @swagger
 * /disputes/my:
 *   get:
 *     summary: Get disputes belonging to logged-in user
 *     tags: [Disputes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User disputes retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/my", protect, getMyDisputes);

/**
 * @swagger
 * /disputes/all:
 *   get:
 *     summary: Get all disputes with filters and pagination
 *     tags: [Disputes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, under_review, resolved, rejected]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by transaction ID
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           example: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: All disputes retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.get("/all", protect, authorizeRoles("admin"), getAllDisputes);

/**
 * @swagger
 * /disputes/stats:
 *   get:
 *     summary: Get dispute dashboard statistics
 *     tags: [Disputes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dispute statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.get("/stats", protect, authorizeRoles("admin"), getDisputeStats);

/**
 * @swagger
 * /disputes/{id}/status:
 *   patch:
 *     summary: Update dispute status
 *     tags: [Disputes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Dispute MongoDB ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, under_review, resolved, rejected]
 *                 example: resolved
 *     responses:
 *       200:
 *         description: Dispute status updated successfully
 *       400:
 *         description: Invalid status or dispute ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Dispute not found
 */
router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin"),
  updateDisputeStatus
);

module.exports = router;
