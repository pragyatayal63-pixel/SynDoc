import assert from 'node:assert/strict';
import {
  AstValidationError,
  astToBlocks,
  blocksToAst,
  validateAstNode,
  validateClientBlocks,
} from '../src/services/astService.js';
import { markdownToJson } from '../src/utils/markdownToJson.js';

function run(): void {
  // 1. Valid empty document
  validateAstNode({ type: 'doc', content: [] });
  validateClientBlocks([]);

  // 2. Valid nested AST
  const validAst = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { id: 'b1', level: 1 },
        content: [{ type: 'text', text: 'Introduction' }],
      },
      {
        type: 'bulletList',
        attrs: { id: 'b2' },
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'First item' }],
              },
            ],
          },
        ],
      },
    ],
  };
  validateAstNode(validAst);
  const blocks = astToBlocks(validAst as Parameters<typeof astToBlocks>[0]);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'list');

  // Round-trip blocks -> AST
  const roundTrip = blocksToAst(blocks);
  validateAstNode(roundTrip);

  // 3. Reject unknown node type
  assert.throws(
    () => validateAstNode({ type: 'doc', content: [{ type: 'unknownWidget' }] }),
    AstValidationError,
  );

  // 4. Reject invalid heading level
  assert.throws(
    () =>
      validateAstNode({
        type: 'doc',
        content: [{ type: 'heading', attrs: { level: 9 }, content: [] }],
      }),
    AstValidationError,
  );

  // 5. Reject invalid child relationship (listItem directly under doc)
  assert.throws(
    () =>
      validateAstNode({
        type: 'doc',
        content: [{ type: 'listItem', content: [] }],
      }),
    AstValidationError,
  );

  // 6. Reject text node with children
  assert.throws(
    () =>
      validateAstNode({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'hello',
                content: [{ type: 'text', text: 'nested' }],
              },
            ],
          },
        ],
      }),
    AstValidationError,
  );

  // 7. Reject duplicate block IDs
  assert.throws(
    () =>
      validateClientBlocks([
        { id: 'dup', type: 'paragraph', text: 'One' },
        { id: 'dup', type: 'paragraph', text: 'Two' },
      ]),
    AstValidationError,
  );

  // 8. Markdown-to-JSON conversion
  const mdResult = markdownToJson(
    '# Introduction\n\nThis is a collaborative document.\n\n- Alpha\n- Beta\n\n```ts\nconst x = 1;\n```',
  );
  validateAstNode(mdResult.ast);
  validateClientBlocks(mdResult.blocks);
  assert.equal(mdResult.blocks.length, 4);
  assert.equal(mdResult.blocks[0].type, 'heading');
  assert.equal(mdResult.blocks[1].type, 'paragraph');
  assert.equal(mdResult.blocks[2].type, 'list');
  assert.equal(mdResult.blocks[3].type, 'code');

  console.log('PASS: astValidation.test.ts (all 8 assertions passed)');
}

run();
