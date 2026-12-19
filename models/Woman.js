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

const WomanSchema = new mongoose.Schema(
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

    coupleNumber: {
      type: String,
      default: "",
      trim: true,
    },

    womanName: {
      type: String,
      required: true,
      trim: true,
    },

    eTikaId: {
      type: String,
      default: "",
      trim: true,
    },

    dateOfBirth: {
      type: String,
      default: "",
    },

    age: {
      type: String,
      default: "",
      trim: true,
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

    // বর্তমানে গর্ভবতী কি না
    pregnancyStatus: {
      type: Boolean,
      default: false,
    },

    // টিকা প্রদানের তারিখ
    vaccinations: {
      hpv: { type: String, default: "" },
      td1: { type: String, default: "" },
      td2: { type: String, default: "" },
      td3: { type: String, default: "" },
      td4: { type: String, default: "" },
      td5: { type: String, default: "" },
    },

    adverseReaction: {
      type: String,
      default: "",
      trim: true,
    },

    screening: {
      cervicalCancerDate: { type: String, default: "" },
      breastCancerDate: { type: String, default: "" },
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

WomanSchema.index({
  createdBy: 1,
  blockCode: 1,
  registerSerial: 1,
});

export default mongoose.models.Woman ||
  mongoose.model("Woman", WomanSchema);
