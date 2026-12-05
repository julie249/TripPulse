import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    preferences: {
      currency: { type: String, default: "INR" },
      units: { type: String, default: "metric" },
      travelStyle: { type: String, default: "Balanced" },
    },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
