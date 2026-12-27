// The one thing the page may ask of its window: to come to the front, when you click on a notification
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('steadyWindow', { front: () => ipcRenderer.send('front') });
