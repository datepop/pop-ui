import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { BlockRenderer } from '../../BlockRenderer';
import { Editor } from '../../index';

import type { TEditorElement } from '../../types';
import type { ReactNode } from 'react';
import type { Root } from 'react-dom/client';

const HREF = 'https://blog.naver.com/a/1';

const link = (...texts: string[]): TEditorElement[] => [
  { type: 'a', href: HREF, children: texts.map((text) => ({ text })) },
  { type: 'p', children: [{ text: '' }] },
];

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const render = (node: ReactNode) => act(() => root.render(node));

const renderEditor = (initial: TEditorElement[]) => {
  const saved = { current: initial };
  const Host = () => {
    const [value, setValue] = useState(initial);
    return (
      <Editor
        value={value}
        onChange={(next) => {
          saved.current = next;
          setValue(next);
        }}
      />
    );
  };
  render(<Host />);
  return saved;
};

const textInput = () => container.querySelector<HTMLInputElement>('input[aria-label="링크 문구"]')!;

const type = async (value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
      textInput(),
      value,
    );
    textInput().dispatchEvent(new Event('input', { bubbles: true }));
  });

const compose = async (phase: 'compositionstart' | 'compositionend') =>
  act(async () => {
    textInput().dispatchEvent(new CompositionEvent(phase, { bubbles: true }));
  });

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
