const nodemailer = require('nodemailer');
const transporter = require('../config/emailConfig');
require('dotenv').config();

class EmailService {
  constructor() {
    this.fromEmail = process.env.EMAIL_USER;
    this.companyName = 'CodeSphere';
  }

  // Email template for interview session creation
  getInterviewCreatedTemplate(userEmail, sessionId, topics, difficulty, timeLimit) {
    return {
      subject: `🎯 Your CodeSphere Interview Session is Ready!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Interview Session Created</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f9f9f9; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: bold; }
            .content { padding: 30px 20px; }
            .session-info { background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .info-row { display: flex; justify-content: space-between; margin: 10px 0; }
            .info-label { font-weight: bold; color: #495057; }
            .info-value { color: #28a745; font-weight: 600; }
            .topics-list { background-color: #e3f2fd; border-radius: 6px; padding: 15px; margin: 15px 0; }
            .topic-tag { display: inline-block; background-color: #2196F3; color: white; padding: 5px 12px; margin: 3px; border-radius: 15px; font-size: 12px; }
            .cta-button { display: inline-block; background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; margin: 20px 0; text-align: center; }
            .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #6c757d; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🚀 ${this.companyName}</h1>
              <p>Your Interview Session is Ready!</p>
            </div>
            <div class="content">
              <h2>Hello! 👋</h2>
              <p>Great news! Your technical interview session has been successfully created and is ready to begin.</p>
              
              <div class="session-info">
                <h3>📋 Session Details</h3>
                <div class="info-row">
                  <span class="info-label">Session ID:</span>
                  <span class="info-value">${sessionId}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Difficulty Level:</span>
                  <span class="info-value">${difficulty.toUpperCase()}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Time Limit:</span>
                  <span class="info-value">${timeLimit} minutes</span>
                </div>
              </div>

              <div class="topics-list">
                <h4>🎯 Topics Covered:</h4>
                ${topics.map(topic => `<span class="topic-tag">${topic}</span>`).join('')}
              </div>

              <p><strong>⚡ Important Tips:</strong></p>
              <ul>
                <li>Ensure stable internet connection</li>
                <li>Use a quiet environment</li>
                <li>Have your development tools ready</li>
                <li>Read questions carefully before answering</li>
              </ul>

              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/interview/${sessionId}" class="cta-button">
                  Start Interview Now 🚀
                </a>
              </div>

              <p>Good luck with your interview! Show your skills and do your best.</p>
            </div>
            <div class="footer">
              <p>This email was sent to ${userEmail} | ${this.companyName} Interview Platform</p>
              <p>© ${new Date().getFullYear()} ${this.companyName}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
  }

  // Email template for interview completion
  getInterviewCompletedTemplate(userEmail, sessionId, overallScore, totalQuestions, timeSpent) {
    const performanceLevel = overallScore >= 80 ? 'Excellent' : overallScore >= 60 ? 'Good' : overallScore >= 40 ? 'Average' : 'Needs Improvement';
    const scoreColor = overallScore >= 80 ? '#28a745' : overallScore >= 60 ? '#17a2b8' : overallScore >= 40 ? '#ffc107' : '#dc3545';
    
    return {
      subject: `🎉 Interview Complete! Your Results are Ready - ${performanceLevel} Performance`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Interview Completed</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f9f9f9; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: bold; }
            .content { padding: 30px 20px; }
            .score-card { background: linear-gradient(135deg, #f8f9fa, #e9ecef); border-radius: 15px; padding: 25px; margin: 20px 0; text-align: center; }
            .score-display { font-size: 48px; font-weight: bold; color: ${scoreColor}; margin: 10px 0; }
            .performance-level { font-size: 18px; font-weight: bold; color: ${scoreColor}; }
            .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
            .stat-item { background-color: #f8f9fa; border-radius: 8px; padding: 15px; text-align: center; }
            .stat-value { font-size: 20px; font-weight: bold; color: #495057; }
            .stat-label { font-size: 12px; color: #6c757d; text-transform: uppercase; }
            .cta-button { display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; margin: 20px 0; }
            .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #6c757d; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 ${this.companyName}</h1>
              <p>Congratulations! Interview Completed</p>
            </div>
            <div class="content">
              <h2>Well Done! 🌟</h2>
              <p>You've successfully completed your technical interview. Here's your performance summary:</p>
              
              <div class="score-card">
                <h3>Your Overall Score</h3>
                <div class="score-display">${overallScore}%</div>
                <div class="performance-level">${performanceLevel}</div>
              </div>

              <div class="stats-grid">
                <div class="stat-item">
                  <div class="stat-value">${totalQuestions}</div>
                  <div class="stat-label">Questions</div>
                </div>
                <div class="stat-item">
                  <div class="stat-value">${Math.round(timeSpent / 60)}m</div>
                  <div class="stat-label">Time Spent</div>
                </div>
              </div>

              <p><strong>📈 Next Steps:</strong></p>
              <ul>
                <li>Review your detailed results in your profile</li>
                <li>Practice areas where you scored lower</li>
                <li>Consider taking another interview to improve</li>
                <li>Update your skills based on the feedback</li>
              </ul>

              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/profile" class="cta-button">
                  View Detailed Results 📊
                </a>
              </div>

              <p>Keep learning and growing! Your interview results have been saved to your profile.</p>
            </div>
            <div class="footer">
              <p>This email was sent to ${userEmail} | ${this.companyName} Interview Platform</p>
              <p>© ${new Date().getFullYear()} ${this.companyName}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
  }

  // Email template for abandoned/quit interviews
  getInterviewAbandonedTemplate(userEmail, sessionId, quitReason, answeredQuestions, totalQuestions) {
    const reasonMessages = {
      'user_quit': 'You chose to exit the interview',
      'network_issue': 'Due to network connectivity issues',
      'browser_closed': 'Your browser was closed unexpectedly',
      'timeout': 'The session timed out due to inactivity',
      'technical_error': 'Due to technical difficulties'
    };

    return {
      subject: `⚠️ Interview Session Incomplete - Let's Try Again!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Interview Incomplete</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f9f9f9; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #ffc107 0%, #fd7e14 100%); color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: bold; }
            .content { padding: 30px 20px; }
            .status-card { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .progress-bar { background-color: #e9ecef; border-radius: 10px; height: 20px; margin: 15px 0; overflow: hidden; }
            .progress-fill { background: linear-gradient(90deg, #28a745, #20c997); height: 100%; border-radius: 10px; }
            .stats-row { display: flex; justify-content: space-between; margin: 15px 0; }
            .cta-button { display: inline-block; background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; margin: 20px 0; }
            .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #6c757d; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⚠️ ${this.companyName}</h1>
              <p>Interview Session Incomplete</p>
            </div>
            <div class="content">
              <h2>Don't Worry! 🤝</h2>
              <p>Your interview session was not completed. ${reasonMessages[quitReason] || 'The session ended unexpectedly'}.</p>
              
              <div class="status-card">
                <h3>📊 Session Summary</h3>
                <div class="stats-row">
                  <span><strong>Session ID:</strong> ${sessionId}</span>
                </div>
                <div class="stats-row">
                  <span><strong>Questions Answered:</strong> ${answeredQuestions} of ${totalQuestions}</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${(answeredQuestions / totalQuestions) * 100}%"></div>
                </div>
                <p>Progress: ${Math.round((answeredQuestions / totalQuestions) * 100)}% complete</p>
              </div>

              <p><strong>✨ What You Can Do Next:</strong></p>
              <ul>
                <li>Start a new interview session anytime</li>
                <li>Ensure stable internet connection for better experience</li>
                <li>Use a reliable device and browser</li>
                <li>Set aside uninterrupted time for the session</li>
              </ul>

              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/interview/setup" class="cta-button">
                  Try New Interview 🚀
                </a>
              </div>

              <p>Don't let this discourage you! Every attempt is a learning opportunity. We're here to help you succeed.</p>
            </div>
            <div class="footer">
              <p>This email was sent to ${userEmail} | ${this.companyName} Interview Platform</p>
              <p>© ${new Date().getFullYear()} ${this.companyName}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
  }

  // Send interview created notification
  async sendInterviewCreatedNotification(userEmail, sessionId, topics, difficulty, timeLimit) {
    try {
      const template = this.getInterviewCreatedTemplate(userEmail, sessionId, topics, difficulty, timeLimit);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Interview created email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending interview created email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send interview completed notification
  async sendInterviewCompletedNotification(userEmail, sessionId, overallScore, totalQuestions, timeSpent) {
    try {
      const template = this.getInterviewCompletedTemplate(userEmail, sessionId, overallScore, totalQuestions, timeSpent);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Interview completed email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending interview completed email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send interview abandoned notification
  async sendInterviewAbandonedNotification(userEmail, sessionId, quitReason, answeredQuestions, totalQuestions) {
    try {
      const template = this.getInterviewAbandonedTemplate(userEmail, sessionId, quitReason, answeredQuestions, totalQuestions);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Interview abandoned email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending interview abandoned email:', error);
      return { success: false, error: error.message };
    }
  }

  // Email template for resume analysis completion
  getResumeAnalysisTemplate(userEmail, userName, analysisData) {
    const { overall, sections, recommendations, strengths, weaknesses, atsAnalysis, filename } = analysisData;
    const grade = overall?.grade || 'N/A';
    const score = overall?.score || 0;
    const gradeColor = score >= 80 ? '#28a745' : score >= 60 ? '#17a2b8' : score >= 40 ? '#ffc107' : '#dc3545';
    
    return {
      subject: `📋 Your Resume Analysis is Complete - Grade: ${grade}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Resume Analysis Complete</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f9f9f9; margin: 0; padding: 20px; }
            .container { max-width: 700px; margin: 0 auto; background-color: white; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: bold; }
            .content { padding: 30px 20px; }
            .score-card { background: linear-gradient(135deg, #f8f9fa, #e9ecef); border-radius: 15px; padding: 25px; margin: 20px 0; text-align: center; }
            .score-display { font-size: 48px; font-weight: bold; color: ${gradeColor}; margin: 10px 0; }
            .grade-display { font-size: 24px; font-weight: bold; color: ${gradeColor}; margin: 5px 0; }
            .section-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
            .section-item { background-color: #f8f9fa; border-radius: 8px; padding: 15px; }
            .section-name { font-weight: bold; color: #495057; font-size: 14px; }
            .section-score { font-size: 18px; font-weight: bold; color: #28a745; }
            .recommendations { background-color: #e3f2fd; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .strengths { background-color: #e8f5e8; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .weaknesses { background-color: #fff3e0; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .ats-score { background-color: #f3e5f5; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center; }
            .list-item { margin: 8px 0; padding-left: 20px; position: relative; }
            .list-item:before { content: "•"; color: #667eea; font-weight: bold; position: absolute; left: 0; }
            .cta-button { display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; margin: 20px 0; }
            .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #6c757d; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 ${this.companyName}</h1>
              <p>Your Resume Analysis is Complete!</p>
            </div>
            <div class="content">
              <h2>Hello ${userName}! 👋</h2>
              <p>Great news! We've completed the AI-powered analysis of your resume "<strong>${filename}</strong>". Here's your comprehensive report:</p>
              
              <div class="score-card">
                <h3>Overall Assessment</h3>
                <div class="score-display">${score}%</div>
                <div class="grade-display">Grade: ${grade}</div>
                <p style="margin: 10px 0; color: #666;">${overall?.summary || 'Analysis completed successfully'}</p>
              </div>

              ${sections ? `
              <h3>📊 Section Breakdown</h3>
              <div class="section-grid">
                ${Object.entries(sections).map(([sectionName, sectionData]) => `
                  <div class="section-item">
                    <div class="section-name">${sectionName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</div>
                    <div class="section-score">${sectionData.score || 0}%</div>
                  </div>
                `).join('')}
              </div>
              ` : ''}

              ${atsAnalysis ? `
              <div class="ats-score">
                <h3>🤖 ATS Compatibility Score</h3>
                <div style="font-size: 32px; font-weight: bold; color: #9c27b0; margin: 10px 0;">
                  ${atsAnalysis.score || 0}%
                </div>
                <p style="color: #666;">${atsAnalysis.summary || 'Your resume\'s compatibility with Applicant Tracking Systems'}</p>
              </div>
              ` : ''}

              ${strengths && strengths.length > 0 ? `
              <div class="strengths">
                <h3>💪 Key Strengths</h3>
                ${strengths.map(strength => `<div class="list-item">${strength}</div>`).join('')}
              </div>
              ` : ''}

              ${weaknesses && weaknesses.length > 0 ? `
              <div class="weaknesses">
                <h3>⚠️ Areas for Improvement</h3>
                ${weaknesses.map(weakness => `<div class="list-item">${weakness}</div>`).join('')}
              </div>
              ` : ''}

              ${recommendations && recommendations.length > 0 ? `
              <div class="recommendations">
                <h3>🎯 Personalized Recommendations</h3>
                ${recommendations.map(rec => `<div class="list-item">${rec}</div>`).join('')}
              </div>
              ` : ''}

              <p><strong>📈 Next Steps:</strong></p>
              <ul>
                <li>Review the detailed analysis in your dashboard</li>
                <li>Implement the recommended improvements</li>
                <li>Consider re-analyzing after making changes</li>
                <li>Use insights for job applications</li>
              </ul>

              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/resume-analysis" class="cta-button">
                  View Full Analysis 📊
                </a>
              </div>

              <p>Keep improving your resume and best of luck with your job search!</p>
            </div>
            <div class="footer">
              <p>This email was sent to ${userEmail} | ${this.companyName} Resume Analysis</p>
              <p>© ${new Date().getFullYear()} ${this.companyName}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
  }

  // Send resume analysis completion notification
  async sendResumeAnalysisNotification(userEmail, userName, analysisData) {
    try {
      const template = this.getResumeAnalysisTemplate(userEmail, userName, analysisData);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Resume analysis email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending resume analysis email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send interview started notification (optional)
  async sendInterviewStartedNotification(userEmail, sessionId) {
    try {
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: `🚀 Interview Started - Session ${sessionId}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Interview Session Started! 🚀</h2>
            <p>Your technical interview session <strong>${sessionId}</strong> has just begun.</p>
            <p>Good luck! Take your time and do your best.</p>
            <p style="color: #666; font-size: 12px;">This is an automated notification from ${this.companyName}</p>
          </div>
        `
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Interview started email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending interview started email:', error);
      return { success: false, error: error.message };
    }
  }

  // Email template for certificate issuance
  getCertificateTemplate(userEmail, userName, certificate) {
    const { course, achievements } = certificate;
    
    return {
      subject: `🎉 Your Certificate of Completion - ${course.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #2C5F2D, #97BC62); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">Congratulations! 🎉</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 18px;">You've earned your certificate!</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #2C5F2D; margin-top: 0;">Dear ${userName},</h2>
            
            <p>Congratulations on successfully completing <strong>${course.title}</strong>!</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2C5F2D; margin-top: 0;">Your Achievement Summary</h3>
              <ul style="list-style: none; padding: 0;">
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Final Score:</strong> ${achievements.finalScore}%
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Performance Rank:</strong> ${achievements.rank}
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Modules Completed:</strong> ${course.completedModules}/${course.totalModules}
                </li>
                <li style="padding: 8px 0;">
                  <strong>Certificate ID:</strong> ${certificate.certificateId}
                </li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${certificate.verification?.publicUrl || `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-certificate/${certificate.verification?.verificationCode}`}" 
                 style="background: #2C5F2D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Certificate Online
              </a>
            </div>
            
            <p>Your certificate is attached to this email as a PDF. You can also verify its authenticity using the QR code or by visiting the verification link above.</p>
            
            <div style="background: #e8f5e8; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h4 style="color: #2C5F2D; margin-top: 0;">What's Next?</h4>
              <ul>
                <li>Share your achievement on social media</li>
                <li>Add this certificate to your LinkedIn profile</li>
                <li>Explore our other courses to continue learning</li>
                <li>Join our community of learners</li>
              </ul>
            </div>
            
            <p style="margin-bottom: 0;">Keep up the excellent work and continue your learning journey!</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666;">
              <p>This certificate was issued by ${this.companyName} on ${new Date(certificate.issuedAt).toLocaleDateString()}.</p>
              <p>Verification URL: ${certificate.verification?.publicUrl || `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-certificate/${certificate.verification?.verificationCode}`}</p>
            </div>
          </div>
        </div>
      `
    };
  }

  // Send certificate email with attachment
  async sendCertificateEmail(userEmail, userName, certificate, pdfPath) {
    try {
      const template = this.getCertificateTemplate(userEmail, userName, certificate);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html,
        attachments: [{
          filename: `certificate_${certificate.certificateId}.pdf`,
          path: pdfPath,
          contentType: 'application/pdf'
        }]
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Certificate email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending certificate email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send certificate email with PDF buffer (for in-memory PDF generation)
  async sendCertificateEmailWithBuffer(userEmail, userName, subject, htmlContent, pdfBuffer, filename) {
    try {
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: subject,
        html: htmlContent,
        attachments: [{
          filename: filename,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }]
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Certificate email with buffer sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending certificate email with buffer:', error);
      return { success: false, error: error.message };
    }
  }

  // Email template for module completion
  getModuleCompletionTemplate(userEmail, userName, module, topic) {
    return {
      subject: `Module Completed: ${module.title} 🎯`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #2C5F2D, #97BC62); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">Great Progress! 🎯</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 18px;">You've completed a module</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #2C5F2D; margin-top: 0;">Congratulations ${userName}!</h2>
            
            <p>You've successfully completed the module <strong>"${module.title}"</strong> in the course <strong>"${topic.title}"</strong>.</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2C5F2D; margin-top: 0;">Module Details</h3>
              <ul style="list-style: none; padding: 0;">
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Module:</strong> ${module.title}
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Course:</strong> ${topic.title}
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Type:</strong> ${module.type.charAt(0).toUpperCase() + module.type.slice(1)}
                </li>
                <li style="padding: 8px 0;">
                  <strong>Completed:</strong> ${new Date().toLocaleDateString()}
                </li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/topics/${topic._id}" 
                 style="background: #2C5F2D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Continue Learning
              </a>
            </div>
            
            <div style="background: #e8f5e8; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h4 style="color: #2C5F2D; margin-top: 0;">Keep Going! 💪</h4>
              <p style="margin: 0;">You're making excellent progress. Complete all modules to unlock the final quiz and earn your certificate!</p>
            </div>
            
            <p style="margin-bottom: 0;">Keep up the excellent work!</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666;">
              <p>You're receiving this because you've completed a module in ${this.companyName}.</p>
            </div>
          </div>
        </div>
      `
    };
  }

  // Send module completion notification
  async sendModuleCompletionEmail(userEmail, userName, module, topic) {
    try {
      const template = this.getModuleCompletionTemplate(userEmail, userName, module, topic);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Module completion email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending module completion email:', error);
      return { success: false, error: error.message };
    }
  }

  // Email template for quiz completion
  getQuizCompletionTemplate(userEmail, userName, quizAttempt, topic, passed) {
    return {
      subject: passed ? 
        `🎉 Quiz Passed: ${topic.title}` : 
        `Quiz Completed: ${topic.title} - Try Again`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, ${passed ? '#2C5F2D, #97BC62' : '#D32F2F, #F44336'}); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">${passed ? 'Congratulations! 🎉' : 'Good Effort! 💪'}</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 18px;">
              ${passed ? 'You passed the quiz!' : 'Keep learning and try again'}
            </p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #2C5F2D; margin-top: 0;">Hi ${userName},</h2>
            
            <p>You've completed the quiz for <strong>"${topic.title}"</strong>.</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2C5F2D; margin-top: 0;">Quiz Results</h3>
              <ul style="list-style: none; padding: 0;">
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Score:</strong> ${quizAttempt.results.percentage}%
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Passing Score:</strong> ${quizAttempt.results.passingScore}%
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Correct Answers:</strong> ${quizAttempt.results.correctAnswers}/${quizAttempt.results.totalQuestions}
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Attempt:</strong> ${quizAttempt.attemptNumber}
                </li>
                <li style="padding: 8px 0;">
                  <strong>Status:</strong> <span style="color: ${passed ? '#4CAF50' : '#F44336'}; font-weight: bold;">
                    ${passed ? 'PASSED' : 'NOT PASSED'}
                  </span>
                </li>
              </ul>
            </div>
            
            ${passed ? 
              `<div style="background: #e8f5e8; padding: 15px; border-radius: 6px; margin: 20px 0;">
                 <h4 style="color: #2C5F2D; margin-top: 0;">🎓 Certificate Generated!</h4>
                 <p style="margin: 0;">Your completion certificate has been generated and will be sent separately. You can also view and share it online.</p>
               </div>` :
              `<div style="background: #fff3e0; padding: 15px; border-radius: 6px; margin: 20px 0;">
                 <h4 style="color: #F57C00; margin-top: 0;">Don't Give Up! 💪</h4>
                 <p style="margin: 0;">Review the course materials and try again. You can retake the quiz to improve your score.</p>
               </div>`
            }
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/topics/${topic._id}/quiz/${quizAttempt._id}/results" 
                 style="background: #2C5F2D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Detailed Results
              </a>
            </div>
            
            <p style="margin-bottom: 0;">${passed ? 'Congratulations on your achievement!' : 'Keep learning and you\'ll succeed!'}</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666;">
              <p>Quiz completed on ${quizAttempt.completedAt ? new Date(quizAttempt.completedAt).toLocaleDateString() : new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      `
    };
  }

  // Send quiz completion notification
  async sendQuizCompletionEmail(userEmail, userName, quizAttempt, topic, passed) {
    try {
      const template = this.getQuizCompletionTemplate(userEmail, userName, quizAttempt, topic, passed);
      
      const mailOptions = {
        from: `"${this.companyName}" <${this.fromEmail}>`,
        to: userEmail,
        subject: template.subject,
        html: template.html
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('✅ Quiz completion email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending quiz completion email:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
