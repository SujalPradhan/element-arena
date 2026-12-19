import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, open, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createGameServer } from '../server.js';

test('large native downloads stream completely while small and missing files keep their behavior',async()=>{
 const directory=new URL('../dist/downloads/',import.meta.url);
 await mkdir(directory,{recursive:true});
 const large=new URL('stream-check.apk',directory),small=new URL('stream-check.txt',directory);
 const size=33*1024*1024+17;
 const file=await open(large,'w');await file.truncate(size);await file.close();
 await writeFile(small,'small download');
 const app=await createGameServer({port:0,production:true});
 try {
  const base='http://127.0.0.1:'+app.server.address().port;
  const response=await fetch(base+'/downloads/stream-check.apk');
  assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/vnd.android.package-archive');
  assert.equal(response.headers.get('transfer-encoding'),'chunked');assert.equal(response.headers.get('content-length'),null);
  let count=0;const hash=createHash('sha256');for await(const part of response.body){count+=part.length;hash.update(part);}
  const expected=createHash('sha256');let left=size;const zero=Buffer.alloc(1024*1024);while(left){const n=Math.min(left,zero.length);expected.update(zero.subarray(0,n));left-=n;}
  assert.equal(count,size);assert.equal(hash.digest('hex'),expected.digest('hex'));
  const tiny=await fetch(base+'/downloads/stream-check.txt');assert.equal(tiny.headers.get('content-length'),'14');assert.equal(await tiny.text(),'small download');
  assert.equal((await fetch(base+'/downloads/stream-missing.apk')).status,404);
 } finally {
  await app.close();await rm(large,{force:true});await rm(small,{force:true});
 }
});
