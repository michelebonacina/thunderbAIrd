// Thunderbird AI Assistant - Background Script (Manifest V2)
// Handles AI API communication and extension management

class AIService {
  constructor() {
    this.providers = {
      ollama: {
        url: 'http://localhost:11434/api/generate',
        headers: (apiKey) => ({
          'Content-Type': 'application/json',
        }),
      },
      openai: {
        url: 'https://api.openai.com/v1/chat/completions',
        headers: (apiKey) => ({
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        }),
      },
      anthropic: {
        url: 'https://api.anthropic.com/v1/messages',
        headers: (apiKey) => ({
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
        }),
      },
      google: {
        url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
        headers: (apiKey) => ({
          'Content-Type': 'application/json',
        }),
      },
    };
  }

  async callAI(provider, prompt, apiKey, options = {}) {
    try {
      const config = this.providers[provider];
      if (!config) {
        throw new Error(`Unsupported AI provider: ${provider}`);
      }

      let requestBody;

      if (provider === 'ollama') {
        requestBody = {
          model: options.model || 'llama2',
          prompt: prompt,
          stream: false,
          options: {
            temperature: options.temperature || 0.7,
            num_predict: options.maxTokens || 500,
          },
        };
      } else if (provider === 'openai') {
        requestBody = {
          model: options.model || 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: options.maxTokens || 500,
          temperature: options.temperature || 0.7,
        };
      } else if (provider === 'anthropic') {
        requestBody = {
          model: options.model || 'claude-3-sonnet-20240229',
          max_tokens: options.maxTokens || 500,
          messages: [{ role: 'user', content: prompt }],
        };
      } else if (provider === 'google') {
        requestBody = {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: options.maxTokens || 500,
            temperature: options.temperature || 0.7,
          },
        };
      }

      const url = provider === 'google' ? `${config.url}?key=${apiKey}` : config.url;

      const response = await fetch(url, {
        method: 'POST',
        headers: config.headers(apiKey),
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`AI API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Extract response text based on provider
      let responseText;
      if (provider === 'ollama') {
        responseText = data.response || '';
      } else if (provider === 'openai') {
        responseText = data.choices[0]?.message?.content || '';
      } else if (provider === 'anthropic') {
        responseText = data.content[0]?.text || '';
      } else if (provider === 'google') {
        responseText = data.candidates[0]?.content?.parts[0]?.text || '';
      }

      return responseText;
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
      model: 'gpt-3.5-turbo',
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
          await handleGetMessageInfo(message, sendResponse);
          break;

        case 'analyzeEmail':
          await handleEmailAnalysis(message, sendResponse);
          break;

        case 'generateResponse':
          await handleResponseGeneration(message, sendResponse);
          break;

        case 'completeEmail':
          await handleEmailCompletion(message, sendResponse);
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

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      sendResponse({ error: error.message });
    }
  })();

  return true; // Keep message channel open for async response
});

async function handleGetMessageInfo(message, sendResponse) {
  const mailMessage = await messenger.messageDisplay.getDisplayedMessage();
  if (!mailMessage) {
    sendResponse({ error: 'No message displayed' });
    return;
  }
  sendResponse({ message: mailMessage });
}

// Email analysis handler
async function handleEmailAnalysis(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }

  const analysisPrompt = `
Analyze this email for:
1. Sentiment (positive, negative, neutral)
2. Urgency level (low, medium, high)
3. Key topics or action items
4. Suggested response type

Email content:
From: ${message.email.from}
Subject: ${message.email.subject}
Body: ${message.email.body}

Provide a concise analysis in JSON format:
{
  "sentiment": "...",
  "urgency": "...",
  "topics": ["..."],
  "actionItems": ["..."],
  "responseType": "..."
}
`;

  const analysis = await aiService.callAI(settings.aiProvider, analysisPrompt, settings.apiKey, {
    model: settings.model,
    maxTokens: 300,
    temperature: 0.3,
  });

  sendResponse({ analysis });
}

// Response generation handler
async function handleResponseGeneration(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }

  const responsePrompt = `
Generate a professional email response based on the original email and user's intent.

Original email:
From: ${message.email.from}
Subject: ${message.email.subject}
Body: ${message.email.body}

User's intent: ${message.intent || 'Respond professionally'}

Generate a response that is:
- Professional and courteous
- Appropriate in tone
- Clear and concise
- Addresses the main points

Response:
`;

  const response = await aiService.callAI(settings.aiProvider, responsePrompt, settings.apiKey, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
  });

  sendResponse({ response });
}

// Email completion handler
async function handleEmailCompletion(message, sendResponse) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not configured' });
    return;
  }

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

  const completion = await aiService.callAI(settings.aiProvider, completionPrompt, settings.apiKey, {
    model: settings.model,
    maxTokens: settings.maxTokens,
    temperature: settings.temperature,
  });

  sendResponse({ completion });
}

// Connection test handler
async function handleTestConnection(settings, sendResponse) {
  if (!settings.apiKey) {
    sendResponse({ error: 'API key not provided' });
    return;
  }

  try {
    const testPrompt = 'Hello, this is a connection test. Please respond with "Connection successful".';
    const response = await aiService.callAI(settings.aiProvider, testPrompt, settings.apiKey, {
      model: settings.model,
      maxTokens: 50,
      temperature: 0.1,
    });

    sendResponse({ success: true, response });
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
  sendResponse({ success: true });
}

// Utility function to get settings
async function getSettings() {
  const result = await browser.storage.sync.get(['aiProvider', 'apiKey', 'model', 'maxTokens', 'temperature', 'autoAnalyze', 'smartCompose']);

  return {
    aiProvider: result.aiProvider || 'openai',
    apiKey: result.apiKey || '',
    model: result.model || 'gpt-3.5-turbo',
    maxTokens: result.maxTokens || 500,
    temperature: result.temperature || 0.7,
    autoAnalyze: result.autoAnalyze !== false,
    smartCompose: result.smartCompose !== false,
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
}

console.log('Thunderbird AI Assistant background script loaded (Manifest V2)');
