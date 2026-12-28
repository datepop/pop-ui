import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach } from 'vitest';

import { Editor } from '../../index';

import type { TEditorElement } from '../../types';
import type { ReactNode } from 'react';
import type { Root } from 'react-dom/client';

export let container: HTMLDivElement;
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

export const render = (node: ReactNode) => act(() => root.render(node));

export const renderEditor = (initial: TEditorElement[]) => {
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

export const createInputDriver = (selector: string) => {
  const textInput = () => container.querySelector<HTMLInputElement>(selector)!;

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

  return { textInput, type, compose };
};
