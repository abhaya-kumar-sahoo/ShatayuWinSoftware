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
     * Connect to a Serial sensor (e.g., Height or Weight)
     * @param {string} sensorId - Unique ID for the sensor
     * @param {string} path - COM port path (e.g., 'COM3')
     * @param {number} baudRate - Baud rate (default 9600)
     */
    connectSerial(sensorId, path, baudRate = 9600) {
        try {
            const port = new SerialPort({ path, baudRate, autoOpen: false });

            port.on('data', (data) => {
                this.emit('sensor-data', { sensorId, data: data.toString() });
            });

            port.on('error', (err) => {
                console.error(`Serial Error [${sensorId}]:`, err.message);
                this.emit('sensor-error', { sensorId, error: err.message });
            });

            port.open((err) => {
                if (err) {
                    console.error(`Failed to open port [${sensorId}]:`, err.message);
                    return;
                }
                console.log(`Connected to Serial sensor [${sensorId}] at ${path}`);
                this.serialPorts.set(sensorId, port);
            });
        } catch (error) {
            console.error(`Connection failed [${sensorId}]:`, error.message);
        }
    }

    /**
     * Connect to a TCP/HL7 device (e.g., BP or Analyzer)
     * @param {string} deviceId - Unique ID for the device
     * @param {string} host - IP address
     * @param {number} port - Port number
     */
    connectTCP(deviceId, host, port) {
        const client = new net.Socket();

        client.connect(port, host, () => {
            console.log(`Connected to TCP device [${deviceId}] at ${host}:${port}`);
            this.tcpConnections.set(deviceId, client);
        });

        client.on('data', (data) => {
            // This will be piped through the HL7 parser later
            this.emit('device-data', { deviceId, data });
        });

        client.on('error', (err) => {
            console.error(`TCP Error [${deviceId}]:`, err.message);
            this.emit('device-error', { deviceId, error: err.message });
        });

        client.on('close', () => {
            console.log(`Connection closed [${deviceId}]`);
            this.tcpConnections.delete(deviceId);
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
