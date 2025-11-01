# Weather App

A modern, responsive weather application built with vanilla HTML, CSS, and JavaScript that provides real-time weather information using the OpenWeatherMap API.

## Features

### Core Features
- **Real-time Weather Data**: Current weather conditions updated every 10 minutes
- **Location Services**: Automatic GPS location detection + manual city search
- **Comprehensive Weather Data**: 
  - Current temperature with feels-like temperature
  - Weather conditions (sunny, rainy, etc.)
  - Humidity, wind speed, pressure
  - Visibility and UV index
  - Sunrise/sunset times
- **5-Day Forecast**: Daily weather predictions

### User Interface
- **Modern Design**: Clean, weather-appropriate color schemes that change based on conditions
- **Responsive Layout**: Works seamlessly on mobile and desktop
- **Interactive Elements**:
  - Search bar with autocomplete
  - Location detection button
  - Temperature unit toggle (Celsius/Fahrenheit)
  - Refresh button for manual updates
- **Visual Weather Representations**:
  - Animated weather icons
  - Dynamic background that changes with weather conditions
  - Smooth animations and transitions

### Functionality
- **Automatic Updates**: Refresh data every 10 minutes
- **Location Services**: GPS-based current location with saved preferences
- **Offline Capability**: Cache last known weather data for offline viewing
- **Weather Alerts**: Severe weather notifications
- **Settings Panel**: Customizable preferences and settings

## Setup Instructions

### 1. Get WeatherAPI.com API Key
1. Visit [WeatherAPI.com](https://www.weatherapi.com/my/)
2. Sign up for a free account
3. Generate an API key (free tier allows 1 million calls/month)

### 2. Configure the Application
1. Open `script.js`
2. The API key is already configured: `5d16ebe915c846da8f2155354252310`
3. If you need to use your own key, replace it in the constructor:
   ```javascript
   this.apiKey = 'your_actual_api_key_here';
   ```

### 3. Run the Application
1. Open `index.html` in a web browser
2. Allow location access when prompted
3. The app will automatically load weather data for your current location

## File Structure

```
weather-app/
├── index.html          # Main HTML structure
├── styles.css          # CSS styling and responsive design
├── script.js           # JavaScript functionality and API integration
├── sw.js              # Service worker for offline functionality
└── README.md          # This file
```

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## API Usage

The app uses the WeatherAPI.com API with the following endpoints:
- Current Weather: `/current.json`
- 5-Day Forecast: `/forecast.json`
- Direct city search and coordinate support

## Features in Detail

### Weather Data Points
- **Temperature**: Current and feels-like temperature (Celsius/Fahrenheit)
- **Conditions**: Weather description and icons
- **Atmosphere**: Humidity, pressure, visibility
- **Wind**: Speed and direction (km/h or mph)
- **Astronomical**: Sunrise and sunset times
- **UV Index**: Real-time UV index data

### Color Themes
- **Clear Sky**: Light blue gradient
- **Cloudy**: Gray gradient  
- **Rainy**: Dark blue gradient
- **Night**: Dark purple gradient

### Responsive Design
- Mobile-first approach
- Flexible grid layouts
- Touch-friendly interface
- Optimized for various screen sizes

## Performance Features

- **Lazy Loading**: Progressive loading of weather data
- **Caching**: Local storage for offline capability
- **Optimized API Calls**: Minimal redundant requests
- **Smooth Animations**: 60fps transitions

## Error Handling

- Network connectivity issues
- API rate limiting
- Location access errors
- Invalid city searches
- Graceful fallback mechanisms

## Customization

### Adding New Weather Conditions
To add support for new weather conditions, update the `getWeatherIcon()` method in `script.js`:

```javascript
const iconMap = {
    'Clear': 'fas fa-sun',
    'Clouds': 'fas fa-cloud',
    // Add new conditions here
    'NewCondition': 'fas fa-icon-name'
};
```

### Modifying Color Themes
Update the CSS classes in `styles.css`:

```css
body.new-theme {
    background: linear-gradient(135deg, #color1 0%, #color2 100%);
}
```

## Troubleshooting

### Common Issues

1. **"Unable to get your location"**
   - Check browser location permissions
   - Ensure HTTPS connection (required for geolocation)

2. **"Failed to fetch weather data"**
   - Verify API key is correct
   - Check internet connection
   - Ensure API key has sufficient quota

3. **Weather data not updating**
   - Check auto-refresh setting
   - Verify API key permissions
   - Clear browser cache

### Browser Console Errors
Check the browser console (F12) for detailed error messages that can help diagnose issues.

## Future Enhancements

- Weather maps integration
- Historical weather data
- Advanced weather alerts
- Social sharing features
- Multiple location tracking
- Custom weather widgets

## License

This project is open source and available under the MIT License.

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.
