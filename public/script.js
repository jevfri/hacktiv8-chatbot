const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const submitButton = form.querySelector('button[type="submit"]');

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 800;
let conversation = [];

form.addEventListener('submit', async function (event) {
  event.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });
  input.value = '';
  input.focus();

  const thinkingMessage = appendMessage('bot', 'Thinking...');
  setLoadingState(true);

  try {
    let result = '';

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ conversation })
        });

        if (!response.ok) {
          throw new Error('Failed to get response from server.');
        }

        const data = await response.json();
        result = data && typeof data.result === 'string' ? data.result.trim() : '';

        if (!result) {
          throw new Error('Sorry, no response received.');
        }

        break;
      } catch (error) {
        if (attempt === MAX_RETRIES) {
          throw error;
        }

        updateMessage(thinkingMessage, `Retrying... (${attempt}/${MAX_RETRIES})`);
        await delay(RETRY_DELAY_MS);
      }
    }

    conversation.push({ role: 'model', text: result });
    updateMessage(thinkingMessage, result);
  } catch (error) {
    const fallbackMessage = error.message === 'Sorry, no response received.'
      ? 'Sorry, no response received.'
      : 'Failed to get response from server.';

    updateMessage(thinkingMessage, fallbackMessage);
  } finally {
    setLoadingState(false);
  }
});

function appendMessage(sender, text) {
  const message = document.createElement('div');
  message.className = `message ${sender}`;

  const senderTag = document.createElement('div');
  senderTag.className = 'sender-tag';
  senderTag.textContent = sender === 'bot' ? 'Neon AI' : 'You';

  const content = document.createElement('div');
  content.className = 'message-content';
  content.textContent = sender === 'bot' ? formatBotText(text) : text;

  message.appendChild(senderTag);
  message.appendChild(content);
  chatBox.appendChild(message);
  chatBox.scrollTop = chatBox.scrollHeight;
  return message;
}

function updateMessage(element, text) {
  const content = element.querySelector('.message-content');
  if (content) {
    content.textContent = formatBotText(text);
  }
  chatBox.scrollTop = chatBox.scrollHeight;
}

function formatBotText(text) {
  return String(text)
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^([-*])\s+/gm, '• ')
    .replace(/^(\d+)\.\s+/gm, '$1) ')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/>\s?/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function setLoadingState(isLoading) {
  input.disabled = isLoading;
  submitButton.disabled = isLoading;
  submitButton.textContent = isLoading ? 'Sending...' : 'Send';
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
