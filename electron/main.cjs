const {app,BrowserWindow,dialog,ipcMain,session}=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const page=pathToFileURL(path.join(__dirname,'../src/index.html')).href;
const maxFile=64*1024*1024;
let win;
function verify(event){if(event.sender!==win?.webContents||event.senderFrame?.url!==page)throw Error('Unauthorized renderer')}
function create(){
  win=new BrowserWindow({width:1440,height:940,minWidth:900,minHeight:620,title:'Slicer',backgroundColor:'#11151d',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.loadFile(path.join(__dirname,'../src/index.html'));
}
ipcMain.handle('project:open',async(e)=>{
  verify(e);const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Slicer project',extensions:['json']}]});if(r.canceled)return null;
  const f=r.filePaths[0];if((await fs.stat(f)).size>maxFile)throw Error('Project exceeds 64 MB');return fs.readFile(f,'utf8');
});
ipcMain.handle('project:save',async(e,data)=>{
  verify(e);if(typeof data!=='string'||Buffer.byteLength(data)>maxFile)throw Error('Invalid project');
  const r=await dialog.showSaveDialog(win,{defaultPath:'component.slicer.json',filters:[{name:'Slicer project',extensions:['json']}]});
  if(r.canceled)return false;await fs.writeFile(r.filePath,data);return true;
});
ipcMain.handle('project:export',async(e,files)=>{
  verify(e);if(!Array.isArray(files)||files.length>800)throw Error('Invalid export');
  const names=new Set();let total=0;
  const entries=files.map(f=>{
    if(!f||typeof f.name!=='string'||!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,100}$/.test(f.name)||names.has(f.name)||typeof f.data!=='string')throw Error('Invalid export entry');
    names.add(f.name);const buffer=Buffer.from(f.data,f.binary?'base64':'utf8');total+=buffer.length;if(total>128*1024*1024)throw Error('Export exceeds 128 MB');return [f.name,buffer];
  });
  const r=await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']});if(r.canceled)return null;
  const dir=await fs.mkdtemp(path.join(r.filePaths[0],'slicer-'));
  for(const [name,data] of entries)await fs.writeFile(path.join(dir,name),data,{flag:'wx'});
  return dir;
});
app.whenReady().then(()=>{session.defaultSession.setPermissionRequestHandler((_w,_p,cb)=>cb(false));create();app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)create()})});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
