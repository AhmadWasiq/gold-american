// Simple loader for the Agents SDK
// This will attempt to load from CDN or use a bundled version

export async function loadAgentsSDK() {
    try {
        // Try to load from CDN
        const module = await import('https://cdn.jsdelivr.net/npm/@openai/agents@latest/dist/realtime/index.js');
        return module;
    } catch (error) {
        console.error('Failed to load from CDN, trying alternative...', error);
        // Fallback: try to load from local server if we bundle it
        try {
            const module = await import('/agents-bundle.js');
            return module;
        } catch (e) {
            throw new Error('Could not load Agents SDK. Please ensure dependencies are installed.');
        }
    }
}


