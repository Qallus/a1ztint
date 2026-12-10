// Test helper (not a test): lib/contact/topics.ts as an importable module URL, with its own imports resolved.
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const url=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const compile=path=>ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const profile=url(compile('../lib/business/profile.ts'));
export const topicsUrl=url(compile('../lib/contact/topics.ts')
  .replaceAll('@/lib/business/profile',profile)
  .replaceAll('@/lib/services/catalog.mjs',new URL('../lib/services/catalog.mjs',import.meta.url).href));
