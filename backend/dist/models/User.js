import mongoose, { Schema } from 'mongoose';
const UserSchema = new Schema({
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
}, {
    timestamps: true,
});
export const UserModel = mongoose.model('User', UserSchema);
