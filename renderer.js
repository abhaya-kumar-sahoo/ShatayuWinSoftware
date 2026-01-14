function startConnection() {
    console.log('Initialising sensor connections...');

    // Example Configuration
    // In a real kiosk, these would be fixed or retrieved from settings

    // Connect to Height Sensor (Serial)
    window.api.connect('height-sensor', 'serial', { path: 'COM3', baud: 9600 });
    document.getElementById('height-status').innerText = 'Connecting...';

    // Connect to Weight Sensor (Serial)
    window.api.connect('weight-sensor', 'serial', { path: 'COM4', baud: 9600 });
    document.getElementById('weight-status').innerText = 'Connecting...';

    // Connect to Blood Pressure Monitor (TCP/HL7)
    // Host IP would be the IP of the BP device or local if software acts as server
    window.api.connect('bp-monitor', 'tcp', { host: '192.168.1.100', port: 1234 });
    document.getElementById('bp-status').innerText = 'Connecting...';
}

// Global listeners for hardware updates
window.api.onSensorUpdate((event, { sensorId, data }) => {
    console.log(`Update from ${sensorId}:`, data);

    if (sensorId === 'height-sensor') {
        // Assuming data is simple numeric string from ultrasonic
        document.getElementById('height-val').innerText = parseFloat(data).toFixed(1);
        document.getElementById('height-status').innerText = 'Active';
    }

    if (sensorId === 'weight-sensor') {
        // Assuming data is numeric from load cell
        document.getElementById('weight-val').innerText = parseFloat(data).toFixed(1);
        document.getElementById('weight-status').innerText = 'Active';
    }
});

window.api.onDeviceUpdate((event, { deviceId, parsed }) => {
    console.log(`Update from HL7 device ${deviceId}:`, parsed);

    if (deviceId === 'bp-monitor') {
        document.getElementById('bp-status').innerText = 'Active';

        // Extract BP values from HL7 (simplified logic)
        // Usually OBX segments contain result values
        try {
            const obxSegments = parsed.getSegments('OBX');
            obxSegments.forEach(obx => {
                // In hl7v2: getField(index) returns a Field object
                // Components are 1-indexed: getComponent(index)
                const identifier = obx.getField(3).toString(); // Full identifier e.g. 'BP_SYS^Systolic'
                const value = obx.getField(5).toString();

                if (identifier.includes('SYS')) document.getElementById('bp-sys').innerText = value;
                if (identifier.includes('DIA')) document.getElementById('bp-dia').innerText = value;
                if (identifier.includes('HR')) {
                    document.getElementById('hr-val').innerText = value;
                    document.getElementById('hr-status').innerText = 'Active';
                }
            });
        } catch (e) {
            console.error('Error extracting HL7 data:', e);
        }
    }
});
