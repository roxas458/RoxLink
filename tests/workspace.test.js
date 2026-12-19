import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
test('workspace manifests and entrypoints',async()=>{const pkg=JSON.parse(await readFile(new URL('package.json',root),'utf8'));assert.deepEqual(pkg.workspaces,['apps/*','packages/*']);for(const path of ['apps/web/index.html','apps/web/src/main.tsx','apps/server/index.js','packages/ui/index.ts','packages/protocol/index.ts','server/index.js'])await access(new URL(path,root))});
test('migration files preserved',async()=>{for(let i=2;i<=10;i++)await access(new URL('apps/server/migrations/'+String(i).padStart(3,'0')+'.sql',root));await access(new URL('apps/server/schema.sql',root))});
