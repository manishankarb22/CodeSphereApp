# CodeSphereApp

## 🚀 Overview

CodeSphereApp is a comprehensive e-learning platform designed to provide interactive coding education, interview preparation, and career development tools. Built with React Native and Node.js, it offers a seamless learning experience across mobile devices.

## ✨ Features

### 🎓 Learning Management
- Interactive coding tutorials and exercises
- Progress tracking and analytics
- Personalized learning paths
- Module-based course structure
- Quiz system with instant feedback

### 🤖 AI-Powered Features
- AI Mentor for personalized guidance
- Intelligent quiz generation
- Voice-to-text input support
- Smart learning recommendations

### 💼 Career Development
- Interview preparation tools
- Resume analysis and optimization
- Mock interview sessions
- Job placement assistance
- Certificate generation

### 👤 User Management
- Secure authentication system
- User profiles and progress tracking
- Review and rating system
- Social learning features

## 🛠️ Technology Stack

### Frontend (Mobile)
- **React Native** - Cross-platform mobile development
- **React Navigation** - Navigation management
- **AsyncStorage** - Local data storage
- **React Native Voice** - Voice recognition

### Backend
- **Node.js** - Server runtime
- **Express.js** - Web application framework
- **MongoDB** - Database
- **Mongoose** - MongoDB object modeling
- **JWT** - Authentication tokens
- **Multer** - File upload handling

### AI/ML Integration
- **NVIDIA NIM** - AI model integration
- **OpenAI GPT** - Natural language processing
- **Text-to-Speech** - Voice synthesis

## 📱 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn package manager
- React Native development environment
- MongoDB instance
- Android Studio / Xcode (for mobile development)

### Backend Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/manishankarb22/CodeSphereApp.git
   cd CodeSphereApp
   ```

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Environment Configuration:**
   Create a `.env` file in the backend directory:
   ```env
   # Database Configuration
   MONGODB_URI=mongodb://localhost:27017/codesphere
   
   # Authentication
   JWT_SECRET=your_jwt_secret_here
   JWT_EXPIRE=30d
   
   # Email Configuration (Use App Passwords, not regular passwords)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password_here
   
   # AI Service Configuration
   NVIDIA_API_KEY=your_nvidia_api_key
   OPENAI_API_KEY=your_openai_api_key
   
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   
   # File Upload
   MAX_FILE_SIZE=10485760
   UPLOAD_PATH=./uploads
   ```

4. **Start the backend server:**
   ```bash
   npm start
   ```

### Frontend Setup

1. **Install frontend dependencies:**
   ```bash
   cd ../
   npm install
   ```

2. **Configure API endpoints:**
   Update `src/api/config.js` with your backend URL:
   ```javascript
   export const API_BASE_URL = 'http://your-backend-url:5000/api';
   ```

3. **Run the application:**
   ```bash
   # For Android
   npx react-native run-android
   
   # For iOS
   npx react-native run-ios
   ```

## 🔐 Security Considerations

### Email Configuration
- **Never commit actual passwords to version control**
- Use **App Passwords** for Gmail instead of your account password
- Generate App Passwords from Google Account settings
- Store sensitive credentials in environment variables only

### API Keys Protection
- All API keys should be stored in `.env` files
- Add `.env` files to `.gitignore`
- Use different keys for development and production
- Regularly rotate API keys

### Database Security
- Use strong, unique database passwords
- Enable MongoDB authentication
- Implement proper user roles and permissions
- Regular database backups

## 📁 Project Structure

```
CodeSphereApp/
├── src/
│   ├── api/                 # API service files
│   ├── components/          # Reusable components
│   ├── screens/            # Application screens
│   ├── utils/              # Utility functions
│   └── constants/          # App constants
├── backend/
│   ├── controllers/        # Route controllers
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── services/          # Business logic services
│   ├── middleware/        # Custom middleware
│   └── utils/             # Backend utilities
├── assets/                # Static assets
├── uploads/              # User uploaded files
└── README.md
```

## 🚀 Deployment

### Backend Deployment
1. Set up production MongoDB instance
2. Configure production environment variables
3. Deploy to services like Heroku, AWS, or DigitalOcean
4. Set up SSL certificates
5. Configure CORS for your domain

### Mobile App Deployment
1. Build release APK/IPA
2. Test on different devices
3. Submit to Google Play Store / Apple App Store
4. Configure push notifications
5. Set up analytics tracking

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e
```

## 📊 Features Overview

- **🎯 Interactive Learning**: Hands-on coding exercises and tutorials
- **🧠 AI-Powered Assistance**: Personalized learning with AI mentor
- **📈 Progress Tracking**: Detailed analytics and achievement system
- **🎤 Voice Integration**: Voice-to-text input for accessibility
- **📱 Mobile-First**: Optimized for mobile learning experience
- **🔐 Secure Authentication**: JWT-based secure user management
- **📚 Course Management**: Structured learning modules and topics
- **🏆 Certification System**: Generate and share completion certificates
- **💼 Career Tools**: Resume analysis and interview preparation

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Contact the development team
- Check the documentation wiki

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- React Native community for excellent documentation
- MongoDB team for robust database solutions
- NVIDIA for AI/ML integration capabilities
- All contributors who helped build this platform

---

**⚠️ Security Note**: Never commit sensitive information like API keys, passwords, or personal data to version control. Always use environment variables and proper security practices.

**🔧 Development Note**: This project is actively maintained. Please check the issues tab for known bugs and feature requests.
