import mongoose, { Schema } from 'mongoose';
import { blocksToAst, validateAstNode, validateClientBlocks, } from '../services/astService.js';
const DocumentSchema = new Schema({
    slugId: {
        type: String,
        trim: true,
        index: { unique: true, sparse: true },
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200,
    },
    blocks: {
        type: Schema.Types.Mixed,
        default: [],
    },
    ast: {
        type: Schema.Types.Mixed,
        default: () => ({ type: 'doc', content: [] }),
    },
    yjsState: {
        type: Buffer,
        default: undefined,
    },
    ownerId: {
        type: String,
        default: 'anonymous',
    },
}, {
    timestamps: true,
});
// Recursive AST & block validation before saving to MongoDB
DocumentSchema.pre('save', function validateDocumentAst(next) {
    try {
        const blocks = (this.blocks ?? []);
        validateClientBlocks(blocks);
        // Keep recursive AST synchronized if blocks were provided or modified
        if (!this.ast || this.isModified('blocks')) {
            this.ast = blocksToAst(blocks);
        }
        validateAstNode(this.ast);
        next();
    }
    catch (error) {
        next(error instanceof Error ? error : new Error('Invalid document AST'));
    }
});
export const DocumentModel = mongoose.model('Document', DocumentSchema);
