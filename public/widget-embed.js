/**
 * Gold American Voice Widget - WordPress Integration Script
 * Version: 2.0.0
 * 
 * Easy integration for WordPress websites
 * Usage: Add this script to your WordPress site and call GoldAmericanWidget.init()
 */

(function() {
    'use strict';
    
    window.GoldAmericanWidget = {
        // Configuration
        config: {
            widgetUrl: 'https://your-domain.com/widget.html', // Update this to your actual domain
            position: 'bottom-right', // Options: 'bottom-right', 'bottom-left', 'top-right', 'top-left'
            offset: { x: 20, y: 20 }, // Distance from edges
            zIndex: 999999,
            autoInit: true
        },

        // Widget state
        widget: null,
        iframe: null,
        isExpanded: false,
        
        // Initialize the widget
        init: function(customConfig = {}) {
            // Merge custom config
            this.config = { ...this.config, ...customConfig };
            
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.createWidget());
            } else {
                this.createWidget();
            }
        },

        // Create the widget container and iframe
        createWidget: function() {
            // Create widget container
            this.widget = document.createElement('div');
            this.widget.id = 'gold-american-widget';
            this.widget.style.cssText = `
                position: fixed;
                z-index: ${this.config.zIndex};
                transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
                pointer-events: none;
            `;
            
            // Set initial position
            this.setPosition(false);
            
            // Create iframe
            this.iframe = document.createElement('iframe');
            this.iframe.src = this.config.widgetUrl;
            this.iframe.style.cssText = `
                border: none;
                border-radius: 50%;
                width: 60px;
                height: 60px;
                transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
                pointer-events: all;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            `;
            
            this.widget.appendChild(this.iframe);
            document.body.appendChild(this.widget);
            
            // Listen for messages from widget
            window.addEventListener('message', (event) => this.handleWidgetMessage(event));
            
            console.log('Gold American Widget initialized');
        },

        // Handle messages from the widget iframe
        handleWidgetMessage: function(event) {
            // Verify origin (add your domain here for security)
            // if (event.origin !== 'https://your-domain.com') return;
            
            const { type, data } = event.data;
            
            switch (type) {
                case 'widget-expanded':
                    this.handleExpansion(data.expanded, data.size);
                    break;
                case 'voice-agent-status':
                    this.handleVoiceStatus(data.status);
                    break;
                default:
                    console.log('Widget message:', event.data);
            }
        },

        // Handle widget expansion/collapse
        handleExpansion: function(expanded, size) {
            this.isExpanded = expanded;
            
            if (expanded) {
                // Expand to full screen
                this.widget.style.cssText += `
                    top: 0 !important;
                    left: 0 !important;
                    right: 0 !important;
                    bottom: 0 !important;
                    width: 100vw !important;
                    height: 100vh !important;
                `;
                
                this.iframe.style.cssText += `
                    width: 100% !important;
                    height: 100% !important;
                    border-radius: 0 !important;
                `;
                
                // Prevent body scrolling
                document.body.style.overflow = 'hidden';
                
            } else {
                // Collapse to small button
                this.setPosition(false);
                
                this.iframe.style.cssText = `
                    border: none;
                    border-radius: 50%;
                    width: 60px;
                    height: 60px;
                    transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
                    pointer-events: all;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
                `;
                
                // Restore body scrolling
                document.body.style.overflow = '';
            }
        },

        // Handle voice agent status updates
        handleVoiceStatus: function(status) {
            console.log('Voice Agent Status:', status);
            
            // You can add custom logic here, e.g.:
            // - Show notifications
            // - Update page elements
            // - Track analytics
            
            // Example: Fire custom event for other scripts to listen to
            const customEvent = new CustomEvent('goldAmericanVoiceStatus', {
                detail: { status }
            });
            document.dispatchEvent(customEvent);
        },

        // Set widget position based on config
        setPosition: function(expanded) {
            const { position, offset } = this.config;
            
            if (expanded) return; // Don't change position when expanded
            
            this.widget.style.width = '60px';
            this.widget.style.height = '60px';
            
            // Reset all positions
            this.widget.style.top = 'auto';
            this.widget.style.left = 'auto';
            this.widget.style.right = 'auto';
            this.widget.style.bottom = 'auto';
            
            switch (position) {
                case 'bottom-right':
                    this.widget.style.bottom = `${offset.y}px`;
                    this.widget.style.right = `${offset.x}px`;
                    break;
                case 'bottom-left':
                    this.widget.style.bottom = `${offset.y}px`;
                    this.widget.style.left = `${offset.x}px`;
                    break;
                case 'top-right':
                    this.widget.style.top = `${offset.y}px`;
                    this.widget.style.right = `${offset.x}px`;
                    break;
                case 'top-left':
                    this.widget.style.top = `${offset.y}px`;
                    this.widget.style.left = `${offset.x}px`;
                    break;
            }
        },

        // Public methods for external control
        show: function() {
            if (this.widget) {
                this.widget.style.display = 'block';
            }
        },

        hide: function() {
            if (this.widget) {
                this.widget.style.display = 'none';
            }
        },

        destroy: function() {
            if (this.widget) {
                this.widget.remove();
                this.widget = null;
                this.iframe = null;
                document.body.style.overflow = '';
            }
        },

        // Update configuration
        updateConfig: function(newConfig) {
            this.config = { ...this.config, ...newConfig };
            if (this.widget && !this.isExpanded) {
                this.setPosition(false);
            }
        }
    };

    // Auto-initialize if enabled
    if (window.GoldAmericanWidget.config.autoInit) {
        window.GoldAmericanWidget.init();
    }

})();