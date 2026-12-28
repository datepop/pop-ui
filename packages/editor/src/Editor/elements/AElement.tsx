import { ColorAqua500, IconLink } from '@pop-ui/foundation';
import { Editor, Node, Transforms } from 'slate';
import { ReactEditor, useSelected, useSlateStatic } from 'slate-react';

import { BlockTextInput } from './BlockTextInput';
import { DeleteButton } from './DeleteButton';
import { getLinkText } from '../../utils/getLinkText';
import { sanitizeHref } from '../../utils/sanitizeHref';

import type { IAElement } from '../../types';
import type { RenderElementProps } from 'slate-react';

export const AElement = ({ attributes, children, element }: RenderElementProps) => {
  const editor = useSlateStatic();
  const selected = useSelected();
  const aElement = element as IAElement;
  const { href } = aElement;
  const text = getLinkText(Node.string(aElement), href);

  if (element.type !== 'a') return null;

  const commitText = (value: string) => {
    const nextText = getLinkText(value, href);
    if (nextText === text) return;
    const path = ReactEditor.findPath(editor, element);
    const firstText = Node.string(aElement.children[0]);
    Editor.withoutNormalizing(editor, () => {
      for (let index = aElement.children.length - 1; index > 0; index--) {
        Transforms.removeNodes(editor, { at: [...path, index], voids: true });
      }
      const at = { path: [...path, 0], offset: 0 };
      editor.apply({ type: 'remove_text', ...at, text: firstText });
      editor.apply({ type: 'insert_text', ...at, text: nextText });
    });
  };

  const handleRemove = () => {
    const path = ReactEditor.findPath(editor, element);
    Transforms.removeNodes(editor, { at: path });
  };

  return (
    <div {...attributes}>
      <div
        contentEditable={false}
        style={{ width: '100%', marginBottom: 'var(--editor-block-spacing)', borderRadius: '8px' }}
      >
        <a
          href={sanitizeHref(href) ?? '#'}
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: 'none' }}
          onClick={(e) => e.preventDefault()}
        >
          <div
            style={{
              display: 'flex',
              width: '100%',
              backgroundColor: selected ? 'rgba(51, 112, 255, 0.1)' : 'white',
              border: '1px solid #F3F4F6',
              borderRadius: '8px',
              transition: 'background-color 0.2s',
              padding: '8px 16px',
              userSelect: 'none',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '12px',
              }}
            >
              <IconLink size={20} color={ColorAqua500} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              {/* 문구를 비우면 URL을 문구로 저장하므로, URL과 같은 문구는 빈 입력으로 보여줍니다. */}
              <BlockTextInput
                value={text === href ? '' : text}
                normalize={(value) => getLinkText(value, href)}
                onCommit={commitText}
                aria-label="링크 문구"
                placeholder="링크 문구를 입력해주세요."
                style={{ fontSize: '14px', color: '#1F2937' }}
              />
              <span
                style={{
                  fontSize: '12px',
                  color: '#6B7280',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  display: 'block',
                }}
              >
                {href}
              </span>
            </div>
            <DeleteButton onClick={handleRemove} aria-label="링크 삭제" variant="inline" />
          </div>
        </a>
      </div>
      <div style={{ display: 'none' }}>{children}</div>
    </div>
  );
};
