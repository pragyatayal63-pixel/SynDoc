import mongoose from 'mongoose';
import { DocumentModel, type SyncDocDocument } from '../models/Document.js';
import { DocumentUpdateModel } from '../models/DocumentUpdate.js';
import type { AstNode, ClientBlock } from '../types/ast.js';
import {
  astToBlocks,
  blocksToAst,
  validateAstNode,
  validateClientBlocks,
} from './astService.js';
import { HttpError } from '../middleware/errorHandler.js';

export interface SerializedDocumentSummary {
  _id: string;
  id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  ownerId: string;
}

export interface SerializedDocumentDetail extends SerializedDocumentSummary {
  blocks: ClientBlock[];
  ast: AstNode;
}

function getPublicId(doc: SyncDocDocument): string {
  return doc.slugId ?? String(doc._id);
}

function serializeSummary(doc: SyncDocDocument): SerializedDocumentSummary {
  return {
    _id: String(doc._id),
    id: getPublicId(doc),
    title: doc.title,
    updatedAt: doc.updatedAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
    ownerId: doc.ownerId ?? 'anonymous',
  };
}

function serializeDetail(doc: SyncDocDocument): SerializedDocumentDetail {
  return {
    ...serializeSummary(doc),
    blocks: doc.blocks ?? [],
    ast: doc.ast ?? { type: 'doc', content: [] },
  };
}

async function findByPublicOrObjectId(id: string): Promise<SyncDocDocument | null> {
  const bySlug = await DocumentModel.findOne({ slugId: id });
  if (bySlug) return bySlug;

  if (mongoose.Types.ObjectId.isValid(id)) {
    return DocumentModel.findById(id);
  }
  return null;
}

const DEFAULT_BLOCKS: ClientBlock[] = [
  { id: 'b1', type: 'heading', level: 1, text: 'API design spec' },
  {
    id: 'b2',
    type: 'paragraph',
    text: 'This document describes the REST API for SyncDoc.',
  },
  { id: 'b3', type: 'heading', level: 2, text: 'Authentication' },
  {
    id: 'b4',
    type: 'paragraph',
    text: 'Click any text to edit it. Changes save when you click away.',
  },
  {
    id: 'b5',
    type: 'list',
    ordered: false,
    items: ['Documents', 'Blocks', 'Users'],
  },
  {
    id: 'b6',
    type: 'code',
    language: 'js',
    text: 'const doc = await fetchDocument(id);\nconsole.log(doc.title);',
  },
  {
    id: 'b7',
    type: 'list',
    ordered: true,
    items: ['Open a document', 'Edit a block', 'Share the link'],
  },
];

export async function seedInitialDocuments(): Promise<void> {
  const count = await DocumentModel.countDocuments();
  if (count > 0) return;

  const seeds: Array<{ slugId: string; title: string; blocks: ClientBlock[] }> = [
    { slugId: '1', title: 'API design spec', blocks: DEFAULT_BLOCKS },
    {
      slugId: '2',
      title: 'Sync engine notes',
      blocks: [
        { id: 'b1', type: 'heading', level: 1, text: 'Sync engine notes' },
        {
          id: 'b2',
          type: 'paragraph',
          text: 'Yjs CRDT updates are persisted incrementally in MongoDB.',
        },
      ],
    },
    {
      slugId: '3',
      title: 'Meeting minutes',
      blocks: [
        { id: 'b1', type: 'heading', level: 1, text: 'Meeting minutes' },
        {
          id: 'b2',
          type: 'paragraph',
          text: 'Mid-project review checklist and concurrent editing demo.',
        },
      ],
    },
  ];

  for (const item of seeds) {
    const doc = new DocumentModel({
      slugId: item.slugId,
      title: item.title,
      blocks: item.blocks,
      ast: blocksToAst(item.blocks),
    });
    await doc.save();
  }
}

export async function listDocuments(): Promise<SerializedDocumentSummary[]> {
  const docs = await DocumentModel.find().sort({ updatedAt: -1 });
  return docs.map(serializeSummary);
}

export async function getDocumentById(id: string): Promise<SerializedDocumentDetail> {
  const doc = await findByPublicOrObjectId(id);
  if (!doc) {
    throw new HttpError(404, `Document "${id}" not found`);
  }
  return serializeDetail(doc);
}

export async function createDocument(input: {
  title: string;
  blocks?: ClientBlock[];
  ast?: Record<string, unknown>;
  ownerId?: string;
}): Promise<SerializedDocumentDetail> {
  let blocks: ClientBlock[] = input.blocks ?? [
    { id: 'b1', type: 'heading', level: 1, text: input.title },
    { id: 'b2', type: 'paragraph', text: 'Start collaborating on this document.' },
  ];
  let ast: AstNode;

  if (input.ast) {
    validateAstNode(input.ast);
    ast = input.ast;
    if (!input.blocks) {
      blocks = astToBlocks(ast);
    }
  } else {
    validateClientBlocks(blocks);
    ast = blocksToAst(blocks);
  }

  const created = new DocumentModel({
    title: input.title,
    blocks,
    ast,
    ownerId: input.ownerId ?? 'anonymous',
  });
  await created.save();
  return serializeDetail(created);
}

export async function updateDocumentMetadata(
  id: string,
  title: string,
): Promise<SerializedDocumentDetail> {
  const doc = await findByPublicOrObjectId(id);
  if (!doc) {
    throw new HttpError(404, `Document "${id}" not found`);
  }
  doc.title = title;
  await doc.save();
  return serializeDetail(doc);
}

export async function saveDocumentContent(
  id: string,
  payload: { blocks?: ClientBlock[]; ast?: Record<string, unknown> },
): Promise<SerializedDocumentDetail> {
  const doc = await findByPublicOrObjectId(id);
  if (!doc) {
    throw new HttpError(404, `Document "${id}" not found`);
  }

  if (payload.ast) {
    validateAstNode(payload.ast);
    doc.ast = payload.ast;
    doc.blocks = payload.blocks ?? astToBlocks(payload.ast);
  } else if (payload.blocks) {
    validateClientBlocks(payload.blocks);
    doc.blocks = payload.blocks;
    doc.ast = blocksToAst(payload.blocks);
  }

  await doc.save();
  return serializeDetail(doc);
}

export async function deleteDocument(id: string): Promise<{ deleted: true; id: string }> {
  const doc = await findByPublicOrObjectId(id);
  if (!doc) {
    throw new HttpError(404, `Document "${id}" not found`);
  }
  const publicId = getPublicId(doc);
  await DocumentUpdateModel.deleteMany({
    documentKey: { $in: [publicId, String(doc._id)] },
  });
  await doc.deleteOne();
  return { deleted: true, id: publicId };
}
