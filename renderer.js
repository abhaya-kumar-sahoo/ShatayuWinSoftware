let activeConnections = 0;

async function scanPorts() {
    const portListDiv = document.getElementById('port-list');
    portListDiv.innerHTML = '<p class="text-sky-400 animate-pulse italic">Scanning...</p>';

    try {
        const ports = await window.api.listPorts();
        portListDiv.innerHTML = '';

        if (ports.length === 0) {
            portListDiv.innerHTML = '<p class="text-red-400 italic text-xs">No COM ports found. Check connections.</p>';
            return;
        }

        ports.forEach(port => {
            const portEl = document.createElement('div');
            portEl.className = 'bg-white/5 border border-white/10 rounded-lg p-3 flex justify-between items-center hover:bg-white/10 transition-all';
            portEl.innerHTML = `
                <div class="flex flex-col">
                    <span class="font-bold text-slate-100">${port.path}</span>
                    <span class="text-[10px] opacity-40 truncate w-32">${port.friendlyName || port.manufacturer || 'General Serial'}</span>
                </div>
                <button onclick="monitorSerial('${port.path}')" id="btn-${port.path}" class="bg-kiosk-primary/20 hover:bg-kiosk-primary text-kiosk-primary hover:text-slate-900 border border-kiosk-primary/30 px-3 py-1 rounded text-[10px] font-bold transition-all uppercase">
                    Monitor
                </button>
            `;
            portListDiv.appendChild(portEl);
        });
    } catch (e) {
        portListDiv.innerHTML = `<p class="text-red-500 text-xs">Scan failed: ${e.message}</p>`;
    }
}

function monitorSerial(path) {
    const btn = document.getElementById(`btn-${path}`);
    btn.innerText = 'Active';
    btn.classList.add('bg-kiosk-primary', 'text-slate-900');
    btn.disabled = true;

    logToTerminal(`[System] Initialising monitor for ${path}...`, 'info');
    window.api.connect(`sensor-${path}`, 'serial', { path: path, baud: 9600 });
}

function connectTCP() {
    const host = document.getElementById('tcp-host').value || '127.0.0.1';
    const port = document.getElementById('tcp-port').value;

    if (!port) {
        alert('Please enter a port');
        return;
    }

    logToTerminal(`[System] Connecting to TCP ${host}:${port}...`, 'info');
    window.api.connect(`tcp-${host}-${port}`, 'tcp', { host, port });
}

function logToTerminal(msg, type = 'data') {
    const terminal = document.getElementById('terminal-log');
    const line = document.createElement('div');
    line.className = 'mb-1 font-mono break-all';

    const timestamp = new Date().toLocaleTimeString();

    if (type === 'info') {
        line.innerHTML = `<span class="opacity-30">[${timestamp}]</span> <span class="text-sky-400 font-bold">INFO: ${msg}</span>`;
    } else if (type === 'status') {
        line.innerHTML = `<span class="opacity-30">[${timestamp}]</span> <span class="text-amber-400 font-bold">STAT: ${msg}</span>`;
    } else {
        // Raw data
        const label = msg.source || '??';
        const hex = msg.data || '';
        const text = msg.text || '';
        line.innerHTML = `
            <span class="opacity-30">[${timestamp}]</span> 
            <span class="text-emerald-400 font-bold">${label}:</span> 
            <span class="text-slate-400 text-[10px]">${hex}</span> 
            <span class="text-slate-200 ml-2 border-l border-white/10 pl-2">"${text}"</span>`;
    }

    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight;

    // Limits
    if (terminal.childElementCount > 200) {
        terminal.removeChild(terminal.firstChild);
    }
}

function clearLogs() {
    document.getElementById('terminal-log').innerHTML = '';
}

// Global listeners
window.api.onRawData((event, payload) => {
    logToTerminal(payload);
});

window.api.onStatusUpdate((event, { id, status }) => {
    logToTerminal(`Device ${id} status changed to ${status}`, 'status');
    if (status === 'connected') {
        activeConnections++;
    } else {
        activeConnections = Math.max(0, activeConnections - 1);
    }
    document.getElementById('active-count').innerText = `${activeConnections} Active Connections`;
});

// Auto-scan on startup
window.onload = () => {
    scanPorts();
};
