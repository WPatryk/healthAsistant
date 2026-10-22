/**
 * Output primitives that differ between a terminal and a markdown file, shared by the
 * sections of the week rendering.
 */

import { table } from './format.js';

export interface Layout {
  title(text: string): string[];
  section(text: string): string[];
  table(rows: string[][]): string[];
  bullet(text: string): string;
}

export const textLayout: Layout = {
  title: (text) => [text, ''],
  section: (text) => ['', text],
  table,
  bullet: (text) => `  - ${text}`,
};

export const markdownLayout: Layout = {
  title: (text) => [`# ${text}`, ''],
  section: (text) => ['', `## ${text}`, ''],
  table: ([header, ...body]) => [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ],
  bullet: (text) => `- ${text}`,
};
