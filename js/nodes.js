// FlowCraft Nodes Definition and Configuration Schemas

const NODE_TYPES = {
    webhook_trigger: {
        label: 'Webhook de Entrada',
        category: 'trigger',
        description: 'Inicia o fluxo ao receber dados em formato JSON.',
        inputs: [],
        outputs: ['out'],
        defaultConfig: {
            mockData: JSON.stringify({
                leadName: "Alice Silva",
                leadEmail: "alice@techcorp.com",
                score: 85,
                company: "Tech Corp",
                cargo: "Diretora de TI"
            }, null, 2)
        },
        renderConfig: (config) => `
            <div class="form-group">
                <label>Dados JSON Simulados</label>
                <textarea id="cfg-mockData" class="form-textarea" rows="8">${config.mockData}</textarea>
                <p class="section-desc">Insira o payload JSON que simulará a requisição recebida.</p>
            </div>
        `,
        saveConfig: (container) => {
            return {
                mockData: container.querySelector('#cfg-mockData').value
            };
        },
        execute: async (config, inputData, logger) => {
            try {
                const data = JSON.parse(config.mockData);
                logger.info(`Webhook recebido com sucesso.`);
                logger.debug(`Payload recebido: ${JSON.stringify(data)}`);
                return { out: data };
            } catch (err) {
                logger.error(`Falha ao processar JSON do Webhook: ${err.message}`);
                throw err;
            }
        }
    },
    
    schedule_trigger: {
        label: 'Agendador (Cron)',
        category: 'trigger',
        description: 'Dispara o fluxo em intervalos agendados.',
        inputs: [],
        outputs: ['out'],
        defaultConfig: {
            interval: 5,
            unit: 'seconds'
        },
        renderConfig: (config) => `
            <div class="form-row">
                <div class="form-group">
                    <label>Intervalo</label>
                    <input type="number" id="cfg-interval" class="form-input" value="${config.interval}" min="1">
                </div>
                <div class="form-group">
                    <label>Unidade</label>
                    <select id="cfg-unit" class="form-select">
                        <option value="seconds" ${config.unit === 'seconds' ? 'selected' : ''}>Segundos</option>
                        <option value="minutes" ${config.unit === 'minutes' ? 'selected' : ''}>Minutos</option>
                        <option value="hours" ${config.unit === 'hours' ? 'selected' : ''}>Horas</option>
                    </select>
                </div>
            </div>
            <p class="section-desc">Determina a periodicidade simulada de disparo.</p>
        `,
        saveConfig: (container) => {
            return {
                interval: parseInt(container.querySelector('#cfg-interval').value) || 5,
                unit: container.querySelector('#cfg-unit').value
            };
        },
        execute: async (config, inputData, logger) => {
            const data = {
                timestamp: new Date().toISOString(),
                triggerSource: 'scheduler',
                details: `Disparado a cada ${config.interval} ${config.unit}`
            };
            logger.info(`Trigger agendado disparado.`);
            logger.debug(`Payload gerado: ${JSON.stringify(data)}`);
            return { out: data };
        }
    },
    
    if_else: {
        label: 'Condicional (If/Else)',
        category: 'logic',
        description: 'Divide o fluxo com base em uma condição lógica.',
        inputs: ['in'],
        outputs: ['true', 'false'], // True e False outputs
        defaultConfig: {
            property: 'score',
            operator: '>',
            value: '50'
        },
        renderConfig: (config) => `
            <div class="form-group">
                <label>Propriedade do JSON</label>
                <input type="text" id="cfg-property" class="form-input" value="${config.property}" placeholder="ex: score, status">
                <p class="section-desc">Chave que será avaliada no objeto de entrada.</p>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Operador</label>
                    <select id="cfg-operator" class="form-select">
                        <option value=">" ${config.operator === '>' ? 'selected' : ''}>Maior que (&gt;)</option>
                        <option value="<" ${config.operator === '<' ? 'selected' : ''}>Menor que (&lt;)</option>
                        <option value="==" ${config.operator === '==' ? 'selected' : ''}>Igual a (==)</option>
                        <option value="!=" ${config.operator === '!=' ? 'selected' : ''}>Diferente de (!=)</option>
                        <option value="contains" ${config.operator === 'contains' ? 'selected' : ''}>Contém texto</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Valor de Comparação</label>
                    <input type="text" id="cfg-value" class="form-input" value="${config.value}">
                </div>
            </div>
        `,
        saveConfig: (container) => {
            return {
                property: container.querySelector('#cfg-property').value,
                operator: container.querySelector('#cfg-operator').value,
                value: container.querySelector('#cfg-value').value
            };
        },
        execute: async (config, inputData, logger) => {
            if (!inputData) {
                logger.error("Sem dados de entrada para avaliar a condição.");
                return { true: null, false: null };
            }
            
            // Resolve nested properties like data.user.score
            const getNestedValue = (obj, path) => {
                return path.split('.').reduce((acc, part) => acc && acc[part], obj);
            };
            
            const rawVal = getNestedValue(inputData, config.property);
            const compVal = config.value;
            let result = false;
            
            if (rawVal === undefined) {
                logger.info(`Propriedade "${config.property}" não encontrada. Avaliando como FALSO.`);
                result = false;
            } else {
                const numRaw = Number(rawVal);
                const numComp = Number(compVal);
                
                const isNumeric = !isNaN(numRaw) && !isNaN(numComp);
                
                switch (config.operator) {
                    case '>':
                        result = isNumeric ? (numRaw > numComp) : (rawVal.toString() > compVal.toString());
                        break;
                    case '<':
                        result = isNumeric ? (numRaw < numComp) : (rawVal.toString() < compVal.toString());
                        break;
                    case '==':
                        result = isNumeric ? (numRaw === numComp) : (rawVal.toString() === compVal.toString());
                        break;
                    case '!=':
                        result = isNumeric ? (numRaw !== numComp) : (rawVal.toString() !== compVal.toString());
                        break;
                    case 'contains':
                        result = rawVal.toString().toLowerCase().includes(compVal.toString().toLowerCase());
                        break;
                    default:
                        result = false;
                }
            }
            
            logger.info(`Avaliação da condição: "${config.property}" (${rawVal}) ${config.operator} "${compVal}" => ${result ? 'VERDADEIRO (True)' : 'FALSO (False)'}`);
            
            if (result) {
                return { true: inputData, false: null };
            } else {
                return { true: null, false: inputData };
            }
        }
    },
    
    json_transformer: {
        label: 'Transformar JSON',
        category: 'logic',
        description: 'Mapeia e altera as chaves e valores do objeto JSON.',
        inputs: ['in'],
        outputs: ['out'],
        defaultConfig: {
            mapping: JSON.stringify({
                mensagem: "Olá {{leadName}}, recebemos sua inscrição da empresa {{company}}.",
                scoreQualificado: "{{score}}",
                dataProcessamento: "{{timestamp}}",
                statusLead: "PROCESSADO"
            }, null, 2)
        },
        renderConfig: (config) => `
            <div class="form-group">
                <label>Esquema de Saída (JSON)</label>
                <textarea id="cfg-mapping" class="form-textarea" rows="8">${config.mapping}</textarea>
                <p class="section-desc">Mapeie os valores usando tags <code>{{propriedade}}</code> da entrada.</p>
            </div>
        `,
        saveConfig: (container) => {
            return {
                mapping: container.querySelector('#cfg-mapping').value
            };
        },
        execute: async (config, inputData, logger) => {
            if (!inputData) {
                logger.error("Sem dados de entrada para realizar a transformação.");
                throw new Error("Input data empty");
            }
            
            // Helper for replacing {{mustache}} variables
            const interpolate = (str, data) => {
                return str.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
                    const cleanKey = key.trim();
                    // Check if it exists in immediate inputData
                    if (data[cleanKey] !== undefined) {
                        return data[cleanKey];
                    }
                    // Support standard timestamps
                    if (cleanKey === 'timestamp') {
                        return new Date().toISOString();
                    }
                    return '';
                });
            };
            
            try {
                const templateStr = config.mapping;
                const interpolatedStr = interpolate(templateStr, inputData);
                const resultObj = JSON.parse(interpolatedStr);
                
                // Keep values numeric/boolean if they were converted but should be
                for (let key in resultObj) {
                    if (typeof resultObj[key] === 'string') {
                        const val = resultObj[key];
                        if (val === 'true') resultObj[key] = true;
                        else if (val === 'false') resultObj[key] = false;
                        else if (!isNaN(Number(val)) && val.trim() !== '') resultObj[key] = Number(val);
                    }
                }
                
                logger.info("JSON transformado com sucesso.");
                logger.debug(`JSON final estruturado: ${JSON.stringify(resultObj)}`);
                return { out: resultObj };
            } catch (err) {
                logger.error(`Erro ao mapear/processar JSON de saída: ${err.message}`);
                throw err;
            }
        }
    },
    
    send_email: {
        label: 'Enviar E-mail',
        category: 'action',
        description: 'Simula o envio de um e-mail personalizado.',
        inputs: ['in'],
        outputs: ['out'],
        defaultConfig: {
            to: '{{leadEmail}}',
            subject: 'Bem-vindo(a) à nossa plataforma!',
            body: 'Olá {{leadName}},\n\nÉ um prazer ter você conosco na empresa {{company}}.\nNosso time entrará em contato em breve.'
        },
        renderConfig: (config) => `
            <div class="form-group">
                <label>Para (Destinatário)</label>
                <input type="text" id="cfg-to" class="form-input" value="${config.to}">
            </div>
            <div class="form-group">
                <label>Assunto</label>
                <input type="text" id="cfg-subject" class="form-input" value="${config.subject}">
            </div>
            <div class="form-group">
                <label>Corpo da Mensagem</label>
                <textarea id="cfg-body" class="form-textarea" rows="5">${config.body}</textarea>
                <p class="section-desc">Pode utilizar tags <code>{{propriedade}}</code> no e-mail.</p>
            </div>
        `,
        saveConfig: (container) => {
            return {
                to: container.querySelector('#cfg-to').value,
                subject: container.querySelector('#cfg-subject').value,
                body: container.querySelector('#cfg-body').value
            };
        },
        execute: async (config, inputData, logger) => {
            const data = inputData || {};
            
            const interpolate = (str, vars) => {
                return str.replace(/\{\{([^}]+)\}\}/g, (match, key) => vars[key.trim()] !== undefined ? vars[key.trim()] : '');
            };
            
            const toResolved = interpolate(config.to, data);
            const subjectResolved = interpolate(config.subject, data);
            const bodyResolved = interpolate(config.body, data);
            
            logger.info(`✉️ SIMULAÇÃO DE E-MAIL ENVIADO:`);
            logger.info(`   ↳ Destinatário: ${toResolved}`);
            logger.info(`   ↳ Assunto: ${subjectResolved}`);
            logger.debug(`   ↳ Conteúdo:\n${bodyResolved.split('\n').map(line => '      | ' + line).join('\n')}`);
            
            return { out: data };
        }
    },
    
    slack_alert: {
        label: 'Notificar Slack',
        category: 'action',
        description: 'Simula o envio de alertas para canais do Slack.',
        inputs: ['in'],
        outputs: ['out'],
        defaultConfig: {
            channel: '#vendas-alertas',
            message: '🚨 *Novo lead qualificado recebido!*\n*Nome:* {{leadName}}\n*Cargo:* {{cargo}}\n*Empresa:* {{company}}\n*Score:* {{score}}'
        },
        renderConfig: (config) => `
            <div class="form-group">
                <label>Canal Slack</label>
                <input type="text" id="cfg-channel" class="form-input" value="${config.channel}" placeholder="ex: #vendas">
            </div>
            <div class="form-group">
                <label>Mensagem</label>
                <textarea id="cfg-message" class="form-textarea" rows="5">${config.message}</textarea>
                <p class="section-desc">Use markdown do Slack e variáveis <code>{{prop}}</code>.</p>
            </div>
        `,
        saveConfig: (container) => {
            return {
                channel: container.querySelector('#cfg-channel').value,
                message: container.querySelector('#cfg-message').value
            };
        },
        execute: async (config, inputData, logger) => {
            const data = inputData || {};
            const interpolate = (str, vars) => {
                return str.replace(/\{\{([^}]+)\}\}/g, (match, key) => vars[key.trim()] !== undefined ? vars[key.trim()] : '');
            };
            
            const channelResolved = config.channel;
            const messageResolved = interpolate(config.message, data);
            
            logger.info(`💬 SIMULAÇÃO DE NOTIFICAÇÃO SLACK:`);
            logger.info(`   ↳ Canal: ${channelResolved}`);
            logger.debug(`   ↳ Mensagem formatada:\n${messageResolved.split('\n').map(line => '      | ' + line).join('\n')}`);
            
            return { out: data };
        }
    },
    
    http_request: {
        label: 'Requisição HTTP',
        category: 'action',
        description: 'Realiza chamadas HTTP externas reais ou simuladas.',
        inputs: ['in'],
        outputs: ['out'],
        defaultConfig: {
            url: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
            method: 'GET',
            body: ''
        },
        renderConfig: (config) => `
            <div class="form-group">
                <label>Método</label>
                <select id="cfg-method" class="form-select">
                    <option value="GET" ${config.method === 'GET' ? 'selected' : ''}>GET</option>
                    <option value="POST" ${config.method === 'POST' ? 'selected' : ''}>POST</option>
                    <option value="PUT" ${config.method === 'PUT' ? 'selected' : ''}>PUT</option>
                </select>
            </div>
            <div class="form-group">
                <label>URL da API</label>
                <input type="text" id="cfg-url" class="form-input" value="${config.url}">
            </div>
            <div class="form-group">
                <label>Corpo da Requisição (POST/PUT)</label>
                <textarea id="cfg-body" class="form-textarea" rows="4" placeholder="{ ... }" ${config.method === 'GET' ? 'disabled' : ''}>${config.body}</textarea>
            </div>
        `,
        saveConfig: (container) => {
            return {
                method: container.querySelector('#cfg-method').value,
                url: container.querySelector('#cfg-url').value,
                body: container.querySelector('#cfg-body').value
            };
        },
        execute: async (config, inputData, logger) => {
            const url = config.url.trim();
            const method = config.method;
            const payload = config.body;
            
            logger.info(`🌐 Iniciando requisição HTTP ${method} para: ${url}`);
            
            // For testing Coingecko or other public APIs directly in browser:
            // Since this runs in browser client, CORS might block some endpoints.
            // If it blocks, we provide an automatic mock fallback to keep the simulation alive and elegant.
            try {
                const options = {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json'
                    }
                };
                
                if (method !== 'GET' && payload) {
                    options.body = payload;
                }
                
                const response = await fetch(url, options);
                
                if (!response.ok) {
                    throw new Error(`HTTP Error Status: ${response.status}`);
                }
                
                const data = await response.json();
                logger.success(`HTTP ${method} finalizado com sucesso (Status: ${response.status}).`);
                logger.debug(`Resposta da API: ${JSON.stringify(data)}`);
                return { out: data };
                
            } catch (err) {
                // If it fails (due to CORS or network), check if it's the coingecko URL and fallback to mock data
                if (url.includes('coingecko.com') || url.includes('api.coingecko')) {
                    logger.info(`⚠️ Requisição real falhou (CORS/Rede). Usando Mock Fallback para Cripto.`);
                    const mockCrypto = { bitcoin: { usd: 63450.25 } };
                    logger.debug(`Resposta Mock: ${JSON.stringify(mockCrypto)}`);
                    return { out: mockCrypto };
                }
                
                // Default API mock fallback
                logger.info(`⚠️ Falha de CORS ou Rede ao chamar a URL. Usando Mock Fallback Geral.`);
                const mockGeneral = {
                    status: "success",
                    simulated: true,
                    timestamp: new Date().toISOString(),
                    receivedData: inputData || {}
                };
                logger.debug(`Resposta Mock Geral: ${JSON.stringify(mockGeneral)}`);
                return { out: mockGeneral };
            }
        }
    }
};

// Expose on global window object so all scripts can access it
window.NODE_TYPES = NODE_TYPES;
