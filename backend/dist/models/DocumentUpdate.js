import mongoose, { Schema } from 'mongoose';
const DocumentUpdateSchema = new Schema({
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
}, {
    timestamps: { createdAt: true, updatedAt: false },
});
export const DocumentUpdateModel = mongoose.model('DocumentUpdate', DocumentUpdateSchema);
