const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const HardwareManager = require('./hardwareManager');
const HL7Parser = require('./hl7Parser');

let mainWindow;
const hardware = new HardwareManager();
const hl7Parser = new HL7Parser();

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        fullscreen: true, // Ideal for Kiosk
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    hardware.disconnectAll();
    if (process.platform !== 'darwin') app.quit();
});

// --- IPC Handlers for UI ---

ipcMain.on('connect-sensor', (event, { id, type, config }) => {
    if (type === 'serial') {
        hardware.connectSerial(id, config.path, config.baud);
    } else if (type === 'tcp') {
        hardware.connectTCP(id, config.host, config.port);
    }
});

// Handle incoming sensor data
hardware.on('sensor-data', ({ sensorId, data }) => {
    if (mainWindow) {
        mainWindow.webContents.send('sensor-update', { sensorId, data });
    }
});

// Handle HL7/TCP data with parsing
hardware.on('device-data', ({ deviceId, data }) => {
    hl7Parser.processData(data, (parsedMessage) => {
        if (mainWindow) {
            mainWindow.webContents.send('device-update', { deviceId, parsed: parsedMessage });
        }

        // Send ACK back to device if needed
        const ack = hl7Parser.createACK(parsedMessage);
        const client = hardware.tcpConnections.get(deviceId);
        if (client) client.write(ack);
    });
});
