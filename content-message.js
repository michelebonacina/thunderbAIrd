// Thunderbird AI Assistant - Message Display Content Script (Manifest V2)
// Integrates AI analysis into the email reading window

class MessageAIAssistant {
  constructor() {
    this.isInitialized = false;
    this.aiPanel = null;
    this.currentMessage = null;
    this.init();
  }

  async init() {
    if (this.isInitialized) return;
    
    try {
      await this.waitForMessageWindow();
      this.createAIInterface();
      this.setupEventListeners();
      this.extractMessageInfo();
      this.isInitialized = true;
      console.log('AI Message Assistant initialized (Manifest V2)');
    } catch (error) {
      console.error('Failed to initialize AI Message Assistant:', error);
    }
  }

  async waitForMessageWindow() {
    // Wait for the message window to be fully loaded
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const messageBody = document.querySelector('.message-body, .moz-text-html, #messageBody');
        if (messageBody) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
      
      // Timeout after 5 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
        resolve();
      }, 5000);
    });
  }

  createAIInterface() {
    // Create AI analysis panel
    this.aiPanel = document.createElement('div');
    this.aiPanel.id = 'ai-message-panel';
    this.aiPanel.innerHTML = `
      <div class="ai-header">
        <span>AI Analysis</span>
        <button id="message-ai-toggle" class="ai-toggle-btn">−</button>
      </div>
      <div class="ai-content">
        <div class="ai-actions">
          <button id="ai-analyze-message" class="ai-btn" title="Analyze this message">Analyze</button>
          <button id="ai-summarize" class="ai-btn" title="Summarize message">Summarize</button>
          <button id="ai-generate-reply" class="ai-btn" title="Generate reply">Reply</button>
          <button id="ai-extract-tasks" class="ai-btn" title="Extract tasks">Tasks</button>
        </div>
        <div id="message-analysis" class="message-analysis" style="display: none;">
          <div class="analysis-header">Analysis Results:</div>
          <div id="analysis-content"></div>
        </div>
        <div id="ai-message-status" class="ai-status"></div>
      </div>
    `;

    // Add panel to the page
    document.body.appendChild(this.aiPanel);

    // Position the AI panel
    this.positionAIPanel();
  }

  positionAIPanel() {
    const messageContainer = document.querySelector('.message-container, .message-display, #messagepane');
    if (messageContainer) {
      this.aiPanel.style.position = 'fixed';
      this.aiPanel.style.top = '10px';
      this.aiPanel.style.right = '10px';
      this.aiPanel.style.width = '280px';
      this.aiPanel.style.zIndex = '10000';
    } else {
      // Fallback positioning
      this.aiPanel.style.position = 'fixed';
      this.aiPanel.style.top = '10px';
      this.aiPanel.style.right = '10px';
      this.aiPanel.style.width = '280px';
      this.aiPanel.style.zIndex = '10000';
    }
  }

  setupEventListeners() {
    // AI Panel toggle
    const toggleBtn = document.getElementById('message-ai-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggleAIPanel());
    }

    // AI Action buttons
    document.getElementById('ai-analyze-message')?.addEventListener('click', () => this.analyzeMessage());
    document.getElementById('ai-summarize')?.addEventListener('click', () => this.summarizeMessage());
    document.getElementById('ai-generate-reply')?.addEventListener('click', () => this.generateReply());
    document.getElementById('ai-extract-tasks')?.addEventListener('click', () => this.extractTasks());
  }

  extractMessageInfo() {
    // Extract message information from the current display
    const fromElement = document.querySelector('.header-recipient-from, .email-from, [header="From"]');
    const subjectElement = document.querySelector('.header-subject, .email-subject, [header="Subject"]');
    const bodyElement = document.querySelector('.message-body, .moz-text-html, #messageBody');
    
    this.currentMessage = {
      from: fromElement ? fromElement.textContent.trim() : '',
      subject: subjectElement ? subjectElement.textContent.trim() : '',
      body: bodyElement ? bodyElement.textContent.trim() : ''
    };
  }

  toggleAIPanel() {
    const content = this.aiPanel.querySelector('.ai-content');
    const toggle = document.getElementById('message-ai-toggle');
    
    if (content.style.display === 'none') {
      content.style.display = 'block';
      toggle.textContent = '−';
    } else {
      content.style.display = 'none';
      toggle.textContent = '+';
    }
  }

  async analyzeMessage() {
    this.showStatus('Analyzing message...', 'loading');
    
    try {
      if (!this.currentMessage.body) {
        this.showStatus('No message content to analyze', 'error');
        return;
      }

      // Use Manifest V2 messaging
      const response = await chrome.runtime.sendMessage({
        action: 'analyzeEmail',
        email: this.currentMessage
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.displayAnalysis(response.analysis);
        this.showStatus('Analysis complete', 'success');
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
    }
  }

  async summarizeMessage() {
    this.showStatus('Summarizing message...', 'loading');
    
    try {
      if (!this.currentMessage.body) {
        this.showStatus('No message content to summarize', 'error');
        return;
      }

      const response = await chrome.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Create a concise summary of this email highlighting the main points and any action items'
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.displaySummary(response.response);
        this.showStatus('Summary ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Summarization failed: ${error.message}`, 'error');
    }
  }

  async generateReply() {
    this.showStatus('Generating reply...', 'loading');
    
    try {
      if (!this.currentMessage.body) {
        this.showStatus('No message content to reply to', 'error');
        return;
      }

      const response = await chrome.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Generate a professional and appropriate reply to this email'
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.displayReply(response.response);
        this.showStatus('Reply ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Reply generation failed: ${error.message}`, 'error');
    }
  }

  async extractTasks() {
    this.showStatus('Extracting tasks...', 'loading');
    
    try {
      if (!this.currentMessage.body) {
        this.showStatus('No message content to analyze', 'error');
        return;
      }

      const response = await chrome.runtime.sendMessage({
        action: 'generateResponse',
        email: this.currentMessage,
        intent: 'Extract all action items, tasks, deadlines, and commitments from this email. Format as a clear task list.'
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.displayTasks(response.response);
        this.showStatus('Tasks extracted', 'success');
      }
    } catch (error) {
      this.showStatus(`Task extraction failed: ${error.message}`, 'error');
    }
  }

  displayAnalysis(analysis) {
    try {
      const analysisData = typeof analysis === 'string' ? JSON.parse(analysis) : analysis;
      
      const analysisDiv = document.getElementById('message-analysis');
      const contentDiv = document.getElementById('analysis-content');
      
      contentDiv.innerHTML = `
        <div class="analysis-section">
          <h4>Sentiment Analysis</h4>
          <p><strong>Sentiment:</strong> <span class="sentiment-${analysisData.sentiment}">${analysisData.sentiment || 'N/A'}</span></p>
          <p><strong>Urgency:</strong> <span class="urgency-${analysisData.urgency}">${analysisData.urgency || 'N/A'}</span></p>
        </div>
        <div class="analysis-section">
          <h4>Content Analysis</h4>
          <p><strong>Topics:</strong> ${analysisData.topics?.join(', ') || 'N/A'}</p>
          <p><strong>Response Type:</strong> ${analysisData.responseType || 'N/A'}</p>
        </div>
        <div class="analysis-section">
          <h4>Action Items</h4>
          <ul>
            ${(analysisData.actionItems || []).map(item => `<li>${item}</li>`).join('')}
          </ul>
        </div>
      `;
      
      analysisDiv.style.display = 'block';
    } catch (error) {
      console.error('Error displaying analysis:', error);
      this.showStatus('Error displaying analysis', 'error');
    }
  }

  displaySummary(summary) {
    const analysisDiv = document.getElementById('message-analysis');
    const contentDiv = document.getElementById('analysis-content');
    
    contentDiv.innerHTML = `
      <div class="analysis-section">
        <h4>Message Summary</h4>
        <div class="summary-text">${summary}</div>
      </div>
    `;
    
    analysisDiv.style.display = 'block';
  }

  displayReply(reply) {
    const analysisDiv = document.getElementById('message-analysis');
    const contentDiv = document.getElementById('analysis-content');
    
    contentDiv.innerHTML = `
      <div class="analysis-section">
        <h4>Suggested Reply</h4>
        <div class="reply-text">${reply}</div>
        <div class="reply-actions">
          <button id="use-reply" class="ai-btn small">Use This Reply</button>
          <button id="copy-reply" class="ai-btn small">Copy to Clipboard</button>
        </div>
      </div>
    `;
    
    // Add event listeners for reply actions
    document.getElementById('use-reply')?.addEventListener('click', () => this.useReply(reply));
    document.getElementById('copy-reply')?.addEventListener('click', () => this.copyToClipboard(reply));
    
    analysisDiv.style.display = 'block';
  }

  displayTasks(tasks) {
    const analysisDiv = document.getElementById('message-analysis');
    const contentDiv = document.getElementById('analysis-content');
    
    contentDiv.innerHTML = `
      <div class="analysis-section">
        <h4>Extracted Tasks</h4>
        <div class="tasks-list">${tasks}</div>
        <div class="task-actions">
          <button id="copy-tasks" class="ai-btn small">Copy Tasks</button>
        </div>
      </div>
    `;
    
    // Add event listener for copy action
    document.getElementById('copy-tasks')?.addEventListener('click', () => this.copyToClipboard(tasks));
    
    analysisDiv.style.display = 'block';
  }

  async useReply(reply) {
    try {
      // Try to open a compose window with the reply (Manifest V2 compatible)
      if (typeof browser !== 'undefined' && browser.compose) {
        await browser.compose.beginNew({
          to: this.currentMessage.from.match(/<(.+)>/)?.[1] || this.currentMessage.from,
          subject: `Re: ${this.currentMessage.subject}`,
          body: reply
        });
      } else {
        // Fallback for older Thunderbird versions
        this.copyToClipboard(reply);
        this.showStatus('Reply copied to clipboard (manual compose required)', 'info');
        return;
      }
      this.showStatus('Reply opened in compose window', 'success');
    } catch (error) {
      console.error('Failed to open compose window:', error);
      this.copyToClipboard(reply);
      this.showStatus('Reply copied to clipboard (manual compose required)', 'info');
    }
  }

  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.showStatus('Copied to clipboard', 'success');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      this.showStatus('Failed to copy', 'error');
    }
  }

  showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('ai-message-status');
    statusDiv.textContent = message;
    statusDiv.className = `ai-status ${type}`;
    
    // Clear status after 3 seconds
    setTimeout(() => {
      if (statusDiv.textContent === message) {
        statusDiv.textContent = '';
        statusDiv.className = 'ai-status';
      }
    }, 3000);
  }
}

// Initialize the AI assistant when the page loads (Manifest V2 compatible)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new MessageAIAssistant();
  });
} else {
  new MessageAIAssistant();
}
