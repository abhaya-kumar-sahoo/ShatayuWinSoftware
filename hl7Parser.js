const { Parser } = require('hl7v2');

class HL7Parser {
    constructor() {
        this.START_BLOCK = Buffer.from([0x0b]); // <VT>
        this.END_BLOCK = Buffer.from([0x1c, 0x0d]); // <FS><CR>
        this.buffer = Buffer.alloc(0);
        this.parser = new Parser();
    }

    /**
     * Process incoming data fragments and extract complete HL7 messages
     * @param {Buffer} data - Incoming binary data
     * @param {Function} onMessage - Callback for each complete message
     */
    processData(data, onMessage) {
        this.buffer = Buffer.concat([this.buffer, data]);

        let startIdx = this.buffer.indexOf(this.START_BLOCK);
        while (startIdx !== -1) {
            const endIdx = this.buffer.indexOf(this.END_BLOCK, startIdx);

            if (endIdx !== -1) {
                // Extract message (excluding start and end markers)
                const messageBuffer = this.buffer.slice(startIdx + 1, endIdx);
                const messageStr = messageBuffer.toString('utf8');

                try {
                    const parsed = this.parser.parse(messageStr);
                    onMessage(parsed);
                } catch (err) {
                    console.error('HL7 Parsing Error:', err.message);
                }

                // Remove processed part from buffer
                this.buffer = this.buffer.slice(endIdx + 2);
                startIdx = this.buffer.indexOf(this.START_BLOCK);
            } else {
                // Wait for more data if end block not found
                break;
            }
        }
    }

    /**
     * Create an HL7 ACK message for the device
     * @param {object} parsedMessage - The original parsed message
     * @returns {Buffer} - Framed ACK message
     */
    createACK(parsedMessage) {
        // hl7v2 message object access
        const msh = parsedMessage.getSegment('MSH');
        const controlId = msh.getField(10).toString();
        const sendingApp = msh.getField(3).toString();
        const sendingFac = msh.getField(4).toString();

        // Simple ACK format
        const ack = `MSH|^~\\&|LIS|Kiosk|${sendingApp}|${sendingFac}|${new Date().toISOString()}||ACK^R01|${controlId}|P|2.3.1\r` +
            `MSA|AA|${controlId}\r`;

        return Buffer.concat([
            this.START_BLOCK,
            Buffer.from(ack),
            this.END_BLOCK
        ]);
    }
}

module.exports = HL7Parser;
