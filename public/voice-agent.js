// Voice Agent Client using WebRTC
// Based on OpenAI Realtime API documentation

export class VoiceAgentClient {
    constructor() {
        this.pc = null;
        this.clientSecret = null;
        this.audioElement = null;
        this.mediaStream = null;
        this.ws = null;
        this.model = "gpt-realtime-mini-2025-12-15";
        this.onStatusUpdate = null;
        this.onTranscript = null;
        this.onError = null;
        this.isConnecting = false;
        this.isConnected = false;
        this.dataChannel = null;
    }

    async connect(clientSecret) {
        // Prevent multiple simultaneous connections
        if (this.isConnecting || this.isConnected) {
            console.warn('Already connecting or connected');
            return;
        }

        this.isConnecting = true;
        this.clientSecret = clientSecret;

        try {
            // Request microphone access
            this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.onStatusUpdate?.('Microphone access granted');

            // Set up WebRTC with proper configuration
            this.pc = new RTCPeerConnection({
                iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });

            // Create a data channel for additional control
            this.dataChannel = this.pc.createDataChannel('oai-events');

            this.dataChannel.addEventListener('message', (e) => {
                try {
                    const data = JSON.parse(e.data);
                    this.handleEvent(data);
                } catch (error) {
                    console.error('Error parsing data channel message:', error);
                }
            });

            // Add audio tracks
            this.mediaStream.getTracks().forEach(track => {
                this.pc.addTrack(track, this.mediaStream);
            });

            // Handle incoming audio
            this.pc.ontrack = (event) => {
                console.log('Received audio track');
                if (!this.audioElement) {
                    this.audioElement = new Audio();
                    this.audioElement.autoplay = true;
                }
                this.audioElement.srcObject = event.streams[0];
            };

            // Handle connection state changes
            this.pc.onconnectionstatechange = () => {
                console.log('Connection state:', this.pc.connectionState);
                if (this.pc.connectionState === 'failed' || this.pc.connectionState === 'disconnected') {
                    this.onError?.('Connection lost');
                    this.cleanup();
                }
            };

            // Create offer
            const offer = await this.pc.createOffer();
            await this.pc.setLocalDescription(offer);

            this.onStatusUpdate?.('Connecting to OpenAI...');

            // Send SDP to OpenAI
            const sdpResponse = await fetch('https://api.openai.com/v1/realtime/calls', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${this.clientSecret}`,
                    'Content-Type': 'application/sdp'
                },
                body: this.pc.localDescription.sdp
            });

            if (!sdpResponse.ok) {
                const errorText = await sdpResponse.text();
                throw new Error(`SDP exchange failed: ${sdpResponse.status} - ${errorText}`);
            }

            const answerSdp = await sdpResponse.text();
            await this.pc.setRemoteDescription({
                type: 'answer',
                sdp: answerSdp
            });

            this.isConnecting = false;
            this.isConnected = true;
            this.onStatusUpdate?.('Ready to talk!');

        } catch (error) {
            console.error('Connection error:', error);
            this.isConnecting = false;
            this.isConnected = false;
            this.onError?.(error.message);
            await this.cleanup();
            throw error;
        }
    }

    handleEvent(event) {
        console.log('Received event:', event.type);
        switch (event.type) {
            case 'session.created':
                this.onStatusUpdate?.('Ready to talk!');
                break;
            case 'conversation.item.created':
                if (event.item?.type === 'message' && event.item?.role === 'assistant') {
                    // Assistant started responding
                }
                break;
            case 'response.audio_transcript.delta':
                this.onTranscript?.(event.delta, 'assistant');
                break;
            case 'conversation.item.input_audio_transcription.completed':
                this.onTranscript?.(event.transcript, 'user');
                break;
            case 'input_audio_buffer.speech_started':
                this.onTranscript?.('🎤 Listening...', 'user');
                break;
            case 'response.function_call_arguments.done':
                // Intermediate event (arguments fully received)
                break;
            case 'response.output_item.done':
                // Check if this item is a function call
                const item = event.item;
                if (item?.type === 'function_call') {
                    if (this.onToolCall) {
                        this.onToolCall(item).then(result => {
                            // Send the tool output back to the model
                            const toolOutputEvent = {
                                type: 'conversation.item.create',
                                item: {
                                    type: 'function_call_output',
                                    call_id: item.call_id,
                                    output: result,
                                }
                            };
                            this.dataChannel.send(JSON.stringify(toolOutputEvent));

                            // Trigger another response from the model
                            this.dataChannel.send(JSON.stringify({ type: 'response.create' }));
                        });
                    }
                }
                break;
            case 'error':
                console.error('OpenAI error:', event.error);
                this.onError?.(event.error?.message || 'Unknown error');
                break;
        }
    }

    async cleanup() {
        console.log('Cleaning up connection...');

        // Stop all event handlers to prevent them from firing during cleanup
        if (this.pc) {
            this.pc.ontrack = null;
            this.pc.onconnectionstatechange = null;
        }

        // Close data channel
        if (this.dataChannel) {
            try {
                this.dataChannel.close();
            } catch (e) {
                console.error('Error closing data channel:', e);
            }
            this.dataChannel = null;
        }

        // Close WebSocket if exists
        if (this.ws) {
            try {
                this.ws.onclose = null;
                this.ws.onerror = null;
                this.ws.onmessage = null;
                this.ws.close();
            } catch (e) {
                console.error('Error closing WebSocket:', e);
            }
            this.ws = null;
        }

        // Close peer connection
        if (this.pc) {
            try {
                this.pc.close();
            } catch (e) {
                console.error('Error closing peer connection:', e);
            }
            this.pc = null;
        }

        // Stop all media tracks
        if (this.mediaStream) {
            try {
                this.mediaStream.getTracks().forEach(track => {
                    track.stop();
                    console.log('Stopped track:', track.kind);
                });
            } catch (e) {
                console.error('Error stopping media tracks:', e);
            }
            this.mediaStream = null;
        }

        // Stop audio playback
        if (this.audioElement) {
            try {
                this.audioElement.pause();
                this.audioElement.srcObject = null;
                this.audioElement = null;
            } catch (e) {
                console.error('Error stopping audio:', e);
            }
        }

        this.isConnected = false;
        this.isConnecting = false;
        this.clientSecret = null;
    }

    async disconnect() {
        console.log('Disconnecting...');
        await this.cleanup();
        this.onStatusUpdate?.('Disconnected');
    }
}


