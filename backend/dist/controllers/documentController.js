import * as documentService from '../services/documentService.js';
import { markdownToJson } from '../utils/markdownToJson.js';
import { createDocumentSchema, importMarkdownSchema, saveDocumentContentSchema, updateDocumentMetadataSchema, } from '../validators/documentValidator.js';
function getParamId(req) {
    const raw = req.params.id;
    return Array.isArray(raw) ? raw[0] : raw;
}
export async function getAllDocuments(_req, res, next) {
    try {
        const docs = await documentService.listDocuments();
        // Returned as an array directly to match client/src/api/documentsApi.js
        res.status(200).json(docs);
    }
    catch (err) {
        next(err);
    }
}
export async function getDocumentById(req, res, next) {
    try {
        const doc = await documentService.getDocumentById(getParamId(req));
        // Returned as a document object with .blocks to match client/src/api/documentsApi.js
        res.status(200).json(doc);
    }
    catch (err) {
        next(err);
    }
}
export async function createDocument(req, res, next) {
    try {
        const parsed = createDocumentSchema.parse(req.body);
        const created = await documentService.createDocument(parsed);
        res.status(201).json(created);
    }
    catch (err) {
        next(err);
    }
}
export async function updateDocumentMetadata(req, res, next) {
    try {
        const parsed = updateDocumentMetadataSchema.parse(req.body);
        const updated = await documentService.updateDocumentMetadata(getParamId(req), parsed.title);
        res.status(200).json(updated);
    }
    catch (err) {
        next(err);
    }
}
export async function getDocumentContent(req, res, next) {
    try {
        const doc = await documentService.getDocumentById(getParamId(req));
        res.status(200).json({
            id: doc.id,
            title: doc.title,
            blocks: doc.blocks,
            ast: doc.ast,
            updatedAt: doc.updatedAt,
        });
    }
    catch (err) {
        next(err);
    }
}
export async function saveDocumentContent(req, res, next) {
    try {
        const parsed = saveDocumentContentSchema.parse(req.body);
        const updated = await documentService.saveDocumentContent(getParamId(req), parsed);
        res.status(200).json(updated);
    }
    catch (err) {
        next(err);
    }
}
export async function deleteDocument(req, res, next) {
    try {
        const result = await documentService.deleteDocument(getParamId(req));
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
}
export async function importMarkdown(req, res, next) {
    try {
        const parsed = importMarkdownSchema.parse(req.body);
        const converted = markdownToJson(parsed.markdown);
        if (parsed.saveAsDocument) {
            const created = await documentService.createDocument({
                title: parsed.title ?? 'Imported Markdown Document',
                blocks: converted.blocks,
                ast: converted.ast,
            });
            res.status(201).json(created);
            return;
        }
        res.status(200).json(converted);
    }
    catch (err) {
        next(err);
    }
}
