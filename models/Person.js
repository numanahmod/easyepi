
import mongoose from "mongoose";

const PersonSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    // পুরোনো রেকর্ডের compatibility-এর জন্য রাখা হয়েছে।
    householdId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Household",
      default: null,
      index: true,
    },

    blockCode: {
      type: String,
      required: true,
      enum: ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"],
      trim: true,
    },

    personSerial: {
      type: String,
      required: true,
      trim: true,
    },

    // একই পরিবারের সদস্যদের একই নম্বর থাকবে।
    householdNumber: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },

    personName: {
      type: String,
      required: true,
      trim: true,
    },

    gender: {
      type: String,
      required: true,
      enum: ["পুরুষ", "মহিলা"],
    },

    dateOfBirth: {
      type: String,
      required: true,
      trim: true,
    },

    guardianName: {
      type: String,
      default: "",
      trim: true,
    },

    relationshipToHead: {
      type: String,
      default: "",
      trim: true,
    },

    profession: {
      type: String,
      default: "",
      trim: true,
    },

    village: {
      type: String,
      required: true,
      trim: true,
    },

    mobile: {
      type: String,
      default: "",
      trim: true,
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

PersonSchema.index({
  createdBy: 1,
  blockCode: 1,
  personSerial: 1,
});

PersonSchema.index({
  createdBy: 1,
  blockCode: 1,
  householdNumber: 1,
});

PersonSchema.index({
  blockCode: 1,
  village: 1,
  gender: 1,
  dateOfBirth: 1,
});

export default mongoose.models.Person ||
  mongoose.model("Person", PersonSchema);
