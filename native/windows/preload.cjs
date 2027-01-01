'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('veloraNative',{
  send:message=>ipcRenderer.send('velora:request',message),
  listen:handler=>ipcRenderer.on('velora:event',(_event,message)=>handler(message))
});
