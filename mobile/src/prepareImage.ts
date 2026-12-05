import {ImageManipulator,SaveFormat} from 'expo-image-manipulator';
import type {ImagePickerAsset} from 'expo-image-picker';
import {ApiError} from './api';
export async function prepareImage(asset:ImagePickerAsset):Promise<ImagePickerAsset>{
 if((asset.fileSize??0)>30*1024*1024)throw new ApiError('IMAGE_TOO_LARGE');
 try{
  const context=ImageManipulator.manipulate(asset.uri);
  // Keep screenshots readable while bounding native camera images and upload size.
  if(Math.max(asset.width,asset.height)>2400)context.resize(asset.width>=asset.height?{width:2400}:{height:2400});
  const rendered=await context.renderAsync();
  try{const image=await rendered.saveAsync({format:SaveFormat.JPEG,compress:0.9});
   return {...image,mimeType:'image/jpeg',fileName:'capture.jpg',type:'image'};
  }finally{rendered.release();context.release();}
 }catch(e){if(e instanceof ApiError)throw e;throw new ApiError('INVALID_IMAGE');}
}
