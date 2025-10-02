const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');

contextBridge.exposeInMainWorld('api', {
  openShapefile: async () => ipcRenderer.invoke('dialog:openShapefile'),
  readFileBuffer: async (filePath) => {
    return new Promise((resolve, reject) => {
      fs.readFile(filePath, (err, data) => {
        if (err) return reject(err);
        // Return as Uint8Array compatible object
        resolve(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
      });
    });
  },
});
