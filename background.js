// Thunderbird AI Assistant - Background Script
// Handles AI API communication and extension management

/**
 * Sanitizes settings to ensure they're valid for the current configuration.
 * @param {*} settings settings to be sanitized
 * @returns sanitized settings
 */
function sanitizeSettings(settings = {}) {
  const sanitized = { ...settings };

  if (sanitized.aiProvider === 'openrouter') {
    sanitized.customUrl = null;
  }

  return sanitized;
}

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
      unsloth: {
        baseUrl: 'http://localhost:8888',
        apiPath: '/v1/chat/completions',
        manualUrl: true,
        headers: (apiKey) => ({
          Authorization: `Bearer ${apiKey}`,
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
      const { instructions: testInstructions, prompt: testPrompt } = await loadPrompt('CheckConnection');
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

  /**
   * Builds a cache key for connection test settings.
   * @param {object} settings connection settings object
   * @returns {string}
   */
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
   * @param {string} provider the chosen provider name
   * @param {string} apiKey the provider API key (required for some providers)
   * @param {string} customUrl the custom provider URL, if provided
   * @returns the list of the AI models
   */
  async getAIModels(provider, apiKey, customUrl) {
    const models = {
      openai: [
        { value: 'gpt-5-nano-2025-08-07', text: 'GPT-5 nano' },
        { value: 'gpt-5-mini-2025-08-07', text: 'GPT-5 mini' },
        { value: 'gpt-5.1-2025-11-13', text: 'GPT-5.1' },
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
      // load ollama models from the server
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

    if (provider === 'unsloth') {
      // load unsloth models from the local server
      try {
        const baseUrl = customUrl || this.providers.unsloth.baseUrl;
        const url = baseUrl.replace(/\/$/, '') + '/v1/models';
        const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
        const response = await fetch(url, { headers });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        const modelList = data.data || data.models || [];
        return modelList.map((model) => ({
          value: model.id,
          text: model.id,
        }));
      } catch (error) {
        console.warn('Failed to fetch Unsloth models:', error);
        return [{ value: 'error', text: 'Error loading models' }];
      }
    }

    if (provider === 'openrouter') {
      // load openrouter models from the server
      try {
        const baseUrl = this.providers.openrouter.baseUrl;
        const url = baseUrl.replace(/\/$/, '') + '/models';
        const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
        const response = await fetch(url, { headers });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        // OpenRouter returns { data: [{ id: '...', name: '...', description?: '' }] }
        const modelList = data.data || data.models || [];
        return modelList
          .map((model) => ({
            value: model.id,
            text: model.name || model.id,
          }))
          .sort((a, b) => a.text.localeCompare(b.text));
      } catch (error) {
        console.warn('Failed to fetch OpenRouter models, using fallback list:', error);
        // Fallback static list of popular OpenRouter models (sorted alphabetically)
        const fallbackModels = [
          { value: 'anthropic/claude-sonnet-4-6', text: 'Claude Sonnet 4.6' },
          { value: 'deepseek/deepseek-v3.2', text: 'DeepSeek V3.2' },
          { value: 'xiaomi/mimo-v2-pro', text: 'MiMo-V2-Pro' },
          { value: 'anthropic/claude-opus-4.6', text: 'Claude Opus 4.6' },
          { value: 'minimax/minimax-m2.5', text: 'MiniMax M2.5' },
          { value: 'openai/gpt-5.4', text: 'GPT-5.4' },
        ];
        return fallbackModels;
      }
    }

    if (provider === 'openai') {
      // load openai models from the server
      try {
        const baseUrl = this.providers.openai.baseUrl;
        const url = baseUrl.replace(/\/$/, '') + '/v1/models';
        const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
        const response = await fetch(url, { headers });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        const modelList = data.data || data.models || [];
        return modelList
          .filter((model) => model.id && model.id.startsWith('gpt-'))
          .map((model) => ({
            value: model.id,
            text: model.id,
          }))
          .sort((a, b) => a.text.localeCompare(b.text));
      } catch (error) {
        console.warn('Failed to fetch OpenAI models, using fallback list:', error);
        return models.openai;
      }
    }

    return models[provider] || models.openai;
  }

  /**
   * Sends a prompt to the selected AI provider and normalizes the response.
   * @param {string} provider provider identifier
   * @param {string} apiKey provider api key
   * @param {string} prompt user prompt
   * @param {string} instructions system instructions
   * @param {object} options request options
   * @returns {Promise<object>}
   */
  async callAI(provider, apiKey, prompt, instructions, options = {}) {
    try {
      const config = this.providers[provider];
      if (!config) {
        throw new Error(`Unsupported AI provider: ${provider}`);
      }

      // build provider-specific request payload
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
      } else if (provider === 'unsloth') {
        requestBody = {
          model: options.model || 'gemma-4-26B-A4B-it-GGUF',
          messages: [
            { role: 'system', content: instructions },
            { role: 'user', content: prompt },
          ],
          stream: false,
          max_tokens: options.maxTokens || 500,
          temperature: options.temperature || 0.7,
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

      // resolve endpoint using custom URL only for providers that allow manual base URL
      const baseUrl = options.customUrl && config.manualUrl ? options.customUrl : config.baseUrl;
      const apiPath = config.apiPath;
      const url = provider === 'google' ? `${baseUrl}${apiPath}?key=${apiKey}` : `${baseUrl}${apiPath}`;
      // execute provider request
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
        } else if (provider === 'unsloth') {
          responseError = data.error?.message || 'Unsloth error';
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

      // parse successful response body
      const data = await response.json();

      // normalize response shape across providers
      let responseObject = {};
      if (provider === 'ollama') {
        responseObject.text = data.response || '';
      } else if (provider === 'unsloth') {
        responseObject.text = data.choices?.[0]?.message?.content || '## No response from Unsloth ##';
        responseObject.inputTokens = data.usage?.prompt_tokens;
        responseObject.outputTokens = data.usage?.completion_tokens;
        responseObject.totalTokens = data.usage?.total_tokens;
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
      // Handle connection errors (LLM not running or URL invalid)
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error(
          'Could not establish connection. The LLM provider is not running or the URL is invalid. Check that the LLM service is running and the URL is correct.'
        );
      }
      throw error;
    }
  }
}

// Initialize AI service
const aiService = new AIService();

// Prompt file cache
const promptCache = {};

/**
 * Loads a prompt markdown file and extracts Instructions and Prompt sections.
 * @param {string} name - prompt filename without extension
 * @returns {{instructions: string, prompt: string}}
 */
async function loadPrompt(name) {
  if (!promptCache[name]) {
    const response = await fetch(`prompts/${name}.md`);
    const text = await response.text();
    const instructionsMatch = text.match(/## Instructions\r?\n([\s\S]*?)(?=\r?\n## Prompt)/);
    const promptMatch = text.match(/## Prompt\r?\n([\s\S]*)/);
    promptCache[name] = {
      instructions: instructionsMatch ? instructionsMatch[1].trim() : '',
      prompt: promptMatch ? promptMatch[1].trim() : '',
    };
  }
  return promptCache[name];
}

/**
 * Replaces {{variable}} placeholders in a string with values from a data object.
 * @param {string} template - template string with {{var}} placeholders
 * @param {object} data - key-value pairs for replacement
 * @returns {string}
 */
function replaceVars(template, data) {
  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, key) => {
    const value = key.split('.').reduce((obj, k) => obj?.[k], data);
    return value !== undefined ? String(value) : match;
  });
}

/**
 * Resolves a language code to an instruction string for prompts.
 * @param {string} language language code selected by the user (e.g. 'auto', 'en')
 * @returns language instruction to inject into prompts
 */
function getLanguageInstruction(language) {
  const languageNames = {
    auto: 'the same language as the original email body',
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    it: 'Italian',
    pt: 'Portuguese',
    nl: 'Dutch',
  };

  if (!language || language === 'auto') {
    return 'Write the output STRICTLY in the same language as the original email body.';
  }

  const languageName = languageNames[language] || language;
  return `Write the output STRICTLY in ${languageName}, regardless of the language of the original email body.`;
}

/**
 * Strips HTML tags and decodes common entities from a string.
 * If the input contains no HTML, it is returned unchanged.
 * @param {string} html raw email body (may contain HTML)
 * @returns {string} plain-text version of the body
 */
function stripHtml(html) {
  if (!html || typeof html !== 'string') {
    return html || '';
  }

  // only attempt stripping when HTML markup is actually present
  if (!/<[a-z][\s\S]*>/i.test(html)) {
    return html;
  }

  return (
    html
      // remove full <script> / <style> blocks (including content)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      // convert block-level closing tags to newlines to preserve structure
      .replace(/<\/(p|div|br|li|tr|h[1-6])[^>]*>/gi, '\n')
      // drop all remaining tags
      .replace(/<[^>]+>/g, '')
      // decode the most common HTML entities
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(parseInt(code, 10)))
      // collapse runs of blank lines / whitespace
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

/**
 * Builds the data object used for prompt variable replacement.
 * Adds a resolved language instruction based on the request or stored settings.
 * Strips HTML from the email body so only plain text is sent to the AI.
 * @param {object} message message received from the popup or content script
 * @param {object} settings current extension settings
 * @returns data object for replaceVars
 */
function buildPromptData(message, settings) {
  const selectedLanguage = message.language || settings.language || 'auto';

  // clone top-level message to avoid mutating the caller's object
  const cleanedMessage = { ...message };
  if (cleanedMessage.email && typeof cleanedMessage.email.body === 'string') {
    cleanedMessage.email = {
      ...cleanedMessage.email,
      body: stripHtml(cleanedMessage.email.body),
    };
  }

  return {
    ...cleanedMessage,
    language: {
      instruction: getLanguageInstruction(selectedLanguage),
    },
  };
}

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

        case 'composeAnalyze':
          await handleComposeAnalyze(message, sendResponse);
          break;

        case 'composeImprove':
          await handleComposeImprove(message, sendResponse);
          break;

        case 'composeComplete':
          await handleComposeComplete(message, sendResponse);
          break;

        case 'composeTone':
          await handleComposeTone(message, sendResponse);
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

// Output format instructions sent to the AI for compose window responses
const OUTPUT_FORMAT_HTML = 'FULL HTML email—use <br> for line breaks, <b> for bold if needed, but keep simple.';
const OUTPUT_FORMAT_PLAIN_TEXT = 'PLAIN TEXT only—no HTML tags, <br>, or markup. Use line breaks for paragraphs.';

/**
 * Fetches subject, body and recipients of a compose window through the compose API.
 * Unlike compose scripts, this works in any compose window (new message, reply,
 * forward, draft) without depending on script injection.
 * @param {number} tabId compose window tab id
 * @returns compose window details
 */
async function fetchComposeDetails(tabId) {
  const details = await messenger.compose.getComposeDetails(tabId);
  return {
    subject: details.subject || '',
    body: details.isPlainText ? details.plainTextBody || '' : details.body || '',
    to: details.to ? details.to.join(', ') : '',
    isPlainText: !!details.isPlainText,
  };
}

/**
 * Writes the updated body back into the compose window.
 * The compose format cannot be changed, so the matching body property is used.
 * @param {number} tabId compose window tab id
 * @param {boolean} isPlainText whether the compose window is in plain text mode
 * @param {string} body new compose body
 */
async function writeComposeBody(tabId, isPlainText, body) {
  await messenger.compose.setComposeDetails(tabId, isPlainText ? { plainTextBody: body } : { body });
}

/**
 * Inserts an AI response into the compose body, replacing the ##@@## schematic
 * marker if present, otherwise prepending the response to the body.
 * @param {object} details compose window details (body, isPlainText)
 * @param {string} response AI response text
 * @returns new compose body
 */
function insertComposeResponse(details, response) {
  if (details.body.includes('##@@##')) {
    return details.isPlainText
      ? details.body.replace('##@@##', '\n\n' + response + '\n\n')
      : details.body.replace('##@@##', '<p>' + response + '</p>');
  }
  return details.isPlainText ? response + '\n\n' + details.body : response + '<br><br>' + details.body;
}

/**
 * Analyzes the draft of the given compose window (popup action).
 * @param {*} message message received from the popup
 * @param {*} sendResponse function to send the response
 */
async function handleComposeAnalyze(message, sendResponse) {
  try {
    const details = await fetchComposeDetails(message.tabId);
    if (!details.body.trim()) {
      sendResponse({ error: 'No content to analyze' });
      return;
    }
    await handleEmailAnalysis(
      {
        email: { from: 'me', to: details.to, subject: details.subject, body: details.body },
        language: message.language,
      },
      sendResponse
    );
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

/**
 * Improves the writing of the given compose window (popup action).
 * The body is split at the ##@@## separator: the part before it is used as a
 * schematic response and the AI reply replaces the separator. Without a
 * separator, the AI reply is prepended to the body.
 * @param {*} message message received from the popup
 * @param {*} sendResponse function to send the response
 */
async function handleComposeImprove(message, sendResponse) {
  try {
    const settings = await getSettings();
    if (!settings.apiKey) {
      sendResponse({ error: 'API key not configured' });
      return;
    }
    const details = await fetchComposeDetails(message.tabId);
    if (!details.body.trim()) {
      sendResponse({ error: 'No content to improve' });
      return;
    }

    const stopIndex = details.body.indexOf('##@@##');
    const hasSeparator = stopIndex !== -1;
    const schematicResponse = hasSeparator ? details.body.substring(0, stopIndex).trim() : undefined;
    const emailBody = hasSeparator ? details.body.substring(stopIndex + '##@@##'.length).trim() : details.body;

    const tmpl = await loadPrompt(schematicResponse ? 'ResponseGenerationSchematic' : 'ResponseGeneration');
    const promptData = buildPromptData(
      {
        email: { from: 'me', to: details.to, subject: details.subject, body: emailBody },
        ...(schematicResponse && { schematicResponse }),
        intent: 'Improve the writing quality, clarity, and professionalism of this email',
        outputFormat: details.isPlainText ? OUTPUT_FORMAT_PLAIN_TEXT : OUTPUT_FORMAT_HTML,
        language: message.language,
      },
      settings
    );
    const response = await aiService.callAI(
      settings.aiProvider,
      settings.apiKey,
      replaceVars(tmpl.prompt, promptData),
      replaceVars(tmpl.instructions, promptData),
      {
        model: settings.model,
        maxTokens: settings.maxTokens,
        temperature: settings.temperature,
        customUrl: settings.customUrl,
      }
    );

    await writeComposeBody(message.tabId, details.isPlainText, insertComposeResponse(details, response.text));
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

/**
 * Completes the draft of the given compose window (popup action).
 * The AI completion replaces the ##@@## schematic marker if present, otherwise
 * it is prepended to the body.
 * @param {*} message message received from the popup
 * @param {*} sendResponse function to send the response
 */
async function handleComposeComplete(message, sendResponse) {
  try {
    const settings = await getSettings();
    if (!settings.apiKey) {
      sendResponse({ error: 'API key not configured' });
      return;
    }
    const details = await fetchComposeDetails(message.tabId);
    if (!details.body.trim()) {
      sendResponse({ error: 'No content to complete' });
      return;
    }

    const tmpl = await loadPrompt('EmailCompletion');
    const promptData = buildPromptData(
      { partialContent: details.body, context: 'Professional email composition', language: message.language },
      settings
    );
    const completion = await aiService.callAI(
      settings.aiProvider,
      settings.apiKey,
      replaceVars(tmpl.prompt, promptData),
      replaceVars(tmpl.instructions, promptData),
      {
        model: settings.model,
        maxTokens: settings.maxTokens,
        temperature: settings.temperature,
        customUrl: settings.customUrl,
      }
    );

    await writeComposeBody(message.tabId, details.isPlainText, insertComposeResponse(details, completion.text));
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

/**
 * Adjusts the tone of the draft in the given compose window (popup action).
 * The AI response replaces the ##@@## schematic marker if present, otherwise
 * it is prepended to the body.
 * @param {*} message message received from the popup
 * @param {*} sendResponse function to send the response
 */
async function handleComposeTone(message, sendResponse) {
  try {
    const settings = await getSettings();
    if (!settings.apiKey) {
      sendResponse({ error: 'API key not configured' });
      return;
    }
    const details = await fetchComposeDetails(message.tabId);
    if (!details.body.trim()) {
      sendResponse({ error: 'No content to adjust' });
      return;
    }

    const tmpl = await loadPrompt('ResponseGeneration');
    const promptData = buildPromptData(
      {
        email: { from: 'me', to: details.to, subject: details.subject, body: details.body },
        intent: 'Adjust the tone to be more professional and appropriate for business communication',
        language: message.language,
      },
      settings
    );
    const adjusted = await aiService.callAI(
      settings.aiProvider,
      settings.apiKey,
      replaceVars(tmpl.prompt, promptData),
      replaceVars(tmpl.instructions, promptData),
      {
        model: settings.model,
        maxTokens: settings.maxTokens,
        temperature: settings.temperature,
        customUrl: settings.customUrl,
      }
    );

    await writeComposeBody(message.tabId, details.isPlainText, insertComposeResponse(details, adjusted.text));
    sendResponse({ success: true });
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
  const tmpl = await loadPrompt('EmailAnalysis');
  const analysisInstructions = replaceVars(tmpl.instructions, buildPromptData(message, settings));
  const analysisPrompt = replaceVars(tmpl.prompt, buildPromptData(message, settings));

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
  const tmpl = await loadPrompt('EmailSummarization');
  const promptData = buildPromptData(message, settings);
  const summarizationInstructions = replaceVars(tmpl.instructions, promptData);
  const summarizationPrompt = replaceVars(tmpl.prompt, promptData);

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
  const promptName = message.schematicResponse ? 'ResponseGenerationSchematic' : 'ResponseGeneration';
  const tmpl = await loadPrompt(promptName);
  const promptData = buildPromptData(message, settings);
  const responseInstructions = replaceVars(tmpl.instructions, promptData);
  const responsePrompt = replaceVars(tmpl.prompt, promptData);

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
  const tmpl = await loadPrompt('EmailCompletion');
  const promptData = buildPromptData(message, settings);
  const completionInstructions = replaceVars(tmpl.instructions, promptData);
  const completionPrompt = replaceVars(tmpl.prompt, promptData);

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
  const tmpl = await loadPrompt('AnalyzeDraft');
  const promptData = buildPromptData(message, settings);
  const analysisInstructions = replaceVars(tmpl.instructions, promptData);
  const analysisPrompt = replaceVars(tmpl.prompt, promptData);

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
  const tmpl = await loadPrompt('ImproveWriting');
  const promptData = buildPromptData(message, settings);
  const improvementInstructions = replaceVars(tmpl.instructions, promptData);
  const improvementPrompt = replaceVars(tmpl.prompt, promptData);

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
  const tmpl = await loadPrompt('AdjustTone');
  const promptData = buildPromptData(message, settings);
  const toneInstructions = replaceVars(tmpl.instructions, promptData);
  const tonePrompt = replaceVars(tmpl.prompt, promptData);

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
    const models = await aiService.getAIModels(provider, apiKey, customUrl);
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
  const sanitizedSettings = sanitizeSettings(newSettings);
  await browser.storage.sync.set(sanitizedSettings);

  const connectionSettings = ['aiProvider', 'apiKey', 'model', 'customUrl'];
  const shouldResetConnection = connectionSettings.some((key) => key in sanitizedSettings);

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

  const settings = {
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

  return sanitizeSettings(settings);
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
}

console.log('Thunderbird AI Assistant background script loaded ');
