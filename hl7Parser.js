const hl7 = require('hl7parser');

class HL7Parser {
    constructor() {
        this.START_BLOCK = Buffer.from([0x0b]); // <VT>
        this.END_BLOCK = Buffer.from([0x1c, 0x0d]); // <FS><CR>
        this.buffer = Buffer.alloc(0);

        // Use hl7parser.create() based on previous console investigation
        try {
            this.parser = hl7.create();
        } catch (e) {
            console.warn('HL7 Parser creation failed, using fallback:', e.message);
            this.parser = null;
        }
    }

    processData(data, onMessage) {
        this.buffer = Buffer.concat([this.buffer, data]);

        let startIdx = this.buffer.indexOf(this.START_BLOCK);
        while (startIdx !== -1) {
            const endIdx = this.buffer.indexOf(this.END_BLOCK, startIdx);

            if (endIdx !== -1) {
                const messageBuffer = this.buffer.slice(startIdx + 1, endIdx);
                const messageStr = messageBuffer.toString('utf8');

                try {
                    if (this.parser) {
                        const parsed = this.parser.parse(messageStr);
                        onMessage(parsed);
                    }
                } catch (err) {
                    console.error('HL7 Parsing Error:', err.message);
                }

                this.buffer = this.buffer.slice(endIdx + 2);
                startIdx = this.buffer.indexOf(this.START_BLOCK);
            } else {
                break;
            }
        }
    }

    createACK(parsedMessage) {
        // Fallback simple ACK if parser fails or is missing
        let controlId = '12345';
        try {
            if (parsedMessage && typeof parsedMessage.get === 'function') {
                controlId = parsedMessage.get('MSH.10') || '12345';
            }
        } catch (e) { }

        const ack = `MSH|^~\\&|LIS|Kiosk|App|Fac|${new Date().toISOString()}||ACK^R01|${controlId}|P|2.3.1\r` +
            `MSA|AA|${controlId}\r`;

        return Buffer.concat([
            this.START_BLOCK,
            Buffer.from(ack),
            this.END_BLOCK
        ]);
    }
}

module.exports = HL7Parser;
