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
      required: function () {
        return this.authProvider !== "google";
      },
      default: null,
    },
    googleId: {
      type: String,
      default: null,
      index: true,
    },
    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },
    avatar: {
      type: String,
      default: null,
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
