// Run independently with the Expo CLI installed. Check the merged Expo config.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const config=JSON.parse(execFileSync('node_modules/.bin/expo',['config','--type','introspect','--json'],{encoding:'utf8',maxBuffer:8*1024*1024}));
const list=config._internal.modResults.android.manifest.manifest['uses-permission'].map(p=>p.$);
const active=list.filter(p=>p['tools:node']!=='remove').map(p=>p['android:name']);
assert.deepEqual(active,['android.permission.CAMERA']);
console.log('Expo Android camera only, removed',list.length-active.length);
