import '@testing-library/jest-dom';

// Mock chrome API for tests
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn()
    }
  },
  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn()
  },
  storage: {
    session: {
      get: jest.fn(),
      set: jest.fn(),
      clear: jest.fn()
    }
  }
} as any;

// Mock DOMPurify
jest.mock('dompurify', () => ({
  default: {
    sanitize: jest.fn((text) => {
      if (typeof text !== 'string') return text;
      // Remove <script>...</script> and all HTML tags
      return text.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
                 .replace(/<[^>]+>/g, '');
    }),
    setConfig: jest.fn()
  }
})); 