// Thunderbird AI Assistant - Compose Window Content Script
// Integrates AI assistance into the email compose window

const OUTPUT_FORMAT_HTML = 'FULL HTML email—use <br> for line breaks, <b> for bold if needed, but keep simple.';
const OUTPUT_FORMAT_PLAIN_TEXT = 'PLAIN TEXT only—no HTML tags, <br>, or markup. Use line breaks for paragraphs.';

class ComposeAIAssistant {
  constructor() {
    this.isInitialized = false;
    this.currentTab = null;
    this.debounceTimer = null;
    this.init();
  }

  async init() {
    if (this.isInitialized) return;

    try {
      await this.waitForComposeWindow();
      this.setupEventListeners();
      this.isInitialized = true;
      console.log('AI Compose Assistant initialized ');
    } catch (error) {
      console.error('Failed to initialize AI Compose Assistant:', error);
    }
  }

  async waitForComposeWindow() {
    // Wait for the compose window to be fully loaded
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const editor = document.querySelector('#content-frame, .compose-body, #messageEditor');
        if (editor) {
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

  setupEventListeners() {
    // Monitor text changes for smart suggestions
    this.setupTextMonitoring();
  }

  setupTextMonitoring() {
    const editor = this.getEditor();
    if (editor) {
      // Monitor for text changes
      const observer = new MutationObserver(() => {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.checkForSmartSuggestions();
        }, 1000);
      });

      observer.observe(editor, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  }

  getEditor() {
    // Try different selectors for the compose editor
    return document.querySelector('#content-frame, .compose-body, #messageEditor, [contenteditable="true"]');
  }

  /**
   * Extract data from compose page
   * @returns compose page details
   */
  async getComposeDetails() {
    try {
      const response = await browser.runtime.sendMessage({ action: 'getComposeDetails' });
      if (response && !response.error) {
        return response;
      }
    } catch (error) {
      console.error('Failed to get compose details:', error);
    }
    return { subject: '', body: '', to: '' };
  }

  getEmailContent() {
    const editor = this.getEditor();
    if (editor) {
      return editor.innerText || editor.textContent || '';
    }
    return '';
  }

  getSubject() {
    const subjectField = document.querySelector('#msgSubject, input[type="text"][placeholder*="Subject"]');
    return subjectField ? subjectField.value : '';
  }

  getRecipients() {
    const toField = document.querySelector('#addressCol2#1, .address-input[to]');
    return toField ? toField.value : '';
  }

  async analyzeDraft(language) {
    this.showStatus('Analyzing draft...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;
      const subject = details.subject;

      if (!content.trim()) {
        this.showStatus('No content to analyze', 'error');
        return { error: 'No content to analyze' };
      }

      // Use Manifest V2 messaging
      const response = await browser.runtime.sendMessage({
        action: 'analyzeEmail',
        email: {
          from: 'me',
          to: details.to,
          subject: subject,
          body: content,
        },
        language,
      });
      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
        return { error: response.error };
      } else {
        this.showAnalysis(response.analysis);
        this.showStatus('Analysis complete', 'success');
        const analysisData = typeof response.analysis === 'string' ? JSON.parse(response.analysis) : response.analysis;
        return { analysis: analysisData };
      }
    } catch (error) {
      this.showStatus(`Analysis failed: ${error.message}`, 'error');
      return { error: error.message };
    }
  }

  async completeEmail(language) {
    this.showStatus('Generating completion...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;

      if (!content.trim()) {
        this.showStatus('No content to complete', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'completeEmail',
        partialContent: content,
        context: 'Professional email composition',
        language,
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.showSuggestion(response.completion);
        this.showStatus('Completion ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Completion failed: ${error.message}`, 'error');
    }
  }

  async improveWriting(language) {
    this.showStatus('Improving writing...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;

      if (!content.trim()) {
        this.showStatus('No content to improve', 'error');
        return;
      }

      const stopIndex = content.indexOf('##@@##');
      const hasSeparator = stopIndex !== -1;
      const schematicResponse = hasSeparator ? content.substring(0, stopIndex).trim() : undefined;
      const emailBody = hasSeparator ? content.substring(stopIndex + '##@@##'.length).trim() : content;

      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: {
          from: 'me',
          to: details.to,
          subject: details.subject,
          body: emailBody,
        },
        ...(hasSeparator && { schematicResponse }),
        intent: 'Improve the writing quality, clarity, and professionalism of this email',
        outputFormat: details.isPlainText ? OUTPUT_FORMAT_PLAIN_TEXT : OUTPUT_FORMAT_HTML,
        language,
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        if (hasSeparator) {
          if (details.isPlainText) {
            document.body.innerText = document.body.innerText.replace('##@@##', '\n\n' + response.response + '\n\n');
          } else {
            document.body.innerHTML = document.body.innerHTML.replace('##@@##', '<p>' + response.response + '</p>');
          }
        } else {
          if (details.isPlainText) {
            document.body.innerText = response.response + '\n\n' + document.body.innerText;
          } else {
            document.body.innerHTML = response.response + '<br><br>' + document.body.innerHTML;
          }
        }
        this.showStatus('Improvement ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Improvement failed: ${error.message}`, 'error');
    }
  }

  async adjustTone(language) {
    this.showStatus('Adjusting tone...', 'loading');

    try {
      const details = await this.getComposeDetails();
      const content = details.body;

      if (!content.trim()) {
        this.showStatus('No content to adjust', 'error');
        return;
      }

      const response = await browser.runtime.sendMessage({
        action: 'generateResponse',
        email: {
          from: 'me',
          to: details.to,
          subject: details.subject,
          body: content,
        },
        intent: 'Adjust the tone to be more professional and appropriate for business communication',
        language,
      });

      if (response.error) {
        this.showStatus(`Error: ${response.error}`, 'error');
      } else {
        this.showSuggestion(response.response);
        this.showStatus('Tone adjustment ready', 'success');
      }
    } catch (error) {
      this.showStatus(`Tone adjustment failed: ${error.message}`, 'error');
    }
  }

  async checkForSmartSuggestions() {
    try {
      const settings = await this.getSettings();
      if (!settings.smartCompose) return;

      const content = this.getEmailContent();
      const lastSentence = this.getLastIncompleteSentence(content);

      if (lastSentence && lastSentence.length > 10) {
        // Could implement smart completion suggestions here
        // For now, we'll skip auto-suggestions to avoid being intrusive
      }
    } catch (error) {
      console.error('Smart suggestions error:', error);
    }
  }

  getLastIncompleteSentence(text) {
    const sentences = text.split(/[.!?]+/);
    return sentences[sentences.length - 1].trim();
  }

  showAnalysis(analysis) {
    // No-op: floating panel has been removed
  }

  showSuggestion(suggestion) {
    // No-op: floating panel has been removed
  }

  showStatus(message, type = 'info') {
    // No-op: floating panel has been removed
  }

  async getSettings() {
    return new Promise((resolve) => {
      browser.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        resolve(response.settings || {});
      });
    });
  }
}

// Initialize the AI assistant when the page loads (Manifest V2 compatible)
let composeAIAssistant;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    composeAIAssistant = new ComposeAIAssistant();
  });
} else {
  composeAIAssistant = new ComposeAIAssistant();
}

/**
 * Listen for messages from the background script
 * @param {Object} message message received
 * @param {Object} sender sender of the message
 * @param {Function} sendResponse function to send a response back
 */
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (!composeAIAssistant || !composeAIAssistant.isInitialized) {
      console.log('Error: ComposeAIAssistant not initialized yet');
      sendResponse({ error: 'ComposeAIAssistant not initialized yet' });
      return;
    }
    try {
      switch (message.action) {
        case 'analyzeDraft': {
          const result = await composeAIAssistant.analyzeDraft(message.language);
          sendResponse(result || { success: true });
          break;
        }
        case 'completeEmail': {
          await composeAIAssistant.completeEmail(message.language);
          sendResponse({ success: true });
          break;
        }
        case 'improveWriting': {
          await composeAIAssistant.improveWriting(message.language);
          sendResponse({ success: true });
          break;
        }
        case 'adjustTone': {
          await composeAIAssistant.adjustTone(message.language);
          sendResponse({ success: true });
          break;
        }
        default:
          sendResponse({ error: 'Unknown action: ' + message.action });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ error: error?.message ?? String(error) });
    }
  })();
  // keep message channel open for async response
  return true;
});
