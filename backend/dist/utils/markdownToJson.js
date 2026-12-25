import { astToBlocks } from '../services/astService.js';
/**
 * Converts Markdown text into both the recursive AST JSON representation
 * and the flat block array expected by the SyncDoc React frontend.
 */
export function markdownToJson(markdown) {
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const content = [];
    let blockIndex = 1;
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        if (trimmed.length === 0) {
            i += 1;
            continue;
        }
        // Fenced code block ```lang
        if (trimmed.startsWith('```')) {
            const language = trimmed.slice(3).trim() || 'plaintext';
            const codeLines = [];
            i += 1;
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeLines.push(lines[i]);
                i += 1;
            }
            i += 1; // skip closing ```
            const codeText = codeLines.join('\n');
            content.push({
                type: 'codeBlock',
                attrs: { id: `b${blockIndex++}`, language },
                content: codeText ? [{ type: 'text', text: codeText }] : [],
            });
            continue;
        }
        // Headings (#, ##, ###)
        const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const text = headingMatch[2].trim();
            content.push({
                type: 'heading',
                attrs: { id: `b${blockIndex++}`, level },
                content: [{ type: 'text', text }],
            });
            i += 1;
            continue;
        }
        // Unordered list (- or *)
        if (/^[-*]\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
                i += 1;
            }
            content.push({
                type: 'bulletList',
                attrs: { id: `b${blockIndex++}` },
                content: items.map((item) => ({
                    type: 'listItem',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: item }] }],
                })),
            });
            continue;
        }
        // Ordered list (1. 2. ...)
        if (/^\d+\.\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
                i += 1;
            }
            content.push({
                type: 'orderedList',
                attrs: { id: `b${blockIndex++}` },
                content: items.map((item) => ({
                    type: 'listItem',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: item }] }],
                })),
            });
            continue;
        }
        // Paragraph (collect consecutive non-empty plain lines)
        const paraLines = [];
        while (i < lines.length &&
            lines[i].trim().length > 0 &&
            !lines[i].trim().startsWith('```') &&
            !/^#{1,3}\s+/.test(lines[i].trim()) &&
            !/^[-*]\s+/.test(lines[i].trim()) &&
            !/^\d+\.\s+/.test(lines[i].trim())) {
            paraLines.push(lines[i].trim());
            i += 1;
        }
        const paraText = paraLines.join(' ');
        content.push({
            type: 'paragraph',
            attrs: { id: `b${blockIndex++}` },
            content: paraText ? [{ type: 'text', text: paraText }] : [],
        });
    }
    const ast = { type: 'doc', content };
    const blocks = astToBlocks(ast);
    return { ast, blocks };
}
