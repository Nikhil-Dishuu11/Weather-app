// Weather App JavaScript
class WeatherApp {
    constructor() {
        this.apiKey = '5d16ebe915c846da8f2155354252310'; // WeatherAPI.com API key
        this.baseURL = 'https://api.weatherapi.com/v1';
        this.currentLocation = null;
        this.currentWeather = null;
        this.forecastData = null;
        this.hourlyData = null;
        this.charts = {};
        this.favoriteLocations = [];
        this.recentLocations = [];
        this.currentLocationMode = 'current'; // 'current', 'favorite', 'recent'
        this.settings = {
            tempUnit: 'metric',
            autoRefresh: true,
            locationAccess: true,
            theme: 'auto',
            animations: true
        };
        this.refreshInterval = null;
        
        this.init();
    }

    init() {
        this.loadSettings();
        this.bindEvents();
        this.testAPI();
        this.loadStoredWeather();
        this.getCurrentLocationWeather();
        this.startAutoRefresh();
    }

    async testAPI() {
        try {
            console.log('Testing API connection...');
            const testUrl = `${this.baseURL}/current.json?key=${this.apiKey}&q=London`;
            console.log('Test URL:', testUrl);
            
            const response = await fetch(testUrl);
            const data = await response.json();
            
            console.log('API Test Response:', data);
            
            if (data.error) {
                console.error('API Error:', data.error);
                this.showError(`API Error: ${data.error.message}. Please check your API key.`);
            } else {
                console.log('API connection successful!');
            }
        } catch (error) {
            console.error('API Test Failed:', error);
            this.showError(`API Test Failed: ${error.message}`);
        }
    }

    bindEvents() {
        // Search functionality
        document.getElementById('searchBtn').addEventListener('click', () => this.handleSearch());
        document.getElementById('citySearch').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });

        // Location options
        document.getElementById('locationBtn').addEventListener('click', () => {
            this.setLocationMode('current');
            this.getCurrentLocationWeather();
        });
        document.getElementById('favoriteBtn').addEventListener('click', () => this.setLocationMode('favorite'));
        document.getElementById('recentBtn').addEventListener('click', () => this.setLocationMode('recent'));

        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => this.refreshWeather());

        // Settings
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
        document.getElementById('closeSettings').addEventListener('click', () => this.closeSettings());
        document.getElementById('settingsOverlay').addEventListener('click', () => this.closeSettings());

        // Settings controls
        document.getElementById('tempUnitSelect').addEventListener('change', (e) => {
            this.settings.tempUnit = e.target.value;
            this.saveSettings();
            this.updateWeatherDisplay();
        });

        document.getElementById('autoRefreshToggle').addEventListener('change', (e) => {
            this.settings.autoRefresh = e.target.checked;
            this.saveSettings();
            if (e.target.checked) {
                this.startAutoRefresh();
            } else {
                this.stopAutoRefresh();
            }
        });

        document.getElementById('locationToggle').addEventListener('change', (e) => {
            this.settings.locationAccess = e.target.checked;
            this.saveSettings();
        });

        document.getElementById('themeSelect').addEventListener('change', (e) => {
            this.settings.theme = e.target.value;
            this.saveSettings();
            this.applyTheme();
        });

        document.getElementById('animationToggle').addEventListener('change', (e) => {
            this.settings.animations = e.target.checked;
            this.saveSettings();
            this.toggleAnimations();
        });

        // Location management
        document.getElementById('addFavoriteBtn').addEventListener('click', () => this.addCurrentToFavorites());
        document.getElementById('clearRecentBtn').addEventListener('click', () => this.clearRecentLocations());

        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => this.closeDailyModal());
        document.getElementById('modalOverlay').addEventListener('click', () => this.closeDailyModal());

        // Retry button
        document.getElementById('retryBtn').addEventListener('click', () => this.refreshWeather());
    }

    async getCurrentLocationWeather() {
        if (!this.settings.locationAccess) {
            this.showError('Location access is disabled in settings');
            return;
        }

        try {
            this.showLoading();
            
            if (!navigator.geolocation) {
                throw new Error('Geolocation is not supported by this browser');
            }

            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    timeout: 10000,
                    enableHighAccuracy: true
                });
            });

            this.currentLocation = {
                lat: position.coords.latitude,
                lon: position.coords.longitude
            };

            await this.fetchWeatherData();
        } catch (error) {
            console.error('Location error:', error);
            this.showError('Unable to get your location. Please search for a city manually.');
        }
    }

    async handleSearch() {
        const cityName = document.getElementById('citySearch').value.trim();
        if (!cityName) return;

        try {
            this.showLoading();
            console.log('Searching for:', cityName);
            console.log('API Key:', this.apiKey);
            
            // Test with a simple current weather request first
            const testUrl = `${this.baseURL}/current.json?key=${this.apiKey}&q=${encodeURIComponent(cityName)}`;
            console.log('API URL:', testUrl);
            
            const testResponse = await fetch(testUrl);
            console.log('Response status:', testResponse.status);
            console.log('Response ok:', testResponse.ok);
            
            const testData = await testResponse.json();
            console.log('Response data:', testData);
            
            if (testData.error) {
                console.error('API Error:', testData.error);
                throw new Error(testData.error.message || 'City not found');
            }
            
            if (!testResponse.ok) {
                throw new Error(`HTTP ${testResponse.status}: ${testResponse.statusText}`);
            }
            
            // If test is successful, get full data
            const [currentResponse, forecastResponse] = await Promise.all([
                fetch(`${this.baseURL}/current.json?key=${this.apiKey}&q=${encodeURIComponent(cityName)}&aqi=yes`),
                fetch(`${this.baseURL}/forecast.json?key=${this.apiKey}&q=${encodeURIComponent(cityName)}&days=5&aqi=yes&hour=24`)
            ]);

            const currentData = await currentResponse.json();
            const forecastData = await forecastResponse.json();

            // Check if the API returned an error
            if (currentData.error || forecastData.error) {
                console.error('Current data error:', currentData.error);
                console.error('Forecast data error:', forecastData.error);
                throw new Error(currentData.error?.message || forecastData.error?.message || 'City not found');
            }

            if (!currentResponse.ok || !forecastResponse.ok) {
                throw new Error(`HTTP Error: ${currentResponse.status} / ${forecastResponse.status}`);
            }

            this.currentWeather = currentData;
            
            // Process forecast data to get daily forecasts and hourly data
            this.forecastData = this.processForecastData(forecastData);
            this.hourlyData = this.processHourlyData(forecastData);
            
            this.updateWeatherDisplay();
            this.saveWeatherData();
            this.updateBackgroundTheme();
            document.getElementById('citySearch').value = '';
        } catch (error) {
            console.error('Search error:', error);
            this.showError(`Search failed: ${error.message}. Please try a different city name.`);
        }
    }

    async fetchWeatherData() {
        if (!this.currentLocation) return;

        try {
            const queryParam = `${this.currentLocation.lat},${this.currentLocation.lon}`;
            
            // Use AbortController for timeout and cancellation
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout
            
            const fetchOptions = {
                signal: controller.signal,
                headers: {
                    'Accept': 'application/json',
                    'Cache-Control': 'no-cache'
                }
            };

            // Parallel fetch with optimized parameters
            const [currentResponse, forecastResponse] = await Promise.all([
                fetch(`${this.baseURL}/current.json?key=${this.apiKey}&q=${queryParam}&aqi=no`, fetchOptions),
                fetch(`${this.baseURL}/forecast.json?key=${this.apiKey}&q=${queryParam}&days=5&aqi=no&hour=12`, fetchOptions)
            ]);

            clearTimeout(timeoutId);

            if (!currentResponse.ok || !forecastResponse.ok) {
                throw new Error(`API Error: ${currentResponse.status} ${forecastResponse.status}`);
            }

            // Parse responses in parallel
            const [currentData, forecastData] = await Promise.all([
                currentResponse.json(),
                forecastResponse.json()
            ]);

            this.currentWeather = currentData;
            this.forecastData = this.processForecastData(forecastData);
            this.hourlyData = this.processHourlyData(forecastData);
            
            // Update UI immediately
            this.updateWeatherDisplay();
            this.updateBackgroundTheme();
            
            // Save data in background
            this.saveWeatherData();
            
        } catch (error) {
            console.error('Weather fetch error:', error);
            if (error.name === 'AbortError') {
                this.showError('Request timed out. Please try again.');
            } else {
                this.showError('Failed to fetch weather data. Please check your internet connection.');
            }
        }
    }

    processForecastData(forecastData) {
        // WeatherAPI.com provides forecast.forecastday array with daily forecasts
        return forecastData.forecast.forecastday.slice(0, 5);
    }

    processHourlyData(forecastData) {
        // Extract hourly data for the next 24 hours
        const hourlyData = [];
        const today = forecastData.forecast.forecastday[0];
        
        if (today && today.hour) {
            const currentHour = new Date().getHours();
            hourlyData.push(...today.hour.slice(currentHour, 24));
            
            // Add hours from tomorrow if needed
            if (forecastData.forecast.forecastday[1] && hourlyData.length < 24) {
                const tomorrow = forecastData.forecast.forecastday[1];
                const remainingHours = 24 - hourlyData.length;
                hourlyData.push(...tomorrow.hour.slice(0, remainingHours));
            }
        }
        
        return hourlyData.slice(0, 24);
    }

    updateWeatherDisplay() {
        if (!this.currentWeather) return;

        this.hideLoading();
        this.hideError();

        // Update main weather info
        document.getElementById('cityName').textContent = this.currentWeather.location.name;
        document.getElementById('countryName').textContent = this.currentWeather.location.country;
        document.getElementById('regionName').textContent = this.currentWeather.location.region;
        document.getElementById('lastUpdated').textContent = `Last updated: ${new Date(this.currentWeather.current.last_updated_epoch * 1000).toLocaleTimeString()}`;

        // Update detailed location stats
        document.getElementById('coordinates').textContent = `${this.currentWeather.location.lat.toFixed(4)}, ${this.currentWeather.location.lon.toFixed(4)}`;
        document.getElementById('timezone').textContent = this.currentWeather.location.tz_id;
        
        // Estimate population based on location (simplified)
        const population = this.estimatePopulation(this.currentWeather.location.name, this.currentWeather.location.country);
        document.getElementById('population').textContent = population;

        // Update temperature
        const temp = this.settings.tempUnit === 'metric' ? 
            Math.round(this.currentWeather.current.temp_c) : 
            Math.round(this.currentWeather.current.temp_f);
        const feelsLike = this.settings.tempUnit === 'metric' ? 
            Math.round(this.currentWeather.current.feelslike_c) : 
            Math.round(this.currentWeather.current.feelslike_f);
            
        document.getElementById('currentTemp').textContent = temp;
        document.getElementById('tempUnit').textContent = this.settings.tempUnit === 'metric' ? '°C' : '°F';
        document.getElementById('feelsLike').textContent = `${feelsLike}°`;

        // Update weather description and icon
        document.getElementById('weatherDesc').textContent = this.currentWeather.current.condition.text;
        document.getElementById('weatherIcon').className = this.getWeatherIcon(this.currentWeather.current.condition.code);

        // Update weather details
        document.getElementById('visibility').textContent = `${this.currentWeather.current.vis_km} km`;
        document.getElementById('humidity').textContent = `${this.currentWeather.current.humidity}%`;
        
        const windSpeed = this.settings.tempUnit === 'metric' ? 
            `${this.currentWeather.current.wind_kph} km/h` : 
            `${this.currentWeather.current.wind_mph} mph`;
        document.getElementById('windSpeed').textContent = windSpeed;
        
        const pressure = this.settings.tempUnit === 'metric' ? 
            `${this.currentWeather.current.pressure_mb} mb` : 
            `${this.currentWeather.current.pressure_in} in`;
        document.getElementById('pressure').textContent = pressure;
        
        // WeatherAPI.com provides UV index directly
        document.getElementById('uvIndex').textContent = this.currentWeather.current.uv;

        // Update sunrise/sunset
        const forecast = this.forecastData[0];
        if (forecast) {
            document.getElementById('sunrise').textContent = forecast.astro.sunrise;
            document.getElementById('sunset').textContent = forecast.astro.sunset;
        }

        // Show current weather section
        document.getElementById('currentWeather').classList.remove('hidden');

        // Add to recent locations
        if (this.currentWeather) {
            this.addToRecent(this.currentWeather.location);
        }

        // Update forecast and visualizations
        this.updateForecastDisplay();
        this.updateHourlyDisplay();
        this.updateVisualizations();
    }

    estimatePopulation(cityName, country) {
        // Simplified population estimation based on major cities
        const majorCities = {
            'New York': '8.4M',
            'London': '9.5M',
            'Tokyo': '37.4M',
            'Paris': '11.1M',
            'Los Angeles': '4.0M',
            'Chicago': '2.7M',
            'Houston': '2.3M',
            'Phoenix': '1.7M',
            'Philadelphia': '1.6M',
            'San Antonio': '1.5M',
            'San Diego': '1.4M',
            'Dallas': '1.3M',
            'San Jose': '1.0M',
            'Austin': '978K',
            'Jacksonville': '954K',
            'Fort Worth': '918K',
            'Columbus': '905K',
            'Charlotte': '885K',
            'San Francisco': '883K',
            'Indianapolis': '887K'
        };
        
        return majorCities[cityName] || 'N/A';
    }

    updateForecastDisplay() {
        if (!this.forecastData) return;

        const forecastContainer = document.getElementById('forecastContainer');
        forecastContainer.innerHTML = '';

        this.forecastData.forEach(forecast => {
            const forecastCard = document.createElement('div');
            forecastCard.className = 'forecast-card smooth-transition';
            
            const date = new Date(forecast.date);
            const dayName = date.toLocaleDateString('en', { weekday: 'short' });
            const dateStr = date.toLocaleDateString('en', { month: 'short', day: 'numeric' });
            
            const forecastTemp = this.settings.tempUnit === 'metric' ? 
                Math.round(forecast.day.avgtemp_c) : 
                Math.round(forecast.day.avgtemp_f);
                
            forecastCard.innerHTML = `
                <div class="forecast-date">${dayName}<br>${dateStr}</div>
                <i class="forecast-icon ${this.getWeatherIcon(forecast.day.condition.code)}"></i>
                <div class="forecast-temp">${forecastTemp}°${this.settings.tempUnit === 'metric' ? 'C' : 'F'}</div>
                <div class="forecast-desc">${forecast.day.condition.text}</div>
            `;
            
            // Make forecast card clickable
            forecastCard.style.cursor = 'pointer';
            forecastCard.addEventListener('click', () => this.openDailyModal(forecast));
            
            forecastContainer.appendChild(forecastCard);
        });

        document.getElementById('forecastSection').classList.remove('hidden');
    }

    updateHourlyDisplay() {
        if (!this.hourlyData) return;

        const hourlyContainer = document.getElementById('hourlyContainer');
        hourlyContainer.innerHTML = '';

        this.hourlyData.slice(0, 12).forEach(hour => {
            const hourlyCard = document.createElement('div');
            hourlyCard.className = 'hourly-card smooth-transition';
            
            const time = new Date(hour.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            const temp = this.settings.tempUnit === 'metric' ? 
                Math.round(hour.temp_c) : 
                Math.round(hour.temp_f);
                
            hourlyCard.innerHTML = `
                <div class="hourly-time">${time}</div>
                <i class="hourly-icon ${this.getWeatherIcon(hour.condition.code)}"></i>
                <div class="hourly-temp">${temp}°${this.settings.tempUnit === 'metric' ? 'C' : 'F'}</div>
                <div class="hourly-desc">${hour.condition.text}</div>
            `;
            
            hourlyContainer.appendChild(hourlyCard);
        });

        document.getElementById('hourlySection').classList.remove('hidden');
    }

    updateVisualizations() {
        this.createTemperatureChart();
        this.createHumidityChart();
        this.createWindChart();
        this.createUVChart();
        
        document.getElementById('visualizationsSection').classList.remove('hidden');
    }

    createTemperatureChart() {
        if (!this.forecastData) return;
        
        const ctx = document.getElementById('temperatureChart').getContext('2d');
        
        if (this.charts.temperature) {
            this.charts.temperature.destroy();
        }
        
        const labels = this.forecastData.map(day => {
            const date = new Date(day.date);
            return date.toLocaleDateString('en', { weekday: 'short' });
        });
        
        const maxTemps = this.forecastData.map(day => 
            this.settings.tempUnit === 'metric' ? day.day.maxtemp_c : day.day.maxtemp_f
        );
        
        const minTemps = this.forecastData.map(day => 
            this.settings.tempUnit === 'metric' ? day.day.mintemp_c : day.day.mintemp_f
        );
        
        this.charts.temperature = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Max Temp',
                    data: maxTemps,
                    borderColor: '#FF6B6B',
                    backgroundColor: 'rgba(255, 107, 107, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Min Temp',
                    data: minTemps,
                    borderColor: '#4ECDC4',
                    backgroundColor: 'rgba(78, 205, 196, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        labels: { color: 'white' }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    x: {
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            }
        });
    }

    createHumidityChart() {
        if (!this.forecastData) return;
        
        const ctx = document.getElementById('humidityChart').getContext('2d');
        
        if (this.charts.humidity) {
            this.charts.humidity.destroy();
        }
        
        const labels = this.forecastData.map(day => {
            const date = new Date(day.date);
            return date.toLocaleDateString('en', { weekday: 'short' });
        });
        
        const humidity = this.forecastData.map(day => day.day.avghumidity);
        const pressure = this.forecastData.map(day => day.day.avgvis_km);
        
        this.charts.humidity = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Humidity %',
                    data: humidity,
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        labels: { color: 'white' }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    x: {
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            }
        });
    }

    createWindChart() {
        if (!this.forecastData) return;
        
        const ctx = document.getElementById('windChart').getContext('2d');
        
        if (this.charts.wind) {
            this.charts.wind.destroy();
        }
        
        const labels = this.forecastData.map(day => {
            const date = new Date(day.date);
            return date.toLocaleDateString('en', { weekday: 'short' });
        });
        
        const windSpeed = this.forecastData.map(day => 
            this.settings.tempUnit === 'metric' ? day.day.maxwind_kph : day.day.maxwind_mph
        );
        
        this.charts.wind = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Wind Speed',
                    data: windSpeed,
                    borderColor: '#FFD93D',
                    backgroundColor: 'rgba(255, 217, 61, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        labels: { color: 'white' }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    x: {
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            }
        });
    }

    createUVChart() {
        if (!this.currentWeather) return;
        
        const uvIndex = this.currentWeather.current.uv;
        const uvChart = document.getElementById('uvIndexChart');
        
        let uvColor = '#4ECDC4'; // Low
        let uvDescription = 'Low';
        
        if (uvIndex >= 8) {
            uvColor = '#FF6B6B';
            uvDescription = 'Very High';
        } else if (uvIndex >= 6) {
            uvColor = '#FFD93D';
            uvDescription = 'High';
        } else if (uvIndex >= 3) {
            uvColor = '#95E1D3';
            uvDescription = 'Moderate';
        }
        
        uvChart.innerHTML = `
            <div style="font-size: 4rem; color: ${uvColor}; margin-bottom: 10px;">${uvIndex}</div>
            <div style="font-size: 1rem; color: white; opacity: 0.8;">${uvDescription}</div>
        `;
    }

    getWeatherIcon(conditionCode) {
        // WeatherAPI.com condition codes mapping to Font Awesome icons
        const iconMap = {
            // Clear sky
            1000: 'fas fa-sun',
            // Partly cloudy
            1003: 'fas fa-cloud-sun',
            // Cloudy
            1006: 'fas fa-cloud',
            1009: 'fas fa-cloud',
            // Rain
            1063: 'fas fa-cloud-drizzle',
            1183: 'fas fa-cloud-drizzle',
            1186: 'fas fa-cloud-drizzle',
            1189: 'fas fa-cloud-rain',
            1192: 'fas fa-cloud-rain',
            1195: 'fas fa-cloud-rain',
            1240: 'fas fa-cloud-rain',
            1243: 'fas fa-cloud-rain',
            1246: 'fas fa-cloud-rain',
            // Snow
            1066: 'fas fa-snowflake',
            1210: 'fas fa-snowflake',
            1213: 'fas fa-snowflake',
            1216: 'fas fa-snowflake',
            1219: 'fas fa-snowflake',
            1222: 'fas fa-snowflake',
            1225: 'fas fa-snowflake',
            1255: 'fas fa-snowflake',
            1258: 'fas fa-snowflake',
            1261: 'fas fa-snowflake',
            1264: 'fas fa-snowflake',
            // Thunderstorm
            1087: 'fas fa-bolt',
            1273: 'fas fa-bolt',
            1276: 'fas fa-bolt',
            1279: 'fas fa-bolt',
            1282: 'fas fa-bolt',
            // Mist/Fog
            1030: 'fas fa-smog',
            1135: 'fas fa-smog',
            1147: 'fas fa-smog'
        };

        return iconMap[conditionCode] || 'fas fa-sun';
    }

    calculateUVIndex(temperature, weatherCondition) {
        // WeatherAPI.com provides UV index directly, but keeping this as fallback
        let baseUV = 3;
        
        if (weatherCondition === 'Clear') baseUV = 8;
        else if (weatherCondition === 'Clouds') baseUV = 5;
        else if (weatherCondition === 'Rain') baseUV = 2;
        
        // Adjust based on temperature (rough approximation)
        if (temperature > 30) baseUV += 2;
        else if (temperature < 10) baseUV -= 1;
        
        return Math.max(0, Math.min(11, baseUV));
    }

    updateBackgroundTheme() {
        // Single consistent theme - no weather-specific changes
        return;
    }

    refreshWeather() {
        if (this.currentLocation) {
            this.fetchWeatherData();
        } else {
            this.getCurrentLocationWeather();
        }
    }

    startAutoRefresh() {
        if (this.settings.autoRefresh) {
            this.refreshInterval = setInterval(() => {
                this.refreshWeather();
            }, 10 * 60 * 1000); // 10 minutes
        }
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    showLoading() {
        // Show loading immediately for better UX
        document.getElementById('loadingScreen').classList.remove('hidden');
        document.getElementById('currentWeather').classList.add('hidden');
        document.getElementById('forecastSection').classList.add('hidden');
        document.getElementById('errorScreen').classList.add('hidden');
    }

    hideLoading() {
        // Hide loading with smooth transition
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.classList.add('hidden');
            loadingScreen.style.opacity = '1';
        }, 300);
    }

    showError(message) {
        document.getElementById('errorMessage').textContent = message;
        document.getElementById('errorScreen').classList.remove('hidden');
        document.getElementById('loadingScreen').classList.add('hidden');
        document.getElementById('currentWeather').classList.add('hidden');
        document.getElementById('forecastSection').classList.add('hidden');
    }

    hideError() {
        document.getElementById('errorScreen').classList.add('hidden');
    }

    openSettings() {
        document.getElementById('settingsPanel').classList.remove('hidden');
        document.getElementById('settingsOverlay').classList.remove('hidden');
        
        // Update settings UI
        document.getElementById('tempUnitSelect').value = this.settings.tempUnit;
        document.getElementById('autoRefreshToggle').checked = this.settings.autoRefresh;
        document.getElementById('locationToggle').checked = this.settings.locationAccess;
    }

    closeSettings() {
        document.getElementById('settingsPanel').classList.add('hidden');
        document.getElementById('settingsOverlay').classList.add('hidden');
    }

    saveSettings() {
        localStorage.setItem('weatherAppSettings', JSON.stringify(this.settings));
    }

    loadSettings() {
        const saved = localStorage.getItem('weatherAppSettings');
        if (saved) {
            this.settings = { ...this.settings, ...JSON.parse(saved) };
        }
        
        // Load location data
        this.loadLocationData();
        
        // Apply saved settings
        this.applyTheme();
        this.toggleAnimations();
    }

    loadLocationData() {
        const savedFavorites = localStorage.getItem('weatherAppFavorites');
        const savedRecent = localStorage.getItem('weatherAppRecent');
        
        if (savedFavorites) {
            this.favoriteLocations = JSON.parse(savedFavorites);
        }
        
        if (savedRecent) {
            this.recentLocations = JSON.parse(savedRecent);
        }
        
        this.updateLocationLists();
    }

    saveLocationData() {
        localStorage.setItem('weatherAppFavorites', JSON.stringify(this.favoriteLocations));
        localStorage.setItem('weatherAppRecent', JSON.stringify(this.recentLocations));
    }

    saveWeatherData() {
        if (this.currentWeather) {
            localStorage.setItem('weatherAppData', JSON.stringify({
                weather: this.currentWeather,
                forecast: this.forecastData,
                location: this.currentLocation,
                timestamp: Date.now()
            }));
        }
    }

    loadStoredWeather() {
        const stored = localStorage.getItem('weatherAppData');
        if (stored) {
            const data = JSON.parse(stored);
            const isOld = Date.now() - data.timestamp > 30 * 60 * 1000; // 30 minutes
            
            if (!isOld) {
                this.currentWeather = data.weather;
                this.forecastData = data.forecast;
                this.currentLocation = data.location;
                this.updateWeatherDisplay();
                this.updateBackgroundTheme();
            }
        }
    }

    setLocationMode(mode) {
        this.currentLocationMode = mode;
        
        // Update button states
        document.querySelectorAll('.location-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`${mode}Btn`).classList.add('active');
        
        // Handle mode-specific actions
        switch(mode) {
            case 'current':
                this.getCurrentLocationWeather();
                break;
            case 'favorite':
                if (this.favoriteLocations.length > 0) {
                    this.selectFavoriteLocation(this.favoriteLocations[0]);
                }
                break;
            case 'recent':
                if (this.recentLocations.length > 0) {
                    this.selectRecentLocation(this.recentLocations[0]);
                }
                break;
        }
    }

    addCurrentToFavorites() {
        if (!this.currentWeather) return;
        
        const locationData = {
            name: this.currentWeather.location.name,
            country: this.currentWeather.location.country,
            region: this.currentWeather.location.region,
            lat: this.currentWeather.location.lat,
            lon: this.currentWeather.location.lon,
            addedAt: new Date().toISOString()
        };
        
        // Check if already exists
        const exists = this.favoriteLocations.some(fav => 
            fav.lat === locationData.lat && fav.lon === locationData.lon
        );
        
        if (!exists) {
            this.favoriteLocations.unshift(locationData);
            this.saveLocationData();
            this.updateLocationLists();
        }
    }

    selectFavoriteLocation(location) {
        this.currentLocation = { lat: location.lat, lon: location.lon };
        this.fetchWeatherData();
    }

    selectRecentLocation(location) {
        this.currentLocation = { lat: location.lat, lon: location.lon };
        this.fetchWeatherData();
    }

    clearRecentLocations() {
        this.recentLocations = [];
        this.saveLocationData();
        this.updateLocationLists();
    }

    updateLocationLists() {
        this.updateFavoriteList();
        this.updateRecentList();
    }

    updateFavoriteList() {
        const container = document.getElementById('favoriteLocationsList');
        
        if (this.favoriteLocations.length === 0) {
            container.innerHTML = '<p class="no-locations">No favorite locations yet</p>';
            return;
        }
        
        container.innerHTML = this.favoriteLocations.map(location => `
            <div class="location-item" onclick="weatherApp.selectFavoriteLocation(${JSON.stringify(location).replace(/"/g, '&quot;')})">
                <div class="location-info">
                    <div class="location-name">${location.name}</div>
                    <div class="location-details">${location.region}, ${location.country}</div>
                </div>
                <div class="location-actions">
                    <button class="action-btn" onclick="event.stopPropagation(); weatherApp.removeFavoriteLocation('${location.lat},${location.lon}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    updateRecentList() {
        const container = document.getElementById('recentLocationsList');
        
        if (this.recentLocations.length === 0) {
            container.innerHTML = '<p class="no-locations">No recent locations</p>';
            return;
        }
        
        container.innerHTML = this.recentLocations.slice(0, 5).map(location => `
            <div class="location-item" onclick="weatherApp.selectRecentLocation(${JSON.stringify(location).replace(/"/g, '&quot;')})">
                <div class="location-info">
                    <div class="location-name">${location.name}</div>
                    <div class="location-details">${location.region}, ${location.country}</div>
                </div>
            </div>
        `).join('');
    }

    removeFavoriteLocation(locationKey) {
        this.favoriteLocations = this.favoriteLocations.filter(loc => 
            `${loc.lat},${loc.lon}` !== locationKey
        );
        this.saveLocationData();
        this.updateLocationLists();
    }

    addToRecent(locationData) {
        const recentLocation = {
            name: locationData.name,
            country: locationData.country,
            region: locationData.region,
            lat: locationData.lat,
            lon: locationData.lon,
            accessedAt: new Date().toISOString()
        };
        
        // Remove if already exists
        this.recentLocations = this.recentLocations.filter(loc => 
            !(loc.lat === recentLocation.lat && loc.lon === recentLocation.lon)
        );
        
        // Add to beginning
        this.recentLocations.unshift(recentLocation);
        
        // Keep only last 10
        this.recentLocations = this.recentLocations.slice(0, 10);
        
        this.saveLocationData();
    }

    applyTheme() {
        const body = document.body;
        
        // Remove existing theme classes
        body.classList.remove('light-theme', 'dark-theme', 'colorful-theme', 'night-life-theme', 'clear-sky', 'cloudy', 'rainy', 'night');
        
        if (this.settings.theme === 'auto') {
            // Apply weather-based theme if weather data is available
            this.updateBackgroundTheme();
            return;
        }
        
        body.classList.add(`${this.settings.theme}-theme`);
    }

    toggleAnimations() {
        const body = document.body;
        
        if (this.settings.animations) {
            body.classList.remove('no-animations');
        } else {
            body.classList.add('no-animations');
        }
    }

    openSettings() {
        document.getElementById('settingsPanel').classList.remove('hidden');
        document.getElementById('settingsOverlay').classList.remove('hidden');
        
        // Update settings UI
        document.getElementById('tempUnitSelect').value = this.settings.tempUnit;
        document.getElementById('autoRefreshToggle').checked = this.settings.autoRefresh;
        document.getElementById('locationToggle').checked = this.settings.locationAccess;
        document.getElementById('themeSelect').value = this.settings.theme;
        document.getElementById('animationToggle').checked = this.settings.animations;
        
        // Update location lists
        this.updateLocationLists();
    }

    openDailyModal(forecastData) {
        const modal = document.getElementById('dailyWeatherModal');
        const overlay = document.getElementById('modalOverlay');
        
        // Update modal content
        const date = new Date(forecastData.date);
        const dayName = date.toLocaleDateString('en', { weekday: 'long' });
        const dateStr = date.toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });
        
        document.getElementById('modalDate').textContent = `${dayName}, ${dateStr}`;
        
        // Update weather summary
        const avgTemp = this.settings.tempUnit === 'metric' ? 
            Math.round(forecastData.day.avgtemp_c) : 
            Math.round(forecastData.day.avgtemp_f);
        const maxTemp = this.settings.tempUnit === 'metric' ? 
            Math.round(forecastData.day.maxtemp_c) : 
            Math.round(forecastData.day.maxtemp_f);
        const minTemp = this.settings.tempUnit === 'metric' ? 
            Math.round(forecastData.day.mintemp_c) : 
            Math.round(forecastData.day.mintemp_f);
        
        document.getElementById('modalWeatherIcon').className = `fas ${this.getWeatherIcon(forecastData.day.condition.code)}`;
        document.getElementById('modalMainTemp').textContent = `${avgTemp}°${this.settings.tempUnit === 'metric' ? 'C' : 'F'}`;
        document.getElementById('modalWeatherDesc').textContent = forecastData.day.condition.text;
        document.getElementById('modalTempRange').textContent = `High: ${maxTemp}° • Low: ${minTemp}°`;
        
        // Update detailed weather data
        document.getElementById('modalVisibility').textContent = `${forecastData.day.avgvis_km} km`;
        document.getElementById('modalHumidity').textContent = `${forecastData.day.avghumidity}%`;
        
        const windSpeed = this.settings.tempUnit === 'metric' ? 
            `${forecastData.day.maxwind_kph} km/h` : 
            `${forecastData.day.maxwind_mph} mph`;
        document.getElementById('modalWindSpeed').textContent = windSpeed;
        
        const pressure = this.settings.tempUnit === 'metric' ? 
            `${forecastData.day.avgvis_km} mb` : 
            `${forecastData.day.avgvis_km} in`;
        document.getElementById('modalPressure').textContent = pressure;
        
        document.getElementById('modalUVIndex').textContent = forecastData.day.uv;
        document.getElementById('modalSunrise').textContent = forecastData.astro.sunrise;
        document.getElementById('modalSunset').textContent = forecastData.astro.sunset;
        document.getElementById('modalPrecipitation').textContent = `${forecastData.day.totalprecip_mm} mm`;
        
        // Update hourly breakdown
        this.updateModalHourlyData(forecastData);
        
        // Show modal
        modal.classList.remove('hidden');
        overlay.classList.remove('hidden');
    }

    updateModalHourlyData(forecastData) {
        const container = document.getElementById('modalHourlyContainer');
        container.innerHTML = '';
        
        if (forecastData.hour && forecastData.hour.length > 0) {
            forecastData.hour.slice(0, 12).forEach(hour => {
                const hourlyCard = document.createElement('div');
                hourlyCard.className = 'hourly-card';
                
                const time = new Date(hour.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                const temp = this.settings.tempUnit === 'metric' ? 
                    Math.round(hour.temp_c) : 
                    Math.round(hour.temp_f);
                    
                hourlyCard.innerHTML = `
                    <div class="hourly-time">${time}</div>
                    <i class="hourly-icon ${this.getWeatherIcon(hour.condition.code)}"></i>
                    <div class="hourly-temp">${temp}°${this.settings.tempUnit === 'metric' ? 'C' : 'F'}</div>
                    <div class="hourly-desc">${hour.condition.text}</div>
                `;
                
                container.appendChild(hourlyCard);
            });
        } else {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Hourly data not available</p>';
        }
    }

    closeDailyModal() {
        const modal = document.getElementById('dailyWeatherModal');
        const overlay = document.getElementById('modalOverlay');
        
        modal.classList.add('hidden');
        overlay.classList.add('hidden');
    }
}

// Global reference for location management
let weatherApp;

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    weatherApp = new WeatherApp();
});

// Service Worker for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
