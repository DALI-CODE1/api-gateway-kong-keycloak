import { Schema, model, Document } from "mongoose";
import mongoose from "mongoose";

export interface IApikey extends Document {
  key: string;
  name: string;
  user: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
}

const apiKeySchema = new Schema<IApikey>({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
    index: true,
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  isActive: {
    type: Boolean,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const apiKey = model<IApikey>("apiKey", apiKeySchema);
