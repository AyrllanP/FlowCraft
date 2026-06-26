// FlowCraft Workflow Execution Engine - Node Graph Traversal & Executions

class FlowEngine {
    constructor(consoleLogsId, statusIndicatorId) {
        this.logArea = document.getElementById(consoleLogsId);
        this.statusIndicator = document.getElementById(statusIndicatorId);
        
        this.nodes = [];
        this.connections = [];
        this.isRunning = false;
        this.currentQueue = [];
        this.executionDelay = 1000; // ms between nodes for visualization
    }
    
    // Custom Logger to console panel
    createLogger(nodeName) {
        const appendLog = (message, type) => {
            const line = document.createElement('div');
            line.className = `log-line ${type}-msg`;
            
            const timestamp = new Date().toLocaleTimeString();
            const prefix = nodeName ? `[${nodeName}] ` : '';
            
            // Format multiline messages nicely
            if (message.includes('\n')) {
                line.innerHTML = `<strong>[${timestamp}] ${prefix}</strong><br>${message.replace(/\n/g, '<br>')}`;
            } else {
                line.innerHTML = `<strong>[${timestamp}] ${prefix}</strong> ${message}`;
            }
            
            this.logArea.appendChild(line);
            this.logArea.scrollTop = this.logArea.scrollHeight;
        };
        
        return {
            info: (msg) => appendLog(msg, 'info'),
            success: (msg) => appendLog(msg, 'success'),
            error: (msg) => appendLog(msg, 'error'),
            debug: (msg) => appendLog(msg, 'debug')
        };
    }
    
    clearConsole() {
        this.logArea.innerHTML = '<div class="log-line system-msg">Console limpo. Aguardando execução de fluxos...</div>';
    }
    
    async run(nodes, connections) {
        if (this.isRunning) return;
        
        this.nodes = nodes;
        this.connections = connections;
        this.isRunning = true;
        
        this.setStatus('running');
        this.clearVisualStates();
        
        const mainLogger = this.createLogger();
        mainLogger.info("⚡ Iniciando execução do fluxo de automação...");
        
        // Find Trigger nodes
        const triggers = this.nodes.filter(n => window.NODE_TYPES[n.type].category === 'trigger');
        
        if (triggers.length === 0) {
            mainLogger.error("❌ Execução cancelada: Nenhum nó do tipo 'Gatilho' foi encontrado no canvas.");
            this.setStatus('idle');
            this.isRunning = false;
            return;
        }
        
        // Queue contains tasks of structure: { nodeId: string, inputData: object }
        this.currentQueue = triggers.map(trigger => ({ nodeId: trigger.id, inputData: null }));
        
        try {
            await this.processQueue();
            mainLogger.success("✅ Execução do fluxo concluída com sucesso.");
        } catch (err) {
            mainLogger.error(`❌ Execução interrompida devido a um erro: ${err.message}`);
        } finally {
            this.setStatus('idle');
            this.isRunning = false;
        }
    }
    
    setStatus(status) {
        const btnPlay = document.getElementById('btn-execute');
        const iconPlay = btnPlay.querySelector('.icon-play');
        const iconStop = btnPlay.querySelector('.icon-stop');
        
        if (status === 'running') {
            this.statusIndicator.className = 'pulse-indicator running';
            btnPlay.classList.add('btn-secondary');
            btnPlay.classList.remove('btn-primary');
            iconPlay.classList.add('hidden');
            iconStop.classList.remove('hidden');
        } else {
            this.statusIndicator.className = 'pulse-indicator idle';
            btnPlay.classList.add('btn-primary');
            btnPlay.classList.remove('btn-secondary');
            iconPlay.classList.remove('hidden');
            iconStop.classList.add('hidden');
        }
    }
    
    clearVisualStates() {
        // Clear success/error/running classes on DOM nodes
        document.querySelectorAll('.canvas-node').forEach(el => {
            el.classList.remove('running', 'success', 'error');
        });
        // Clear SVG path classes
        document.querySelectorAll('.connection-path').forEach(el => {
            el.classList.remove('running', 'success', 'error');
            el.setAttribute('marker-end', 'url(#arrow)');
        });
    }
    
    stop() {
        if (!this.isRunning) return;
        this.currentQueue = [];
        this.isRunning = false;
        this.setStatus('idle');
        this.createLogger().info("🛑 Execução cancelada manualmente pelo usuário.");
    }
    
    async processQueue() {
        // Process queue step-by-step
        while (this.currentQueue.length > 0 && this.isRunning) {
            const currentTask = this.currentQueue.shift();
            const node = this.nodes.find(n => n.id === currentTask.nodeId);
            
            if (!node) continue;
            
            const nodeMeta = window.NODE_TYPES[node.type];
            const nodeEl = document.getElementById(node.id);
            const logger = this.createLogger(node.name);
            
            // Highlight node visually
            if (nodeEl) {
                nodeEl.classList.add('running');
                nodeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
            }
            
            logger.info(`Executando...`);
            await new Promise(r => setTimeout(r, this.executionDelay));
            
            try {
                // Execute logic
                const outputResults = await nodeMeta.execute(node.config, currentTask.inputData, logger);
                
                // Success styling
                if (nodeEl && this.isRunning) {
                    nodeEl.classList.remove('running');
                    nodeEl.classList.add('success');
                }
                
                // Queue children nodes connected to specific output ports
                for (let portName in outputResults) {
                    const outputValue = outputResults[portName];
                    
                    // If output port holds a payload (not null)
                    if (outputValue !== null && outputValue !== undefined) {
                        // Find matching outgoing connections
                        const outgoingConns = this.connections.filter(
                            c => c.fromNodeId === node.id && c.fromPort === portName
                        );
                        
                        outgoingConns.forEach(conn => {
                            // Highlight connection wire
                            const pathEl = document.getElementById(conn.id);
                            if (pathEl) {
                                pathEl.classList.add('running');
                                pathEl.setAttribute('marker-end', 'url(#arrow-success)');
                            }
                            
                            // Queue next node
                            this.currentQueue.push({
                                nodeId: conn.toNodeId,
                                inputData: outputValue
                            });
                        });
                    }
                }
            } catch (err) {
                // Error styling
                if (nodeEl && this.isRunning) {
                    nodeEl.classList.remove('running');
                    nodeEl.classList.add('error');
                }
                
                // Highlight outgoing lines as errors
                const outgoingConns = this.connections.filter(c => c.fromNodeId === node.id);
                outgoingConns.forEach(conn => {
                    const pathEl = document.getElementById(conn.id);
                    if (pathEl) {
                        pathEl.classList.add('error');
                    }
                });
                
                logger.error(`Ocorreu um erro no nó: ${err.message}`);
                throw err; // Halts the execution path
            }
        }
    }
}

window.FlowEngine = FlowEngine;
