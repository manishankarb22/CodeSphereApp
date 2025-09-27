const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs').promises;
const path = require('path');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const Topic = require('../models/Topic');
const QuizAttempt = require('../models/QuizAttempt');
const Module = require('../models/Module');
const Progress = require('../models/Progress');

class CertificateService {
  constructor() {
    // Set up certificates directory for PDF storage
    this.certificatesDir = path.join(__dirname, '../../uploads/certificates');
    this.ensureDirectoryExists();
  }

  // Ensure certificates directory exists
  async ensureDirectoryExists() {
    try {
      await fs.mkdir(this.certificatesDir, { recursive: true });
    } catch (error) {
      console.error('Error creating certificates directory:', error);
    }
  }

  // Generate completion certificate
  async generateCertificate(data) {
    try {
      const {
        userId,
        topicId,
        quizAttemptId,
        finalScore,
        timeSpent,
        type = 'completion'
      } = data;

      // Get required data
      const [user, topic, quizAttempt] = await Promise.all([
        User.findById(userId),
        Topic.findById(topicId),
        QuizAttempt.findById(quizAttemptId).populate('quizId')
      ]);

      if (!user || !topic || !quizAttempt) {
        throw new Error('Required data not found');
      }

      // Get modules and progress data
      const modules = await Module.find({ topicId: topic._id, status: 'published' });
      const progressRecords = await Progress.find({ userId, topicId: topic._id });
      
      const completedModules = progressRecords.filter(p => p.status === 'completed').length;
      const totalTimeSpent = progressRecords.reduce((sum, p) => sum + p.timeSpent, 0);

      // Create certificate record
      const certificate = new Certificate({
        userId,
        topicId,
        quizAttemptId,
        type,
        title: `Certificate of ${type.charAt(0).toUpperCase() + type.slice(1)}`,
        description: `This certifies that the recipient has successfully completed the course requirements.`,
        recipient: {
          name: user.name,
          email: user.email,
          userId: user._id
        },
        course: {
          title: topic.title,
          description: topic.description,
          category: topic.category,
          difficulty: topic.difficulty,
          duration: topic.estimatedDuration,
          completedModules,
          totalModules: modules.length
        },
        achievements: {
          finalScore,
          passingScore: quizAttempt.quizId?.config?.passingScore || quizAttempt.passingScore || topic.quizSettings?.passingScore || 70,
          timeSpent: totalTimeSpent,
          completionDate: new Date(),
          attempts: quizAttempt.attemptNumber,
          rank: this.calculateRank(finalScore)
        }
      });

      // Generate and save PDF file to disk (QR code will be generated automatically by pre-save middleware)
      const pdfResult = await this.generatePDF(certificate);
      
      // Update certificate with PDF file information and binary data
      certificate.pdf = {
        data: pdfResult.data, // Store binary data in database
        filePath: pdfResult.filePath,
        contentType: 'application/pdf',
        filename: pdfResult.filename,
        size: pdfResult.size,
        generatedAt: new Date(),
        template: 'default'
      };

      // Save certificate with all data at once
      await certificate.save();

      // Send email notification
      try {
        await this.sendCertificateEmail(certificate, pdfResult.filePath);
        await certificate.markEmailSent();
      } catch (emailError) {
        console.error('Failed to send certificate email:', emailError);
        // Don't fail certificate generation if email fails
      }

      return {
        success: true,
        certificate,
        pdfData: pdfResult.data
      };

    } catch (error) {
      console.error('Error generating certificate:', error);
      throw new Error(`Failed to generate certificate: ${error.message}`);
    }
  }

  // Generate PDF certificate and save to disk
  async generatePDF(certificate) {
    try {
      const filename = `certificate_${certificate.certificateId}.pdf`;
      const filePath = path.join(this.certificatesDir, filename);

      return new Promise((resolve, reject) => {
        try {
          // Create PDF document
          const doc = new PDFDocument({
            layout: 'landscape',
            size: 'A4',
            margin: 50
          });

          // Pipe PDF to file
          const writeStream = require('fs').createWriteStream(filePath);
          doc.pipe(writeStream);

          // Also collect PDF data in memory for email attachment
          const chunks = [];
          
          doc.on('data', (chunk) => {
            chunks.push(chunk);
          });
          
          doc.on('end', () => {
            try {
              // Combine all chunks into a single buffer for email
              const pdfBuffer = Buffer.concat(chunks);
              
              resolve({
                filename,
                filePath,
                data: pdfBuffer, // Keep for email attachment
                size: pdfBuffer.length
              });
            } catch (bufferError) {
              reject(new Error(`Failed to create PDF buffer: ${bufferError.message}`));
            }
          });
          
          doc.on('error', (error) => {
            reject(new Error(`PDF generation error: ${error.message}`));
          });

          writeStream.on('error', (error) => {
            reject(new Error(`File write error: ${error.message}`));
          });

          // Add content to PDF synchronously
          this.addCertificateContentSync(doc, certificate);

          // Finalize PDF - this triggers the 'end' event
          doc.end();
          
        } catch (setupError) {
          reject(new Error(`PDF setup error: ${setupError.message}`));
        }
      });

    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error(`Failed to generate PDF: ${error.message}`);
    }
  }

  // Add content to PDF certificate (synchronous version)
  addCertificateContentSync(doc, certificate) {
    try {
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const margin = 50;
      const contentWidth = pageWidth - (margin * 2);

      // Background and border
      doc.rect(margin, margin, contentWidth, pageHeight - (margin * 2))
         .lineWidth(3)
         .stroke('#2C5F2D');

      // Decorative border
      doc.rect(margin + 20, margin + 20, contentWidth - 40, pageHeight - (margin * 2) - 40)
         .lineWidth(1)
         .stroke('#97BC62');

      // Header
      doc.fontSize(36)
         .font('Helvetica-Bold')
         .fillColor('#2C5F2D')
         .text('CERTIFICATE OF COMPLETION', margin, margin + 60, {
           align: 'center',
           width: contentWidth
         });

      // Subtitle
      doc.fontSize(18)
         .font('Helvetica')
         .fillColor('#666666')
         .text('This is to certify that', margin, margin + 120, {
           align: 'center',
           width: contentWidth
         });

      // Recipient name
      doc.fontSize(32)
         .font('Helvetica-Bold')
         .fillColor('#2C5F2D')
         .text(certificate.recipient.name.toUpperCase(), margin, margin + 160, {
           align: 'center',
           width: contentWidth
         });

      // Course completion text
      doc.fontSize(18)
         .font('Helvetica')
         .fillColor('#666666')
         .text('has successfully completed the course', margin, margin + 210, {
           align: 'center',
           width: contentWidth
         });

      // Course title
      doc.fontSize(24)
         .font('Helvetica-Bold')
         .fillColor('#2C5F2D')
         .text(certificate.course.title, margin, margin + 250, {
           align: 'center',
           width: contentWidth
         });

      // Course details
      doc.fontSize(14)
         .font('Helvetica')
         .fillColor('#666666');

      const detailsY = margin + 300;
      const leftColumn = margin + 100;
      const rightColumn = pageWidth / 2 + 50;

      // Left column details
      doc.text('Course Category:', leftColumn, detailsY)
         .font('Helvetica-Bold')
         .text(certificate.course.category.charAt(0).toUpperCase() + certificate.course.category.slice(1), leftColumn + 120, detailsY);

      doc.font('Helvetica')
         .text('Difficulty Level:', leftColumn, detailsY + 25)
         .font('Helvetica-Bold')
         .text(certificate.course.difficulty.charAt(0).toUpperCase() + certificate.course.difficulty.slice(1), leftColumn + 120, detailsY + 25);

      doc.font('Helvetica')
         .text('Modules Completed:', leftColumn, detailsY + 50)
         .font('Helvetica-Bold')
         .text(`${certificate.course.completedModules}/${certificate.course.totalModules}`, leftColumn + 120, detailsY + 50);

      // Right column details
      doc.font('Helvetica')
         .text('Final Score:', rightColumn, detailsY)
         .font('Helvetica-Bold')
         .text(`${certificate.achievements.finalScore}%`, rightColumn + 100, detailsY);

      doc.font('Helvetica')
         .text('Passing Score:', rightColumn, detailsY + 25)
         .font('Helvetica-Bold')
         .text(`${certificate.achievements.passingScore}%`, rightColumn + 100, detailsY + 25);

      doc.font('Helvetica')
         .text('Time Invested:', rightColumn, detailsY + 50)
         .font('Helvetica-Bold')
         .text(this.formatDuration(certificate.achievements.timeSpent), rightColumn + 100, detailsY + 50);

      // Date and certificate ID
      const dateY = margin + 380;
      doc.fontSize(12)
         .font('Helvetica')
         .fillColor('#666666')
         .text(`Issued on: ${certificate.issuedAt.toLocaleDateString('en-US', {
           year: 'numeric',
           month: 'long',
           day: 'numeric'
         })}`, leftColumn, dateY);

      doc.text(`Certificate ID: ${certificate.certificateId}`, rightColumn, dateY);
      doc.text(`Verification Code: ${certificate.verification.verificationCode}`, rightColumn, dateY + 15);

      // QR Code (skip async operations for now)
      if (certificate.verification.qrCode) {
        try {
          // Convert base64 QR code to buffer
          const qrBuffer = Buffer.from(certificate.verification.qrCode.split(',')[1], 'base64');
          doc.image(qrBuffer, pageWidth - margin - 120, margin + 320, {
            width: 80,
            height: 80
          });

          doc.fontSize(8)
             .text('Scan to verify', pageWidth - margin - 120, margin + 410, {
               width: 80,
               align: 'center'
             });
        } catch (qrError) {
          console.error('Error adding QR code to PDF:', qrError);
        }
      }

      // Verification URL
      doc.fontSize(10)
         .fillColor('#0066CC')
         .text(`Verify online: ${certificate.verification.publicUrl}`, margin, pageHeight - margin - 40, {
           align: 'center',
           width: contentWidth
         });

      // Footer
      doc.fontSize(12)
         .fillColor('#666666')
         .text(`Issued by: ${certificate.metadata.issuer}`, margin, pageHeight - margin - 20, {
           align: 'center',
           width: contentWidth
         });
         
    } catch (error) {
      console.error('Error adding certificate content:', error);
      throw error;
    }
  }

  // Add content to PDF certificate (async version - kept for backward compatibility)
  async addCertificateContent(doc, certificate) {
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const margin = 50;
    const contentWidth = pageWidth - (margin * 2);

    // Background and border
    doc.rect(margin, margin, contentWidth, pageHeight - (margin * 2))
       .lineWidth(3)
       .stroke('#2C5F2D');

    // Decorative border
    doc.rect(margin + 20, margin + 20, contentWidth - 40, pageHeight - (margin * 2) - 40)
       .lineWidth(1)
       .stroke('#97BC62');

    // Header
    doc.fontSize(36)
       .font('Helvetica-Bold')
       .fillColor('#2C5F2D')
       .text('CERTIFICATE OF COMPLETION', margin, margin + 60, {
         align: 'center',
         width: contentWidth
       });

    // Subtitle
    doc.fontSize(18)
       .font('Helvetica')
       .fillColor('#666666')
       .text('This is to certify that', margin, margin + 120, {
         align: 'center',
         width: contentWidth
       });

    // Recipient name
    doc.fontSize(32)
       .font('Helvetica-Bold')
       .fillColor('#2C5F2D')
       .text(certificate.recipient.name.toUpperCase(), margin, margin + 160, {
         align: 'center',
         width: contentWidth
       });

    // Course completion text
    doc.fontSize(18)
       .font('Helvetica')
       .fillColor('#666666')
       .text('has successfully completed the course', margin, margin + 210, {
         align: 'center',
         width: contentWidth
       });

    // Course title
    doc.fontSize(24)
       .font('Helvetica-Bold')
       .fillColor('#2C5F2D')
       .text(certificate.course.title, margin, margin + 250, {
         align: 'center',
         width: contentWidth
       });

    // Course details
    doc.fontSize(14)
       .font('Helvetica')
       .fillColor('#666666');

    const detailsY = margin + 300;
    const leftColumn = margin + 100;
    const rightColumn = pageWidth / 2 + 50;

    // Left column details
    doc.text('Course Category:', leftColumn, detailsY)
       .font('Helvetica-Bold')
       .text(certificate.course.category.charAt(0).toUpperCase() + certificate.course.category.slice(1), leftColumn + 120, detailsY);

    doc.font('Helvetica')
       .text('Difficulty Level:', leftColumn, detailsY + 25)
       .font('Helvetica-Bold')
       .text(certificate.course.difficulty.charAt(0).toUpperCase() + certificate.course.difficulty.slice(1), leftColumn + 120, detailsY + 25);

    doc.font('Helvetica')
       .text('Modules Completed:', leftColumn, detailsY + 50)
       .font('Helvetica-Bold')
       .text(`${certificate.course.completedModules}/${certificate.course.totalModules}`, leftColumn + 120, detailsY + 50);

    // Right column details
    doc.font('Helvetica')
       .text('Final Score:', rightColumn, detailsY)
       .font('Helvetica-Bold')
       .text(`${certificate.achievements.finalScore}%`, rightColumn + 100, detailsY);

    doc.font('Helvetica')
       .text('Passing Score:', rightColumn, detailsY + 25)
       .font('Helvetica-Bold')
       .text(`${certificate.achievements.passingScore}%`, rightColumn + 100, detailsY + 25);

    doc.font('Helvetica')
       .text('Time Invested:', rightColumn, detailsY + 50)
       .font('Helvetica-Bold')
       .text(this.formatDuration(certificate.achievements.timeSpent), rightColumn + 100, detailsY + 50);

    // Date and certificate ID
    const dateY = margin + 380;
    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#666666')
       .text(`Issued on: ${certificate.issuedAt.toLocaleDateString('en-US', {
         year: 'numeric',
         month: 'long',
         day: 'numeric'
       })}`, leftColumn, dateY);

    doc.text(`Certificate ID: ${certificate.certificateId}`, rightColumn, dateY);
    doc.text(`Verification Code: ${certificate.verification.verificationCode}`, rightColumn, dateY + 15);

    // QR Code
    if (certificate.verification.qrCode) {
      try {
        // Convert base64 QR code to buffer
        const qrBuffer = Buffer.from(certificate.verification.qrCode.split(',')[1], 'base64');
        doc.image(qrBuffer, pageWidth - margin - 120, margin + 320, {
          width: 80,
          height: 80
        });

        doc.fontSize(8)
           .text('Scan to verify', pageWidth - margin - 120, margin + 410, {
             width: 80,
             align: 'center'
           });
      } catch (qrError) {
        console.error('Error adding QR code to PDF:', qrError);
      }
    }

    // Verification URL
    doc.fontSize(10)
       .fillColor('#0066CC')
       .text(`Verify online: ${certificate.verification.publicUrl}`, margin, pageHeight - margin - 40, {
         align: 'center',
         width: contentWidth
       });

    // Footer
    doc.fontSize(12)
       .fillColor('#666666')
       .text(`Issued by: ${certificate.metadata.issuer}`, margin, pageHeight - margin - 20, {
         align: 'center',
         width: contentWidth
       });
  }

  // Calculate performance rank
  calculateRank(score) {
    if (score >= 95) return 'Outstanding';
    if (score >= 90) return 'Excellent';
    if (score >= 85) return 'Very Good';
    if (score >= 80) return 'Good';
    if (score >= 75) return 'Satisfactory';
    return 'Pass';
  }

  // Format duration in seconds to readable string
  formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }

  // Send certificate via email
  async sendCertificateEmail(certificate, pdfFilePath) {
    try {
      const emailService = require('./emailService');
      
      const subject = `🎉 Your Certificate of Completion - ${certificate.course.title}`;
      
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #2C5F2D, #97BC62); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">Congratulations! 🎉</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 18px;">You've earned your certificate!</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #2C5F2D; margin-top: 0;">Dear ${certificate.recipient.name},</h2>
            
            <p>Congratulations on successfully completing <strong>${certificate.course.title}</strong>!</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2C5F2D; margin-top: 0;">Your Achievement Summary</h3>
              <ul style="list-style: none; padding: 0;">
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Final Score:</strong> ${certificate.achievements.finalScore}%
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Performance Rank:</strong> ${certificate.achievements.rank}
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Modules Completed:</strong> ${certificate.course.completedModules}/${certificate.course.totalModules}
                </li>
                <li style="padding: 8px 0; border-bottom: 1px solid #eee;">
                  <strong>Time Invested:</strong> ${this.formatDuration(certificate.achievements.timeSpent)}
                </li>
                <li style="padding: 8px 0;">
                  <strong>Certificate ID:</strong> ${certificate.certificateId}
                </li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${certificate.verification.publicUrl}" 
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
              <p>This certificate was issued by ${certificate.metadata.issuer} on ${certificate.issuedAt.toLocaleDateString()}.</p>
              <p>Verification URL: ${certificate.verification.publicUrl}</p>
            </div>
          </div>
        </div>
      `;

      // Use the original sendCertificateEmail method which expects a file path
      await emailService.sendCertificateEmail(
        certificate.recipient.email,
        certificate.recipient.name,
        certificate,
        pdfFilePath
      );

      return { success: true };

    } catch (error) {
      console.error('Error sending certificate email:', error);
      throw new Error(`Failed to send certificate email: ${error.message}`);
    }
  }

  // Verify certificate by verification code
  async verifyCertificate(verificationCode) {
    try {
      const certificate = await Certificate.findByVerificationCode(verificationCode)
        .populate('userId', 'name email')
        .populate('topicId', 'title category');

      if (!certificate) {
        return {
          success: false,
          message: 'Certificate not found',
          isValid: false
        };
      }

      // Record verification
      await certificate.recordVerification();

      // Check if certificate is still valid
      const isValid = certificate.isValid;
      const isRevoked = certificate.status === 'revoked';
      const isExpired = certificate.expiresAt && new Date() > certificate.expiresAt;

      return {
        success: true,
        isValid,
        isRevoked,
        isExpired,
        certificate: {
          certificateId: certificate.certificateId,
          recipient: {
            name: certificate.recipient.name
          },
          course: {
            title: certificate.course.title,
            category: certificate.course.category,
            difficulty: certificate.course.difficulty
          },
          achievements: {
            finalScore: certificate.achievements.finalScore,
            rank: certificate.achievements.rank,
            completionDate: certificate.achievements.completionDate
          },
          issuedAt: certificate.issuedAt,
          issuer: certificate.metadata.issuer,
          verificationCount: certificate.verification.verifiedCount
        }
      };

    } catch (error) {
      console.error('Error verifying certificate:', error);
      return {
        success: false,
        message: 'Verification failed',
        error: error.message
      };
    }
  }

  // Get certificate by ID (for download)
  async getCertificate(certificateId, userId = null) {
    try {
      const query = { _id: certificateId };
      if (userId) {
        query.userId = userId;
      }

      const certificate = await Certificate.findOne(query)
        .populate('userId', 'name email')
        .populate('topicId', 'title');

      if (!certificate) {
        return {
          success: false,
          message: 'Certificate not found'
        };
      }

      // Record view
      await certificate.recordView();

      return {
        success: true,
        certificate,
        pdfFilePath: certificate.pdf?.filePath || null
      };

    } catch (error) {
      console.error('Error getting certificate:', error);
      return {
        success: false,
        message: 'Failed to get certificate',
        error: error.message
      };
    }
  }

  // Get user's certificates
  async getUserCertificates(userId, options = {}) {
    try {
      const certificates = await Certificate.getUserCertificates(userId, {
        populate: true,
        sort: options.sort || { issuedAt: -1 },
        limit: options.limit
      });

      const stats = {
        totalCertificates: certificates.length,
        recentCertificates: certificates.filter(c => 
          (Date.now() - c.issuedAt) < (30 * 24 * 60 * 60 * 1000) // Last 30 days
        ).length,
        categories: [...new Set(certificates.map(c => c.course.category))],
        averageScore: certificates.length > 0 ? 
          certificates.reduce((sum, c) => sum + c.achievements.finalScore, 0) / certificates.length : 0
      };

      return {
        success: true,
        certificates: certificates.map(cert => ({
          _id: cert._id,
          certificateId: cert.certificateId,
          title: cert.title,
          course: cert.course,
          achievements: cert.achievements,
          issuedAt: cert.issuedAt,
          downloadUrl: `/api/certificates/${cert._id}/download`,
          verifyUrl: cert.verification.publicUrl,
          status: cert.status
        })),
        stats
      };

    } catch (error) {
      console.error('Error getting user certificates:', error);
      return {
        success: false,
        message: 'Failed to get certificates',
        error: error.message
      };
    }
  }

  // Revoke certificate
  async revokeCertificate(certificateId, revokedBy, reason) {
    try {
      const certificate = await Certificate.findById(certificateId);
      if (!certificate) {
        return {
          success: false,
          message: 'Certificate not found'
        };
      }

      await certificate.revoke(revokedBy, reason);

      return {
        success: true,
        message: 'Certificate revoked successfully'
      };

    } catch (error) {
      console.error('Error revoking certificate:', error);
      return {
        success: false,
        message: 'Failed to revoke certificate',
        error: error.message
      };
    }
  }

  // Generate certificate for a specific quiz attempt
  async generateCertificateForAttempt(attemptId, userId) {
    try {
      // Get the quiz attempt with all necessary data
      const quizAttempt = await QuizAttempt.findById(attemptId)
        .populate({
          path: 'topicId',
          select: 'title description category difficulty estimatedDuration'
        });

      if (!quizAttempt) {
        return {
          success: false,
          message: 'Quiz attempt not found'
        };
      }

      if (quizAttempt.userId.toString() !== userId.toString()) {
        return {
          success: false,
          message: 'Unauthorized access to quiz attempt'
        };
      }

      if (!quizAttempt.results?.passed) {
        return {
          success: false,
          message: 'Certificate can only be generated for passed attempts'
        };
      }

      // Check if certificate already exists for this attempt
      const existingCertificate = await Certificate.findOne({ quizAttemptId: attemptId });
      if (existingCertificate) {
        return {
          success: true,
          certificateId: existingCertificate.certificateId,
          certificateUrl: existingCertificate.verification.publicUrl,
          downloadUrl: `/api/certificates/${existingCertificate._id}/download`
        };
      }

      // Generate new certificate
      const result = await this.generateCertificate({
        userId: quizAttempt.userId,
        topicId: quizAttempt.topicId._id,
        quizAttemptId: attemptId,
        finalScore: quizAttempt.results.percentage,
        timeSpent: quizAttempt.timeSpent
      });

      if (result.success) {
        return {
          success: true,
          certificateId: result.certificate.certificateId,
          certificateUrl: result.certificate.verification.publicUrl,
          downloadUrl: `/api/certificates/${result.certificate._id}/download`
        };
      }

      return result;

    } catch (error) {
      console.error('Error generating certificate for attempt:', error);
      return {
        success: false,
        message: 'Failed to generate certificate',
        error: error.message
      };
    }
  }

  // Get certificate by quiz attempt ID
  async getCertificateByAttempt(attemptId, userId) {
    try {
      const certificate = await Certificate.findOne({ 
        quizAttemptId: attemptId,
        userId 
      }).populate('userId', 'name email')
        .populate('topicId', 'title');

      if (!certificate) {
        return {
          success: false,
          message: 'Certificate not found for this quiz attempt'
        };
      }

      // Record view
      await certificate.recordView();

      return {
        success: true,
        certificate,
        pdfFilePath: certificate.pdf?.filePath || null,
        downloadUrl: `/api/certificates/${certificate._id}/download`,
        verifyUrl: certificate.verification.publicUrl
      };

    } catch (error) {
      console.error('Error getting certificate by attempt:', error);
      return {
        success: false,
        message: 'Failed to get certificate',
        error: error.message
      };
    }
  }

  // Generate batch certificates for multiple users
  async generateBatchCertificates(topicId, userIds) {
    try {
      const results = [];
      
      for (const userId of userIds) {
        try {
          // Get user's quiz attempt for this topic
          const quizAttempt = await QuizAttempt.findOne({
            userId,
            topicId,
            status: 'completed',
            'results.passed': true
          }).sort({ completedAt: -1 });

          if (!quizAttempt) {
            results.push({
              userId,
              success: false,
              message: 'No passing quiz attempt found'
            });
            continue;
          }

          const result = await this.generateCertificate({
            userId,
            topicId,
            quizAttemptId: quizAttempt._id,
            finalScore: quizAttempt.results.percentage,
            timeSpent: quizAttempt.timeSpent
          });

          results.push({
            userId,
            success: true,
            certificate: result.certificate
          });

        } catch (error) {
          results.push({
            userId,
            success: false,
            message: error.message
          });
        }
      }

      return {
        success: true,
        results,
        summary: {
          total: userIds.length,
          successful: results.filter(r => r.success).length,
          failed: results.filter(r => !r.success).length
        }
      };

    } catch (error) {
      console.error('Error generating batch certificates:', error);
      return {
        success: false,
        message: 'Failed to generate batch certificates',
        error: error.message
      };
    }
  }
}

module.exports = new CertificateService();
