import mongoose, { Schema, type Document as MongooseDocument } from 'mongoose';

export interface UserRecord extends MongooseDocument {
  name: string;
  email?: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserRecord>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      index: { unique: true, sparse: true },
    },
    color: {
      type: String,
      required: true,
      default: '#1c7ed6',
    },
  },
  {
    timestamps: true,
  },
);

export const UserModel = mongoose.model<UserRecord>('User', UserSchema);
