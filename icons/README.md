# Icons for Thunderbird AI Assistant (Manifest V2)

This directory contains the icon files for the Thunderbird AI Assistant extension using Manifest V2.

## Required Icons

The following icon sizes are required for the extension:

- `icon-16.png` - 16x16 pixels
- `icon-32.png` - 32x32 pixels  
- `icon-48.png` - 48x48 pixels
- `icon-128.png` - 128x128 pixels

## Icon Design Guidelines

Icons should follow these design principles for Manifest V2 compatibility:

1. **Theme**: AI/technology theme with email/messaging elements
2. **Style**: Modern, clean, and professional
3. **Colors**: 
   - Primary: Purple/blue gradient (#667eea to #764ba2)
   - Secondary: Green for success (#28a745)
   - Background: White or transparent
4. **Elements**: Consider combining:
   - AI brain/neural network icon
   - Envelope or email symbol
   - Lightning bolt for AI speed
   - Speech bubble for assistance

## Manifest V2 Specific Requirements

For Manifest V2, ensure icons:
- Are in PNG format
- Have transparent backgrounds where appropriate
- Are properly sized for each dimension
- Follow web accessibility guidelines

## Placeholder Icons

For development purposes, you can use simple placeholder icons:

1. Create a simple square with rounded corners
2. Use the gradient colors mentioned above
3. Add a simple "AI" text or brain icon
4. Save in PNG format with transparency

## Tools for Creating Icons

- **Online**: Canva, Figma, Adobe Express
- **Desktop**: Adobe Illustrator, Inkscape, GIMP
- **Code**: SVG to PNG conversion tools

## Implementation

Once you have the icon files, place them in this directory. The extension will automatically use them based on the manifest.json configuration for Manifest V2.

## Testing

Test the icons in different contexts:
- Extension toolbar
- Compose window button
- Message display button
- Options page favicon
- Extension management page

## Manifest V2 Compatibility Notes

- Icons are referenced directly in the manifest.json
- No need for web_accessible_resources for icons
- Standard PNG format works across all Thunderbird versions
- Icons should be optimized for smaller sizes (16px, 32px)
