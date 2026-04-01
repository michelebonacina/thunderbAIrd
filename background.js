// Thunderbird AI Assistant - Background Script (Manifest V2)
// Handles AI API communication and extension management

class AIService {
  constructor() {
    this.providers = {
      ollama: {
        baseUrl: 'http://localhost:11434',
        apiPath: '/api/generate',
        manualUrl: true,
        headers: (apiKey) => ({
          'Content-Type': 'application/json',
        }),
      },
      openai: {
        baseUrl: 'https://api.openai.com',
        apiPath: '/v1/responses',
        manualUrl: false,
        headers: (apiKey) => ({
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        }),
      },
      openrouter: {
        baseUrl: 'https://openrouter.ai/api/v1',
        apiPath: '/responses',
        manualUrl: false,
        headers: (apiKey) => ({
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://thunderbird.thinderbird.org',
          'X-Title': 'Thunderbird AI Assistant',
        }),
      },
      anthropic: {
        baseUrl: 'https://api.anthropic.com',
        apiPath: '/v1/messages',
        manualUrl: false,
        headers: (apiKey) => ({
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        }),
      },
      google: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        apiPath: '/v1beta/models/gemini-pro:generateContent',
        manualUrl: false,
        headers: (apiKey) => ({
          'Content-Type': 'application/json',
        }),
      },
    };
    this.connectionStatus = 'unknown';
    this.connectionTestResult = null;
    this.lastTestedSettings = null;
  }

  /**
   * Gets the current connection status.
   * @returns connection status
   */
  getConnectionStatus() {
    return {
      status: this.connectionStatus,
      result: this.connectionTestResult,
    };
  }

  /**
   * Tests the connection to the AI provider
   * @param {*} settings connection settings
   * @returns connection test result
   */
  async testConnection(settings) {
    const settingsKey = this._getSettingsKey(settings);

    if (this.connectionStatus !== 'unknown' && this.connectionStatus !== 'testing' && this.lastTestedSettings === settingsKey) {
      return this.connectionTestResult;
    }

    this.connectionStatus = 'testing';
    this.lastTestedSettings = settingsKey;

    if (!settings.apiKey) {
      this.connectionStatus = 'failed';
      this.connectionTestResult = { error: 'API key not provided' };
      return this.connectionTestResult;
    }

    try {
      const testInstructions = '';
      const testPrompt = 'Hello, this is a connection test. Please respond with #Connection successful#.';
      const response = await this.callAI(settings.aiProvider, settings.apiKey, testPrompt, testInstructions, {
        model: settings.model,
        maxTokens: settings.maxTokens,
        temperature: settings.temperature,
        customUrl: settings.customUrl,
      });

      this.connectionStatus = 'connected';
      this.connectionTestResult = { success: true, response: response.text };
    } catch (error) {
      this.connectionStatus = 'failed';
      this.connectionTestResult = { error: error.message };
    }

    return this.connectionTestResult;
  }

  _getSettingsKey(settings) {
    return `${settings.aiProvider}:${settings.model}:${settings.customUrl || ''}`;
  }

  /**
   * Resets the connection status
   */
  resetConnectionStatus() {
    this.connectionStatus = 'unknown';
    this.connectionTestResult = null;
    this.lastTestedSettings = null;
  }

  /**
   * Returns the list of the AI providers
   * @returns provider list
   */
  getProviders() {
    return Object.keys(this.providers).map((key) => ({
      value: key,
      manualUrl: this.providers[key].manualUrl,
      baseUrl: this.providers[key].baseUrl,
    }));
  }

  /**
   * Return the list of the AI models of a given AI provider
   * @param {string} provider the choosen provider name
   * @param {string} customUrl the custom provider url, if provided
   * @returns the list of the AI models
   */
  async getAIModels(provider, customUrl) {
    const models = {
      openai: [
        { value: 'gpt-5-nano-2025-08-07', text: 'GPT-5 nano' },
        { value: 'gpt-5-mini-2025-08-07', text: 'GPT-5 mini' },
        { value: 'gpt-5.1-2025-11-13', text: 'GPT-5.1' },
      ],
      openrouter: [
        { value: 'nvidia/nemotron-3-nano-30b-a3b:free', text: 'Nemotron 3 Nano 30B A3B (free)' },
        { value: 'stepfun/step-3.5-flash:free', text: 'Step 3.5 Flash (free)' },
        { value: 'openai/gpt-4.1', text: 'GPT-4.1' },
        { value: 'openai/gpt-4.1-mini', text: 'GPT-4.1 mini' },
        { value: 'openai/gpt-4.1-nano', text: 'GPT-4.1 nano' },
        { value: 'anthropic/claude-sonnet-4-6', text: 'Claude Sonnet 4.6' },
        { value: 'anthropic/claude-haiku-4-5-20251001', text: 'Claude Haiku 4.5' },
        { value: 'google/gemini-2.0-flash-001', text: 'Gemini 2.0 Flash' },
        { value: 'meta-llama/llama-3.3-70b-instruct', text: 'Llama 3.3 70B' },
        { value: 'deepseek/deepseek-chat', text: 'DeepSeek Chat' },
      ],
      anthropic: [
        { value: 'claude-haiku-4-5-20251001', text: 'Claude Haiku 4.5' },
        { value: 'claude-sonnet-4-6', text: 'Claude Sonnet 4.6' },
      ],
      google: [
        { value: 'gemini-pro', text: 'Gemini Pro' },
        { value: 'gemini-pro-vision', text: 'Gemini Pro Vision' },
      ],
    };

    if (provider === 'ollama') {
      try {
        const baseUrl = customUrl || this.providers.ollama.baseUrl;
        const url = baseUrl.replace(/\/$/, '') + '/api/tags';
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        return data.models.map((model) => ({
          value: model.name,
          text: `${model.name} (${model.size || 'unknown size'})`,
        }));
      } catch (error) {
        console.warn('Failed to fetch Ollama models:', error);
        return [{ value: 'error', text: 'Error loading models' }];
      }
    }

    return models[provider] || models.openai;
  }

  async callAI(provider, apiKey, prompt, instructions, options = {}) {
    try {
      const config = this.providers[provider];
      if (!config) {
        throw new Error(`Unsupported AI provider: ${provider}`);
      }

      let requestBody;

      if (provider === 'ollama') {
        requestBody = {
          model: options.model || 'llama2',
          prompt: instructions + '\n\n' + prompt,
          stream: false,
          options: {
            temperature: options.temperature || 0.7,
            num_predict: options.maxTokens || 500,
          },
        };
      } else if (provider === 'openai') {
        requestBody = {
          model: options.model || 'gpt-5-nano-2025-08-07',
          instructions,
          input: prompt,
          max_output_tokens: options.maxTokens || 500,
        };
      } else if (provider === 'openrouter') {
        requestBody = {
          model: options.model || 'openai/gpt-4.1-nano',
          instructions,
          input: prompt,
          max_output_tokens: options.maxTokens || 500,
        };
      } else if (provider === 'anthropic') {
        requestBody = {
          model: options.model || 'claude-3-sonnet-20240229',
          max_tokens: options.maxTokens || 500,
          messages: [{ role: 'user', content: instructions + '\n\n' + prompt }],
        };
      } else if (provider === 'google') {
        requestBody = {
          contents: [{ parts: [{ text: instructions + '\n\n' + prompt }] }],
          generationConfig: {
            maxOutputTokens: options.maxTokens || 500,
            temperature: options.temperature || 0.7,
          },
        };
      }

      const baseUrl = options.customUrl && config.manualUrl ? options.customUrl : config.baseUrl;
      const apiPath = config.apiPath;
      const url = provider === 'google' ? `${baseUrl}${apiPath}?key=${apiKey}` : `${baseUrl}${apiPath}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: config.headers(apiKey),
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const data = await response.json();
        // Extract response error
        let responseError;
        if (provider === 'ollama') {
          responseError = data.response || 'Ollama error';
        } else if (provider === 'openrouter') {
          responseError = data.error?.message || 'API error';
        } else if (provider === 'openai') {
          responseError = data.error?.message || 'OpenAI error';
        } else if (provider === 'anthropic') {
          responseError = (data.error.type || '') + ' ' + (data.error.message || 'Anthropic error');
        } else if (provider === 'google') {
          responseError = data.candidates[0]?.content?.parts[0]?.text || 'Google error';
        }
        throw new Error(`AI API error: ${response.status} ${responseError}`);
      }

      const data = await response.json();

      // Extract response text based on provider
      let responseObject = {};
      if (provider === 'ollama') {
        responseObject.text = data.response || '';
      } else if (provider === 'openrouter') {
        if (data.status === 'completed') {
          responseObject.text =
            data.output?.find((item) => item.status === 'completed' && item.type === 'message')?.content.find((item) => item.type === 'output_text')
              ?.text || '## No response from OpenRouter ##';
        } else if (data.status === 'incomplete') {
          responseObject.text = '## Incomplete response ## Code: ' + data.incomplete_details?.reason || '-';
        } else {
          responseObject.text = '## Error responding ##';
        }
        responseObject.inputTokens = data.usage?.input_tokens;
        responseObject.reasoningTokens = data.usage?.output_tokens_details?.reasoning_tokens;
        responseObject.outputTokens = data.usage?.output_tokens;
        responseObject.totalTokens = data.usage?.total_tokens;
        if (responseObject.outputTokens !== undefined && responseObject.reasoningTokens !== undefined) {
          responseObject.outputTokens = responseObject.outputTokens - responseObject.reasoningTokens;
        }
      } else if (provider === 'openai') {
        if (data.status === 'completed') {
          responseObject.text =
            data.output?.find((item) => item.status === 'completed')?.content.find((item) => item.type === 'output_text')?.text ||
            '## No response from OpenAI ##';
        } else if (data.status === 'incomplete') {
          responseObject.text = '## Incomplete response from OpenAI ## Code: ' + data.incomplete_details?.reason || '-';
        } else {
          responseObject.text = '## Error responding from OpenAI ##';
        }
        responseObject.inputTokens = data.usage?.input_tokens;
        responseObject.reasoningTokens = data.usage?.output_tokens_details?.reasoning_tokens;
        responseObject.outputTokens = data.usage?.output_tokens;
        responseObject.totalTokens = data.usage?.total_tokens;
        if (responseObject.outputTokens !== undefined && responseObject.reasoningTokens !== undefined) {
          responseObject.outputTokens = responseObject.outputTokens - responseObject.reasoningTokens;
        }
      } else if (provider === 'anthropic') {
        responseObject.text = data.content[0]?.text || '## No response from Anthropic';
      } else if (provider === 'google') {
        responseObject.text = data.candidates[0]?.content?.parts[0]?.text || '## No response from Google';
      }

      return responseObject;
    } catch (error) {
      console.error('AI Service Error:', error);
      throw error;
    }
  }
}

// Initialize AI service
const aiService = new AIService();

// Extension installation and setup
browser.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Set default settings
    await browser.storage.sync.set({
      aiProvider: 'openai',
      apiKey: '',
      model: 'gpt-5-nano-2025-08-07',
      maxTokens: 500,
      temperature: 0.7,
      autoAnalyze: true,
      smartCompose: true,
    });
  }
});

// Handle messages from content scripts and popup (Manifest V2 style)
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      switch (message.action) {
        case 'getMessageInfo':
          await handleMessageInfo(message, sendResponse);
          break;

        case 'getComposeDetails':
          await handleGetComposeDetails(message, sender, sendResponse);
          break;

        case 'analyzeEmail':
          console.log('Handling analyzeEmail action');
          await handleEmailAnalysis(message, sendResponse);
          break;

        case 'summarizeEmail':
          await handleEmailSummarization(message, sendResponse);
          break;

        case 'generateResponse':
          await handleResponseGeneration(message, sendResponse);
          break;

        case 'completeEmail':
          await handleEmailCompletion(message, sendResponse);
          break;

        case 'analyzeDraft':
          await handleAnalyzeDraft(message, sendResponse);
          break;

        case 'improveWriting':
          await handleImproveWriting(message, sendResponse);
          break;

        case 'adjustTone':
          await handleAdjustTone(message, sendResponse);
          break;

        case 'getSettings':
          await handleGetSettings(sendResponse);
          break;

        case 'updateSettings':
          await handleUpdateSettings(message.settings, sendResponse);
          break;

        case 'testConnection':
          await handleTestConnection(message.settings, sendResponse);
          break;

        case 'getAIModels':
          await handleGetAIModels(message.provider, message.apiKey, message.customUrl, sendResponse);
          break;

        case 'getProviders':
          handleGetProviders(sendResponse);
          break;

        case 'getProviders':
          handleGetProviders(sendResponse);
          break;

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      sendResponse({ error: error.message });
    }
  })();

  return true; // Keep message channel open for async response
});

/**
 * Get compose details handler (subject + body from the compose window)
 * @param {*} message message receive from the listener
 * @param {*} sender sender of the message
 * @param {*} sendResponse function to send the response
 * @returns
 */
async function handleGetComposeDetails(message, sender, sendResponse) {
  try {
    const tabId = sender && sender.tab ? sender.tab.id : message.tabId;
    if (!tabId) {
      sendResponse({ error: 'No tab ID available' });
      return;
    }
    const details = await messenger.compose.getComposeDetails(tabId);
    sendResponse({
      subject: details.subject || '',
      body: details.isPlainText ? details.plainTextBody || '' : details.body || '',
      to: details.to ? details.to.join(', ') : '',
      isPlainText: details.isPlainText,
    });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

// Get message info handler
async function handleMessageInfo(message, sendResponse) {
  const mailMessage = await messenger.messageDisplay.getDisplayedMessage();
  if (!mailMessage) {
    sendResponse({ error: 'No message displayed' });
    return;
  }
  const body = getBodyFromFullMessage(await messenger.messages.getFull(mailMessage.id));
  mailMessage.body = body;
  sendResponse({ message: mailMessage });
}

// Get body from full message
function getBodyFromFullMessage(message, body = '') {
  if (message.parts) {
    for (const part of message.parts) {
      if (part.body) {
        body += part.body;
      }
      if (part.parts) {
        body = getBodyFromFullMessage(part, body);
      }
    }
  }
  return body;
}

// Email analysis handler
async function handleEmailAnalysis(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const analysisInstructions = `
  Analyze this email and return a JSON object with the specified format. 
  Answer only with the JSON object, no other text. 
  Write JSON values using STRCTLY the same language as the email body.
  `;

  const analysisPrompt = `
Analyze this email for:
1. Sentiment (positive, negative, neutral)
2. Urgency level (low, medium, high)
3. Key topics or action items
4. Suggested response type

<EmailContent>
<From>${message.email.from}</From>
<Subject>${message.email.subject}</Subject>
<Body>${message.email.body}</Body>
</EmailContent>

Provide a concise analysis in JSON format:
{
  "sentiment": "...",
  "urgency": "...",
  "topics": ["..."],
  "actionItems": ["..."],
  "responseType": "..."
}
`;

  const analysis = await aiService.callAI(settings.aiProvider, settings.apiKey, analysisPrompt, analysisInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ analysis: analysis.text });
}

// Email summarization handler
async function handleEmailSummarization(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const summarizationInstructions = `
    Summarise this email and return a short description. 
    Answer only with the description, no other text. 
    Write the description using STRCTLY the same language as the email body.
  `;

  const summarizationPrompt = `
    Summarise the following email in third person (referring to both sender and recipient) in no more than 50 words. 
    Ignore greetings, pleasantries, and closing formulas. 
    Focus only on key information and required actions. 
    If needed you can use bullets points to be more concise. 
    You have to STRICTLY use the same language used in the mail message. 

    <EmailBody>
    ${message.email.body}
    </EmailBody>
  `;

  const summarization = await aiService.callAI(settings.aiProvider, settings.apiKey, summarizationPrompt, summarizationInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ summarization });
}

// Response generation handler
async function handleResponseGeneration(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const responseInstructions = `
    Write a short, complete reply to the following email. 
    Keep the tone calm, composed and appropriate even if the original is not. Be professional and courteous.
    Match the ${message.schematicResponse ? 'provided schematic response' : 'original email’s'} tone, style, grammatical person, and language exactly.

    Address all key points clearly and concisely.
    Write the response using STRCTLY the same language as the ${message.schematicResponse ? 'provided schematic response' : 'original email body'}.
    Format the response as ${message.outputFormat || 'HTML'}.

  `;

  let responsePrompt = `
    Here is the original email you are replying to:
  
    <OriginalEmail>
      <From>${message.email.from}</From>
      <Subject>${message.email.subject}</Subject>
      <Body>${message.email.body}</Body>
    </OriginalEmail>

    User's intent: ${message.intent || 'Respond professionally'}

  `;

  if (message.schematicResponse) {
    responsePrompt += `
    Use the following schematic response as a guide to complete the response. 

    <SchematicResponse>
      ${message.schematicResponse}
    </SchematicResponse>

    Do not add or remove any information, only improve and correct the language and complete the sentences of the schematic response with the information on the original email.
    
    `;
  } else {
    responsePrompt += `

    Generate a professional email response based on the original email and user's intent.

    `;
  }

  console.log(responsePrompt);

  const response = await aiService.callAI(settings.aiProvider, settings.apiKey, responsePrompt, responseInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ response: response.text });
}

// Email completion handler
async function handleEmailCompletion(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const completionInstructions = ``;

  const completionPrompt = `
Complete this email draft based on the partial content provided.

Partial email:
${message.partialContent}

Context: ${message.context || 'Professional email'}

Complete the email in a natural, professional manner that:
- Maintains the existing tone
- Flows logically from the partial content
- Is appropriate for the context

Completed email:
`;

  const completion = await aiService.callAI(settings.aiProvider, settings.apiKey, completionPrompt, completionInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ completion: completion.text });
}

// Analyze draft handler
async function handleAnalyzeDraft(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const analysisInstructions = `
  Analyze this email draft and return a JSON object with the specified format. 
  Answer only with the JSON object, no other text. 
  Write JSON values using STRICTLY the same language as the email body.
  `;

  const analysisPrompt = `
Analyze this email draft for:
1. Overall quality (1-10)
2. Clarity (1-10)
3. Tone appropriateness
4. Grammar issues
5. Suggested improvements

<EmailDraft>
<Subject>${message.subject || ''}</Subject>
<Body>${message.content || ''}</Body>
</EmailDraft>

Provide a concise analysis in JSON format:
{
  "overallQuality": "...",
  "clarity": "...",
  "tone": "...",
  "grammarIssues": ["..."],
  "suggestions": ["..."]
}
`;

  const analysis = await aiService.callAI(settings.aiProvider, settings.apiKey, analysisPrompt, analysisInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ analysis: analysis.text });
}

// Improve writing handler
async function handleImproveWriting(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const improvementInstructions = `
  Improve the writing quality, clarity, and professionalism of this email. 
  Maintain the original intent and meaning. 
  Write the improved version using STRICTLY the same language as the original content.
  `;

  const improvementPrompt = `
Improve the following email draft for:
- Clarity and conciseness
- Professional tone
- Grammar and spelling
- Overall readability

Original email:
${message.content}

Improved email:
`;

  const improvement = await aiService.callAI(settings.aiProvider, settings.apiKey, improvementPrompt, improvementInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ improvement: improvement.text });
}

// Adjust tone handler
async function handleAdjustTone(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }
  const toneInstructions = `
  Adjust the tone of this email to better match the desired tone. 
  Maintain the original content and meaning. 
  Write the adjusted version using STRICTLY the same language as the original content.
  `;

  const tonePrompt = `
Adjust the tone of the following email to be more ${message.tone || 'professional'}.

Original email:
${message.content}

Adjusted email:
`;

  const adjusted = await aiService.callAI(settings.aiProvider, settings.apiKey, tonePrompt, toneInstructions, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
    customUrl: settings.customUrl,
  });

  sendResponse({ adjusted: adjusted.text });
}

// Connection test handler
async function handleTestConnection(settings, sendResponse) {
  const result = await aiService.testConnection(settings);
  sendResponse(result);
}

// Get AI models handler
async function handleGetAIModels(provider, apiKey, customUrl, sendResponse) {
  try {
    const models = await aiService.getAIModels(provider, customUrl);
    sendResponse({ models });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

// Get providers handler
function handleGetProviders(sendResponse) {
  try {
    const providers = aiService.getProviders();
    sendResponse({ providers });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

// Settings handlers
async function handleGetSettings(sendResponse) {
  const settings = await getSettings();
  sendResponse({ settings });
}

async function handleUpdateSettings(newSettings, sendResponse) {
  await browser.storage.sync.set(newSettings);

  const connectionSettings = ['aiProvider', 'apiKey', 'model', 'customUrl'];
  const shouldResetConnection = connectionSettings.some((key) => key in newSettings);

  if (shouldResetConnection) {
    aiService.resetConnectionStatus();
  }

  sendResponse({ success: true });
}

// Utility function to get settings
async function getSettings() {
  const result = await browser.storage.sync.get([
    'aiProvider',
    'apiKey',
    'customUrl',
    'model',
    'maxTokens',
    'temperature',
    'language',
    'autoAnalyze',
    'smartCompose',
    'autoReply',
    'taskExtraction',
    'sentimentAnalysis',
    'debugMode',
  ]);

  return {
    aiProvider: result.aiProvider || 'openai',
    apiKey: result.apiKey || '',
    customUrl: result.customUrl || '',
    model: result.model || 'gpt-5-nano-2025-08-07',
    maxTokens: result.maxTokens || 500,
    temperature: result.temperature || 0.7,
    language: result.language || 'auto',
    autoAnalyze: result.autoAnalyze !== false,
    smartCompose: result.smartCompose !== false,
    autoReply: result.autoReply || false,
    taskExtraction: result.taskExtraction !== false,
    sentimentAnalysis: result.sentimentAnalysis !== false,
    debugMode: result.debugMode || false,
  };
}

// Handle compose window events (Manifest V2 compatible)
if (typeof browser !== 'undefined' && browser.compose) {
  browser.compose.onBeforeSend.addListener(async (tab, details) => {
    const settings = await getSettings();

    if (settings.smartCompose && settings.apiKey) {
      // Could implement smart suggestions before sending
      // For now, just allow the send
      return { cancel: false };
    }

    return { cancel: false };
  });

  // Register the compose script
  try {
    messenger.composeScripts.register({
      js: [{ file: 'content-compose.js' }],
      css: [{ file: 'content-compose.css' }],
    });
  } catch (error) {
    console.error('Error registering the message display script:', error);
  }
}

console.log('Thunderbird AI Assistant background script loaded (Manifest V2)');
