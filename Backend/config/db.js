
const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoURI =
    process.env.USE_ATLAS === "true"
      ? process.env.MONGO_URI_ATLAS
      : process.env.MONGO_URI;

  if (!mongoURI) {
    throw new Error("MongoDB connection URI is missing");
  }

  console.log("Selected database:", process.env.USE_ATLAS === "true" ? "Atlas" : "Local");
  console.log("URI type:", typeof mongoURI);
  console.log("URI length:", mongoURI.length);
  console.log("URI starts with mongodb:", /^mongodb(\+srv)?:\/\//.test(mongoURI));
  console.log("URI has whitespace:", /\s/.test(mongoURI));
  console.log("URI contains angle brackets:", /[<>]/.test(mongoURI));

  try {
    await mongoose.connect(mongoURI);
    console.log("MongoDB Atlas connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};

module.exports = connectDB;
