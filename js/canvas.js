// FlowCraft Canvas Manager - Node Dragging and Connection Line Rendering

class FlowCanvas {
    constructor(canvasId, containerId, svgId) {
        this.canvas = document.getElementById(canvasId);
        this.container = document.getElementById(containerId);
        this.svg = document.getElementById(svgId);
        
        this.nodes = [];         // Reference to appState.nodes
        this.connections = [];   // Reference to appState.connections
        
        this.selectedNodeId = null;
        this.draggingNode = null;
        this.dragOffset = { x: 0, y: 0 };
        
        this.activeConnectionDrag = null; // State of active line dragging
        
        this.onNodeSelectedCallback = null;
        this.onNodeMovedCallback = null;
        this.onConnectionAddedCallback = null;
        this.onConnectionRemovedCallback = null;
        
        this.initEvents();
    }
    
    initEvents() {
        // Drop events on canvas
        this.canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        this.canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            const nodeType = e.dataTransfer.getData('node-type');
            if (!nodeType) return;
            
            const rect = this.canvas.getBoundingClientRect();
            // Calculate coordinates inside the canvas relative to its scroll
            const x = e.clientX - rect.left + this.canvas.scrollLeft - 110; // Center offset (node is 220px wide)
            const y = e.clientY - rect.top + this.canvas.scrollTop - 40;  // Half of height approx
            
            this.createNodeAt(nodeType, x, y);
        });
        
        // Canvas background click to deselect node
        this.canvas.addEventListener('click', (e) => {
            if (e.target === this.canvas || e.target === this.svg || e.target.classList.contains('empty-state')) {
                this.deselectAll();
            }
        });
        
        // Window events for dragging node & connecting lines
        window.addEventListener('mousemove', (e) => {
            this.handleMouseMove(e);
        });
        
        window.addEventListener('mouseup', (e) => {
            this.handleMouseUp(e);
        });
        
        // Keyboard delete key to remove selected node
        window.addEventListener('keydown', (e) => {
            if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedNodeId) {
                // Check if we are inside a text input or textarea
                if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
                    return;
                }
                e.preventDefault();
                this.deleteSelectedNode();
            }
        });
    }
    
    setData(nodes, connections) {
        this.nodes = nodes;
        this.connections = connections;
        this.renderAll();
    }
    
    deselectAll() {
        this.selectedNodeId = null;
        document.querySelectorAll('.canvas-node').forEach(el => el.classList.remove('selected'));
        if (this.onNodeSelectedCallback) {
            this.onNodeSelectedCallback(null);
        }
    }
    
    renderAll() {
        // Clear SVG and Node Container
        this.container.innerHTML = '';
        this.svg.querySelectorAll('.connection-path').forEach(p => p.remove());
        this.svg.querySelectorAll('.temp-line').forEach(p => p.remove());
        
        // Render Nodes
        this.nodes.forEach(node => {
            this.renderNode(node);
        });
        
        // Render Connections
        this.drawConnections();
        this.toggleEmptyState();
    }
    
    toggleEmptyState() {
        const emptyState = document.getElementById('canvas-empty-state');
        if (this.nodes.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
        }
    }
    
    createNodeAt(type, x, y) {
        const meta = window.NODE_TYPES[type];
        if (!meta) return;
        
        const newNode = {
            id: 'node_' + Math.random().toString(36).substr(2, 9),
            type: type,
            name: meta.label,
            x: Math.max(20, x),
            y: Math.max(20, y),
            config: JSON.parse(JSON.stringify(meta.defaultConfig))
        };
        
        this.nodes.push(newNode);
        this.renderNode(newNode);
        this.toggleEmptyState();
        this.selectNode(newNode.id);
        
        if (this.onNodeMovedCallback) this.onNodeMovedCallback();
    }
    
    renderNode(node) {
        const meta = window.NODE_TYPES[node.type];
        if (!meta) return;
        
        const nodeEl = document.createElement('div');
        nodeEl.id = node.id;
        nodeEl.className = `canvas-node ${meta.category}`;
        nodeEl.style.left = `${node.x}px`;
        nodeEl.style.top = `${node.y}px`;
        
        if (this.selectedNodeId === node.id) {
            nodeEl.classList.add('selected');
        }
        
        // Create Header
        const header = document.createElement('div');
        header.className = 'node-header';
        
        const iconWrapper = document.createElement('div');
        iconWrapper.className = 'node-icon-wrapper';
        
        // Assign categories default icons
        let iconSVG = '';
        if (node.type === 'webhook_trigger') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/></svg>`;
        } else if (node.type === 'schedule_trigger') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
        } else if (node.type === 'if_else') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
        } else if (node.type === 'json_transformer') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/></svg>`;
        } else if (node.type === 'send_email') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`;
        } else if (node.type === 'slack_alert') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="9"/><rect x="14" y="7" width="3" height="9"/></svg>`;
        } else if (node.type === 'http_request') {
            iconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
        }
        
        iconWrapper.innerHTML = iconSVG;
        
        const title = document.createElement('div');
        title.className = 'node-title';
        title.innerText = node.name;
        
        header.appendChild(iconWrapper);
        header.appendChild(title);
        nodeEl.appendChild(header);
        
        // Node description/subtitle details
        const desc = document.createElement('div');
        desc.className = 'node-desc';
        desc.innerText = this.getNodeSubtitle(node);
        nodeEl.appendChild(desc);
        
        // Render Ports
        // Inputs
        meta.inputs.forEach(portName => {
            const port = document.createElement('div');
            port.className = `node-port input-port`;
            port.dataset.nodeId = node.id;
            port.dataset.portName = portName;
            port.dataset.portType = 'input';
            nodeEl.appendChild(port);
        });
        
        // Outputs
        meta.outputs.forEach(portName => {
            const port = document.createElement('div');
            // If-else custom true/false outputs styling
            if (node.type === 'if_else') {
                port.className = `node-port output-port output-${portName}`;
            } else {
                port.className = `node-port output-port`;
            }
            port.dataset.nodeId = node.id;
            port.dataset.portName = portName;
            port.dataset.portType = 'output';
            nodeEl.appendChild(port);
            
            // Drag connection from output port
            port.addEventListener('mousedown', (e) => {
                e.stopPropagation(); // Stop node drag
                this.startConnectingDrag(e, node.id, portName);
            });
        });
        
        // Dragging event on node itself
        nodeEl.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('node-port')) return; // Avoid drag on port click
            this.selectNode(node.id);
            this.draggingNode = node;
            
            const rect = nodeEl.getBoundingClientRect();
            this.dragOffset.x = e.clientX - rect.left;
            this.dragOffset.y = e.clientY - rect.top;
            
            e.preventDefault();
        });
        
        this.container.appendChild(nodeEl);
    }
    
    getNodeSubtitle(node) {
        if (node.type === 'webhook_trigger') {
            return 'Aguardando Webhook...';
        } else if (node.type === 'schedule_trigger') {
            return `A cada ${node.config.interval} ${node.config.unit}`;
        } else if (node.type === 'if_else') {
            return `${node.config.property} ${node.config.operator} ${node.config.value}`;
        } else if (node.type === 'json_transformer') {
            return 'Esquema JSON definido';
        } else if (node.type === 'send_email') {
            return `Enviar para: ${node.config.to}`;
        } else if (node.type === 'slack_alert') {
            return `Canal: ${node.config.channel}`;
        } else if (node.type === 'http_request') {
            return `${node.config.method}: ${node.config.url.substring(0, 20)}...`;
        }
        return '';
    }
    
    updateNodeSubtitle(nodeId) {
        const node = this.nodes.find(n => n.id === nodeId);
        if (!node) return;
        const nodeEl = document.getElementById(nodeId);
        if (!nodeEl) return;
        const descEl = nodeEl.querySelector('.node-desc');
        if (descEl) {
            descEl.innerText = this.getNodeSubtitle(node);
        }
    }
    
    selectNode(nodeId) {
        this.deselectAll();
        this.selectedNodeId = nodeId;
        const nodeEl = document.getElementById(nodeId);
        if (nodeEl) {
            nodeEl.classList.add('selected');
        }
        if (this.onNodeSelectedCallback) {
            const node = this.nodes.find(n => n.id === nodeId);
            this.onNodeSelectedCallback(node);
        }
    }
    
    deleteSelectedNode() {
        if (!this.selectedNodeId) return;
        
        // Remove connections to/from this node
        const connectionsToDelete = this.connections.filter(c => c.fromNodeId === this.selectedNodeId || c.toNodeId === this.selectedNodeId);
        connectionsToDelete.forEach(c => {
            const index = this.connections.indexOf(c);
            if (index > -1) {
                this.connections.splice(index, 1);
            }
        });
        
        // Remove node from list
        const nodeIndex = this.nodes.findIndex(n => n.id === this.selectedNodeId);
        if (nodeIndex > -1) {
            this.nodes.splice(nodeIndex, 1);
        }
        
        this.deselectAll();
        this.renderAll();
        
        if (this.onNodeMovedCallback) this.onNodeMovedCallback();
    }
    
    startConnectingDrag(e, nodeId, portName) {
        const portEl = e.target;
        const rect = portEl.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        
        // Output position relative to canvas coordinate space
        const x = rect.left - canvasRect.left + this.canvas.scrollLeft + 6;
        const y = rect.top - canvasRect.top + this.canvas.scrollTop + 6;
        
        this.activeConnectionDrag = {
            fromNodeId: nodeId,
            fromPort: portName,
            startX: x,
            startY: y
        };
        
        // Create temp SVG path
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', 'connection-path temp-line');
        path.setAttribute('d', `M ${x} ${y} L ${x} ${y}`);
        this.svg.appendChild(path);
    }
    
    handleMouseMove(e) {
        // Handle node dragging
        if (this.draggingNode) {
            const rect = this.canvas.getBoundingClientRect();
            let x = e.clientX - rect.left - this.dragOffset.x + this.canvas.scrollLeft;
            let y = e.clientY - rect.top - this.dragOffset.y + this.canvas.scrollTop;
            
            // Constrain
            x = Math.max(10, x);
            y = Math.max(10, y);
            
            this.draggingNode.x = x;
            this.draggingNode.y = y;
            
            const nodeEl = document.getElementById(this.draggingNode.id);
            if (nodeEl) {
                nodeEl.style.left = `${x}px`;
                nodeEl.style.top = `${y}px`;
            }
            
            this.drawConnections();
            
            if (this.onNodeMovedCallback) this.onNodeMovedCallback();
        }
        
        // Handle connection line dragging
        if (this.activeConnectionDrag) {
            const canvasRect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - canvasRect.left + this.canvas.scrollLeft;
            const mouseY = e.clientY - canvasRect.top + this.canvas.scrollTop;
            
            const tempPath = this.svg.querySelector('.temp-line');
            if (tempPath) {
                const pathStr = this.getBezierPath(
                    this.activeConnectionDrag.startX,
                    this.activeConnectionDrag.startY,
                    mouseX,
                    mouseY
                );
                tempPath.setAttribute('d', pathStr);
            }
        }
    }
    
    handleMouseUp(e) {
        if (this.draggingNode) {
            this.draggingNode = null;
        }
        
        if (this.activeConnectionDrag) {
            // Check if mouseup is on an input port
            const targetPort = e.target;
            if (targetPort && targetPort.classList.contains('node-port') && targetPort.dataset.portType === 'input') {
                const targetNodeId = targetPort.dataset.nodeId;
                const targetPortName = targetPort.dataset.portName;
                
                const fromNodeId = this.activeConnectionDrag.fromNodeId;
                const fromPort = this.activeConnectionDrag.fromPort;
                
                // Avoid self-connections
                if (targetNodeId !== fromNodeId) {
                    // Check for duplicate connection
                    const duplicate = this.connections.find(
                        c => c.fromNodeId === fromNodeId && 
                             c.fromPort === fromPort && 
                             c.toNodeId === targetNodeId && 
                             c.toPort === targetPortName
                    );
                    
                    if (!duplicate) {
                        const newConnection = {
                            id: 'conn_' + Math.random().toString(36).substr(2, 9),
                            fromNodeId: fromNodeId,
                            fromPort: fromPort,
                            toNodeId: targetNodeId,
                            toPort: targetPortName
                        };
                        
                        this.connections.push(newConnection);
                        if (this.onConnectionAddedCallback) {
                            this.onConnectionAddedCallback(newConnection);
                        }
                    }
                }
            }
            
            // Remove temp path and reset
            const tempPath = this.svg.querySelector('.temp-line');
            if (tempPath) tempPath.remove();
            
            this.activeConnectionDrag = null;
            this.renderAll();
        }
    }
    
    getBezierPath(x1, y1, x2, y2) {
        const cp = Math.max(50, Math.abs(x2 - x1) / 1.5);
        return `M ${x1} ${y1} C ${x1 + cp} ${y1}, ${x2 - cp} ${y2}, ${x2} ${y2}`;
    }
    
    drawConnections() {
        // Clear permanent lines
        this.svg.querySelectorAll('.connection-path:not(.temp-line)').forEach(p => p.remove());
        
        const canvasRect = this.canvas.getBoundingClientRect();
        
        this.connections.forEach(conn => {
            const fromNodeEl = document.getElementById(conn.fromNodeId);
            const toNodeEl = document.getElementById(conn.toNodeId);
            
            if (!fromNodeEl || !toNodeEl) return;
            
            // Find ports to get precise coordinate centers
            const fromPort = fromNodeEl.querySelector(`.output-port[data-port-name="${conn.fromPort}"]`);
            const toPort = toNodeEl.querySelector(`.input-port[data-port-name="${conn.toPort}"]`);
            
            if (!fromPort || !toPort) return;
            
            const fromRect = fromPort.getBoundingClientRect();
            const toRect = toPort.getBoundingClientRect();
            
            const x1 = fromRect.left - canvasRect.left + this.canvas.scrollLeft + 6;
            const y1 = fromRect.top - canvasRect.top + this.canvas.scrollTop + 6;
            
            const x2 = toRect.left - canvasRect.left + this.canvas.scrollLeft + 6;
            const y2 = toRect.top - canvasRect.top + this.canvas.scrollTop + 6;
            
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('id', conn.id);
            path.setAttribute('class', 'connection-path');
            path.setAttribute('d', this.getBezierPath(x1, y1, x2, y2));
            path.setAttribute('marker-end', 'url(#arrow)');
            
            // Allow deleting connection by clicking it
            path.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('Deseja excluir esta conexão?')) {
                    const idx = this.connections.indexOf(conn);
                    if (idx > -1) {
                        this.connections.splice(idx, 1);
                        if (this.onConnectionRemovedCallback) {
                            this.onConnectionRemovedCallback(conn);
                        }
                        this.renderAll();
                    }
                }
            });
            
            this.svg.appendChild(path);
        });
    }
}

window.FlowCanvas = FlowCanvas;
