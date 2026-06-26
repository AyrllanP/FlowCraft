// FlowCraft Application Manager - States, Event Listeners, Properties Panel & Templates

// Global State
const appState = {
    nodes: [],
    connections: []
};

document.addEventListener('DOMContentLoaded', () => {
    // Initializations
    const flowCanvas = new FlowCanvas('canvas-area', 'nodes-container', 'svg-canvas');
    const flowEngine = new FlowEngine('console-logs', 'status-indicator');
    
    const configPanel = document.getElementById('config-panel');
    const configBody = document.getElementById('config-body');
    const configTitle = document.getElementById('config-node-title');
    
    let activeNodeConfigId = null;
    
    // Bind canvas changes back to app state
    flowCanvas.onNodeSelectedCallback = (node) => {
        if (node) {
            openConfigPanel(node);
        } else {
            closeConfigPanel();
        }
    };
    
    flowCanvas.onNodeMovedCallback = () => {
        // Subtle callback, canvas updates coordinate positions of nodes inside appState.nodes in-place
    };
    
    // Setup drag events for palette items
    document.querySelectorAll('.palette-item').forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('node-type', item.dataset.type);
            item.style.opacity = '0.5';
        });
        
        item.addEventListener('dragend', () => {
            item.style.opacity = '1';
        });
    });
    
    // Header actions listeners
    const btnExecute = document.getElementById('btn-execute');
    btnExecute.addEventListener('click', () => {
        if (flowEngine.isRunning) {
            flowEngine.stop();
        } else {
            flowEngine.run(appState.nodes, appState.connections);
        }
    });
    
    document.getElementById('btn-clear').addEventListener('click', () => {
        if (confirm('Deseja realmente limpar todo o canvas de trabalho?')) {
            appState.nodes = [];
            appState.connections = [];
            flowCanvas.setData(appState.nodes, appState.connections);
            flowEngine.clearConsole();
            closeConfigPanel();
        }
    });
    
    document.getElementById('btn-clear-console').addEventListener('click', () => {
        flowEngine.clearConsole();
    });
    
    // Console collapse toggle
    const btnToggleConsole = document.getElementById('btn-toggle-console');
    const appConsole = document.querySelector('.app-console');
    btnToggleConsole.addEventListener('click', () => {
        appConsole.classList.toggle('collapsed');
    });
    
    // Config Panel listeners
    document.getElementById('btn-close-config').addEventListener('click', () => {
        flowCanvas.deselectAll();
    });
    
    document.getElementById('btn-delete-node').addEventListener('click', () => {
        flowCanvas.deleteSelectedNode();
    });
    
    // Template Selector listener
    const templateSelect = document.getElementById('template-select');
    templateSelect.addEventListener('change', (e) => {
        loadTemplate(e.target.value);
    });
    
    // Config Panel Logic
    function openConfigPanel(node) {
        activeNodeConfigId = node.id;
        configTitle.innerText = `Configurar: ${node.name}`;
        configPanel.classList.remove('collapsed');
        
        const meta = window.NODE_TYPES[node.type];
        if (meta && meta.renderConfig) {
            configBody.innerHTML = meta.renderConfig(node.config);
            
            // Auto bind all input changes to update configurations in real-time
            const inputs = configBody.querySelectorAll('input, select, textarea');
            inputs.forEach(input => {
                const handleUpdate = () => {
                    if (activeNodeConfigId !== node.id) return;
                    
                    // Save fields mapping from UI to state
                    node.config = meta.saveConfig(configBody);
                    // Update subtitles on canvas node
                    flowCanvas.updateNodeSubtitle(node.id);
                };
                
                input.addEventListener('input', handleUpdate);
                input.addEventListener('change', handleUpdate);
            });
        } else {
            configBody.innerHTML = '<p class="section-desc">Sem propriedades configuráveis para este nó.</p>';
        }
    }
    
    function closeConfigPanel() {
        activeNodeConfigId = null;
        configPanel.classList.add('collapsed');
        configBody.innerHTML = '';
    }
    
    // Templates Loader
    function loadTemplate(templateName) {
        closeConfigPanel();
        flowEngine.clearVisualStates();
        
        if (templateName === 'none') {
            appState.nodes = [];
            appState.connections = [];
            flowCanvas.setData(appState.nodes, appState.connections);
            flowEngine.clearConsole();
            return;
        }
        
        // Define Templates Structures
        if (templateName === 'lead-routing') {
            // Setup nodes
            appState.nodes = [
                {
                    id: 'webhook_1',
                    type: 'webhook_trigger',
                    name: 'Webhook Lead',
                    x: 60,
                    y: 160,
                    config: {
                        mockData: JSON.stringify({
                            leadName: "Alice Silva",
                            leadEmail: "alice@techcorp.com",
                            score: 85,
                            company: "Tech Corp",
                            cargo: "Diretora de TI"
                        }, null, 2)
                    }
                },
                {
                    id: 'if_else_1',
                    type: 'if_else',
                    name: 'Avaliar Score',
                    x: 350,
                    y: 160,
                    config: {
                        property: 'score',
                        operator: '>',
                        value: '50'
                    }
                },
                {
                    id: 'slack_1',
                    type: 'slack_alert',
                    name: 'Notificar Vendas',
                    x: 660,
                    y: 40,
                    config: {
                        channel: '#leads-quentes',
                        message: '🔥 *Novo lead qualificado recebido!*\n*Nome:* {{leadName}}\n*Score:* {{score}}\n*Empresa:* {{company}}'
                    }
                },
                {
                    id: 'email_1',
                    type: 'send_email',
                    name: 'Enviar Nutrição',
                    x: 660,
                    y: 280,
                    config: {
                        to: '{{leadEmail}}',
                        subject: 'Olá {{leadName}}, conheça mais sobre nós',
                        body: 'Olá {{leadName}},\n\nNotamos seu interesse e gostaríamos de te apresentar soluções completas para a {{company}}.'
                    }
                }
            ];
            
            // Setup connections
            appState.connections = [
                { id: 'conn_1', fromNodeId: 'webhook_1', fromPort: 'out', toNodeId: 'if_else_1', toPort: 'in' },
                { id: 'conn_2', fromNodeId: 'if_else_1', fromPort: 'true', toNodeId: 'slack_1', toPort: 'in' },
                { id: 'conn_3', fromNodeId: 'if_else_1', fromPort: 'false', toNodeId: 'email_1', toPort: 'in' }
            ];
            
            flowEngine.createLogger().success("💼 Template 'Roteamento de Leads' carregado com sucesso.");
        } 
        else if (templateName === 'crypto-alert') {
            appState.nodes = [
                {
                    id: 'schedule_1',
                    type: 'schedule_trigger',
                    name: 'Agendador',
                    x: 60,
                    y: 180,
                    config: {
                        interval: 10,
                        unit: 'seconds'
                    }
                },
                {
                    id: 'http_1',
                    type: 'http_request',
                    name: 'Preço Bitcoin',
                    x: 350,
                    y: 180,
                    config: {
                        url: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
                        method: 'GET',
                        body: ''
                    }
                },
                {
                    id: 'trans_1',
                    type: 'json_transformer',
                    name: 'Formatar Alerta',
                    x: 640,
                    y: 180,
                    config: {
                        mapping: JSON.stringify({
                            precoBtc: "{{bitcoin.usd}}",
                            alerta: "Bitcoin está cotado em US$ {{bitcoin.usd}}!",
                            timestamp: "{{timestamp}}"
                        }, null, 2)
                    }
                },
                {
                    id: 'email_2',
                    type: 'send_email',
                    name: 'Enviar Alerta',
                    x: 930,
                    y: 180,
                    config: {
                        to: 'investidor@cripto.com',
                        subject: 'Preço Bitcoin Atualizado',
                        body: 'Prezado investidor,\n\n{{alerta}}\nData: {{timestamp}}'
                    }
                }
            ];
            
            appState.connections = [
                { id: 'conn_1', fromNodeId: 'schedule_1', fromPort: 'out', toNodeId: 'http_1', toPort: 'in' },
                { id: 'conn_2', fromNodeId: 'http_1', fromPort: 'out', toNodeId: 'trans_1', toPort: 'in' },
                { id: 'conn_3', fromNodeId: 'trans_1', fromPort: 'out', toNodeId: 'email_2', toPort: 'in' }
            ];
            
            flowEngine.createLogger().success("🪙 Template 'Alerta Diário de Cripto' carregado com sucesso.");
        } 
        else if (templateName === 'data-sync') {
            appState.nodes = [
                {
                    id: 'http_2',
                    type: 'http_request',
                    name: 'Obter Usuários',
                    x: 60,
                    y: 180,
                    config: {
                        url: 'https://jsonplaceholder.typicode.com/users/1',
                        method: 'GET',
                        body: ''
                    }
                },
                {
                    id: 'trans_2',
                    type: 'json_transformer',
                    name: 'Mapear Campos',
                    x: 350,
                    y: 180,
                    config: {
                        mapping: JSON.stringify({
                            nomeCompleto: "{{name}}",
                            emailContato: "{{email}}",
                            cidade: "{{address.city}}",
                            empresa: "{{company.name}}"
                        }, null, 2)
                    }
                },
                {
                    id: 'email_3',
                    type: 'send_email',
                    name: 'Relatório Admin',
                    x: 640,
                    y: 180,
                    config: {
                        to: 'admin@empresa.com',
                        subject: 'Sincronização de {{nomeCompleto}}',
                        body: 'Informações processadas:\nNome: {{nomeCompleto}}\nE-mail: {{emailContato}}\nCidade: {{cidade}}\nEmpresa: {{empresa}}'
                    }
                }
            ];
            
            appState.connections = [
                { id: 'conn_1', fromNodeId: 'http_2', fromPort: 'out', toNodeId: 'trans_2', toPort: 'in' },
                { id: 'conn_2', fromNodeId: 'trans_2', fromPort: 'out', toNodeId: 'email_3', toPort: 'in' }
            ];
            
            flowEngine.createLogger().success("📊 Template 'Sincronização de Dados' carregado com sucesso.");
        }
        
        // Push state update to canvas renderer
        flowCanvas.setData(appState.nodes, appState.connections);
    }
    
    // Set initial view state to canvas
    flowCanvas.setData(appState.nodes, appState.connections);
});
