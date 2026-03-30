# Gold American Voice Widget - Integration Guide

## Overview

The enhanced Gold American Voice Widget provides a complete voice-interactive jewelry shopping experience that can be embedded into any website, especially WordPress sites. The widget starts as a small call button and expands to show products when voice interaction begins.

## Features

✅ **Expandable Interface**: Small button (60px) → Full-screen product display  
✅ **Voice Interaction**: Real-time voice agent powered by OpenAI  
✅ **Product Search**: Voice-activated product browsing with images  
✅ **WordPress Ready**: Easy integration script provided  
✅ **Responsive Design**: Works on desktop and mobile  
✅ **Cross-Origin Safe**: Secure iframe-based implementation  

## Quick Start

### Method 1: Direct Integration

Add this to your HTML page:

```html
<!-- Include the widget integration script -->
<script src="https://your-domain.com/widget-embed.js"></script>

<script>
// Initialize with custom settings
GoldAmericanWidget.init({
    widgetUrl: 'https://your-domain.com/widget.html',
    position: 'bottom-right',
    offset: { x: 20, y: 20 }
});
</script>
```

### Method 2: WordPress Integration

1. **Upload Files**: Upload `widget-embed.js` to your WordPress theme or hosting
2. **Add to Theme**: Add this to your theme's `functions.php`:

```php
function add_gold_american_widget() {
    ?>
    <script src="<?php echo get_template_directory_uri(); ?>/widget-embed.js"></script>
    <script>
        GoldAmericanWidget.init({
            widgetUrl: 'https://your-voice-agent-domain.com/widget.html',
            position: 'bottom-right'
        });
    </script>
    <?php
}
add_action('wp_footer', 'add_gold_american_widget');
```

### Method 3: WordPress Plugin (Recommended)

Create a simple plugin file `gold-american-widget.php`:

```php
<?php
/**
 * Plugin Name: Gold American Voice Widget
 * Description: Add voice-powered jewelry shopping widget
 * Version: 2.0.0
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class GoldAmericanWidget {
    
    public function __construct() {
        add_action('wp_footer', array($this, 'add_widget_script'));
        add_action('admin_menu', array($this, 'admin_menu'));
    }
    
    public function add_widget_script() {
        $widget_url = get_option('ga_widget_url', 'https://your-domain.com/widget.html');
        $position = get_option('ga_widget_position', 'bottom-right');
        ?>
        <script>
        (function() {
            // Insert widget-embed.js content here
            // ... (copy the content from widget-embed.js)
        })();
        
        GoldAmericanWidget.init({
            widgetUrl: '<?php echo esc_js($widget_url); ?>',
            position: '<?php echo esc_js($position); ?>'
        });
        </script>
        <?php
    }
    
    public function admin_menu() {
        add_options_page(
            'Gold American Widget',
            'Voice Widget',
            'manage_options',
            'gold-american-widget',
            array($this, 'admin_page')
        );
    }
    
    public function admin_page() {
        if (isset($_POST['submit'])) {
            update_option('ga_widget_url', sanitize_url($_POST['widget_url']));
            update_option('ga_widget_position', sanitize_text_field($_POST['position']));
            echo '<div class="notice notice-success"><p>Settings saved!</p></div>';
        }
        
        $widget_url = get_option('ga_widget_url', '');
        $position = get_option('ga_widget_position', 'bottom-right');
        ?>
        <div class="wrap">
            <h1>Gold American Voice Widget Settings</h1>
            <form method="post">
                <table class="form-table">
                    <tr>
                        <th>Widget URL</th>
                        <td><input type="url" name="widget_url" value="<?php echo esc_attr($widget_url); ?>" class="regular-text" /></td>
                    </tr>
                    <tr>
                        <th>Position</th>
                        <td>
                            <select name="position">
                                <option value="bottom-right" <?php selected($position, 'bottom-right'); ?>>Bottom Right</option>
                                <option value="bottom-left" <?php selected($position, 'bottom-left'); ?>>Bottom Left</option>
                                <option value="top-right" <?php selected($position, 'top-right'); ?>>Top Right</option>
                                <option value="top-left" <?php selected($position, 'top-left'); ?>>Top Left</option>
                            </select>
                        </td>
                    </tr>
                </table>
                <?php submit_button(); ?>
            </form>
        </div>
        <?php
    }
}

new GoldAmericanWidget();
```

## Configuration Options

```javascript
GoldAmericanWidget.init({
    // Your widget URL (REQUIRED)
    widgetUrl: 'https://your-domain.com/widget.html',
    
    // Position on page
    position: 'bottom-right', // 'bottom-right', 'bottom-left', 'top-right', 'top-left'
    
    // Offset from edges
    offset: { x: 20, y: 20 },
    
    // Z-index (ensure it's above other elements)
    zIndex: 999999,
    
    // Auto-initialize on page load
    autoInit: true
});
```

## Widget Behavior

### 1. Initial State (Collapsed)
- Small 60px circular call button
- Positioned in corner of page
- Gold gradient with subtle shadow
- Shows status tooltip on hover

### 2. Voice Interaction
- Click button to connect voice agent
- Button shows connecting animation
- Expands to full-screen overlay when connected
- Voice agent responds to jewelry inquiries

### 3. Product Display
- When user asks about products, widget shows grid
- Displays product images, names, and prices
- Responsive grid layout (2-4 columns based on screen)
- Products load from WooCommerce API

### 4. Collapse
- Click close button or disconnect to collapse
- Returns to small button state
- Restores page scrolling

## Events & Callbacks

Listen for widget events:

```javascript
// Voice status updates
document.addEventListener('goldAmericanVoiceStatus', function(event) {
    console.log('Voice status:', event.detail.status);
    
    // Custom logic based on status
    if (event.detail.status === 'Ready to talk!') {
        // Voice agent is ready
    }
});

// Manual control
GoldAmericanWidget.show();    // Show widget
GoldAmericanWidget.hide();    // Hide widget
GoldAmericanWidget.destroy(); // Remove widget completely
```

## Server Requirements

1. **Voice Agent Server**: Running your Node.js application
2. **WooCommerce API**: Configured with proper credentials
3. **HTTPS**: Required for microphone access
4. **CORS**: Configure for cross-origin requests if needed

## Customization

### Styling
The widget uses CSS custom properties. Override them:

```css
:root {
    --gold: #your-color;
    --gold-light: #your-light-color;
    --gold-dark: #your-dark-color;
}
```

### Positioning
Programmatically update position:

```javascript
GoldAmericanWidget.updateConfig({
    position: 'top-left',
    offset: { x: 30, y: 30 }
});
```

## Troubleshooting

### Common Issues

1. **Widget not appearing**: Check console for errors, verify widget URL
2. **Voice not working**: Ensure HTTPS and microphone permissions
3. **Products not loading**: Verify WooCommerce API credentials
4. **Iframe blocked**: Check CORS and X-Frame-Options headers

### Debug Mode

Add to your config:

```javascript
GoldAmericanWidget.init({
    debug: true, // Enable console logging
    // ... other options
});
```

## Security Considerations

1. **Origin Validation**: Update `handleWidgetMessage()` to validate origins
2. **API Security**: Use proper authentication for WooCommerce API
3. **HTTPS Only**: Ensure all requests use HTTPS
4. **Content Security Policy**: Add widget domain to CSP if used

## Performance

- Widget loads asynchronously
- Minimal impact on page load speed
- Products load on-demand when requested
- Optimized images through proxy

## Support

For technical support or customization requests, contact your development team.

---

**Widget Version**: 2.0.0  
**Last Updated**: January 2026  
**Compatible With**: All modern browsers, WordPress 5.0+