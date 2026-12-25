import mongoose, { Schema, type Document as MongooseDocument } from 'mongoose';
import {
  blocksToAst,
  validateAstNode,
  validateClientBlocks,
} from '../services/astService.js';
import type { AstNode, ClientBlock } from '../types/ast.js';

export interface SyncDocDocument extends MongooseDocument {
  slugId?: string;
  title: string;
  blocks: ClientBlock[];
  ast: AstNode;
  yjsState?: Buffer;
  ownerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<SyncDocDocument>(
  {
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
  },
  {
    timestamps: true,
  },
);

// Recursive AST & block validation before saving to MongoDB
DocumentSchema.pre('save', function validateDocumentAst(next) {
  try {
    const blocks = (this.blocks ?? []) as unknown;
    validateClientBlocks(blocks);

    // Keep recursive AST synchronized if blocks were provided or modified
    if (!this.ast || this.isModified('blocks')) {
      this.ast = blocksToAst(blocks);
    }

    validateAstNode(this.ast);
    next();
  } catch (error) {
    next(error instanceof Error ? error : new Error('Invalid document AST'));
  }
});

export const DocumentModel = mongoose.model<SyncDocDocument>(
  'Document',
  DocumentSchema,
);
