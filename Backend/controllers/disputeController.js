const Dispute = require("../models/Dispute");
const mongoose = require("mongoose");


const createDispute = async (req, res) => {
  try {
    const {
      transactionId,
      amount,
      reason,
      description,
    } = req.body;

    if (!transactionId || !amount || !reason) {
      return res.status(400).json({
        success: false,
        message: "Transaction ID, amount, and reason are required",
      });
    }

    const dispute = await Dispute.create({
      user: req.user.userId,
      transactionId,
      amount,
      reason,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Dispute submitted successfully",
      dispute,
    });
  } catch (error) {
    console.error("Create dispute error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getMyDisputes = async (req, res) => {
  try {
    const disputes = await Dispute.find({
      user: req.user.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: disputes.length,
      disputes,
    });
  } catch (error) {
    console.error("Get my disputes error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


const updateDisputeStatus = async (req, res) => {
  try {
    
    const { id } = req.params;
    const { status } = req.body;
    const allowedStatuses = [
      "pending",
      "under_review",
      "resolved",
      "rejected",
    ];

    if (!mongoose.isValidObjectId(id)) {
     return res.status(400).json({
      success: false,
      message: "Invalid dispute ID",
     });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid dispute status",
      });
    }

     const dispute = await Dispute.findByIdAndUpdate(
      id,
      { status: status },
      { returnDocument: "after", runValidators: true }
     );

     if(!dispute) {
      return res.status(404).json({
        success: false,
        message: "Dispute not found",
      });
     }

     return res.status(200).json({
      success: true,
      message: "Dispute status updated successfully",
      dispute,
     });
    } catch (error) {
      console.error("Update dispute status error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  };


module.exports = {
   createDispute,
   getMyDisputes,
   updateDisputeStatus,
};
