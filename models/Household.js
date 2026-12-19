import mongoose from "mongoose";

const HouseholdSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    blockCode: {
      type: String,
      required: true,
      enum: ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"],
      trim: true,
    },

    householdNumber: {
      type: String,
      required: true,
      trim: true,
    },

    village: {
      type: String,
      required: true,
      trim: true,
    },

    holdingNumber: {
      type: String,
      default: "",
      trim: true,
    },

    address: {
      type: String,
      default: "",
      trim: true,
    },

    mobile: {
      type: String,
      default: "",
      trim: true,
    },

    headPersonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Person",
      default: null,
    },

    remarks: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

HouseholdSchema.index({
  createdBy: 1,
  blockCode: 1,
  householdNumber: 1,
});

export default mongoose.models.Household ||
  mongoose.model("Household", HouseholdSchema);
