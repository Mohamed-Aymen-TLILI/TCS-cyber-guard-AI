import {test} from 'node:test';
import assert from 'node:assert/strict';
import {imageForm} from './imageUpload';
// Exercise the installed Expo 58 serializer that runs before native networking.
import {convertFormDataAsync} from '../node_modules/expo/src/winter/fetch/convertFormData';

test('Expo rejects the old native URI descriptor before making a network request',async()=>{
 const oldForm={entries:()=>[['image',{uri:'file:///cache/capture.jpg',name:'capture.jpg',type:'image/jpeg'}]]};
 await assert.rejects(convertFormDataAsync(oldForm as unknown as FormData),/Unsupported FormDataPart implementation/);
});

test('image file bytes, language and consent survive Expo multipart encoding',async()=>{
 const bytes=Uint8Array.from([0xff,0xd8,0xff,0xe0,0,1,2,0xff,0xd9]);
 const form=imageForm(new File([bytes],'capture.jpg',{type:'image/jpeg'}),'fr');
 const encoded=await convertFormDataAsync(form);
 const body=new Blob([Uint8Array.from(encoded.body).buffer]);
 // Node implements the web get() API, which React Native's ambient type omits.
 const decoded=await new Response(body,{headers:{'Content-Type':`multipart/form-data; boundary=${encoded.boundary}`}}).formData() as unknown as {get(name:string):File|string|null};
 const image=decoded.get('image') as File;
 assert.equal(image.name,'capture.jpg');assert.equal(image.type,'image/jpeg');
 assert.deepEqual(new Uint8Array(await image.arrayBuffer()),bytes);
 assert.equal(decoded.get('language'),'fr');assert.equal(decoded.get('consent'),'true');
});
