import { describe, expect, it } from 'vitest';

import { container, createInputDriver, render, renderEditor } from './elementTestUtils';
import { BlockRenderer } from '../../BlockRenderer';

import type { TEditorElement } from '../../types';

const HREF = 'https://blog.naver.com/a/1';

const link = (...texts: string[]): TEditorElement[] => [
  { type: 'a', href: HREF, children: texts.map((text) => ({ text })) },
  { type: 'p', children: [{ text: '' }] },
];

const { textInput, type, compose } = createInputDriver('input[aria-label="링크 문구"]');

describe('link card text', () => {
  it('shows the saved text and saves an edited one without touching the href', async () => {
    const saved = renderEditor(link('조회수 1.1만', ' 후기'));
    expect(textInput().value).toBe('조회수 1.1만 후기');

    await type('새 문구');

    expect(saved.current).toEqual(link('새 문구'));
    expect(textInput().value).toBe('새 문구');
  });

  it('treats a text equal to the href as empty and falls back to the href when cleared', async () => {
    const saved = renderEditor(link(HREF));
    expect(textInput().value).toBe('');

    await type('문구');
    await type('');

    expect(saved.current).toEqual(link(HREF));
    expect(textInput().value).toBe('');
  });

  it('treats a saved whitespace-only text as empty', () => {
    renderEditor(link('  '));
    expect(textInput().value).toBe('');
  });

  it('renders the text input outside of any anchor', () => {
    renderEditor(link('문구'));
    expect(textInput().closest('a')).toBeNull();
  });

  it('saves composed text only once the composition ends', async () => {
    const saved = renderEditor(link(HREF));

    await compose('compositionstart');
    await type('하');
    expect(saved.current).toEqual(link(HREF));

    await compose('compositionend');
    expect(saved.current).toEqual(link('하'));
  });
});

describe('rendered link', () => {
  it.each([
    ['text', '조회수 1.1만', '조회수 1.1만'],
    ['href without text', '', HREF],
    ['href with whitespace-only text', '  ', HREF],
  ])('shows the %s', (_, text, expected) => {
    render(<BlockRenderer content={link(text)} />);
    expect(container.querySelector('a')?.textContent).toBe(expected);
  });
});
