import { z } from 'zod';
export const blockSchema = z.discriminatedUnion('type', [
    z.object({
        id: z.string().min(1),
        type: z.literal('heading'),
        level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        text: z.string(),
    }),
    z.object({
        id: z.string().min(1),
        type: z.literal('paragraph'),
        text: z.string(),
    }),
    z.object({
        id: z.string().min(1),
        type: z.literal('code'),
        language: z.string().optional(),
        text: z.string(),
    }),
    z.object({
        id: z.string().min(1),
        type: z.literal('list'),
        ordered: z.boolean(),
        items: z.array(z.string()),
    }),
]);
export const createDocumentSchema = z.object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    blocks: z.array(blockSchema).optional(),
    ast: z.record(z.unknown()).optional(),
    ownerId: z.string().trim().optional(),
});
export const updateDocumentMetadataSchema = z.object({
    title: z.string().trim().min(1, 'Title cannot be empty').max(200),
});
export const saveDocumentContentSchema = z
    .object({
    blocks: z.array(blockSchema).optional(),
    ast: z.record(z.unknown()).optional(),
})
    .refine((data) => data.blocks !== undefined || data.ast !== undefined, {
    message: 'Either blocks or ast must be provided',
});
export const importMarkdownSchema = z.object({
    title: z.string().trim().min(1).max(200).optional(),
    markdown: z.string(),
    saveAsDocument: z.boolean().optional(),
});
export const lockRequestSchema = z.object({
    blockId: z.string().trim().min(1, 'blockId is required'),
    userId: z.string().trim().min(1, 'userId is required'),
    userName: z.string().trim().min(1, 'userName is required'),
    clientId: z.number().int().optional(),
});
