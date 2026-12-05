import type {Language} from './api';

export function imageForm(image:Blob,language:Language):FormData {
 const form=new FormData();
 form.append('image',image,image.type==='image/png'?'capture.png':'capture.jpg');
 form.append('language',language);
 form.append('consent','true');
 // fetch sets the multipart boundary; never set Content-Type manually.
 return form;
}
