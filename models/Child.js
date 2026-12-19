
import mongoose from "mongoose";

const BLOCKS = [
  "ক-১",
  "ক-২",
  "খ-১",
  "খ-২",
  "গ-১",
  "গ-২",
  "ঘ-১",
  "ঘ-২",
];

const ChildSchema = new mongoose.Schema(
  {
    // যে স্বাস্থ্য সহকারী শিশুটিকে নিবন্ধন করেছেন
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    blockCode: {
      type: String,
      required: true,
      enum: BLOCKS,
      index: true,
    },

    registerSerial: {
      type: String,
      required: true,
      trim: true,
    },

    registrationDate: {
      type: String,
      required: true,
    },

    childName: {
      type: String,
      required: true,
      trim: true,
    },

    sex: {
      type: String,
      required: true,
    },

    dateOfBirth: {
      type: String,
      required: true,
    },

    guardianName: {
      type: String,
      required: true,
      trim: true,
    },

    village: {
      type: String,
      required: true,
      trim: true,
    },

    mobile: {
      type: String,
      required: true,
      trim: true,
    },

    holdingNumber: {
      type: String,
      default: "",
    },

    remarks: {
      type: String,
      default: "",
    },

    vaccinations: {
      bcg: { type: String, default: "" },
      opv0: { type: String, default: "" },

      penta1: { type: String, default: "" },
      pcv1: { type: String, default: "" },
      opv1: { type: String, default: "" },

      penta2: { type: String, default: "" },
      pcv2: { type: String, default: "" },
      opv2: { type: String, default: "" },

      penta3: { type: String, default: "" },
      pcv3: { type: String, default: "" },
      opv3: { type: String, default: "" },

      ipv1: { type: String, default: "" },
      ipv2: { type: String, default: "" },

      mr1: { type: String, default: "" },
      mr2: { type: String, default: "" },
      tcv: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  }
);

// একই স্বাস্থ্য সহকারীর ব্লকের নিবন্ধন খুঁজতে
ChildSchema.index({
  createdBy: 1,
  blockCode: 1,
  registerSerial: 1,
});

export default mongoose.models.Child ||
  mongoose.model("Child", ChildSchema);
