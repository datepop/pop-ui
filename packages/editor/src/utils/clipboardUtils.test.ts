import { describe, expect, it } from 'vitest';

import { getPlainText, slateFragmentToHtml } from './clipboardUtils';
import { parseHtmlToSlate } from './parseHtmlToSlate';

import type { TEditorElement } from '../types';

const HREF = 'https://blog.example.com/post?id=1&page=2';

const link = (text: string, href = HREF): TEditorElement[] => [
  { type: 'a', href, children: [{ text }] },
];

describe('copied link card', () => {
  it('keeps the text and href when pasted back from html', () => {
    const { blocks } = parseHtmlToSlate(slateFragmentToHtml(link('조회수 <1.1만>')));
    expect(blocks).toEqual([{ type: 'p', children: [{ text: '조회수 <1.1만>', href: HREF }] }]);
  });

  it.each([
    ['link card', (href: string) => link('문구', href)],
    [
      'inline link',
      (href: string): TEditorElement[] => [{ type: 'p', children: [{ text: '문구', href }] }],
    ],
  ])('keeps an href containing an html entity in a %s', (_, content) => {
    const href = 'https://example.com/items/a&amp;b';
    const { blocks } = parseHtmlToSlate(slateFragmentToHtml(content(href)));
    expect(blocks).toEqual([{ type: 'p', children: [{ text: '문구', href }] }]);
  });

  it('drops an unsafe href from html', () => {
    expect(slateFragmentToHtml(link('문구', 'javascript:alert(1)'))).toBe('<p>문구</p>');
  });

  it.each([
    ['text and href', '조회수 1.1만', `조회수 1.1만\n${HREF}`],
    ['href once when the text is the href', HREF, HREF],
    ['href when the text is empty', '', HREF],
  ])('writes %s as plain text', (_, text, expected) => {
    expect(getPlainText(link(text))).toBe(expected);
  });
});
