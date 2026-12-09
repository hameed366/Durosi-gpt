import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=readFileSync(new URL('../www/index.html',import.meta.url),'utf8');
const start=source.indexOf('function safeLessonUrl('),end=source.indexOf('const esc=',start);
assert.ok(start>=0&&end>start);
const context=vm.createContext({URL});
vm.runInContext(source.slice(start,end),context);
test('lesson URLs reject executable schemes and credentials',()=>{
 for(const value of ['javascript:alert(1)','data:text/html,<script>alert(1)</script>','file:///tmp/test.mp4','https://user:pass@example.com/video','not a url',''])assert.equal(context.safeLessonUrl(value),'');
 assert.equal(context.safeLessonUrl('https://example.com/lesson.pdf'),'https://example.com/lesson.pdf');
});
test('media embeds use trusted host boundaries and validated identifiers',()=>{
 const id='dQw4w9WgXcQ';
 assert.equal(context.embedOf('https://youtu.be/'+id).id,id);
 assert.equal(context.embedOf('https://www.youtube.com/watch?v='+id).k,'yt');
 assert.equal(context.embedOf('https://notyoutube.com/watch?v='+id),null);
 assert.equal(context.embedOf('https://notvimeo.com/123456789'),null);
 assert.equal(context.embedOf('https://youtube.com/watch?v=bad%2Fid'),null);
 assert.equal(context.embedOf('https://drive.google.com/open?id=bad%2Fid'),null);
 assert.equal(context.embedOf('https://example.com/video.mp4').k,'file');
});
test('untrusted imported lesson identifiers are escaped at attribute boundaries',()=>{
 for(const id of ['L.id','u.id','l.id','prev.id','next.id','x.l.id'])assert.ok(!source.includes('="${'+id+'}"'),id);
 assert.ok(source.includes('href="${esc(url)}"'));
 assert.ok(!source.includes('href="${esc(l.url)}"'));
});
