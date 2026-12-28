import React from 'react';
import { Transforms } from 'slate';
import { ReactEditor, useSelected, useSlateStatic } from 'slate-react';

import { BlockTextInput } from './BlockTextInput';
import { DeleteButton } from './DeleteButton';

import type { IImgElement } from '../../types';
import type { RenderElementProps } from 'slate-react';

export const ImgElement = ({ attributes, children, element }: RenderElementProps) => {
  const editor = useSlateStatic();
  const selected = useSelected();
  const imgElement = element as IImgElement;

  const handleRemove = () => {
    const path = ReactEditor.findPath(editor, element);
    Transforms.removeNodes(editor, { at: path });
  };

  const handleImageClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const path = ReactEditor.findPath(editor, element);
    Transforms.select(editor, path);
    ReactEditor.focus(editor);
  };

  const commitCaption = (value: string) => {
    const path = ReactEditor.findPath(editor, element);
    Transforms.setNodes(editor, { caption: value }, { at: path });
  };

  return (
    <div {...attributes}>
      <div contentEditable={false} style={{ marginBottom: 'var(--editor-block-spacing)' }}>
        <div onClick={handleImageClick} style={{ borderRadius: '12px', cursor: 'pointer' }}>
          <div
            style={{
              position: 'relative',
              height: '100%',
              borderRadius: '12px',
              overflow: 'hidden',
            }}
          >
            <img
              src={imgElement.src}
              alt={imgElement.alt || '본문 이미지'}
              style={{ width: '100%', objectFit: 'cover', borderRadius: '12px', display: 'block' }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                backgroundColor: selected ? 'rgba(51, 112, 255, 0.3)' : 'transparent',
                transition: 'background-color 0.2s',
              }}
            />
            <DeleteButton onClick={handleRemove} aria-label="이미지 삭제" variant="overlay" />
          </div>
        </div>
        <BlockTextInput
          value={imgElement.caption ?? ''}
          onCommit={commitCaption}
          placeholder="이미지를 설명해주세요."
          style={{ marginTop: '6px', fontSize: '13px', color: '#6B7280', textAlign: 'center' }}
        />
      </div>
      <div style={{ display: 'none' }}>{children}</div>
    </div>
  );
};
