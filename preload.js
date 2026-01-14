const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // Port Discovery
    listPorts: () => ipcRenderer.invoke('list-ports'),

    // Connection
    connect: (id, type, config) => ipcRenderer.send('connect-sensor', { id, type, config }),
    disconnectAll: () => ipcRenderer.send('disconnect-all'),

    // Listeners
    onSensorUpdate: (callback) => ipcRenderer.on('sensor-update', callback),
    onDeviceUpdate: (callback) => ipcRenderer.on('device-update', callback),
    onRawData: (callback) => ipcRenderer.on('raw-data-update', callback),
    onStatusUpdate: (callback) => ipcRenderer.on('connection-status-update', callback),

    removeAllListeners: () => {
        ipcRenderer.removeAllListeners('sensor-update');
        ipcRenderer.removeAllListeners('device-update');
        ipcRenderer.removeAllListeners('raw-data-update');
        ipcRenderer.removeAllListeners('connection-status-update');
    }
});
