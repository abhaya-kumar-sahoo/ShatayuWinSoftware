const { SerialPort } = require('serialport');
const net = require('net');
const EventEmitter = require('events');

class HardwareManager extends EventEmitter {
    constructor() {
        super();
        this.serialPorts = new Map();
        this.tcpConnections = new Map();
    }

    /**
     * List all available serial ports on the system
     */
    async listPorts() {
        try {
            const ports = await SerialPort.list();
            return ports;
        } catch (error) {
            console.error('Error listing ports:', error);
            return [];
        }
    }

    /**
     * Connect to a Serial sensor (e.g., Height or Weight)
     * @param {string} sensorId - Unique ID for the sensor
     * @param {string} path - COM port path (e.g., 'COM3')
     * @param {number} baudRate - Baud rate (default 9600)
     */
    connectSerial(sensorId, path, baudRate = 9600) {
        try {
            // Close existing if open
            if (this.serialPorts.has(sensorId)) {
                this.serialPorts.get(sensorId).close();
            }

            const port = new SerialPort({ path, baudRate, autoOpen: false });

            port.on('data', (data) => {
                // Emit raw data for discovery mode
                this.emit('raw-data', { source: sensorId, type: 'serial', data: data.toString('hex'), text: data.toString('utf8') });
                this.emit('sensor-data', { sensorId, data: data.toString() });
            });

            port.on('error', (err) => {
                console.error(`Serial Error [${sensorId}]:`, err.message);
                this.emit('sensor-error', { sensorId, error: err.message });
            });

            port.open((err) => {
                if (err) {
                    console.error(`Failed to open port [${sensorId}] at ${path}:`, err.message);
                    this.emit('sensor-error', { sensorId, error: err.message });
                    return;
                }
                console.log(`Connected to Serial sensor [${sensorId}] at ${path}`);
                this.serialPorts.set(sensorId, port);
                this.emit('connection-status', { id: sensorId, status: 'connected' });
            });
        } catch (error) {
            console.error(`Connection failed [${sensorId}]:`, error.message);
        }
    }

    /**
     * Connect to a TCP/HL7 device (e.g., BP or Analyzer)
     */
    connectTCP(deviceId, host, port) {
        const client = new net.Socket();

        client.connect(port, host, () => {
            console.log(`Connected to TCP device [${deviceId}] at ${host}:${port}`);
            this.tcpConnections.set(deviceId, client);
            this.emit('connection-status', { id: deviceId, status: 'connected' });
        });

        client.on('data', (data) => {
            this.emit('raw-data', { source: deviceId, type: 'tcp', data: data.toString('hex'), text: data.toString('utf8') });
            this.emit('device-data', { deviceId, data });
        });

        client.on('error', (err) => {
            console.error(`TCP Error [${deviceId}]:`, err.message);
            this.emit('device-error', { deviceId, error: err.message });
        });

        client.on('close', () => {
            console.log(`Connection closed [${deviceId}]`);
            this.tcpConnections.delete(deviceId);
            this.emit('connection-status', { id: deviceId, status: 'disconnected' });
        });
    }

    disconnectAll() {
        this.serialPorts.forEach((port) => port.close());
        this.tcpConnections.forEach((conn) => conn.destroy());
        this.serialPorts.clear();
        this.tcpConnections.clear();
    }
}

module.exports = HardwareManager;
