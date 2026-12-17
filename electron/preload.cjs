const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('slicer',{open:()=>ipcRenderer.invoke('project:open'),save:data=>ipcRenderer.invoke('project:save',data),export:files=>ipcRenderer.invoke('project:export',files)});
