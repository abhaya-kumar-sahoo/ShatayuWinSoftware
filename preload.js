const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    /**
     * Connect to a sensor or device
     * @param {string} id - Identifier (e.g., 'weight-sensor')
     * @param {'serial'|'tcp'} type - Connection type
     * @param {object} config - Configuration object
     */
    connect: (id, type, config) => ipcRenderer.send('connect-sensor', { id, type, config }),

    /**
     * Listen for sensor updates (Serial)
     * @param {Function} callback - (event, { sensorId, data })
     */
    onSensorUpdate: (callback) => ipcRenderer.on('sensor-update', callback),

    /**
     * Listen for medical device updates (HL7)
     * @param {Function} callback - (event, { deviceId, parsed })
     */
    onDeviceUpdate: (callback) => ipcRenderer.on('device-update', callback),

    /**
     * Remove all listeners
     */
    removeAllListeners: () => {
        ipcRenderer.removeAllListeners('sensor-update');
        ipcRenderer.removeAllListeners('device-update');
    }
});
