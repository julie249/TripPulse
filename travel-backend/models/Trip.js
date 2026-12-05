import mongoose from "mongoose";

const TripSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    destination: String,
    days: Number,
    budget: Number,
    currency: { type: String, default: "INR" },
    trip: Object,
    favorite: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    notes: { type: String, default: "" },
    checklist: { type: Array, default: [] },
    expenses: { type: Array, default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Trip", TripSchema);
