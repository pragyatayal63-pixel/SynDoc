import mongoose, { Schema, type Document as MongooseDocument } from 'mongoose';

export interface DocumentUpdateRecord extends MongooseDocument {
  documentKey: string;
  update: Buffer;
  clientId?: number;
  createdAt: Date;
}

const DocumentUpdateSchema = new Schema<DocumentUpdateRecord>(
  {
    documentKey: {
      type: String,
      required: true,
      index: true,
    },
    update: {
      type: Buffer,
      required: true,
    },
    clientId: {
      type: Number,
      default: undefined,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

export const DocumentUpdateModel = mongoose.model<DocumentUpdateRecord>(
  'DocumentUpdate',
  DocumentUpdateSchema,
);
