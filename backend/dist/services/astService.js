const ALLOWED_CHILDREN = {
    doc: new Set(['heading', 'paragraph', 'codeBlock', 'bulletList', 'orderedList', 'blockquote']),
    heading: new Set(['text']),
    paragraph: new Set(['text']),
    codeBlock: new Set(['text']),
    bulletList: new Set(['listItem']),
    orderedList: new Set(['listItem']),
    listItem: new Set(['paragraph', 'bulletList', 'orderedList', 'text']),
    blockquote: new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'text']),
    text: new Set(),
};
const VALID_MARK_TYPES = new Set(['bold', 'italic', 'code', 'link']);
const MAX_AST_DEPTH = 32;
export class AstValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AstValidationError';
    }
}
function validateMarks(marks, path) {
    for (let i = 0; i < marks.length; i += 1) {
        const mark = marks[i];
        if (!mark || typeof mark !== 'object' || !VALID_MARK_TYPES.has(mark.type)) {
            throw new AstValidationError(`Invalid mark at ${path}.marks[${i}]`);
        }
        if (mark.type === 'link') {
            const href = mark.attrs?.href;
            if (typeof href !== 'string' || href.trim().length === 0) {
                throw new AstValidationError(`Link mark at ${path}.marks[${i}] requires attrs.href`);
            }
        }
    }
}
/**
 * Recursively validates an AST node tree: node types, required attributes,
 * parent-child structural rules, and leaf constraints.
 */
export function validateAstNode(node, path = 'doc', depth = 0) {
    if (depth > MAX_AST_DEPTH) {
        throw new AstValidationError(`AST nesting exceeds max depth (${MAX_AST_DEPTH}) at ${path}`);
    }
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
        throw new AstValidationError(`AST node at ${path} must be an object`);
    }
    const candidate = node;
    const nodeType = candidate.type;
    if (typeof nodeType !== 'string' || !(nodeType in ALLOWED_CHILDREN)) {
        throw new AstValidationError(`Unknown AST node type "${String(nodeType)}" at ${path}`);
    }
    const typedNode = candidate;
    if (depth === 0 && typedNode.type !== 'doc') {
        throw new AstValidationError(`Root AST node must have type "doc", got "${typedNode.type}"`);
    }
    if (typedNode.type === 'heading') {
        const level = typedNode.attrs?.level;
        if (level !== 1 && level !== 2 && level !== 3) {
            throw new AstValidationError(`Heading at ${path} requires attrs.level to be 1, 2, or 3`);
        }
    }
    if (typedNode.type === 'text') {
        if (typeof typedNode.text !== 'string') {
            throw new AstValidationError(`Text node at ${path} must have a string "text" property`);
        }
        if (Array.isArray(typedNode.content) && typedNode.content.length > 0) {
            throw new AstValidationError(`Text node at ${path} cannot contain child nodes`);
        }
        if (typedNode.marks !== undefined) {
            if (!Array.isArray(typedNode.marks)) {
                throw new AstValidationError(`Text node marks at ${path} must be an array`);
            }
            validateMarks(typedNode.marks, path);
        }
        return;
    }
    if (typedNode.content !== undefined) {
        if (!Array.isArray(typedNode.content)) {
            throw new AstValidationError(`Node content at ${path} must be an array`);
        }
        const allowedSet = ALLOWED_CHILDREN[typedNode.type];
        for (let i = 0; i < typedNode.content.length; i += 1) {
            const child = typedNode.content[i];
            const childPath = `${path}.content[${i}]`;
            validateAstNode(child, childPath, depth + 1);
            if (!allowedSet.has(child.type)) {
                throw new AstValidationError(`Node type "${child.type}" is not allowed inside "${typedNode.type}" at ${childPath}`);
            }
        }
    }
}
/**
 * Validates the frontend-compatible flat block array.
 */
export function validateClientBlocks(blocks) {
    if (!Array.isArray(blocks)) {
        throw new AstValidationError('blocks must be an array');
    }
    const seenIds = new Set();
    for (let i = 0; i < blocks.length; i += 1) {
        const raw = blocks[i];
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
            throw new AstValidationError(`blocks[${i}] must be an object`);
        }
        const block = raw;
        if (typeof block.id !== 'string' || block.id.trim().length === 0) {
            throw new AstValidationError(`blocks[${i}].id must be a non-empty string`);
        }
        if (seenIds.has(block.id)) {
            throw new AstValidationError(`Duplicate block id "${block.id}" at blocks[${i}]`);
        }
        seenIds.add(block.id);
        switch (block.type) {
            case 'heading': {
                if (block.level !== 1 && block.level !== 2 && block.level !== 3) {
                    throw new AstValidationError(`blocks[${i}] heading requires level 1, 2, or 3`);
                }
                if (typeof block.text !== 'string') {
                    throw new AstValidationError(`blocks[${i}] heading requires string text`);
                }
                break;
            }
            case 'paragraph': {
                if (typeof block.text !== 'string') {
                    throw new AstValidationError(`blocks[${i}] paragraph requires string text`);
                }
                break;
            }
            case 'code': {
                if (typeof block.text !== 'string') {
                    throw new AstValidationError(`blocks[${i}] code block requires string text`);
                }
                if (block.language !== undefined && typeof block.language !== 'string') {
                    throw new AstValidationError(`blocks[${i}] code block language must be a string`);
                }
                break;
            }
            case 'list': {
                if (typeof block.ordered !== 'boolean') {
                    throw new AstValidationError(`blocks[${i}] list requires boolean ordered`);
                }
                if (!Array.isArray(block.items) || block.items.some((item) => typeof item !== 'string')) {
                    throw new AstValidationError(`blocks[${i}] list requires string[] items`);
                }
                break;
            }
            default:
                throw new AstValidationError(`Unsupported block type "${String(block.type)}" at blocks[${i}]`);
        }
    }
}
/**
 * Converts frontend ClientBlock[] into a validated recursive AST doc tree.
 */
export function blocksToAst(blocks) {
    const content = blocks.map((block) => {
        switch (block.type) {
            case 'heading':
                return {
                    type: 'heading',
                    attrs: { id: block.id, level: block.level },
                    content: block.text ? [{ type: 'text', text: block.text }] : [],
                };
            case 'paragraph':
                return {
                    type: 'paragraph',
                    attrs: { id: block.id },
                    content: block.text ? [{ type: 'text', text: block.text }] : [],
                };
            case 'code':
                return {
                    type: 'codeBlock',
                    attrs: { id: block.id, language: block.language ?? 'plaintext' },
                    content: block.text ? [{ type: 'text', text: block.text }] : [],
                };
            case 'list':
                return {
                    type: block.ordered ? 'orderedList' : 'bulletList',
                    attrs: { id: block.id },
                    content: block.items.map((item) => ({
                        type: 'listItem',
                        content: [
                            {
                                type: 'paragraph',
                                content: item ? [{ type: 'text', text: item }] : [],
                            },
                        ],
                    })),
                };
        }
    });
    return { type: 'doc', content };
}
function extractNodeText(node) {
    if (node.type === 'text') {
        return node.text ?? '';
    }
    return (node.content ?? []).map(extractNodeText).join('');
}
/**
 * Converts a recursive AST doc tree into frontend-compatible ClientBlock[].
 */
export function astToBlocks(ast) {
    validateAstNode(ast);
    const children = ast.content ?? [];
    const blocks = [];
    for (let i = 0; i < children.length; i += 1) {
        const child = children[i];
        const idFromAttr = typeof child.attrs?.id === 'string' && child.attrs.id.trim()
            ? child.attrs.id
            : `b${i + 1}`;
        switch (child.type) {
            case 'heading': {
                const level = child.attrs?.level;
                blocks.push({
                    id: idFromAttr,
                    type: 'heading',
                    level: level === 1 || level === 2 || level === 3 ? level : 1,
                    text: extractNodeText(child),
                });
                break;
            }
            case 'paragraph':
            case 'blockquote': {
                blocks.push({
                    id: idFromAttr,
                    type: 'paragraph',
                    text: extractNodeText(child),
                });
                break;
            }
            case 'codeBlock': {
                const language = typeof child.attrs?.language === 'string'
                    ? child.attrs.language
                    : 'plaintext';
                blocks.push({
                    id: idFromAttr,
                    type: 'code',
                    language,
                    text: extractNodeText(child),
                });
                break;
            }
            case 'bulletList':
            case 'orderedList': {
                const items = (child.content ?? []).map((listItem) => extractNodeText(listItem));
                blocks.push({
                    id: idFromAttr,
                    type: 'list',
                    ordered: child.type === 'orderedList',
                    items,
                });
                break;
            }
            default:
                break;
        }
    }
    return blocks;
}
