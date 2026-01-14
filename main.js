const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const HardwareManager = require('./hardwareManager');
const HL7Parser = require('./hl7Parser');

let mainWindow;
const hardware = new HardwareManager();
let hl7Parser;

try {
    hl7Parser = new HL7Parser();
} catch (e) {
    console.error('Failed to init HL7 Parser:', e);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');
    // mainWindow.webContents.openDevTools(); // Useful for development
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

// --- IPC Handlers ---

ipcMain.handle('list-ports', async () => {
    return await hardware.listPorts();
});

ipcMain.on('connect-sensor', (event, { id, type, config }) => {
    if (type === 'serial') {
        hardware.connectSerial(id, config.path, parseInt(config.baud) || 9600);
    } else if (type === 'tcp') {
        hardware.connectTCP(id, config.host, parseInt(config.port));
    }
});

ipcMain.on('disconnect-all', () => {
    hardware.disconnectAll();
});

// Relay raw data to UI
hardware.on('raw-data', (payload) => {
    if (mainWindow) {
        mainWindow.webContents.send('raw-data-update', payload);
    }
});

// Relay connection status
hardware.on('connection-status', (payload) => {
    if (mainWindow) {
        mainWindow.webContents.send('connection-status-update', payload);
    }
});

// Handle structured data
hardware.on('sensor-data', ({ sensorId, data }) => {
    if (mainWindow) {
        mainWindow.webContents.send('sensor-update', { sensorId, data });
    }
});

hardware.on('device-data', ({ deviceId, data }) => {
    if (!hl7Parser) return;

    hl7Parser.processData(data, (parsedMessage) => {
        if (mainWindow) {
            mainWindow.webContents.send('device-update', { deviceId, parsed: parsedMessage });
        }

        const ack = hl7Parser.createACK(parsedMessage);
        const client = hardware.tcpConnections.get(deviceId);
        if (client) client.write(ack);
    });
});
