import { readFileSync, writeFileSync } from 'node:fs';
import { renderTables } from './crossConsistency.ts';

const doc = new URL('../../docs/appendix/appendix-h-cross-consistency.md', import.meta.url);
const region = /(<!-- #region matrix -->\n)[\s\S]*?(\n<!-- #endregion matrix -->)/;

if (process.argv.includes('--write')) {
  const text = readFileSync(doc, 'utf8');
  if (!region.test(text)) throw new Error('matrix region markers not found in Appendix H');
  writeFileSync(doc, text.replace(region, (_all, open, close) => open + renderTables() + close));
} else {
  console.log(renderTables());
}
