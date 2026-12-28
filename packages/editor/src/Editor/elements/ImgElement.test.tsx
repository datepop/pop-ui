import { act } from 'react';
import { describe, expect, it } from 'vitest';

import { container, createInputDriver, renderEditor } from './elementTestUtils';

import type { TEditorElement } from '../../types';

const image = (caption: string): TEditorElement[] => [
  { type: 'img', src: 'https://example.com/a.png', caption, children: [{ text: '' }] },
  { type: 'p', children: [{ text: '' }] },
];

const { textInput, type, compose } = createInputDriver(
  'input[placeholder="이미지를 설명해주세요."]',
);

const undo = async () =>
  act(async () => {
    container
      .querySelector('[data-slate-editor]')!
      .dispatchEvent(new InputEvent('input', { inputType: 'historyUndo', bubbles: true }));
  });

describe('image caption', () => {
  it('saves composed text only once the composition ends', async () => {
    const saved = renderEditor(image('설명'));

    await compose('compositionstart');
    await type('설명 하');
    await type('설명 한');
    expect(saved.current).toEqual(image('설명'));
    expect(textInput().value).toBe('설명 한');

    await compose('compositionend');
    expect(saved.current).toEqual(image('설명 한'));
  });

  it('shows a caption changed outside the input', async () => {
    const saved = renderEditor(image('설명'));
    await type('새 설명');
    expect(saved.current).toEqual(image('새 설명'));

    await undo();

    expect(saved.current).toEqual(image('설명'));
    expect(textInput().value).toBe('설명');
  });
});
