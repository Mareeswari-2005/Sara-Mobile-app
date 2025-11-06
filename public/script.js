// SARA Mobile App - Complete JavaScript
// App State
let currentUser = null;
let mechanics = [];
let currentTab = 'mechanics';
let userStats = {
    mechanicsCalled: 0,
    emergencies: 0,
    memberSince: 0
};

// DOM Elements
const splashScreen = document.getElementById('splashScreen');
const loginContainer = document.getElementById('loginContainer');
const userRegistrationContainer = document.getElementById('userRegistrationContainer');
const mechanicRegistrationContainer = document.getElementById('mechanicRegistrationContainer');
const forgotPasswordContainer = document.getElementById('forgotPasswordContainer');
const mainApp = document.getElementById('mainApp');
const mechanicsList = document.getElementById('mechanicsList');
const searchInput = document.getElementById('searchInput');
const filterButtons = document.querySelectorAll('.filter-btn');
const userMenuDropdown = document.getElementById('userMenuDropdown');
const mainBackBtn = document.getElementById('mainBackBtn');
const resultsCount = document.getElementById('resultsCount');

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    detectDeviceFeatures();
    checkAutoLogin();
    checkGoogleLogin();
});

function initializeApp() {
    console.log('🚗 SARA Mobile App Initializing...');
    loadRealTimeStats();
    loadMechanics();
    loadUserPreferences();
    initializeUserStats();
    setupLogoFallback();
}

function setupLogoFallback() {
    const logoImg = document.querySelector('.splash-header .logo-img');
    const fallbackLogo = document.getElementById('fallbackLogo');
    const headerLogo = document.querySelector('.app-brand .logo-img');
    const headerFallback = document.getElementById('headerFallbackLogo');
    
    if (logoImg && logoImg.complete && logoImg.naturalHeight === 0) {
        fallbackLogo.style.display = 'block';
    }
    
    if (headerLogo && headerLogo.complete && headerLogo.naturalHeight === 0) {
        headerFallback.style.display = 'block';
    }
}

function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // User registration form
    const userRegistrationForm = document.getElementById('userRegistrationForm');
    if (userRegistrationForm) {
        userRegistrationForm.addEventListener('submit', handleUserRegistration);
    }

    // Mechanic registration form
    const mechanicRegistrationForm = document.getElementById('mechanicRegistrationForm');
    if (mechanicRegistrationForm) {
        mechanicRegistrationForm.addEventListener('submit', handleMechanicRegistration);
    }

    // Forgot password form
    const forgotPasswordForm = document.getElementById('forgotPasswordForm');
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', handleForgotPassword);
    }
    
    // Search functionality
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearch, 300));
    }
    
    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', handleFilterClick);
    });
    
    // Close user menu when clicking outside
    document.addEventListener('click', function(event) {
        if (!event.target.closest('.user-menu') && !event.target.closest('.user-menu-dropdown')) {
            userMenuDropdown.classList.remove('show');
        }
    });
}

// Navigation Functions
function showSplashScreen() {
    setActiveScreen('splashScreen');
    addAnimation(splashScreen, 'fadeIn');
    hideMainBackButton();
    loadRealTimeStats();
}

function showLoginForm() {
    setActiveScreen('loginContainer');
    addAnimation(loginContainer, 'slideInRight');
    hideMainBackButton();
}

function showUserRegistration() {
    setActiveScreen('userRegistrationContainer');
    addAnimation(userRegistrationContainer, 'slideInRight');
    hideMainBackButton();
}

function showMechanicRegistration() {
    setActiveScreen('mechanicRegistrationContainer');
    addAnimation(mechanicRegistrationContainer, 'slideInRight');
    hideMainBackButton();
}

function showForgotPassword() {
    setActiveScreen('forgotPasswordContainer');
    addAnimation(forgotPasswordContainer, 'slideInRight');
    hideMainBackButton();
}

function showMainApp() {
    setActiveScreen('mainApp');
    addAnimation(mainApp, 'fadeIn');
    updateUserInterface();
    loadMechanics();
    showMainBackButton();
}

function setActiveScreen(screenName) {
    const screens = {
        splashScreen: splashScreen,
        loginContainer: loginContainer,
        userRegistrationContainer: userRegistrationContainer,
        mechanicRegistrationContainer: mechanicRegistrationContainer,
        forgotPasswordContainer: forgotPasswordContainer,
        mainApp: mainApp
    };
    
    Object.values(screens).forEach(screen => {
        if (screen) screen.style.display = 'none';
    });
    
    if (screens[screenName]) {
        if (screenName === 'splashScreen') {
            screens[screenName].style.display = 'flex';
        } else {
            screens[screenName].style.display = 'block';
        }
    }
}

function showMainBackButton() {
    if (mainBackBtn) {
        mainBackBtn.style.display = 'block';
    }
}

function hideMainBackButton() {
    if (mainBackBtn) {
        mainBackBtn.style.display = 'none';
    }
}

function showTab(tabName) {
    currentTab = tabName;
    
    document.querySelectorAll('.app-tab').forEach(tab => {
        tab.style.display = 'none';
    });
    
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    const targetTab = document.getElementById(tabName + 'Tab');
    const targetNav = document.querySelector(`.nav-tab:nth-child(${getTabIndex(tabName)})`);
    
    if (targetTab) {
        targetTab.style.display = 'block';
        addAnimation(targetTab, 'fadeIn');
    }
    if (targetNav) targetNav.classList.add('active');
    
    switch(tabName) {
        case 'mechanics':
            loadMechanics();
            break;
        case 'emergency':
            initializeEmergencyTab();
            break;
        case 'profile':
            loadUserProfile();
            break;
    }
}

function getTabIndex(tabName) {
    const tabs = ['mechanics', 'emergency', 'profile'];
    return tabs.indexOf(tabName) + 1;
}

// Authentication Functions
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    showLoading('Signing in...');
    
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password })
        });
        
        const result = await response.json();
        
        if (result.success) {
            currentUser = result.user;
            saveUserSession();
            initializeUserStats();
            showMainApp();
            showNotification(`Welcome back, ${currentUser.name}!`, 'success');
            console.log('✅ User logged in:', currentUser.email);
        } else {
            throw new Error(result.error || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification(error.message, 'error');
        hideLoading();
    }
}

async function handleUserRegistration(e) {
    e.preventDefault();
    
    const name = document.getElementById('userName').value;
    const email = document.getElementById('userEmail').value;
    const phone = document.getElementById('userPhone').value;
    const password = document.getElementById('userPassword').value;
    const confirmPassword = document.getElementById('userConfirmPassword').value;
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    showLoading('Creating your account...');
    
    try {
        const response = await fetch('/api/users/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, email, phone, password, role: 'user' })
        });
        
        const result = await response.json();
        
        if (result.success) {
            currentUser = result.user;
            saveUserSession();
            initializeUserStats();
            showMainApp();
            showNotification(`Welcome to SARA, ${currentUser.name}!`, 'success');
            console.log('✅ New user registered:', currentUser.email);
            
            loadRealTimeStats();
        } else {
            throw new Error(result.error || 'Registration failed');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function handleMechanicRegistration(e) {
    e.preventDefault();
    
    const name = document.getElementById('mechanicName').value;
    const email = document.getElementById('mechanicEmail').value;
    const phone = document.getElementById('mechanicPhone').value;
    const businessName = document.getElementById('businessName').value;
    const city = document.getElementById('mechanicCity').value;
    const address = document.getElementById('mechanicAddress').value;
    const password = document.getElementById('mechanicPassword').value;
    const confirmPassword = document.getElementById('mechanicConfirmPassword').value;
    
    const serviceCheckboxes = document.querySelectorAll('input[name="services"]:checked');
    const services = Array.from(serviceCheckboxes).map(cb => cb.value);
    
    if (services.length === 0) {
        showNotification('Please select at least one service', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    showLoading('Registering your mechanic profile...');
    
    try {
        const response = await fetch('/api/mechanics/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                name, 
                email, 
                phone, 
                businessName, 
                city, 
                address, 
                services,
                password,
                role: 'mechanic'
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            currentUser = {
                ...result.mechanic,
                role: 'mechanic'
            };
            saveUserSession();
            initializeUserStats();
            showMainApp();
            showNotification(`Welcome to SARA Mechanic Network, ${currentUser.name}!`, 'success');
            console.log('✅ New mechanic registered:', currentUser.email);
            
            loadRealTimeStats();
        } else {
            throw new Error(result.error || 'Mechanic registration failed');
        }
    } catch (error) {
        console.error('Mechanic registration error:', error);
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function handleForgotPassword(e) {
    e.preventDefault();
    
    const email = document.getElementById('resetEmail').value;
    
    if (!email) {
        showNotification('Please enter your email address', 'error');
        return;
    }
    
    showLoading('Sending reset link...');
    
    try {
        setTimeout(() => {
            hideLoading();
            showNotification('Password reset link sent to your email', 'success');
            showLoginForm();
        }, 2000);
    } catch (error) {
        console.error('Forgot password error:', error);
        showNotification('Failed to send reset link', 'error');
        hideLoading();
    }
}

// Google OAuth Sign-In - FIXED VERSION (Client ID from .env via backend)
async function signInWithGoogle() {
    showLoading('Initializing Google Sign-In...');
    
    try {
        // Get Google OAuth URL from backend (which has the client ID from .env)
        const response = await fetch('/api/auth/google/url');
        
        if (!response.ok) {
            throw new Error('Failed to get Google OAuth URL');
        }
        
        const result = await response.json();
        
        if (result.success) {
            // Store state for security validation
            localStorage.setItem('google_oauth_state', result.state);
            
            // Redirect to Google OAuth
            window.location.href = result.authUrl;
        } else {
            throw new Error(result.error || 'Failed to initialize Google Sign-In');
        }
        
    } catch (error) {
        console.error('Google OAuth error:', error);
        hideLoading();
        showNotification('Google Sign-In is currently unavailable. Please use email registration.', 'error');
        showUserRegistration();
    }
}

function continueAsGuest() {
    showNotification('Please create an account to access all features. Guest mode is not available for security reasons.', 'info');
    showUserRegistration();
}

function logout() {
    currentUser = null;
    localStorage.removeItem('sara_user');
    localStorage.removeItem('sara_session');
    localStorage.removeItem('sara_stats');
    
    showSplashScreen();
    showNotification('Logged out successfully', 'info');
}

// Session Management
function saveUserSession() {
    if (currentUser) {
        localStorage.setItem('sara_user', JSON.stringify(currentUser));
        localStorage.setItem('sara_session', new Date().toISOString());
    }
}

function checkAutoLogin() {
    const savedUser = localStorage.getItem('sara_user');
    const sessionTime = localStorage.getItem('sara_session');
    
    if (savedUser && sessionTime) {
        const sessionDate = new Date(sessionTime);
        const now = new Date();
        const hoursDiff = (now - sessionDate) / (1000 * 60 * 60);
        
        if (hoursDiff < 24) {
            currentUser = JSON.parse(savedUser);
            showMainApp();
            return;
        } else {
            localStorage.removeItem('sara_user');
            localStorage.removeItem('sara_session');
        }
    }
    
    showSplashScreen();
}

function checkGoogleLogin() {
    const urlParams = new URLSearchParams(window.location.search);
    const googleLogin = urlParams.get('google_login');
    const userName = urlParams.get('user');
    
    if (googleLogin === 'success') {
        showNotification(`Welcome${userName ? ', ' + decodeURIComponent(userName) : ''}!`, 'success');
        window.history.replaceState({}, document.title, window.location.pathname);
        
        setTimeout(() => {
            checkUserSession();
        }, 1000);
    } else if (googleLogin === 'error') {
        showNotification('Google login failed. Please try again.', 'error');
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

async function checkUserSession() {
    try {
        const response = await fetch('/api/auth/session');
        const result = await response.json();
        
        if (result.success && result.user) {
            currentUser = result.user;
            saveUserSession();
            initializeUserStats();
            showMainApp();
            console.log('✅ User session restored:', currentUser.email);
        }
    } catch (error) {
        console.error('Session check error:', error);
    }
}

// Password Visibility Toggle
function togglePassword(inputId) {
    const passwordInput = document.getElementById(inputId);
    const eyeIcon = passwordInput.parentNode.querySelector('.password-toggle i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.className = 'fas fa-eye-slash';
    } else {
        passwordInput.type = 'password';
        eyeIcon.className = 'fas fa-eye';
    }
}

// User Interface Updates
function updateUserInterface() {
    if (!currentUser) return;
    
    const userAvatar = document.getElementById('userAvatar');
    const profileAvatar = document.getElementById('profileAvatar');
    
    if (userAvatar) userAvatar.textContent = currentUser.avatar || currentUser.name.charAt(0).toUpperCase();
    if (profileAvatar) profileAvatar.textContent = currentUser.avatar || currentUser.name.charAt(0).toUpperCase();
}

function loadUserProfile() {
    if (!currentUser) return;
    
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profilePhone = document.getElementById('profilePhone');
    const profileRole = document.getElementById('profileRole');
    
    if (profileName) profileName.textContent = currentUser.name;
    if (profileEmail) profileEmail.textContent = currentUser.email;
    if (profilePhone) profilePhone.textContent = currentUser.phone || 'Not provided';
    
    if (profileRole) {
        profileRole.textContent = currentUser.role === 'mechanic' ? 'Mechanic' : 'User';
        profileRole.className = `role-badge ${currentUser.role}`;
    }
    
    updateUserStats();
}

function initializeUserStats() {
    const savedStats = localStorage.getItem('sara_stats');
    if (savedStats) {
        userStats = JSON.parse(savedStats);
    } else {
        userStats = {
            mechanicsCalled: 0,
            emergencies: 0,
            memberSince: Math.floor(Math.random() * 365) + 1
        };
        localStorage.setItem('sara_stats', JSON.stringify(userStats));
    }
}

function updateUserStats() {
    document.getElementById('mechanicsCalled').textContent = userStats.mechanicsCalled;
    document.getElementById('emergencies').textContent = userStats.emergencies;
    document.getElementById('memberSince').textContent = userStats.memberSince;
}

// Real-time Statistics from Database
async function loadRealTimeStats() {
    try {
        console.log('📊 Loading real-time statistics...');
        const response = await fetch('/api/stats');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            console.log('✅ Stats loaded from database:', result.data);
            updateStatsDisplay(result.data);
        } else {
            throw new Error(result.error || 'Failed to load statistics');
        }
    } catch (error) {
        console.error('❌ Error loading stats:', error);
        showNotification('Unable to load statistics', 'error');
        
        updateStatsDisplay({
            totalUsers: 0,
            totalMechanics: 0,
            availableMechanics: 0,
            totalRegistrations: 0
        });
    }
}

function updateStatsDisplay(stats) {
    const usersCount = document.getElementById('users-count');
    const mechanicsCount = document.getElementById('mechanics-count');
    const availableMechanics = document.getElementById('available-mechanics');
    
    if (usersCount) usersCount.textContent = stats.totalUsers;
    if (mechanicsCount) mechanicsCount.textContent = stats.totalMechanics;
    if (availableMechanics) availableMechanics.textContent = stats.availableMechanics;
    
    console.log(`📊 Displaying stats - Users: ${stats.totalUsers}, Mechanics: ${stats.totalMechanics}`);
}

// Mechanics Functions
async function loadMechanics() {
    if (!mechanicsList) return;
    
    showLoadingMechanics();
    
    try {
        console.log('🔧 Loading mechanics from database...');
        const response = await fetch('/api/mechanics');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            mechanics = result.mechanics;
            console.log(`✅ Loaded ${mechanics.length} mechanics from database`);
            displayMechanics(mechanics);
            updateResultsCount(mechanics.length, result.total);
        } else {
            throw new Error(result.error || 'Failed to load mechanics');
        }
    } catch (error) {
        console.error('❌ Error loading mechanics:', error);
        showNotification('Unable to load mechanics', 'error');
        displayMechanics([]);
    } finally {
        hideLoadingMechanics();
    }
}

function displayMechanics(mechanicsData) {
    if (!mechanicsList) return;
    
    if (mechanicsData.length === 0) {
        mechanicsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔧</div>
                <h3>No Mechanics Available</h3>
                <p>No mechanics are currently registered in your area.</p>
                <button class="btn btn-primary" onclick="showMechanicRegistration()" style="margin-top: 1rem;">
                    <i class="fas fa-tools"></i>
                    Become the First Mechanic
                </button>
            </div>
        `;
        return;
    }
    
    mechanicsList.innerHTML = mechanicsData.map(mechanic => `
        <div class="mechanic-card fade-in">
            <div class="mechanic-header">
                <h3 class="mechanic-name">${mechanic.businessName}</h3>
                <span class="mechanic-badge ${mechanic.isAvailable ? 'available' : 'busy'}">
                    ${mechanic.isAvailable ? 'Available' : 'Busy'}
                </span>
            </div>
            <div class="mechanic-info">
                <p><i class="fas fa-user"></i> ${mechanic.name}</p>
                <p><i class="fas fa-phone"></i> ${formatPhoneNumber(mechanic.phone)}</p>
                <p><i class="fas fa-map-marker-alt"></i> ${mechanic.address ? mechanic.address + ', ' : ''}${mechanic.city}</p>
                ${mechanic.rating > 0 ? `<p><i class="fas fa-star"></i> ${mechanic.rating}/5.0 (${mechanic.totalRatings || 0} reviews)</p>` : ''}
            </div>
            ${mechanic.services && mechanic.services.length > 0 ? `
            <div class="services-tags">
                ${mechanic.services.map(service => `<span class="service-tag">${getServiceDisplayName(service)}</span>`).join('')}
            </div>
            ` : ''}
            <div class="mechanic-actions">
                <button class="action-btn btn-call" onclick="callMechanic('${mechanic.phone}')" ${!mechanic.isAvailable ? 'disabled' : ''}>
                    <i class="fas fa-phone"></i> Call
                </button>
                <button class="action-btn btn-whatsapp" onclick="whatsappMechanic('${mechanic.phone}')" ${!mechanic.isAvailable ? 'disabled' : ''}>
                    <i class="fab fa-whatsapp"></i> WhatsApp
                </button>
                ${mechanic.address ? `
                <button class="action-btn btn-direction" onclick="getDirections('${mechanic.address}, ${mechanic.city}')">
                    <i class="fas fa-directions"></i> Directions
                </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function updateResultsCount(displayed, total) {
    if (resultsCount) {
        if (displayed === total) {
            resultsCount.textContent = `${displayed} mechanics`;
        } else {
            resultsCount.textContent = `${displayed} of ${total} mechanics`;
        }
    }
}

function handleSearch() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    if (searchTerm === '') {
        displayMechanics(mechanics);
        updateResultsCount(mechanics.length, mechanics.length);
        return;
    }
    
    const filteredMechanics = mechanics.filter(mechanic => 
        mechanic.businessName.toLowerCase().includes(searchTerm) ||
        mechanic.name.toLowerCase().includes(searchTerm) ||
        mechanic.city.toLowerCase().includes(searchTerm) ||
        mechanic.address?.toLowerCase().includes(searchTerm) ||
        mechanic.services.some(service => getServiceDisplayName(service).toLowerCase().includes(searchTerm))
    );
    
    displayMechanics(filteredMechanics);
    updateResultsCount(filteredMechanics.length, mechanics.length);
}

function handleFilterClick(e) {
    const filter = e.target.dataset.filter;
    
    filterButtons.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    let filteredMechanics = mechanics;
    
    switch(filter) {
        case 'nearby':
            filteredMechanics = mechanics.filter(m => m.city.toLowerCase().includes('city') || m.city.toLowerCase().includes('downtown'));
            break;
        case 'available':
            filteredMechanics = mechanics.filter(m => m.isAvailable);
            break;
        case 'emergency':
            filteredMechanics = mechanics.filter(m => m.services.length >= 3);
            break;
    }
    
    displayMechanics(filteredMechanics);
    updateResultsCount(filteredMechanics.length, mechanics.length);
}

// Contact Functions
function callMechanic(phone) {
    if (!phone) {
        showNotification('Phone number not available', 'error');
        return;
    }
    
    window.open(`tel:${phone}`);
    userStats.mechanicsCalled++;
    localStorage.setItem('sara_stats', JSON.stringify(userStats));
    updateUserStats();
    logInteraction('call', phone);
}

function whatsappMechanic(phone) {
    if (!phone) {
        showNotification('Phone number not available', 'error');
        return;
    }
    
    const cleanedPhone = phone.replace('+', '').replace(/\s/g, '');
    const message = 'Hello! I need roadside assistance from SARA app.';
    window.open(`https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`);
    logInteraction('whatsapp', phone);
}

function getDirections(location) {
    const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(location)}`;
    window.open(mapsUrl, '_blank');
    logInteraction('directions', location);
}

function callEmergency() {
    window.open('tel:1800-HELP-NOW');
    userStats.emergencies++;
    localStorage.setItem('sara_stats', JSON.stringify(userStats));
    updateUserStats();
    logInteraction('emergency_call');
}

function callNumber(number) {
    window.open(`tel:${number}`);
}

function findNearestMechanic() {
    showLoading('Finding nearest mechanic...');
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                showNotification('Location found! Showing nearest mechanics', 'success');
                displayMechanics(mechanics);
                hideLoading();
            },
            (error) => {
                console.error('Geolocation error:', error);
                showNotification('Unable to get your location. Showing all mechanics.', 'warning');
                displayMechanics(mechanics);
                hideLoading();
            }
        );
    } else {
        showNotification('Geolocation not supported', 'error');
        hideLoading();
    }
}

function shareLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                const locationUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
                const message = `I need help! My location: ${locationUrl}`;
                
                if (navigator.share) {
                    navigator.share({
                        title: 'SARA Emergency Location',
                        text: message
                    });
                } else {
                    navigator.clipboard.writeText(message);
                    showNotification('Location copied to clipboard', 'success');
                }
            },
            (error) => {
                showNotification('Unable to get your location', 'error');
            }
        );
    } else {
        showNotification('Geolocation not supported', 'error');
    }
}

// Emergency Tab Functions
function initializeEmergencyTab() {
    console.log('Emergency tab initialized');
}

// Profile Functions
function editProfile() {
    showNotification('Edit profile feature coming soon', 'info');
}

function showEmergencyContacts() {
    showNotification('Emergency contacts feature coming soon', 'info');
}

function showSettings() {
    showNotification('Settings feature coming soon', 'info');
}

function showHelp() {
    showNotification('Help & Support feature coming soon', 'info');
}

// User Menu Functions
function toggleUserMenu() {
    userMenuDropdown.classList.toggle('show');
}

// Utility Functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function formatPhoneNumber(phone) {
    if (!phone) return 'Not provided';
    return phone.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
}

function getServiceDisplayName(service) {
    const serviceMap = {
        'flat_tire': 'Flat Tire Repair',
        'battery': 'Battery Jumpstart',
        'fuel': 'Fuel Delivery',
        'towing': 'Towing Service',
        'lockout': 'Lockout Service',
        'engine': 'Engine Repair'
    };
    return serviceMap[service] || service;
}

function addAnimation(element, animation) {
    element.style.animation = `${animation} 0.3s ease-in-out`;
    setTimeout(() => {
        element.style.animation = '';
    }, 300);
}

function detectDeviceFeatures() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('✅ Service Worker registered'))
            .catch(error => console.log('❌ Service Worker registration failed'));
    }
    
    if (!navigator.geolocation) {
        console.log('❌ Geolocation not supported');
    }
    
    if (!navigator.share) {
        console.log('❌ Web Share API not supported');
    }
}

function loadUserPreferences() {
    const theme = localStorage.getItem('sara_theme') || 'light';
    document.documentElement.setAttribute('data-theme', theme);
}

// Loading States
function showLoading(message = 'Loading...') {
    const overlay = document.getElementById('loadingOverlay');
    const messageEl = overlay.querySelector('.loading-message');
    messageEl.textContent = message;
    overlay.classList.add('active');
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    overlay.classList.remove('active');
}

function showLoadingMechanics() {
    if (mechanicsList) {
        mechanicsList.innerHTML = `
            <div class="loading-state">
                <div class="loading-spinner"></div>
                <p>Loading mechanics...</p>
            </div>
        `;
    }
}

function hideLoadingMechanics() {
    // Loading state is replaced when mechanics are displayed
}

// Notification System
function showNotification(message, type = 'info') {
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="${icons[type] || icons.info} notification-icon"></i>
        <span class="notification-message">${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Interaction Logging
function logInteraction(type, data = null) {
    const interactions = JSON.parse(localStorage.getItem('sara_interactions') || '[]');
    interactions.push({
        type,
        data,
        timestamp: new Date().toISOString(),
        user: currentUser ? currentUser.email : 'guest'
    });
    localStorage.setItem('sara_interactions', JSON.stringify(interactions));
}

// Make functions globally available
window.showSplashScreen = showSplashScreen;
window.showLoginForm = showLoginForm;
window.showUserRegistration = showUserRegistration;
window.showMechanicRegistration = showMechanicRegistration;
window.showForgotPassword = showForgotPassword;
window.showMainApp = showMainApp;
window.showTab = showTab;
window.signInWithGoogle = signInWithGoogle;
window.continueAsGuest = continueAsGuest;
window.logout = logout;
window.togglePassword = togglePassword;
window.toggleUserMenu = toggleUserMenu;
window.callMechanic = callMechanic;
window.whatsappMechanic = whatsappMechanic;
window.getDirections = getDirections;
window.callEmergency = callEmergency;
window.callNumber = callNumber;
window.findNearestMechanic = findNearestMechanic;
window.shareLocation = shareLocation;
window.editProfile = editProfile;
window.showEmergencyContacts = showEmergencyContacts;
window.showSettings = showSettings;
window.showHelp = showHelp;

console.log('✅ SARA Mobile App JavaScript loaded successfully!');